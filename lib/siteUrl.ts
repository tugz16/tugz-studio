/** Public address of the site. Set NEXT_PUBLIC_SITE_URL in production; Vercel's own address is used if it is missing. */
export const siteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`) ||
  "http://localhost:3100"
).replace(/\/$/, "");
