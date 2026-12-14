import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

/**
 * Voice notes for the «چک‌نویس» pad live in their own folder, separate
 * from the public product images: they are private manager files, so
 * they must never be served by the public /media route.
 */
export function scratchAudioDir(): string {
  return path.resolve(process.cwd(), process.env.UPLOAD_DIR || "uploads", "scratch-audio");
}

/** Writes one voice note to disk. Returns its public address. */
export async function saveScratchAudio(fileName: string, bytes: Uint8Array): Promise<string> {
  const dir = scratchAudioDir();
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, fileName), bytes);
  return `/scratch-audio/${fileName}`;
}

/** Removes one upload (image or voice note) from disk by its safe file name. */
export async function deleteUploadFile(fileName: string): Promise<void> {
  if (!isSafeFileName(fileName)) return;
  const { unlink } = await import("node:fs/promises");
  const dir = fileName.startsWith("scratch-") ? scratchAudioDir() : uploadDir();
  try {
    await unlink(path.join(dir, fileName));
  } catch {
    // Already gone - clearing the pad is idempotent.
  }
}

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

/**
 * The real type of a file, read from its first bytes.
 *
 * The `type` a browser sends is just a claim: anyone can label an HTML or
 * script file `image/png`. These magic-byte checks make the stored
 * extension (and therefore the Content-Type on the way out) match what the
 * bytes actually are.
 */
export type DetectedType =
  | "jpg" | "png" | "webp" | "gif" | "avif" | "pdf" | null;

function startsWith(bytes: Uint8Array, signature: number[], offset = 0): boolean {
  if (bytes.length < offset + signature.length) return false;
  return signature.every((byte, i) => bytes[offset + i] === byte);
}

function ascii(bytes: Uint8Array, offset: number, text: string): boolean {
  return startsWith(bytes, Array.from(text).map((c) => c.charCodeAt(0)), offset);
}

export function detectFileType(bytes: Uint8Array): DetectedType {
  if (bytes.length < 4) return null;
  if (startsWith(bytes, [0xff, 0xd8, 0xff])) return "jpg";
  if (startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "png";
  if (ascii(bytes, 0, "GIF87a") || ascii(bytes, 0, "GIF89a")) return "gif";
  if (ascii(bytes, 0, "RIFF") && ascii(bytes, 8, "WEBP")) return "webp";
  if (ascii(bytes, 0, "%PDF-")) return "pdf";
  // AVIF: an `ftyp` box whose brand is avif/avis.
  if (
    ascii(bytes, 4, "ftyp") &&
    (ascii(bytes, 8, "avif") || ascii(bytes, 8, "avis"))
  ) {
    return "avif";
  }
  return null;
}

/**
 * The extension to store `bytes` under, or null when the bytes are not one
 * of the allowed kinds or disagree with what the browser claimed.
 *
 * `claimed` is the extension derived from the browser-declared MIME type;
 * a mismatch (a script labelled as a photo) is rejected.
 */
export function verifiedExtension(
  bytes: Uint8Array,
  claimed: string,
  allowPdf: boolean,
): DetectedType {
  const detected = detectFileType(bytes);
  if (!detected || detected !== claimed) return null;
  if (detected === "pdf" && !allowPdf) return null;
  return detected;
}
