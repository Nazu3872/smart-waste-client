"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUp, ArrowUpRight, Bot, RotateCcw, Sparkles, X } from "lucide-react";
import { MarkdownLite } from "./MarkdownLite";
import { Spinner } from "@/components/ui/Skeleton";
import { api, getErrorMessage } from "@/lib/api";
import { cn } from "@/lib/utils";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  at: string;
}

const WELCOME =
  "Hi! I'm **EcoBot**, your SmartWaste recycling assistant. Ask me anything about sorting waste, preparing recyclables for pickup, composting, or how SmartWaste works. I share general guidance only — I can't see your account or lookup specific requests.";

const SUGGESTIONS = [
  "How do I prepare plastic bottles for pickup?",
  "Which category does e-waste go in?",
  "How should I separate organic kitchen waste?",
  "How is my final fee calculated?",
];

const STORAGE_KEY = "smartwaste.ecobot.chat.v1";
const MAX_HISTORY = 12;
const MAX_INPUT = 2000;

function nowLabel(): string {
  return new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

function welcomeMessage(): ChatMessage {
  return { role: "assistant", content: WELCOME, at: nowLabel() };
}

function isChatMessage(value: unknown): value is ChatMessage {
  if (!value || typeof value !== "object") return false;
  const m = value as Record<string, unknown>;
  return (
    (m.role === "user" || m.role === "assistant") &&
    typeof m.content === "string" &&
    m.content.trim().length > 0 &&
    typeof m.at === "string"
  );
}

/**
 * Site-wide Messenger-style EcoBot chat popup.
 * A round floating button at the bottom-right opens the chat panel in place,
 * so visitors can ask EcoBot without leaving the page or signing in.
 */
export function ChatWidget() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([{ role: "assistant", content: WELCOME, at: "" }]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const launcherRef = useRef<HTMLButtonElement | null>(null);

  // Restore this tab's conversation, and auto-open when arriving from /live-chat (/?chat=open)
  useEffect(() => {
    let restored = false;
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as unknown;
        if (Array.isArray(parsed)) {
          const valid = parsed.filter(isChatMessage).slice(-20);
          if (valid.length > 0) {
            // eslint-disable-next-line react-hooks/set-state-in-effect -- restoring browser-only chat history after hydration
            setMessages(valid);
            restored = true;
          }
        }
      }
    } catch {
      // ignore storage errors (private mode, corrupt data)
    }
    if (!restored) setMessages([welcomeMessage()]);
    setHydrated(true);

    const params = new URLSearchParams(window.location.search);
    if (params.get("chat") === "open") {
      setOpen(true);
      params.delete("chat");
      const qs = params.toString();
      window.history.replaceState(
        {},
        "",
        `${window.location.pathname}${qs ? `?${qs}` : ""}${window.location.hash}`
      );
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-20)));
    } catch {
      // ignore storage errors
    }
  }, [messages, hydrated]);

  useEffect(() => {
    if (!open) return;
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, sending, open]);

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => inputRef.current?.focus(), 180);
    return () => window.clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const send = useCallback(
    async (text: string) => {
      const content = text.trim();
      if (!content || sending) return;
      if (content.length > MAX_INPUT) {
        setError(`Please keep your message under ${MAX_INPUT} characters.`);
        return;
      }

      const outgoing: ChatMessage[] = [...messages, { role: "user", content, at: nowLabel() }];
      setMessages(outgoing);
      setInput("");
      setError(null);
      setSending(true);

      // Send only the recent conversation window (server limit: 20 messages, last must be from user)
      const history = outgoing.slice(-MAX_HISTORY).map((m) => ({
        role: m.role,
        content: m.content.slice(0, 4000),
      }));

      try {
        const res = await api<{ reply: string }>("/api/ai/chat", {
          method: "POST",
          body: { messages: history },
          auth: false,
        });
        const reply = (res.reply || "").trim();
        if (!reply) throw new Error("EcoBot returned an empty reply. Please try again.");
        setMessages((prev) => [...prev, { role: "assistant", content: reply, at: nowLabel() }]);
      } catch (err) {
        setError(getErrorMessage(err));
      } finally {
        setSending(false);
      }
    },
    [messages, sending]
  );

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void send(input);
  };

  const resetChat = () => {
    if (sending) return;
    setMessages([welcomeMessage()]);
    setError(null);
    setInput("");
    try {
      sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
    requestAnimationFrame(() => inputRef.current?.focus());
  };

  const close = () => {
    setOpen(false);
    requestAnimationFrame(() => launcherRef.current?.focus());
  };

  // The full-page customer assistant already shows the chat, so skip the floating widget there
  if (pathname === "/dashboard/assistant") return null;

  const showSuggestions = messages.length <= 1 && !sending;

  return (
    <>
      <AnimatePresence>
        {open ? (
          <motion.section
            key="ecobot-chat-panel"
            role="dialog"
            aria-label="EcoBot chat"
            aria-modal="false"
            initial={{ opacity: 0, scale: 0.92, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 12 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="fixed bottom-24 right-4 z-[60] flex h-[min(600px,calc(100dvh-8rem))] w-[min(400px,calc(100vw-2rem))] origin-bottom-right flex-col overflow-hidden rounded-3xl border border-line bg-white shadow-2xl shadow-forest/25 sm:right-5"
          >
            {/* Header */}
            <div className="flex items-center gap-3 border-b border-line bg-white px-4 py-3">
              <span className="relative grid h-11 w-11 shrink-0 place-items-center rounded-full bg-forest text-[#C9F26B]">
                <Bot className="h-5 w-5" />
                <span
                  className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white bg-emerald-500"
                  aria-hidden="true"
                />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-display text-sm font-bold leading-tight text-ink">EcoBot</p>
                <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-muted">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
                  AI recycling assistant · Online
                </p>
              </div>
              <button
                type="button"
                onClick={resetChat}
                disabled={sending || messages.length <= 1}
                aria-label="Start a new conversation"
                title="Start again"
                className="grid h-9 w-9 place-items-center rounded-full text-muted transition hover:bg-cream hover:text-ink disabled:opacity-40"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={close}
                aria-label="Close chat"
                title="Close"
                className="grid h-9 w-9 place-items-center rounded-full text-muted transition hover:bg-cream hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Messages */}
            <div
              ref={scrollRef}
              className="hide-scrollbar flex-1 space-y-3 overflow-y-auto bg-cream/50 px-4 py-4"
              aria-live="polite"
            >
              {messages.map((m, idx) => {
                const isUser = m.role === "user";
                return (
                  <div key={idx} className={cn("flex items-end gap-2", isUser && "flex-row-reverse")}>
                    {!isUser ? (
                      <span
                        className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-forest text-[#C9F26B]"
                        aria-hidden="true"
                      >
                        <Bot className="h-3.5 w-3.5" />
                      </span>
                    ) : null}
                    <div className={cn("flex max-w-[82%] flex-col", isUser ? "items-end" : "items-start")}>
                      <div
                        className={cn(
                          "rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed shadow-sm",
                          isUser
                            ? "rounded-br-md bg-[#0F6B46] text-white"
                            : "rounded-bl-md border border-line bg-white text-[#2c3a34]"
                        )}
                      >
                        {isUser ? (
                          <p className="whitespace-pre-line">{m.content}</p>
                        ) : (
                          <div className="[&_li]:text-[13px] [&_ol]:text-[13px] [&_p]:text-[13px] [&_ul]:text-[13px]">
                            <MarkdownLite content={m.content} />
                          </div>
                        )}
                      </div>
                      {m.at ? <span className="mt-1 px-1 text-[10px] text-muted">{m.at}</span> : null}
                    </div>
                  </div>
                );
              })}

              {showSuggestions ? (
                <div className="space-y-2 pt-1">
                  <p className="flex items-center gap-1.5 px-1 text-[11px] font-semibold uppercase tracking-wider text-muted">
                    <Sparkles className="h-3.5 w-3.5 text-[#0F6B46]" /> Try asking
                  </p>
                  {SUGGESTIONS.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => void send(s)}
                      disabled={sending}
                      className="flex w-full items-center justify-between gap-3 rounded-2xl border border-line bg-white px-3.5 py-2.5 text-left text-[13px] font-medium text-[#2c3a34] transition hover:border-[#0F6B46]/40 hover:bg-emerald-50/60 hover:text-[#0F6B46] disabled:opacity-50"
                    >
                      {s}
                      <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-muted" aria-hidden="true" />
                    </button>
                  ))}
                </div>
              ) : null}

              {sending ? (
                <div className="flex items-end gap-2">
                  <span
                    className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-forest text-[#C9F26B]"
                    aria-hidden="true"
                  >
                    <Bot className="h-3.5 w-3.5" />
                  </span>
                  <div className="flex items-center gap-1.5 rounded-2xl rounded-bl-md border border-line bg-white px-3.5 py-3 shadow-sm">
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#0F6B46] [animation-delay:-0.3s]" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#0F6B46] [animation-delay:-0.15s]" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#0F6B46]" />
                    <span className="ml-1 text-[11px] text-muted">EcoBot is thinking…</span>
                  </div>
                </div>
              ) : null}

              {error ? (
                <div
                  role="alert"
                  className="rounded-2xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs leading-relaxed text-red-700"
                >
                  {error}
                </div>
              ) : null}
            </div>

            {/* Composer */}
            <form onSubmit={onSubmit} className="border-t border-line bg-white px-3 py-3">
              <div className="flex items-center gap-2 rounded-full border-2 border-[#C9F26B] bg-white py-1.5 pl-4 pr-1.5 transition focus-within:border-[#0F6B46]">
                <label className="min-w-0 flex-1">
                  <span className="sr-only">Type a message</span>
                  <input
                    ref={inputRef}
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    maxLength={MAX_INPUT}
                    placeholder="Type a message"
                    autoComplete="off"
                    disabled={sending}
                    className="w-full bg-transparent py-1.5 text-sm text-ink outline-none placeholder:text-muted disabled:opacity-60"
                  />
                </label>
                <button
                  type="submit"
                  disabled={sending || !input.trim()}
                  aria-label="Send message"
                  className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#0F6B46] text-white transition hover:bg-forest-800 disabled:opacity-40"
                >
                  {sending ? <Spinner className="h-4 w-4" /> : <ArrowUp className="h-5 w-5" />}
                </button>
              </div>
              <p className="mt-2 px-2 text-center text-[10px] leading-relaxed text-muted">
                General guidance only — check your dashboard for live request, fee and payment details.
              </p>
            </form>
          </motion.section>
        ) : null}
      </AnimatePresence>

      {/* Floating launcher */}
      <div className="fixed bottom-5 right-5 z-[60] h-16 w-16">
        {!open ? (
          <>
            <span className="ecobot-pulse-ring pointer-events-none absolute inset-0 rounded-full" aria-hidden="true" />
            <span className="ecobot-pulse-ring-delay pointer-events-none absolute inset-0 rounded-full" aria-hidden="true" />
          </>
        ) : null}
        <button
          ref={launcherRef}
          type="button"
          onClick={() => (open ? close() : setOpen(true))}
          aria-label={open ? "Close EcoBot chat" : "Open EcoBot chat"}
          aria-expanded={open}
          aria-haspopup="dialog"
          title={open ? "Close chat" : "Chat with EcoBot"}
          className={cn(
            "relative flex h-16 w-16 items-center justify-center rounded-full bg-white transition duration-200 hover:brightness-95",
            open
              ? "border-[3px] border-[#0F6B46] shadow-lg shadow-forest/20"
              : "ecobot-pulse-button border-[3px] border-[#C9F26B]"
          )}
        >
          {open ? (
            <X className="h-6 w-6 text-[#0F6B46]" />
          ) : (
            <span className="relative grid h-14 w-14 place-items-center rounded-full bg-forest text-[#C9F26B]">
              <Bot className="h-7 w-7" />
              <span
                className="absolute bottom-0.5 right-0.5 h-3 w-3 rounded-full border-2 border-forest bg-emerald-400"
                aria-hidden="true"
              />
            </span>
          )}
        </button>
      </div>
    </>
  );
}
