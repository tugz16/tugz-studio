import type { Metadata } from "next";
import { SiteRenderer } from "@/components/SiteRenderer";
import { readSite } from "@/lib/contentStore";
import { introScript } from "@/lib/introScript";
import { contactConfigured } from "@/lib/mail";
import { siteUrl } from "@/lib/siteUrl";

// Publishing refreshes the page at once; this is a safety net for several server instances.
export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const { seo, brand } = await readSite();
  const images = [{ url: "/images/og.jpg", width: 1200, height: 630, alt: `${brand.name} logo` }];
  return {
    title: seo.title,
    description: seo.description,
    applicationName: brand.name,
    alternates: { canonical: "/" },
    openGraph: { type: "website", url: "/", siteName: brand.name, title: seo.title, description: seo.description, images },
    twitter: { card: "summary_large_image", title: seo.title, description: seo.description, images: ["/images/og.jpg"] },
  };
}

export default async function Page() {
  const site = await readSite();
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: site.brand.name,
    url: `${siteUrl}/`,
    logo: `${siteUrl}/branding/tugz-logo-scene.webp`,
    slogan: site.brand.tagline,
    description: site.about.description,
    ...(site.contact.email ? { email: site.contact.email } : {}),
    ...(site.footer.social.some((s) => s.url) ? { sameAs: site.footer.social.map((s) => s.url).filter(Boolean) } : {}),
  };
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: introScript(site.motion.intro, site.motion.intensity) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <SiteRenderer site={site} canSend={contactConfigured()} />
      {process.env.NODE_ENV === "development" && (
        <a href="/admin" className="site-editor-button">SITE EDITOR</a>
      )}
    </>
  );
}
