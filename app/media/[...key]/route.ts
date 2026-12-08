import { getEnv } from "@/lib/cloudflare";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Params = { params: Promise<{ key: string[] }> };

/** Streams uploaded media out of the R2 bucket. */
export async function GET(_request: Request, { params }: Params) {
  const { key } = await params;
  const { FILES } = await getEnv();
  if (!FILES) return new Response("Not found", { status: 404 });

  const object = await FILES.get(key.join("/"));
  if (!object) return new Response("Not found", { status: 404 });

  const headers = new Headers();
  headers.set("content-type", object.httpMetadata?.contentType ?? "application/octet-stream");
  headers.set("cache-control", "public, max-age=31536000, immutable");
  if (object.httpEtag) headers.set("etag", object.httpEtag);

  return new Response(object.body as ReadableStream, { headers });
}
