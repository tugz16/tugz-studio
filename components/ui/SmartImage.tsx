import Image from "next/image";

const OPTIMISED = /^\/(branding|games|images|videos)\//;

/** Bundled artwork goes through the image optimiser. Owner uploads and outside addresses load as they are. */
export function SmartImage({ src, alt, sizes, eager, className = "" }: { src: string; alt: string; sizes: string; eager?: boolean; className?: string }) {
  if (!src) return null;
  const load = eager ? ({ loading: "eager", fetchPriority: "high" } as const) : ({ loading: "lazy" } as const);
  if (OPTIMISED.test(src)) return <Image src={src} alt={alt} fill sizes={sizes} className={className} {...load} />;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt} decoding="async" className={`absolute inset-0 h-full w-full ${className}`} {...load} />;
}
