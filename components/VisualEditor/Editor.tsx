"use client";
import { ArrowDown, ArrowUp, Download, ExternalLink, Eye, EyeOff, GripVertical, LogOut, Monitor, Redo2, RotateCcw, Smartphone, Tablet, Undo2, Upload } from "lucide-react";
import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import { defaultSite } from "@/data/siteConfig";
import { move, reducer, startHistory, type Path } from "@/lib/editorState";
import { hasEmbeddedMedia, parseSite } from "@/lib/schema";
import type { SiteConfig } from "@/types";
import { Logo } from "../ui/Logo";
import { Panel, SECTION_NAMES, SITE_PANELS, type PanelId } from "./panels";

const DRAFT_KEY = "tugz-site-draft";
const DEVICES = { desktop: { width: 1440, label: "Desktop", Icon: Monitor }, tablet: { width: 768, label: "Tablet", Icon: Tablet }, mobile: { width: 375, label: "Mobile", Icon: Smartphone } } as const;
type Message = { tone: "good" | "bad"; text: string } | null;
type Ask = { title: string; text: string; yes: string; run: () => void } | null;

const tool = "grid size-10 shrink-0 place-items-center text-muted transition-colors enabled:hover:text-accent disabled:opacity-30 aria-pressed:bg-surface aria-pressed:text-accent";

