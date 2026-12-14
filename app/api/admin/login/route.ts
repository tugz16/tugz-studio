import { NextResponse } from "next/server";
import { authConfigured, createSession, sameOrigin, SESSION_COOKIE, verifyPassword } from "@/lib/auth";
import { allow, clientKey } from "@/lib/rateLimit";

export async function POST(req: Request) {
  if (!authConfigured()) return NextResponse.json({ error: "Admin sign-in is not set up." }, { status: 503 });
  if (!sameOrigin(req)) return NextResponse.json({ error: "Request blocked." }, { status: 403 });
  if (!allow(`login:${clientKey(req)}`, 8, 15 * 60_000))
    return NextResponse.json({ error: "Too many attempts. Try again in 15 minutes." }, { status: 429 });
  const body = (await req.json().catch(() => null)) as { password?: unknown } | null;
  if (typeof body?.password !== "string" || !verifyPassword(body.password))
    return NextResponse.json({ error: "That password is not correct." }, { status: 401 });
  const s = createSession();
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, s.value, {
    httpOnly: true, sameSite: "strict", path: "/", maxAge: s.maxAge,
    secure: process.env.NODE_ENV === "production" && !/^(localhost|127\.0\.0\.1)(:|$)/.test(req.headers.get("host") ?? ""),
  });
  return res;
}
