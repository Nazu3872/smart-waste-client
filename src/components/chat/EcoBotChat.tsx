"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Bot,
  Leaf,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/ui/PageHeader";
import { Spinner } from "@/components/ui/Skeleton";
import { api, getErrorMessage } from "@/lib/api";
import { cn } from "@/lib/utils";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

const WELCOME =
  "Hi! I'm **EcoBot**, your SmartWaste recycling assistant. Ask me anything about sorting waste, preparing recyclables for pickup, composting, or how SmartWaste works. I share general guidance only — I can't see your account or lookup specific requests.";

const SUGGESTIONS = [
  "How do I prepare plastic bottles for pickup?",
  "What is the difference between recyclable and non-recyclable waste?",
  "How should I separate organic kitchen waste?",
  "Where does e-waste go and why is it special?",
  "Tips to keep my recyclables clean and dry?",
  "How does SmartWaste calculate my final fee?",
];

const MAX_HISTORY = 12;
const MAX_INPUT = 2000;

// ── Tiny, safe markdown-lite renderer (no HTML injection) ───
function renderInline(text: string, keyPrefix: string): React.ReactNode[] {
  const parts: React.ReactNode[] = [];
  const rx = /(\*\*[^*]+\*\*|`[^`]+`)/g;
  let last = 0;
  let match: RegExpExecArray | null;
  let i = 0;
  while ((match = rx.exec(text)) !== null) {
    if (match.index > last) parts.push(text.slice(last, match.index));
    const token = match[0];
    if (token.startsWith("**")) {
      parts.push(
        <strong key={`${keyPrefix}-b-${i++}`} className="font-semibold text-ink">
          {token.slice(2, -2)}
        </strong>
      );
    } else {
      parts.push(
        <code key={`${keyPrefix}-c-${i++}`} className="rounded bg-cream px-1 py-0.5 font-mono text-[0.85em] text-[#0C2B22] ring-1 ring-line">
          {token.slice(1, -1)}
        </code>
      );
    }
    last = match.index + token.length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}

function MarkdownLite({ content }: { content: string }) {
  const lines = content.replace(/\r\n/g, "\n").split("\n");
  const blocks: React.ReactNode[] = [];
  let paragraph: string[] = [];
  let list: { type: "ul" | "ol"; items: string[] } | null = null;

  const flushParagraph = () => {
    if (paragraph.length === 0) return;
    blocks.push(
      <p key={`p-${blocks.length}`} className="text-sm leading-relaxed">
        {paragraph.map((line, idx) => (
          <span key={idx}>
            {idx > 0 ? <br /> : null}
            {renderInline(line, `p${blocks.length}-${idx}`)}
          </span>
        ))}
      </p>
    );
    paragraph = [];
  };
  const flushList = () => {
    if (!list) return;
    const items = list.items;
    const type = list.type;
    list = null;
    blocks.push(
      type === "ul" ? (
        <ul key={`l-${blocks.length}`} className="list-disc space-y-1 pl-5 text-sm leading-relaxed marker:text-[#0F6B46]">
          {items.map((it, idx) => (
            <li key={idx}>{renderInline(it, `ul${blocks.length}-${idx}`)}</li>
          ))}
        </ul>
      ) : (
        <ol key={`l-${blocks.length}`} className="list-decimal space-y-1 pl-5 text-sm leading-relaxed marker:font-semibold marker:text-[#0F6B46]">
          {items.map((it, idx) => (
            <li key={idx}>{renderInline(it, `ol${blocks.length}-${idx}`)}</li>
          ))}
        </ol>
      )
    );
  };

  for (const raw of lines) {
    const line = raw.trimEnd();
    const trimmed = line.trim();
    if (!trimmed) {
      flushParagraph();
      flushList();
      continue;
    }
    const heading = /^#{1,4}\s+(.*)$/.exec(trimmed);
    if (heading) {
      flushParagraph();
      flushList();
      blocks.push(
        <p key={`h-${blocks.length}`} className="font-display text-sm font-bold text-ink">
          {renderInline(heading[1], `h${blocks.length}`)}
        </p>
      );
      continue;
    }
    const bullet = /^[-*•]\s+(.*)$/.exec(trimmed);
    if (bullet) {
      flushParagraph();
      if (!list || list.type !== "ul") {
        flushList();
        list = { type: "ul", items: [] };
      }
      list.items.push(bullet[1]);
      continue;
    }
    const numbered = /^(\d+)[.)]\s+(.*)$/.exec(trimmed);
    if (numbered) {
      flushParagraph();
      if (!list || list.type !== "ol") {
        flushList();
        list = { type: "ol", items: [] };
      }
      list.items.push(numbered[2]);
      continue;
    }
    flushList();
    paragraph.push(trimmed);
  }
  flushParagraph();
  flushList();

  return <div className="space-y-2.5">{blocks}</div>;
}

interface EcoBotChatProps {
  title?: string;
  description?: string;
  /**
   * When provided, the honesty note links to this dashboard instead of the
   * customer-only "My Requests" and "Payments" pages. Used on the public Live Chat.
   */
  dashboardHref?: string;
}

export function EcoBotChat({
  title = "EcoBot Assistant",
  description = "Ask the SmartWaste AI assistant for practical waste sorting, recycling and composting guidance.",
  dashboardHref,
}: EcoBotChatProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([{ role: "assistant", content: WELCOME }]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, sending]);

  const send = useCallback(
    async (text: string) => {
      const content = text.trim();
      if (!content || sending) return;
      if (content.length > MAX_INPUT) {
        toast.error(`Please keep your message under ${MAX_INPUT} characters.`);
        return;
      }

      const outgoing: ChatMessage[] = [...messages, { role: "user", content }];
      setMessages(outgoing);
      setInput("");
      setError(null);
      setSending(true);

      // Send only the recent conversation window (server limit: 20 messages, last must be from user)
      const history = outgoing.slice(-MAX_HISTORY).map((m) => ({ role: m.role, content: m.content.slice(0, 4000) }));

      try {
        const res = await api<{ reply: string }>("/api/ai/chat", { method: "POST", body: { messages: history } });
        const reply = (res.reply || "").trim();
        if (!reply) throw new Error("EcoBot returned an empty reply. Please try again.");
        setMessages((prev) => [...prev, { role: "assistant", content: reply }]);
      } catch (err) {
        const msg = getErrorMessage(err);
        setError(msg);
        toast.error(msg);
      } finally {
        setSending(false);
        requestAnimationFrame(() => inputRef.current?.focus());
      }
    },
    [messages, sending]
  );

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void send(input);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void send(input);
    }
  };

  const resetChat = () => {
    if (sending) return;
    setMessages([{ role: "assistant", content: WELCOME }]);
    setInput("");
    setError(null);
  };

  const showSuggestions = messages.length <= 1;

  return (
    <div className="space-y-6">
      <PageHeader
        title={title}
        description={description}
        actions={
          <>
            <span className="hidden items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-[11px] font-semibold text-[#0F6B46] ring-1 ring-emerald-100 sm:inline-flex">
              <Sparkles className="h-3.5 w-3.5" /> Powered by Gemini
            </span>
            <button
              type="button"
              onClick={resetChat}
              disabled={sending || messages.length <= 1}
              className="btn h-10 min-h-0 gap-2 rounded-full border border-line bg-white px-4 text-xs text-ink shadow-none hover:bg-cream disabled:opacity-50"
            >
              <RotateCcw className="h-3.5 w-3.5" /> New chat
            </button>
          </>
        }
      />

      <div className="grid gap-6 xl:grid-cols-[1fr_300px]">
        {/* Chat panel */}
        <section className="surface-card flex h-[calc(100vh-13.5rem)] min-h-[520px] flex-col overflow-hidden">
          <div className="flex items-center gap-3 border-b border-line bg-cream/40 px-5 py-3.5">
            <span className="relative grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-forest text-lime-brand">
              <Bot className="h-5 w-5" />
              <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white bg-emerald-500" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="font-display text-sm font-bold text-ink">EcoBot</p>
              <p className="text-[11px] text-muted">Online now · waste sorting &amp; recycling guide · usually replies in a few seconds</p>
            </div>
          </div>

          <div ref={scrollRef} className="hide-scrollbar flex-1 space-y-5 overflow-y-auto px-4 py-5 sm:px-6" aria-live="polite">
            {messages.map((m, idx) => {
              const isUser = m.role === "user";
              return (
                <div key={idx} className={cn("flex items-start gap-3", isUser && "flex-row-reverse")}>
                  <span
                    className={cn(
                      "grid h-8 w-8 shrink-0 place-items-center rounded-xl",
                      isUser ? "bg-sand text-[#3b4a43]" : "bg-forest text-lime-brand"
                    )}
                    aria-hidden="true"
                  >
                    {isUser ? <UserRound className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
                  </span>
                  <div
                    className={cn(
                      "max-w-[85%] rounded-2xl px-4 py-3 sm:max-w-[78%]",
                      isUser
                        ? "rounded-tr-md bg-[#0F6B46] text-white shadow-sm"
                        : "rounded-tl-md border border-line bg-white text-[#2c3a34] shadow-sm"
                    )}
                  >
                    {isUser ? (
                      <p className="whitespace-pre-line text-sm leading-relaxed">{m.content}</p>
                    ) : (
                      <div className="[&_p]:text-sm">
                        <MarkdownLite content={m.content} />
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {sending ? (
              <div className="flex items-start gap-3">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-forest text-lime-brand" aria-hidden="true">
                  <Bot className="h-4 w-4" />
                </span>
                <div className="flex items-center gap-1.5 rounded-2xl rounded-tl-md border border-line bg-white px-4 py-3.5 shadow-sm">
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#0F6B46] [animation-delay:-0.3s]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#0F6B46] [animation-delay:-0.15s]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#0F6B46]" />
                  <span className="ml-1.5 text-xs text-muted">EcoBot is thinking…</span>
                </div>
              </div>
            ) : null}

            {error ? (
              <div role="alert" className="mx-auto max-w-md rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-center text-xs leading-relaxed text-red-700">
                {error}
              </div>
            ) : null}
          </div>

          {showSuggestions ? (
            <div className="border-t border-line/70 px-4 pt-3.5 sm:px-6">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">Try asking</p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => void send(s)}
                    disabled={sending}
                    className="rounded-full border border-line bg-white px-3 py-1.5 text-left text-xs font-medium text-[#2c3a34] transition hover:border-[#0F6B46]/40 hover:bg-emerald-50/60 hover:text-[#0F6B46] disabled:opacity-50"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          <form onSubmit={onSubmit} className="border-t border-line bg-cream/30 px-4 py-4 sm:px-6">
            <div className="flex items-end gap-2.5">
              <label className="relative block flex-1">
                <span className="sr-only">Message EcoBot</span>
                <textarea
                  ref={inputRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={onKeyDown}
                  rows={1}
                  maxLength={MAX_INPUT}
                  placeholder="Ask about sorting, recycling, composting…"
                  disabled={sending}
                  className="textarea min-h-[46px] max-h-32 w-full resize-none rounded-2xl border-line bg-white px-4 py-3 text-sm leading-relaxed outline-none transition focus:border-[#0F6B46] disabled:opacity-60"
                />
              </label>
              <button
                type="submit"
                disabled={sending || !input.trim()}
                className="btn btn-primary h-[46px] min-h-0 shrink-0 gap-2 rounded-2xl px-5 text-sm shadow-none disabled:opacity-50"
                aria-label="Send message"
              >
                {sending ? <Spinner className="h-4 w-4" /> : <Send className="h-4 w-4" />}
                <span className="hidden sm:inline">Send</span>
              </button>
            </div>
            <div className="mt-2 flex items-center justify-between gap-3 text-[11px] text-muted">
              <span>Enter to send · Shift + Enter for a new line</span>
              <span className="tabular-nums">
                {input.length}/{MAX_INPUT}
              </span>
            </div>
          </form>
        </section>

        {/* Side info */}
        <aside className="space-y-4">
          <section className="surface-card p-5">
            <div className="flex items-center gap-2.5">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#C9F26B]/45 text-[#0C2B22]">
                <Leaf className="h-4 w-4" />
              </span>
              <h2 className="font-display text-sm font-bold text-ink">What EcoBot can help with</h2>
            </div>
            <ul className="mt-4 space-y-2.5 text-xs leading-relaxed text-muted">
              <li className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#0F6B46]" /> How to sort plastic, paper, glass, metal, organic and
                e-waste.
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#0F6B46]" /> Cleaning and preparing recyclables before doorstep
                pickup.
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#0F6B46]" /> Home composting and reducing everyday waste.
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#0F6B46]" /> General questions about how SmartWaste pickup,
                weighing and pricing work.
              </li>
            </ul>
          </section>

          <section className="rounded-2xl border border-emerald-100 bg-emerald-50/60 p-5">
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#0F6B46]" />
              <div className="text-xs leading-relaxed text-[#2c4a3d]">
                <p className="font-semibold">EcoBot keeps it honest</p>
                {dashboardHref ? (
                  <p className="mt-1">
                    It never invents request numbers, fees, balances, statistics or account details. For your live request
                    status, fees and payments, always check your{" "}
                    <Link href={dashboardHref} className="font-semibold text-[#0F6B46] underline underline-offset-2">
                      dashboard
                    </Link>
                    .
                  </p>
                ) : (
                  <p className="mt-1">
                    It never invents request numbers, fees, balances, statistics or account details. For your live request status, fees and
                    payments, always check the{" "}
                    <Link href="/dashboard/requests" className="font-semibold text-[#0F6B46] underline underline-offset-2">
                      My Requests
                    </Link>{" "}
                    and{" "}
                    <Link href="/dashboard/payments" className="font-semibold text-[#0F6B46] underline underline-offset-2">
                      Payments
                    </Link>{" "}
                    pages.
                  </p>
                )}
              </div>
            </div>
          </section>

          <section className="surface-card p-5">
            <h2 className="font-display text-sm font-bold text-ink">Conversation tips</h2>
            <ul className="mt-3 space-y-2 text-xs leading-relaxed text-muted">
              <li>• Mention the material — e.g. PET bottles, cardboard, glass jars, old batteries.</li>
              <li>• Ask one topic at a time for clearer, more useful answers.</li>
              <li>• Only your recent messages are sent so replies stay focused.</li>
            </ul>
            <button
              type="button"
              onClick={resetChat}
              disabled={sending || messages.length <= 1}
              className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F6B46] hover:underline disabled:opacity-50"
            >
              <Trash2 className="h-3.5 w-3.5" /> Clear this conversation
            </button>
          </section>
        </aside>
      </div>
    </div>
  );
}
