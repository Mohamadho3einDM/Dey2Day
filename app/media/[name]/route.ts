import { readFile } from "node:fs/promises";
import path from "node:path";
import { isSafeFileName, uploadDir } from "@/lib/uploads";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CONTENT_TYPES: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
  avif: "image/avif",
  pdf: "application/pdf",
};

type Params = { params: Promise<{ name: string }> };

/** Reads one uploaded image from the disk and answers with the right type. */
export async function GET(_request: Request, { params }: Params) {
  const { name } = await params;
  if (!isSafeFileName(name)) {
    return new Response("Not found.", { status: 404 });
  }

  const extension = name.split(".").pop()?.toLowerCase() ?? "";
  const contentType = CONTENT_TYPES[extension];
  if (!contentType) {
    return new Response("Not found.", { status: 404 });
  }

  try {
    const bytes = await readFile(path.join(uploadDir(), name));
    return new Response(new Uint8Array(bytes), {
      headers: {
        "content-type": contentType,
        "cache-control": "public, max-age=31536000, immutable",
        // Never let a browser second-guess the type and run an upload as a
        // page; PDFs are shown inline only on this origin.
        "x-content-type-options": "nosniff",
        "content-disposition": contentType === "application/pdf" ? "inline" : "inline; filename*=UTF-8''" + encodeURIComponent(name),
        "content-security-policy": "default-src 'none'; sandbox",
      },
    });
  } catch {
    return new Response("Not found.", { status: 404 });
  }
}
