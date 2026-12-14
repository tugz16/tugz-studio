import { open, stat } from "node:fs/promises";
import { MEDIA_NAME, MEDIA_TYPES, mediaPath, storeKind } from "@/lib/contentStore";

/** Serves uploads from the file store, with byte ranges because iOS Safari requires them for video. */
export async function GET(req: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  if (storeKind() !== "file" || !MEDIA_NAME.test(name)) return new Response("Not found", { status: 404 });
  const size = await stat(mediaPath(name)).then((s) => s.size, () => 0);
  if (!size) return new Response("Not found", { status: 404 });

  const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get("range") ?? "");
  let start = 0, end = size - 1;
  if (m && (m[1] || m[2])) {
    start = m[1] ? Number(m[1]) : Math.max(0, size - Number(m[2]));
    end = m[1] && m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
    if (start > end) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
  }
  const buf = new Uint8Array(end - start + 1);
  const file = await open(mediaPath(name));
  try {
    await file.read(buf, 0, buf.length, start);
  } finally {
    await file.close();
  }
  return new Response(buf, {
    status: m ? 206 : 200,
    headers: {
      "Content-Type": MEDIA_TYPES[name.split(".")[1]], "Content-Length": String(buf.length), "Accept-Ranges": "bytes",
      "Cache-Control": "public, max-age=31536000, immutable", ...(m ? { "Content-Range": `bytes ${start}-${end}/${size}` } : {}),
    },
  });
}
