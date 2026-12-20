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

export function MarkdownLite({ content }: { content: string }) {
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
