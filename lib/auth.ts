import "server-only";
import { createHmac, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export const SESSION_COOKIE = "tugz_admin";
const HOURS = 8;

/** Admin access needs both values; `npm run admin:setup` creates them. */
export const authConfigured = () =>
  Boolean(process.env.ADMIN_PASSWORD_HASH && (process.env.ADMIN_SESSION_SECRET ?? "").length >= 32);

const sign = (v: string) => createHmac("sha256", process.env.ADMIN_SESSION_SECRET ?? "").update(v).digest("hex");
const same = (a: Buffer, b: Buffer) => a.length === b.length && timingSafeEqual(a, b);

/** Hash format: salt:hash, both hex, scrypt with a 64-byte key. */
export function verifyPassword(password: string): boolean {
  const [salt, hash] = (process.env.ADMIN_PASSWORD_HASH ?? "").split(":");
  if (!salt || !hash || !password || password.length > 200) return false;
  return same(scryptSync(password, Buffer.from(salt, "hex"), 64), Buffer.from(hash, "hex"));
}

export function createSession(now = Date.now()): { value: string; maxAge: number } {
  const exp = String(now + HOURS * 3600_000);
  return { value: `${exp}.${sign(exp)}`, maxAge: HOURS * 3600 };
}

export function validSession(value: string | undefined, now = Date.now()): boolean {
  if (!authConfigured() || !value) return false;
  const [exp, mac] = value.split(".");
  return Boolean(exp && mac) && same(Buffer.from(mac), Buffer.from(sign(exp))) && Number(exp) > now;
}

export async function isAdmin(): Promise<boolean> {
  return validSession((await cookies()).get(SESSION_COOKIE)?.value);
}

/** Blocks cross-site form posts; the SameSite=Strict cookie is the first line of defence. */
export function sameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return false;
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}
