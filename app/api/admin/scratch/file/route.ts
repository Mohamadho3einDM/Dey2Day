import { NextResponse } from "next/server";
import { guard } from "@/lib/auth";
import {
  IMAGE_TYPES,
  MAX_UPLOAD_BYTES,
  saveScratchAudio,
  saveUpload,
  verifiedExtension,
} from "@/lib/uploads";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * «چک‌نویس» file upload: one image or one voice note per request.
 * Owner (manager) only - guard() with no permission still requires a
 * signed-in session, so the role check below is what keeps staff out.
 */
const MAX_AUDIO_BYTES = 10 * 1024 * 1024;

/** Voice containers a browser recorder can produce, with safe extensions. */
const AUDIO_TYPES: Record<string, string> = {
  "audio/webm": "webm",
  "audio/ogg": "ogg",
  "audio/mpeg": "mp3",
  "audio/mp4": "m4a",
  "audio/x-m4a": "m4a",
  "audio/wav": "wav",
  "audio/x-wav": "wav",
  "audio/aac": "aac",
};

function hasAudioSignature(bytes: Uint8Array, extension: string): boolean {
  const text = (offset: number, length: number) =>
    Array.from(bytes.slice(offset, offset + length))
      .map((b) => String.fromCharCode(b))
      .join("");
  if (extension === "webm") return text(0, 4) === "\x1a\x45\xdf\xa3";
  if (extension === "ogg") return text(0, 4) === "OggS";
  if (extension === "mp3") return text(0, 3) === "ID3" || (bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0);
  if (extension === "m4a" || extension === "aac") return text(4, 4) === "ftyp";
  if (extension === "wav") return text(0, 4) === "RIFF" && text(8, 4) === "WAVE";
  return false;
}

export async function POST(request: Request) {
  const access = await guard();
  if (!access.ok) return access.response;
  if (access.session.role !== "owner") {
    return NextResponse.json({ error: "چک‌نویس فقط برای مدیران سایت است." }, { status: 403 });
  }

  const form = await request.formData().catch(() => null);
  if (!form) {
    return NextResponse.json({ error: "فرم آپلود نامعتبر است." }, { status: 400 });
  }
  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "فایلی انتخاب نشده است." }, { status: 400 });
  }

  const bytes = new Uint8Array(await file.arrayBuffer());

  const imageExtension = IMAGE_TYPES[file.type];
  if (imageExtension) {
    if (file.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json({ error: "حجم عکس باید کمتر از ۲ مگابایت باشد." }, { status: 413 });
    }
    const verified = verifiedExtension(bytes, imageExtension, false);
    if (!verified) {
      return NextResponse.json({ error: "فایل انتخاب‌شده عکس معتبر نیست." }, { status: 415 });
    }
    try {
      const url = await saveUpload(`${crypto.randomUUID()}.${verified}`, bytes);
      return NextResponse.json({ url, name: url.split("/").pop() ?? "" });
    } catch (error) {
      console.error("scratch image upload failed", error);
      return NextResponse.json({ error: "ذخیرهٔ عکس روی سرور ناموفق بود." }, { status: 500 });
    }
  }

  const audioExtension = AUDIO_TYPES[file.type];
  if (audioExtension) {
    if (file.size > MAX_AUDIO_BYTES) {
      return NextResponse.json({ error: "حجم پیام صوتی باید کمتر از ۱۰ مگابایت باشد." }, { status: 413 });
    }
    if (!hasAudioSignature(bytes, audioExtension)) {
      return NextResponse.json({ error: "فایل انتخاب‌شده پیام صوتی معتبر نیست." }, { status: 415 });
    }
    try {
      const name = `scratch-${crypto.randomUUID()}.${audioExtension}`;
      await saveScratchAudio(name, bytes);
      return NextResponse.json({ url: `/scratch-audio/${name}`, name });
    } catch (error) {
      console.error("scratch audio upload failed", error);
      return NextResponse.json({ error: "ذخیرهٔ پیام صوتی روی سرور ناموفق بود." }, { status: 500 });
    }
  }

  return NextResponse.json(
    { error: "فقط عکس یا پیام صوتی پذیرفته می‌شود." },
    { status: 415 },
  );
}
