/** Splits a headline into masked lines and colours the accent phrase. */
export function Headline({ text, accent, as: Tag = "h2", className = "", hero = false }: { text: string; accent: string; as?: "h1" | "h2"; className?: string; hero?: boolean }) {
  const at = accent ? text.lastIndexOf(accent) : -1;
  const lines = text.split("\n");
  return (
    <Tag className={`headline ${className}`} {...(hero ? { "data-hero-lines": "" } : { "data-lines": "" })}>
      {lines.map((line, i) => {
        const start = lines.slice(0, i).join("\n").length + (i ? 1 : 0);
        const from = Math.max(0, at - start), to = at < 0 ? -1 : at + accent.length - start;
        const hit = at >= 0 && to > 0 && from < line.length;
        return (
          <span className="line-mask" key={`${i}-${line}`}>
            <span className="line">
              {hit ? (<>{line.slice(0, from)}<span className="text-accent">{line.slice(from, to)}</span>{line.slice(to)}</>) : line}
            </span>{" "}
          </span>
        );
      })}
    </Tag>
  );
}
