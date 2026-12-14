"use client";
import { ArrowDown, ArrowUp, ChevronRight, Plus, Trash2, Upload } from "lucide-react";
import { useId, useRef, useState, type ReactNode } from "react";
import { move } from "@/lib/editorState";

const input = "w-full border border-line bg-deep px-3 py-2.5 text-sm text-text rounded-[2px] transition-colors hover:border-muted focus-visible:outline-offset-0";
const iconBtn = "grid size-9 shrink-0 place-items-center text-muted transition-colors enabled:hover:text-accent disabled:opacity-30";

export function Group({ title, children }: { title: string; children: ReactNode }) {
  return <fieldset className="space-y-4 border-b border-line px-5 py-6"><legend className="float-left mb-4 w-full text-sm font-bold">{title}</legend><div className="clear-both space-y-4">{children}</div></fieldset>;
}
function Labelled({ label, hint, id, children }: { label: string; hint?: string; id: string; children: ReactNode }) {
  return <div><label htmlFor={id} className="mb-1.5 block text-[.8125rem] text-muted">{label}</label>{children}{hint && <p className="mt-1.5 text-xs leading-relaxed text-muted">{hint}</p>}</div>;
}
export function Text({ label, value, onChange, area, hint, max }: { label: string; value: string; onChange: (v: string) => void; area?: boolean; hint?: string; max?: number }) {
  const id = useId();
  return (
    <Labelled label={label} hint={hint} id={id}>
      {area
        ? <textarea id={id} rows={Math.min(6, Math.max(2, value.split("\n").length + Math.floor(value.length / 42)))} className={input} value={value} maxLength={max} onChange={(e) => onChange(e.target.value)} />
        : <input id={id} className={input} value={value} maxLength={max} onChange={(e) => onChange(e.target.value)} />}
    </Labelled>
  );
}
export function Choice({ label, value, options, onChange }: { label: string; value: string; options: { value: string; label: string }[]; onChange: (v: string) => void }) {
  const id = useId();
  return <Labelled label={label} id={id}><select id={id} className={input} value={value} onChange={(e) => onChange(e.target.value)}>{options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select></Labelled>;
}
export function Range({ label, value, min, max, step, onChange, show = (v) => `${Math.round(v * 100)}%` }: { label: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void; show?: (v: number) => string }) {
  const id = useId();
  return (
    <div>
      <div className="mb-1.5 flex justify-between text-[.8125rem]"><label htmlFor={id} className="text-muted">{label}</label><output htmlFor={id}>{show(value)}</output></div>
      <input id={id} type="range" className="h-6 w-full accent-accent" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </div>
  );
}
export function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  const id = useId();
  return <div className="flex items-center justify-between gap-4"><label htmlFor={id} className="text-sm">{label}</label><input id={id} type="checkbox" className="size-5 accent-accent" checked={value} onChange={(e) => onChange(e.target.checked)} /></div>;
}
export function Color({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const id = useId();
  const [typed, setTyped] = useState<string | null>(null);
  // A half-typed code stays in the box and is applied once it is a complete colour.
  const type = (v: string) => {
    const ok = /^#[0-9a-f]{6}$/i.test(v);
    setTyped(ok ? null : v);
    if (ok) onChange(v);
  };
  return (
    <div className="flex items-center gap-3">
      <label htmlFor={id} className="flex-1 text-sm">{label}</label>
      <input aria-label={`${label} code`} className={`${input} !w-24 !px-2 font-mono`} value={typed ?? value} maxLength={7} spellCheck={false} onChange={(e) => type(e.target.value)} onBlur={() => setTyped(null)} aria-invalid={typed !== null || undefined} />
      <input id={id} type="color" className="h-10 w-11 border border-line bg-deep p-1" value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

function Row({ title, actions, children }: { title: string; actions: ReactNode; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border border-line bg-bg">
      <div className="flex items-center">
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex min-w-0 flex-1 items-center gap-2 py-2.5 pl-2 text-left text-sm">
          <ChevronRight size={15} aria-hidden="true" className={`shrink-0 text-muted transition-transform ${open ? "rotate-90" : ""}`} /><span className="truncate">{title}</span>
        </button>
        {actions}
      </div>
      {open && <div className="space-y-4 border-t border-line p-3">{children}</div>}
    </div>
  );
}

/** Any list the owner can add to, remove from and reorder. */
export function List<T>({ items, onChange, create, label, render, noun, max, min = 0 }: { items: T[]; onChange: (v: T[]) => void; create: () => T; label: (t: T, i: number) => string; render: (t: T, set: (v: T) => void, i: number) => ReactNode; noun: string; max: number; min?: number }) {
  return (
    <div className="space-y-3">
      {items.map((item, i) => (
        <Row key={i} title={label(item, i) || `Untitled ${noun}`} actions={<>
          <button type="button" className={iconBtn} aria-label={`Move ${noun} ${i + 1} up`} disabled={i === 0} onClick={() => onChange(move(items, i, i - 1))}><ArrowUp size={15} /></button>
          <button type="button" className={iconBtn} aria-label={`Move ${noun} ${i + 1} down`} disabled={i === items.length - 1} onClick={() => onChange(move(items, i, i + 1))}><ArrowDown size={15} /></button>
          <button type="button" className={iconBtn} aria-label={`Remove ${noun} ${i + 1}`} disabled={items.length <= min} onClick={() => onChange(items.filter((_, j) => j !== i))}><Trash2 size={15} /></button>
        </>}>{render(item, (v) => onChange(items.map((x, j) => (j === i ? v : x))), i)}</Row>
      ))}
      {items.length < max && <button type="button" onClick={() => onChange([...items, create()])} className="flex w-full items-center justify-center gap-2 border border-dashed border-muted/50 py-2.5 text-sm text-muted transition-colors hover:border-accent hover:text-text"><Plus size={15} />Add {noun}</button>}
    </div>
  );
}
export function StringList({ items, onChange, noun, max, min }: { items: string[]; onChange: (v: string[]) => void; noun: string; max: number; min?: number }) {
  return <List items={items} onChange={onChange} noun={noun} max={max} min={min} create={() => `New ${noun}`} label={(t) => t} render={(t, set) => <Text label="Text" value={t} max={40} onChange={set} />} />;
}

async function shrink(file: File): Promise<string> {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, 1280 / bmp.width);
  const c = Object.assign(document.createElement("canvas"), { width: Math.round(bmp.width * k), height: Math.round(bmp.height * k) });
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  return c.toDataURL("image/webp", 0.8);
}

export function Media({ label, value, onChange, kind = "image", canUpload, optional }: { label: string; value: string; onChange: (v: string) => void; kind?: "image" | "video"; canUpload: boolean; optional?: boolean }) {
  const file = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const embedded = value.startsWith("data:");
  const pick = async (f: File) => {
    setBusy(true);
    setMsg("");
    try {
      if (canUpload) {
        const r = await fetch("/api/admin/upload", { method: "POST", body: f });
        const out = await r.json().catch(() => ({ error: "That file is too large for this host." }));
        if (!r.ok) setMsg(out.error);
        else onChange(out.url);
      } else if (kind === "image") {
        onChange(await shrink(f));
        setMsg("Kept in this draft only. Upload it again once publishing is set up.");
      } else setMsg("Video uploads need publishing to be set up. You can paste an https:// video address instead.");
    } catch {
      setMsg("That file could not be read. Try a JPG, PNG, WebP or MP4.");
    }
    setBusy(false);
  };
  return (
    <div className="space-y-2">
      {value && kind === "image" && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={value} alt="" className="h-28 w-full border border-line bg-deep object-contain" />
      )}
      <Text label={label} value={embedded ? "(image kept in this draft)" : value} onChange={(v) => !embedded && onChange(v.trim())} />
      <div className="flex gap-2">
        <button type="button" disabled={busy} onClick={() => file.current?.click()} className="flex flex-1 items-center justify-center gap-2 border border-line py-2 text-sm transition-colors enabled:hover:border-accent"><Upload size={15} />{busy ? "Uploading…" : `Replace ${kind}`}</button>
        {optional && value && <button type="button" onClick={() => onChange("")} className="border border-line px-3 text-sm hover:border-accent">Remove</button>}
      </div>
      <input ref={file} type="file" hidden accept={kind === "image" ? "image/png,image/jpeg,image/webp,image/avif" : "video/mp4,video/webm"} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) pick(f); }} />
      {msg && <p role="status" className="text-xs leading-relaxed text-accent">{msg}</p>}
    </div>
  );
}
