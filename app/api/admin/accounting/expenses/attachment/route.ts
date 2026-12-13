import { NextResponse } from "next/server";
import { guard } from "@/lib/auth";
import { MAX_RECEIPT_BYTES, RECEIPT_TYPES, saveUpload, verifiedExtension } from "@/lib/uploads";

export const runtime = "nodejs";

/** Stores one receipt for an expense: a photo or a PDF scan. */
export async function POST(request: Request) {
  const access = await guard("expenses");
  if (!access.ok) return access.response;

  const form = await request.formData().catch(() => null);
  if (!form) {
    return NextResponse.json({ error: "فرم آپلود نامعتبر است." }, { status: 400 });
  }

  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "فایلی انتخاب نشده است." }, { status: 400 });
  }

  const extension = RECEIPT_TYPES[file.type];
  if (!extension) {
    return NextResponse.json(
      { error: "فقط عکس JPG، PNG، WebP، GIF، AVIF یا فایل PDF پذیرفته می‌شود." },
      { status: 415 },
    );
  }
  if (file.size > MAX_RECEIPT_BYTES) {
    return NextResponse.json(
      { error: "حجم فایل باید کمتر از ۵ مگابایت باشد." },
      { status: 413 },
    );
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  // Check the file bytes, not only what the browser claimed.
  const verified = verifiedExtension(bytes, extension, true);
  if (!verified) {
    return NextResponse.json(
      { error: "فایل انتخاب‌شده معتبر نیست." },
      { status: 415 },
    );
  }
  const fileName = `${crypto.randomUUID()}.${verified}`;
  try {
    const url = await saveUpload(fileName, bytes);
    return NextResponse.json({ url, name: file.name.slice(0, 120) || "رسید" });
  } catch (error) {
    console.error("expense attachment upload failed", error);
    return NextResponse.json({ error: "ذخیرهٔ فایل روی سرور ناموفق بود." }, { status: 500 });
  }
}
