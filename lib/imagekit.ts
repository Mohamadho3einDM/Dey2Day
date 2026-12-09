import { getEnv } from "./cloudflare";

const DEFAULT_UPLOAD_URL = "https://upload.imagekit.io/api/v1/files/upload";

/** Failure from the ImageKit API, with the status we should answer with. */
export class ImageKitError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ImageKitError";
    this.status = status;
  }
}

/** True when a private key exists, so uploads can go to ImageKit. */
export function hasImageKitKey(env: { IMAGEKIT_PRIVATE_KEY?: string }): boolean {
  return Boolean(env.IMAGEKIT_PRIVATE_KEY);
}

/**
 * Uploads one image to ImageKit and returns its public CDN address.
 *
 * The private key never leaves the server: it is sent as the Basic auth user
 * name, as the ImageKit upload API expects.
 */
export async function uploadToImageKit(file: File, fileName: string): Promise<string> {
  const env = await getEnv();
  const key = env.IMAGEKIT_PRIVATE_KEY;

  if (!key) {
    throw new ImageKitError("کلید ImageKit روی سرور تنظیم نشده است.", 503);
  }

  const body = new FormData();
  body.append("file", new File([await file.arrayBuffer()], fileName, { type: file.type }));
  body.append("fileName", fileName);
  body.append("folder", env.IMAGEKIT_FOLDER || "/dey2day");
  body.append("useUniqueFileName", "false");

  const response = await fetch(env.IMAGEKIT_UPLOAD_URL || DEFAULT_UPLOAD_URL, {
    method: "POST",
    headers: { authorization: `Basic ${btoa(`${key}:`)}` },
    body,
  });

  const payload = (await response.json().catch(() => null)) as
    | { url?: string; message?: string }
    | null;

  if (!response.ok || !payload?.url) {
    throw new ImageKitError(
      payload?.message || "آپلود تصویر در ImageKit ناموفق بود.",
      response.ok ? 502 : response.status,
    );
  }

  return payload.url;
}
