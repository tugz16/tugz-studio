"use client";
import { Check, Copy, Download, Mail, Send } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { SiteConfig } from "@/types";
import { formatInquiry, LIMITS, validateInquiry, type Inquiry, type InquiryErrors } from "@/lib/inquiry";
import { Headline } from "./ui/Headline";
import { Section } from "./ui/Section";

const EMPTY: Inquiry = { name: "", email: "", projectType: "", description: "" };
type Note = { tone: "good" | "bad"; text: string } | null;

/**
 * Validates and prepares an inquiry in the browser. Nothing is sent unless the server has an email service, the
 * visitor presses Send, and the provider accepts the message. Only then does it say "sent".
 */
export function ContactForm({ data, studio, space, canSend }: { data: SiteConfig["contact"]; studio: string; space: number; canSend: boolean }) {
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState<InquiryErrors>({});
  const [draft, setDraft] = useState("");
  const [note, setNote] = useState<Note>(null);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const opened = useRef(0);
  const trap = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const draftRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => { opened.current = Date.now(); }, []);
  useEffect(() => { if (draft) draftRef.current?.focus(); }, [draft]);

  const set = (k: keyof Inquiry) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const next = { ...form, [k]: e.target.value };
    setForm(next);
    if (errors[k]) setErrors({ ...errors, [k]: validateInquiry(next)[k] });
  };
  const showErrors = (found: InquiryErrors) => {
    setErrors(found);
    setNote({ tone: "bad", text: "Check the highlighted fields, then try again." });
    const first = (["name", "email", "projectType", "description"] as const).find((k) => found[k]);
    formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
  };
  const prepare = (e: React.FormEvent) => {
    e.preventDefault();
    const found = validateInquiry(form);
    if (Object.keys(found).length) return showErrors(found);
    setErrors({});
    setSent(false);
    setDraft(formatInquiry(form, studio));
    setNote({ tone: "good", text: canSend ? "Your inquiry is ready. It has not been sent yet." : "Your inquiry draft is ready. It stays on this device until you share it." });
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(draft);
      setNote({ tone: "good", text: "Inquiry copied." });
    } catch {
      setNote({ tone: "bad", text: "Your browser blocked copying. Select the text and copy it, or download the draft." });
    }
  };
  const download = () => {
    const url = URL.createObjectURL(new Blob([draft], { type: "text/plain;charset=utf-8" }));
    Object.assign(document.createElement("a"), { href: url, download: "tugz-studio-inquiry.txt" }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setNote({ tone: "good", text: "Inquiry downloaded as tugz-studio-inquiry.txt." });
  };
  const send = async () => {
    setBusy(true);
    try {
      const r = await fetch("/api/contact", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, website: trap.current?.value ?? "", elapsed: Date.now() - opened.current }),
      });
      const out = (await r.json()) as { sent?: boolean; error?: string; errors?: InquiryErrors };
      if (r.ok && out.sent) {
        setSent(true);
        setNote({ tone: "good", text: `Sent. ${studio} will reply to ${form.email.trim()}.` });
      } else if (out.errors) { setDraft(""); showErrors(out.errors); }
      else setNote({ tone: "bad", text: out.error ?? "Your inquiry was not sent. Try again." });
    } catch {
      setNote({ tone: "bad", text: "Your inquiry was not sent. Check your connection and try again." });
    } finally {
      setBusy(false);
    }
  };
  const fieldProps = (k: keyof Inquiry) => ({
    id: `inquiry-${k}`, name: k, value: form[k], onChange: set(k), required: true, maxLength: LIMITS[k],
    "aria-invalid": errors[k] ? true : undefined, "aria-describedby": errors[k] ? `inquiry-${k}-error` : undefined, className: "field",
  });
  const wrap = (k: keyof Inquiry, label: string, control: React.ReactNode) => (
    <div>
      <label htmlFor={`inquiry-${k}`} className="mb-2 block text-sm font-semibold">{label}</label>
      {control}
      {errors[k] && <p id={`inquiry-${k}-error`} className="mt-2 text-sm text-[#ff8f85]">{errors[k]}</p>}
    </div>
  );

  return (
    <Section id="contact" space={space} className="diagonals border-t border-line" labelledBy="Start a project">
      <div className="grid gap-x-16 gap-y-14 lg:grid-cols-[1fr_1.05fr]">
        <div>
          <p className="label" data-reveal>{data.label}</p>
          <Headline text={data.headline} accent={data.accent} className="text-section mt-6" />
          <p className="body-text mt-8 max-w-[40ch]" data-reveal>{data.description}</p>
          {(data.email || data.phone) && (
            <ul className="mt-8 space-y-2 font-semibold" data-reveal>
              {data.email && <li><a className="underline decoration-accent underline-offset-4" href={`mailto:${data.email}`}>{data.email}</a></li>}
              {data.phone && <li><a className="underline decoration-accent underline-offset-4" href={`tel:${data.phone.replace(/[^\d+]/g, "")}`}>{data.phone}</a></li>}
            </ul>
          )}
        </div>
        <div className="border border-line bg-surface p-6 sm:p-9" data-reveal>
          <form ref={formRef} onSubmit={prepare} noValidate className="space-y-6" aria-label="Project inquiry">
            <div className="grid gap-6 sm:grid-cols-2">
              {wrap("name", "Full name", <input type="text" autoComplete="name" {...fieldProps("name")} />)}
              {wrap("email", "Email address", <input type="email" inputMode="email" autoComplete="email" {...fieldProps("email")} />)}
            </div>
            {wrap("projectType", "Project type",
              <select {...{ ...fieldProps("projectType"), maxLength: undefined }}>
                <option value="" disabled>Choose a project type</option>
                {data.projectTypes.map((t) => <option key={t}>{t}</option>)}
              </select>)}
            {wrap("description", "Project description", <textarea rows={5} placeholder="Your idea, target platform, timeline…" {...fieldProps("description")} />)}
            <div className="absolute -left-[9999px]" aria-hidden="true"><label>Leave this empty<input ref={trap} type="text" name="website" tabIndex={-1} autoComplete="off" /></label></div>
            <button type="submit" className="btn btn-primary w-full">{data.submitLabel}</button>
          </form>
          <p role="status" aria-live="polite" className={note ? `mt-5 border-l-2 pl-4 text-sm leading-relaxed ${note.tone === "good" ? "border-accent" : "border-[#ff6b5e] text-[#ffb1aa]"}` : ""}>{note?.text}</p>
          {draft && (
            <div className="mt-6 border-t border-line pt-6">
              <h3 ref={draftRef} tabIndex={-1} className="font-bold outline-none">Your inquiry draft</h3>
              <pre className="mt-4 max-h-64 overflow-auto border border-line bg-deep p-4 font-sans text-sm leading-relaxed break-words whitespace-pre-wrap text-muted">{draft}</pre>
              <div className="mt-5 flex flex-wrap gap-3">
                {canSend && <button type="button" className="btn btn-primary" disabled={busy || sent} onClick={send}>{sent ? <Check size={17} aria-hidden="true" /> : <Send size={17} aria-hidden="true" />}{sent ? "Sent" : busy ? "Sending…" : "Send inquiry"}</button>}
                <button type="button" className="btn btn-quiet" onClick={copy}><Copy size={17} aria-hidden="true" />Copy draft</button>
                <button type="button" className="btn btn-quiet" onClick={download}><Download size={17} aria-hidden="true" />Download</button>
                {data.email && <a className="btn btn-quiet" href={`mailto:${data.email}?subject=${encodeURIComponent(`Project inquiry: ${form.projectType}`)}&body=${encodeURIComponent(draft)}`}><Mail size={17} aria-hidden="true" />Open in email</a>}
              </div>
            </div>
          )}
        </div>
      </div>
    </Section>
  );
}
