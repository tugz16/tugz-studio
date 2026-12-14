import { NextResponse } from "next/server";
import { formatInquiry, validateInquiry, type Inquiry } from "@/lib/inquiry";
import { contactConfigured } from "@/lib/mail";
import { allow, clientKey } from "@/lib/rateLimit";

const fail = (status: number, error: string, extra = {}) => NextResponse.json({ sent: false, error, ...extra }, { status });

export async function POST(req: Request) {
  if (!contactConfigured()) return fail(503, "Online sending is not set up yet. Copy or download your inquiry instead.");
  if (!allow(`contact:${clientKey(req)}`, 5, 10 * 60_000)) return fail(429, "Too many inquiries from this connection. Try again in a few minutes.");

  const raw = await req.text();
  if (raw.length > 20_000) return fail(413, "That inquiry is too long.");
  let body: Record<string, unknown>;
  try {
    body = JSON.parse(raw);
    if (!body || typeof body !== "object") throw 0;
  } catch {
    return fail(400, "The inquiry could not be read.");
  }
  const str = (k: string) => (typeof body[k] === "string" ? (body[k] as string) : "");
  // Honeypot and minimum fill time. Bots get a plain refusal, so nothing ever claims a false success.
  if (str("website") || !(Number(body.elapsed) >= 2500)) return fail(400, "The inquiry was blocked as possible spam. Wait a moment and try again.");

  const inquiry: Inquiry = { name: str("name"), email: str("email").trim(), projectType: str("projectType"), description: str("description") };
  const errors = validateInquiry(inquiry);
  if (Object.keys(errors).length) return fail(422, "Check the highlighted fields.", { errors });

  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      signal: AbortSignal.timeout(10_000),
      body: JSON.stringify({
        from: process.env.CONTACT_FROM_EMAIL,
        to: [process.env.CONTACT_TO_EMAIL],
        reply_to: inquiry.email,
        subject: `Project inquiry: ${inquiry.projectType} from ${inquiry.name}`.replace(/[\r\n]+/g, " "),
        text: formatInquiry(inquiry),
      }),
    });
    if (!r.ok) throw new Error(`Email provider responded ${r.status}`);
  } catch (e) {
    console.error("[contact]", e);
    return fail(502, "Your inquiry was not sent. Try again, or copy it and contact us another way.");
  }
  return NextResponse.json({ sent: true });
}
