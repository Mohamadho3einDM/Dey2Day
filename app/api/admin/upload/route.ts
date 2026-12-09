import { NextResponse } from "next/server";
import { isAuthenticated } from "@/lib/auth";
import { getEnv } from "@/lib/cloudflare";
import { ImageKitError, hasImageKitKey, uploadToImageKit } from "@/lib/imagekit";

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

  const env = await getEnv();
  if (!hasImageKitKey(env)) {
    return NextResponse.json(
      { error: "آپلود تصویر تنظیم نشده است: کلید ImageKit روی سرور موجود نیست." },
      { status: 503 },
    );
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

    const fileName = `${crypto.randomUUID()}.${extension}`;
    try {
      urls.push(await uploadToImageKit(file, fileName));
    } catch (error) {
      const status = error instanceof ImageKitError ? error.status : 502;
      const message =
        error instanceof ImageKitError
          ? error.message
          : "آپلود تصویر در ImageKit ناموفق بود.";
      return NextResponse.json({ error: message }, { status });
    }
  }

  return NextResponse.json({ urls });
}
