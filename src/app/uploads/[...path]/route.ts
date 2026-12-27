import { cloudflare } from "@/lib/cloudflare";

/** Serves uploaded images from R2. Under Node, public/uploads is served directly instead. */
export async function GET(_req: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params;
  const object = await cloudflare()?.MEDIA.get(`uploads/${path.join("/")}`);
  if (!object) return new Response("Not found", { status: 404 });
  return new Response(object.body, {
    headers: {
      "Content-Type": object.httpMetadata?.contentType ?? "application/octet-stream",
      // File names are unique per upload, so their contents never change.
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
      ETag: object.httpEtag,
    },
  });
}
