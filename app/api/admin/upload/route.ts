import { NextResponse } from "next/server";
import { isAdmin, sameOrigin } from "@/lib/auth";
import { saveMedia, storeKind } from "@/lib/contentStore";

const MAX = 25 * 1024 * 1024;

export async function POST(req: Request) {
  if (!sameOrigin(req) || !(await isAdmin())) return NextResponse.json({ error: "Sign in to upload files." }, { status: 401 });
  if (storeKind() === "none") return NextResponse.json({ error: "Uploads need a content store." }, { status: 503 });
  if (Number(req.headers.get("content-length") ?? 0) > MAX) return NextResponse.json({ error: "Files can be up to 25 MB." }, { status: 413 });
  const bytes = new Uint8Array(await req.arrayBuffer());
  if (bytes.length > MAX) return NextResponse.json({ error: "Files can be up to 25 MB." }, { status: 413 });
  try {
    return NextResponse.json({ url: await saveMedia(bytes) });
  } catch (e) {
    if (e instanceof TypeError) return NextResponse.json({ error: e.message }, { status: 415 });
    console.error("[upload]", e);
    return NextResponse.json({ error: "The upload failed. Nothing was changed." }, { status: 502 });
  }
}
