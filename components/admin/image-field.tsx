"use client";

import { useRef, useState } from "react";

interface ImageFieldProps {
  value: string;
  onChange: (value: string) => void;
  /** Shown in the preview when the field is empty. */
  fallback?: string;
}

/** One image: upload a file or paste an address, with a live preview. */
export function ImageField({ value, onChange, fallback }: ImageFieldProps) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const upload = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;

    setUploading(true);
    setError(null);

    try {
      const form = new FormData();
      form.append("files", file);

      const response = await fetch("/api/admin/upload", { method: "POST", body: form });
      const data = (await response.json().catch(() => null)) as
        | { urls?: string[]; error?: string }
        | null;

      if (!response.ok || !data?.urls?.[0]) {
        throw new Error(data?.error ?? "آپلود تصویر ناموفق بود.");
      }

      onChange(data.urls[0]);
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "آپلود ناموفق بود.");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const preview = value || fallback || "";

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-start gap-3">
        <div className="h-24 w-40 shrink-0 overflow-hidden rounded-xl border border-plum/10 bg-lilac-soft/70">
          {preview ? (
            <img src={preview} alt="پیش‌نمایش تصویر" className="h-full w-full object-cover" />
          ) : null}
        </div>

        <div className="grid min-w-[220px] flex-1 gap-2">
          <input
            value={value}
            onChange={(event) => onChange(event.target.value)}
            className="input py-2 text-[0.8rem]"
            dir="ltr"
            maxLength={500}
            placeholder="/images/… یا https://…"
            aria-label="نشانی تصویر"
          />
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
              className="hidden"
              onChange={(event) => upload(event.target.files)}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="btn btn-ghost btn-sm"
            >
              {uploading ? "در حال آپلود…" : "آپلود تصویر"}
            </button>
            {value && (
              <button
                type="button"
                onClick={() => onChange("")}
                className="text-[0.72rem] text-ink-soft underline-offset-4 transition hover:text-plum hover:underline"
              >
                بازگشت به تصویر پیش‌فرض
              </button>
            )}
          </div>
        </div>
      </div>

      {error && (
        <p
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-[0.8rem] leading-6 text-red-700"
        >
          {error}
        </p>
      )}
    </div>
  );
}
