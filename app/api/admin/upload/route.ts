import { NextResponse } from "next/server";
import { isAuthenticated } from "@/lib/auth";
import { getEnv } from "@/lib/cloudflare";

export const runtime = "nodejs";

const MAX_FILES = 8;
const MAX_BYTES = 8 * 1024 * 1024;

const EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/avif": "avif",
};

export async function POST(request: Request) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "دسترسی غیرمجاز." }, { status: 401 });
  }

  const { FILES } = await getEnv();
  if (!FILES) {
    return NextResponse.json({ error: "فضای ذخیره‌سازی تصویر در دسترس نیست." }, { status: 503 });
  }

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
    const extension = EXTENSIONS[file.type];
    if (!extension) {
      return NextResponse.json(
        { error: "فقط تصویرهای JPG، PNG، WebP، GIF یا AVIF پذیرفته می‌شوند." },
        { status: 415 },
      );
    }
    if (file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: "حجم هر تصویر باید کمتر از ۸ مگابایت باشد." },
        { status: 413 },
      );
    }

    const key = `uploads/${crypto.randomUUID()}.${extension}`;
    await FILES.put(key, await file.arrayBuffer(), {
      httpMetadata: { contentType: file.type },
    });
    urls.push(`/media/${key}`);
  }

  return NextResponse.json({ urls });
}
