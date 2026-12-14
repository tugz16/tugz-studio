import { ArrowUp, ArrowUpRight } from "lucide-react";
import type { SectionId, SiteConfig } from "@/types";
import { Logo } from "./ui/Logo";

/** Links with no address are left out rather than shown broken. */
export function Footer({ site, visible }: { site: SiteConfig; visible: SectionId[] }) {
  const { brand, nav, contact, footer } = site;
  const social = footer.social.filter((s) => s.url && s.platform);
  const links = nav.links.filter((l) => visible.includes(l.target));
  const link = "text-muted transition-colors hover:text-text";
  return (
    <footer id="footer" className="border-t border-line bg-deep">
      <div className="container-site py-14 md:py-20">
        <div className="flex flex-col justify-between gap-12 md:flex-row">
          <div>
            <Logo src={brand.logo} name={brand.name} height={118} />
            <p className="headline mt-7 text-2xl">{brand.tagline}</p>
            <p className="mt-2 text-sm text-muted">{brand.secondaryTagline}</p>
          </div>
          <div className="flex flex-wrap gap-x-20 gap-y-10">
            <nav aria-label="Footer">
              <ul className="space-y-4">
                {links.map((l) => <li key={l.id}><a className={link} href={`#${l.target}`}>{l.label}</a></li>)}
                {visible.includes("contact") && <li><a className={link} href="#contact">{nav.ctaLabel}</a></li>}
              </ul>
            </nav>
            {(social.length > 0 || contact.email) && (
              <ul className="space-y-4" aria-label="Contact and social">
                {contact.email && <li><a className={link} href={`mailto:${contact.email}`}>{contact.email}</a></li>}
                {social.map((s) => <li key={s.id}><a className={`${link} inline-flex items-center gap-1.5`} href={s.url} target="_blank" rel="noopener noreferrer">{s.platform}<ArrowUpRight size={15} aria-hidden="true" /><span className="sr-only">(opens in a new tab)</span></a></li>)}
              </ul>
            )}
          </div>
        </div>
        <div className="mt-14 flex flex-wrap items-center justify-between gap-5 border-t border-line pt-7 text-sm text-muted">
          <p>{footer.copyright}</p>
          <div className="flex items-center gap-7">
            {footer.privacyUrl && <a className={link} href={footer.privacyUrl}>Privacy policy</a>}
            <a href="#main" className={`${link} inline-flex min-h-11 items-center gap-2 font-semibold`}>Back to Top<ArrowUp size={16} aria-hidden="true" /></a>
          </div>
        </div>
      </div>
    </footer>
  );
}
