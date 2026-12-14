"use client";
import { useEffect, useState } from "react";
import type { SiteConfig } from "@/types";
import { SiteRenderer } from "../SiteRenderer";

/** The page inside the editor's preview. It listens only to the editor that opened it, on the same origin. */
export function PreviewFrame({ initial, canSend }: { initial: SiteConfig; canSend: boolean }) {
  const [site, setSite] = useState(initial);

  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== location.origin || e.source !== window.parent) return;
      if (e.data?.type === "tugz:site") setSite(e.data.site);
      if (e.data?.type === "tugz:scroll") document.getElementById(e.data.id)?.scrollIntoView({ block: "start" });
    };
    const onClick = (e: MouseEvent) => {
      const t = e.target as Element;
      const id = t.closest<HTMLElement>("[data-section]")?.dataset.section ?? (t.closest("header") ? "nav" : t.closest("footer") ? "footer" : "");
      if (id) window.parent.postMessage({ type: "tugz:select", id }, location.origin);
      const a = t.closest("a");
      if (a && !a.getAttribute("href")?.startsWith("#")) e.preventDefault();
    };
    window.addEventListener("message", onMessage);
    document.addEventListener("click", onClick, true);
    if (window.parent !== window) window.parent.postMessage({ type: "tugz:ready" }, location.origin);
    return () => {
      window.removeEventListener("message", onMessage);
      document.removeEventListener("click", onClick, true);
    };
  }, []);

  return <SiteRenderer site={site} canSend={canSend} preview />;
}
