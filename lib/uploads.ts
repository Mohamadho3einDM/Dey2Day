import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

/** File types the panel accepts, with the extension we save them under. */
export const IMAGE_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/avif": "avif",
};

/** Receipts can be a photo or a PDF scan. */
export const RECEIPT_TYPES: Record<string, string> = {
  ...IMAGE_TYPES,
  "application/pdf": "pdf",
};

/** Largest image the panel accepts, in bytes. */
export const MAX_UPLOAD_BYTES = 2 * 1024 * 1024;

/** Largest receipt the owner can attach to an expense, in bytes. */
export const MAX_RECEIPT_BYTES = 5 * 1024 * 1024;

/** Folder that holds uploaded images; UPLOAD_DIR overrides the default. */
export function uploadDir(): string {
  return path.resolve(process.cwd(), process.env.UPLOAD_DIR || "uploads");
}

/** Writes one image to disk and returns the public address it is served from. */
export async function saveUpload(fileName: string, bytes: Uint8Array): Promise<string> {
  const dir = uploadDir();
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, fileName), bytes);
  return `/media/${fileName}`;
}

/** True for a plain file name we are willing to read back from disk. */
export function isSafeFileName(name: string): boolean {
  return /^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(name) && !name.includes("..");
}
