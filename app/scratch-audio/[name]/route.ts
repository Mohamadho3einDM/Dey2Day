import { readFile } from "node:fs/promises";
import path from "node:path";
import { getSession } from "@/lib/auth";
import { isSafeFileName, scratchAudioDir } from "@/lib/uploads";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CONTENT_TYPES: Record<string, string> = {
  webm: "audio/webm",
  ogg: "audio/ogg",
  mp3: "audio/mpeg",
  m4a: "audio/mp4",
  wav: "audio/wav",
  mp4: "audio/mp4",
  aac: "audio/aac",
};

type Params = { params: Promise<{ name: string }> };

/**
 * Plays one «چک‌نویس» voice note. Private: only a signed-in manager
 * (owner role) may hear them, even though the address is guessable.
 * Files are stored outside the public uploads folder, so this route
 * is the only way in.
 */
export async function GET(_request: Request, { params }: Params) {
  const session = await getSession();
  if (!session || session.role !== "owner") {
    return new Response("Forbidden.", { status: 401 });
  }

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
    const bytes = await readFile(path.join(scratchAudioDir(), name));
    return new Response(new Uint8Array(bytes), {
      headers: {
        "content-type": contentType,
        "cache-control": "private, no-store",
        "x-content-type-options": "nosniff",
        "content-security-policy": "default-src 'none'; sandbox",
      },
    });
  } catch {
    return new Response("Not found.", { status: 404 });
  }
}
