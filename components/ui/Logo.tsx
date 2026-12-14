import Image from "next/image";

/** The original logo, always at its own proportions. */
export function Logo({ src, name, height, eager, className = "" }: { src: string; name: string; height: number; eager?: boolean; className?: string }) {
  const own = src === "/branding/tugz-logo.webp";
  const style = { height, width: "auto" };
  const loading = eager ? "eager" : "lazy";
  return own ? (
    <Image src={src} alt={name} width={Math.round((height * 740) / 486)} height={height} style={style} loading={loading} className={className} />
  ) : (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={name} style={style} loading={loading} className={className} />
  );
}
