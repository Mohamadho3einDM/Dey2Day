import { NextResponse } from "next/server";
import { guard } from "@/lib/auth";
import { IMAGE_TYPES, MAX_UPLOAD_BYTES, saveUpload, verifiedExtension } from "@/lib/uploads";

export const runtime = "nodejs";

const MAX_FILES = 8;

export async function POST(request: Request) {
  const access = await guard("products");
  if (!access.ok) return access.response;

  const form = await request.formData().catch(() => null);
  if (!form) {
    return NextResponse.json({ error: "فرم آپلود نامعتبر است." }, { status: 400 });
  }

  const files = form.getAll("files").filter((entry): entry is File => entry instanceof File);
  if (files.length === 0) {
    return NextResponse.json({ error: "فایلی انتخاب نشده است." }, { status: 400 });
  }
  if (files.length > MAX_FILES) {
    return NextResponse.json(
      { error: `حداکثر ${MAX_FILES} تصویر در هر بار آپلود مجاز است.` },
      { status: 400 },
    );
  }

  const urls: string[] = [];
  for (const file of files) {
    const extension = IMAGE_TYPES[file.type];
    if (!extension) {
      return NextResponse.json(
        { error: "فقط تصویرهای JPG، PNG، WebP، GIF یا AVIF پذیرفته می‌شوند." },
        { status: 415 },
      );
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json(
        { error: "حجم هر تصویر باید کمتر از ۲ مگابایت باشد." },
        { status: 413 },
      );
    }

    const bytes = new Uint8Array(await file.arrayBuffer());
    // The browser-declared type is only a claim; check the file itself.
    const verified = verifiedExtension(bytes, extension, false);
    if (!verified) {
      return NextResponse.json(
        { error: "فایل انتخاب‌شده تصویر معتبر نیست." },
        { status: 415 },
      );
    }
    const fileName = `${crypto.randomUUID()}.${verified}`;
    try {
      urls.push(await saveUpload(fileName, bytes));
    } catch (error) {
      console.error("upload failed", error);
      return NextResponse.json({ error: "ذخیرهٔ تصویر روی سرور ناموفق بود." }, { status: 500 });
    }
  }

  return NextResponse.json({ urls });
}
