import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { isAdmin, sameOrigin } from "@/lib/auth";
import { storeKind, writeSite } from "@/lib/contentStore";
import { hasEmbeddedMedia, parseSite } from "@/lib/schema";

export async function POST(req: Request) {
  if (!sameOrigin(req) || !(await isAdmin())) return NextResponse.json({ error: "Sign in again to publish." }, { status: 401 });
  if (storeKind() === "none")
    return NextResponse.json({ error: "Publishing needs a content store. See “Publishing” in the README." }, { status: 503 });
  const parsed = parseSite(await req.json().catch(() => null));
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 422 });
  if (hasEmbeddedMedia(parsed.data))
    return NextResponse.json({ error: "Some images exist only in this draft. Upload them again while signed in, then publish." }, { status: 422 });
  try {
    await writeSite(parsed.data);
  } catch (e) {
    console.error("[publish]", e);
    return NextResponse.json({ error: "The content store did not accept the changes. Nothing was published." }, { status: 502 });
  }
  revalidatePath("/", "layout");
  return NextResponse.json({ ok: true, publishedAt: new Date().toISOString() });
}
