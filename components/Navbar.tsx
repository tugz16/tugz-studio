"use client";
import { Menu, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { SectionId, SiteConfig } from "@/types";
import { gsap, prefersReduced } from "@/lib/gsap";
import { Logo } from "./ui/Logo";

export function Navbar({ brand, nav, visible }: { brand: SiteConfig["brand"]; nav: SiteConfig["nav"]; visible: SectionId[] }) {
  const [open, setOpen] = useState(false);
  const [solid, setSolid] = useState(false);
  const [active, setActive] = useState("");
  const toggle = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const links = nav.links.filter((l) => visible.includes(l.target));
  const key = visible.join();

  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    // The section crossing a thin band near the top third of the screen is the active one.
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => { if (e.isIntersecting) setActive((e.target as HTMLElement).dataset.section ?? ""); }),
      { rootMargin: "-35% 0px -64% 0px" },
    );
    document.querySelectorAll("[data-section]").forEach((s) => io.observe(s));
    return () => { window.removeEventListener("scroll", onScroll); io.disconnect(); };
  }, [key]);

  useEffect(() => {
    if (!open) return;
    const wide = matchMedia("(min-width: 768px)");
    const close = () => setOpen(false);
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      toggle.current?.focus();
    };
    const main = document.querySelectorAll("#main, #footer");
    main.forEach((m) => m.setAttribute("inert", ""));
    document.documentElement.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    wide.addEventListener("change", close);
    const tween = !prefersReduced() && panel.current
      ? gsap.from(panel.current.querySelectorAll("li"), { y: 24, opacity: 0, duration: 0.5, stagger: 0.06, delay: 0.08, ease: "power3.out" })
      : null;
    return () => {
      main.forEach((m) => m.removeAttribute("inert"));
      document.documentElement.style.overflow = "";
      window.removeEventListener("keydown", onKey);
      wide.removeEventListener("change", close);
      tween?.revert();
    };
  }, [open]);

  return (
    <header className={`fixed inset-x-0 top-0 z-50 border-b transition-[background-color,border-color] duration-300 ${solid || open ? "border-line bg-deep/90 md:backdrop-blur-md" : "border-transparent"}`}>
      <div className={`container-site flex items-center justify-between transition-[height] duration-300 ${solid ? "h-[68px]" : "h-[84px]"}`} data-hero>
        <a href="#main" aria-label={`${brand.name}, back to start`} onClick={() => setOpen(false)}>
          <Logo src={brand.logo} name={brand.name} height={58} eager />
        </a>
        <nav aria-label="Main" className="hidden items-center gap-9 md:flex">
          {links.map((l) => (
            <a key={l.id} href={`#${l.target}`} className="nav-link" aria-current={active === l.target ? "location" : undefined}>{l.label}</a>
          ))}
          {visible.includes("contact") && <a href="#contact" className="btn !min-h-11 !px-5 !py-2" aria-current={active === "contact" ? "location" : undefined}>{nav.ctaLabel}</a>}
        </nav>
        <button ref={toggle} type="button" className="-mr-3 grid size-12 place-items-center md:hidden" aria-expanded={open} aria-controls="mobile-menu" aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen(!open)}>
          {open ? <X size={26} aria-hidden="true" /> : <Menu size={26} aria-hidden="true" />}
        </button>
      </div>
      <div
        id="mobile-menu" ref={panel} inert={!open}
        className={`absolute inset-x-0 top-full h-[calc(100dvh-100%)] overflow-y-auto bg-deep transition-[opacity,visibility,translate] duration-300 md:hidden ${open ? "visible translate-y-0 opacity-100" : "invisible -translate-y-3 opacity-0"}`}
      >
        <nav aria-label="Mobile" className="container-site diagonals flex min-h-full flex-col justify-between gap-10 py-10">
          <ul className="space-y-2">
            {links.map((l) => (
              <li key={l.id}><a href={`#${l.target}`} onClick={() => setOpen(false)} className="headline block py-3 text-5xl">{l.label}</a></li>
            ))}
          </ul>
          {visible.includes("contact") && <a href="#contact" onClick={() => setOpen(false)} className="btn btn-primary">{nav.ctaLabel}</a>}
        </nav>
      </div>
    </header>
  );
}