export function Editor({ published, signedIn, canPublish }: { published: SiteConfig; signedIn: boolean; canPublish: boolean }) {
  const [history, dispatch] = useReducer(reducer, published, startHistory);
  const site = history.present;
  const [saved, setSaved] = useState(published);
  const [live, setLive] = useState(published);
  const [panel, setPanel] = useState<PanelId>("hero");
  const [device, setDevice] = useState<keyof typeof DEVICES>("desktop");
  const [box, setBox] = useState({ w: 900, h: 700 });
  const [drag, setDrag] = useState<number | null>(null);
  const [over, setOver] = useState<number | null>(null);
  const [message, setMessage] = useState<Message>(null);
  const [ask, setAsk] = useState<Ask>(null);
  const [busy, setBusy] = useState(false);
  const frame = useRef<HTMLIFrameElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const importer = useRef<HTMLInputElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const latest = useRef(site);

  const post = (data: object) => frame.current?.contentWindow?.postMessage(data, location.origin);
  const set = useCallback((path: Path, value: unknown) => dispatch({ type: "set", path, value, at: Date.now() }), []);
  const unsaved = site !== saved;

  // Reopen the last draft kept in this browser.
  useEffect(() => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (!raw) return;
      const draft = JSON.parse(raw) as { savedAt: string; site: unknown };
      const parsed = parseSite(draft.site);
      if (!parsed.ok) return;
      dispatch({ type: "load", site: parsed.data });
      // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage is only readable after hydration
      setSaved(parsed.data);
      setMessage({ tone: "good", text: `Opened your draft from ${new Date(draft.savedAt).toLocaleString()}.` });
    } catch { /* An unreadable draft is ignored. */ }
  }, []);

  useEffect(() => { latest.current = site; post({ type: "tugz:site", site }); }, [site]);

  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== location.origin || e.source !== frame.current?.contentWindow) return;
      if (e.data?.type === "tugz:ready") post({ type: "tugz:site", site: latest.current });
      if (e.data?.type === "tugz:select") setPanel(e.data.id);
    };
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== "z") return;
      e.preventDefault();
      dispatch({ type: e.shiftKey ? "redo" : "undo" });
    };
    window.addEventListener("message", onMessage);
    window.addEventListener("keydown", onKey);
    // The preview may have finished loading before this listener existed.
    post({ type: "tugz:site", site: latest.current });
    const ro = new ResizeObserver(([e]) => setBox({ w: e.contentRect.width, h: e.contentRect.height }));
    if (stage.current) ro.observe(stage.current);
    return () => { window.removeEventListener("message", onMessage); window.removeEventListener("keydown", onKey); ro.disconnect(); };
  }, []);

  useEffect(() => {
    if (!unsaved) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [unsaved]);

  useEffect(() => { if (ask) dialog.current?.showModal(); else dialog.current?.close(); }, [ask]);

  const choose = (id: PanelId) => {
    setPanel(id);
    if (id in SECTION_NAMES) post({ type: "tugz:scroll", id });
  };
  const reorder = (from: number, to: number) => set(["sections"], move(site.sections, from, to));

  const saveDraft = () => {
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify({ savedAt: new Date().toISOString(), site }));
      setSaved(site);
      setMessage({ tone: "good", text: "Draft saved in this browser. Visitors do not see it." });
      return true;
    } catch {
      setMessage({ tone: "bad", text: "The draft is too large for this browser, usually because of embedded images. Export it to keep a copy." });
      return false;
    }
  };
  const publish = async () => {
    const parsed = parseSite(site);
    if (!parsed.ok) return setMessage({ tone: "bad", text: `Fix this first: ${parsed.error}` });
    if (hasEmbeddedMedia(site)) return setMessage({ tone: "bad", text: "Some images exist only in this draft. Upload them again, then publish." });
    setBusy(true);
    saveDraft();
    try {
      const r = await fetch("/api/admin/publish", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(site) });
      const out = await r.json();
      if (r.ok) {
        setLive(site);
        setMessage({ tone: "good", text: "Published. Every visitor now sees this version." });
      } else setMessage({ tone: "bad", text: out.error ?? "Publishing failed. Your draft is safe." });
    } catch {
      setMessage({ tone: "bad", text: "Could not reach the server. Nothing was published, and your draft is safe." });
    }
    setBusy(false);
  };
  const exportFile = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(site, null, 2)], { type: "application/json" }));
    Object.assign(document.createElement("a"), { href: url, download: "tugz-studio-settings.json" }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setMessage({ tone: "good", text: "Settings exported." });
  };
  const importFile = async (f: File) => {
    let raw: unknown;
    try { raw = JSON.parse(await f.text()); } catch { return setMessage({ tone: "bad", text: "That file is not a settings export." }); }
    const parsed = parseSite(raw);
    if (!parsed.ok) return setMessage({ tone: "bad", text: `Nothing was imported. ${parsed.error}` });
    dispatch({ type: "replace", site: parsed.data });
    setMessage({ tone: "good", text: "Settings imported into the editor. Save or publish to keep them." });
  };
  const signOut = async () => {
    await fetch("/api/admin/logout", { method: "POST" }).catch(() => {});
    location.reload();
  };

  const { width } = DEVICES[device];
  const scale = Math.min(1, box.w / width);
  const status = unsaved ? "Unsaved changes" : site === live ? "Matches the live site" : "Draft saved, not published";
  const row = (id: PanelId) => `flex w-full items-center text-left text-sm transition-colors ${panel === id ? "bg-surface text-text" : "text-muted hover:text-text"}`;

  return (
    <div className="flex min-h-dvh flex-col bg-deep lg:h-dvh lg:overflow-hidden">
      <header className="flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-line px-4 py-2">
        <Logo src="/branding/tugz-logo.webp" name="TUGZ Studio" height={42} eager />
        <div className="mr-auto"><h1 className="text-sm font-bold">Site Editor</h1><p className="text-xs text-muted" data-testid="status">{status}</p></div>
        <div className="flex" role="group" aria-label="Preview size">
          {Object.entries(DEVICES).map(([k, { label, Icon }]) => <button key={k} type="button" className={tool} aria-label={`${label} preview`} title={label} aria-pressed={device === k} onClick={() => setDevice(k as keyof typeof DEVICES)}><Icon size={18} /></button>)}
        </div>
        <div className="flex" role="group" aria-label="History">
          <button type="button" className={tool} aria-label="Undo" title="Undo" disabled={!history.past.length} onClick={() => dispatch({ type: "undo" })}><Undo2 size={18} /></button>
          <button type="button" className={tool} aria-label="Redo" title="Redo" disabled={!history.future.length} onClick={() => dispatch({ type: "redo" })}><Redo2 size={18} /></button>
        </div>
        <div className="flex" role="group" aria-label="Settings file">
          <button type="button" className={tool} aria-label="Import settings" title="Import settings" onClick={() => importer.current?.click()}><Upload size={18} /></button>
          <button type="button" className={tool} aria-label="Export settings" title="Export settings" onClick={exportFile}><Download size={18} /></button>
          <button type="button" className={tool} aria-label="Reset defaults" title="Reset defaults" onClick={() => setAsk({ title: "Reset to the original content?", text: "Every setting in the editor returns to its default. The live site does not change until you publish, and you can undo this.", yes: "Reset", run: () => { dispatch({ type: "replace", site: defaultSite }); setMessage({ tone: "good", text: "Editor reset to defaults." }); } })}><RotateCcw size={18} /></button>
        </div>
        <div className="flex gap-2">
          <button type="button" className="btn btn-quiet !min-h-10 !px-4 !py-1.5" onClick={saveDraft}>Save draft</button>
          <button type="button" className="btn btn-primary !min-h-10 !px-4 !py-1.5" disabled={!canPublish || busy} title={canPublish ? undefined : "Publishing is not set up"} onClick={() => setAsk({ title: "Publish these changes?", text: "The live website updates for every visitor.", yes: "Publish", run: publish })}>{busy ? "Publishing…" : "Publish"}</button>
        </div>
        <a href="/" target="_blank" rel="noreferrer" className={tool} aria-label="Open the live site" title="Open the live site"><ExternalLink size={18} /></a>
        {signedIn && <button type="button" className={tool} aria-label="Sign out" title="Sign out" onClick={signOut}><LogOut size={18} /></button>}
        <input ref={importer} type="file" accept="application/json,.json" hidden data-testid="import" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) importFile(f); }} />
      </header>
      {!canPublish && <p className="border-b border-line bg-surface px-4 py-2 text-sm"><strong className="text-accent">Demo mode.</strong> Drafts stay in this browser. Publishing to visitors needs the admin password and a content store, described in the README.</p>}
      <p role="status" className={message ? `border-b border-line px-4 py-2 text-sm ${message.tone === "bad" ? "bg-[#3a1414] text-[#ffb1aa]" : "bg-bg"}` : "sr-only"}>{message?.text}</p>

      <div className="grid min-h-0 flex-1 lg:grid-cols-[250px_minmax(0,1fr)_340px]">
        <nav aria-label="Editor panels" className="overflow-y-auto border-line py-4 lg:border-r">
          <h2 className="px-4 pb-2 text-sm font-bold">Sections</h2>
          <p className="px-4 pb-3 text-xs text-muted">Drag to reorder.</p>
          <ul>
            {site.sections.map((s, i) => (
              <li key={s.id} draggable data-section-row={s.id}
                onDragStart={(e) => { setDrag(i); e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", s.id); }}
                onDragOver={(e) => { if (drag === null) return; e.preventDefault(); setOver(i); }}
                onDrop={(e) => { e.preventDefault(); if (drag !== null) reorder(drag, i); }}
                onDragEnd={() => { setDrag(null); setOver(null); }}
                className={`group border-y ${over === i && drag !== null && drag !== i ? (drag > i ? "border-t-accent border-b-transparent" : "border-t-transparent border-b-accent") : "border-transparent"} ${drag === i ? "opacity-40" : ""}`}>
                <div className={row(s.id)}>
                  <GripVertical size={15} aria-hidden="true" className="ml-2 shrink-0 cursor-grab" />
                  <button type="button" aria-current={panel === s.id || undefined} className={`min-w-0 flex-1 truncate py-2.5 pl-2 text-left ${s.visible ? "" : "opacity-50"}`} onClick={() => choose(s.id)}>{SECTION_NAMES[s.id]}</button>
                  <span className="flex opacity-0 group-focus-within:opacity-100 group-hover:opacity-100 max-lg:opacity-100">
                    <button type="button" className="p-1.5 enabled:hover:text-accent disabled:opacity-30" disabled={i === 0} aria-label={`Move ${SECTION_NAMES[s.id]} up`} onClick={() => reorder(i, i - 1)}><ArrowUp size={14} /></button>
                    <button type="button" className="p-1.5 enabled:hover:text-accent disabled:opacity-30" disabled={i === site.sections.length - 1} aria-label={`Move ${SECTION_NAMES[s.id]} down`} onClick={() => reorder(i, i + 1)}><ArrowDown size={14} /></button>
                  </span>
                  <button type="button" className="p-2.5 hover:text-accent" aria-pressed={s.visible} aria-label={`Show ${SECTION_NAMES[s.id]}`} onClick={() => set(["sections", i, "visible"], !s.visible)}>{s.visible ? <Eye size={15} /> : <EyeOff size={15} />}</button>
                </div>
              </li>
            ))}
          </ul>
          <h2 className="px-4 pt-7 pb-2 text-sm font-bold">Whole site</h2>
          <ul>{Object.entries(SITE_PANELS).map(([id, name]) => <li key={id}><button type="button" aria-current={panel === id || undefined} className={`${row(id as PanelId)} px-4 py-2.5`} onClick={() => choose(id as PanelId)}>{name}</button></li>)}</ul>
        </nav>

        <div className="min-h-[70vh] overflow-hidden bg-[#020408] p-4 lg:min-h-0">
          <div ref={stage} className="h-full min-h-[65vh] overflow-hidden lg:min-h-0">
            <div className="mx-auto overflow-hidden border border-line" style={{ width: width * scale, height: box.h }}>
              <iframe ref={frame} src="/admin/preview" title="Live preview" style={{ width, height: (box.h - 2) / scale, transform: `scale(${scale})`, transformOrigin: "0 0", border: 0 }} />
            </div>
          </div>
        </div>

        <section aria-label="Settings" className="overflow-y-auto border-line bg-bg lg:border-l">
          <h2 className="border-b border-line px-5 py-4 text-lg font-extrabold tracking-tight">{panel in SECTION_NAMES ? SECTION_NAMES[panel as keyof typeof SECTION_NAMES] : SITE_PANELS[panel as keyof typeof SITE_PANELS]}</h2>
          <Panel key={panel} id={panel} site={site} set={set} canUpload={canPublish} />
        </section>
      </div>

      <dialog ref={dialog} onClose={() => setAsk(null)} aria-labelledby="ask-title" className="m-auto w-[min(26rem,calc(100%-2rem))] border border-line bg-surface p-7 text-text backdrop:bg-black/70">
        <h2 id="ask-title" className="text-xl font-extrabold tracking-tight">{ask?.title}</h2>
        <p className="mt-3 leading-relaxed text-muted">{ask?.text}</p>
        <div className="mt-6 flex justify-end gap-3">
          <button type="button" className="btn btn-quiet !min-h-11 !px-5 !py-2" onClick={() => setAsk(null)}>Cancel</button>
          <button type="button" className="btn btn-primary !min-h-11 !px-5 !py-2" onClick={() => { ask?.run(); setAsk(null); }}>{ask?.yes}</button>
        </div>
      </dialog>
    </div>
  );
}
