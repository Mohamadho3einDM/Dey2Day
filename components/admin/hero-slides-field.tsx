"use client";

import { useEffect, useRef, useState } from "react";
import { MAX_HERO_SLIDES, parseHeroSlides, type HeroSlide } from "@/lib/site-settings";

interface HeroSlidesFieldProps {
  value: string;
  onChange: (value: string) => void;
}

/** Uploads, orders and captions the images shown in the home hero frame. */
export function HeroSlidesField({ value, onChange }: HeroSlidesFieldProps) {
  const [slides, setSlides] = useState<HeroSlide[]>(() => parseHeroSlides(value));
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const emitted = useRef(value);

  useEffect(() => {
    if (value !== emitted.current) {
      emitted.current = value;
      setSlides(parseHeroSlides(value));
    }
  }, [value]);

  const commit = (next: HeroSlide[]) => {
    const serialized = JSON.stringify(next);
    emitted.current = serialized;
    setSlides(next);
    onChange(serialized);
  };

  const update = (index: number, patch: Partial<HeroSlide>) => {
    commit(slides.map((slide, i) => (i === index ? { ...slide, ...patch } : slide)));
  };

  const move = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= slides.length) return;
    const next = [...slides];
    [next[index], next[target]] = [next[target], next[index]];
    commit(next);
  };

  const remove = (index: number) => {
    commit(slides.filter((_, i) => i !== index));
  };

  const uploadFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    if (slides.length >= MAX_HERO_SLIDES) {
      setError(`حداکثر ${MAX_HERO_SLIDES} تصویر برای قاب بالای صفحه مجاز است.`);
      return;
    }

    setUploading(true);
    setError(null);

    try {
      const form = new FormData();
      Array.from(files)
        .slice(0, MAX_HERO_SLIDES - slides.length)
        .forEach((file) => form.append("files", file));

      const response = await fetch("/api/admin/upload", { method: "POST", body: form });
      const data = (await response.json().catch(() => null)) as
        | { urls?: string[]; error?: string }
        | null;

      if (!response.ok || !data?.urls) {
        throw new Error(data?.error ?? "آپلود تصاویر ناموفق بود.");
      }

      commit(
        [
          ...slides,
          ...data.urls.map((url) => ({ url, title: "", subtitle: "" })),
        ].slice(0, MAX_HERO_SLIDES),
      );
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "آپلود ناموفق بود.");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[0.68rem] leading-5 text-ink-soft/80">
          تصویر اول هنگام باز شدن صفحه دیده می‌شود. حداکثر {MAX_HERO_SLIDES} تصویر.
        </p>
        <div className="flex items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
            multiple
            className="hidden"
            onChange={(event) => uploadFiles(event.target.files)}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading || slides.length >= MAX_HERO_SLIDES}
            className="btn btn-ghost btn-sm"
          >
            {uploading ? "در حال آپلود…" : "آپلود تصویر"}
          </button>
          <button
            type="button"
            onClick={() =>
              commit([...slides, { url: "", title: "", subtitle: "" }])
            }
            disabled={slides.length >= MAX_HERO_SLIDES}
            className="btn btn-primary btn-sm"
          >
            افزودن با نشانی
          </button>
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

      {slides.length === 0 && (
        <div className="rounded-2xl border border-dashed border-plum/20 bg-cream/50 px-4 py-8 text-center text-[0.8rem] text-ink-soft">
          هنوز تصویری اضافه نشده است؛ تا زمانی که خالی بماند، تصویر پیش‌فرض قاب نمایش داده
          می‌شود.
        </div>
      )}

      {slides.map((slide, index) => (
        <div key={index} className="rounded-2xl border border-plum/10 bg-cream/40 p-3">
          <div className="flex flex-wrap items-start gap-3">
            <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-plum/10 bg-lilac-soft/70">
              {slide.url ? (
                <img src={slide.url} alt="پیش‌نمایش اسلاید" className="h-full w-full object-cover" />
              ) : null}
            </div>

            <div className="grid min-w-[220px] flex-1 gap-2">
              <input
                value={slide.url}
                onChange={(event) => update(index, { url: event.target.value })}
                className="input py-2 text-[0.8rem]"
                dir="ltr"
                maxLength={500}
                placeholder="/images/… یا https://…"
                aria-label={`نشانی تصویر ${index + 1}`}
              />
              <div className="grid gap-2 sm:grid-cols-2">
                <input
                  value={slide.title}
                  onChange={(event) => update(index, { title: event.target.value })}
                  className="input py-2 text-[0.8rem]"
                  maxLength={80}
                  placeholder="عنوان روی کارت (اختیاری)"
                  aria-label={`عنوان تصویر ${index + 1}`}
                />
                <input
                  value={slide.subtitle}
                  onChange={(event) => update(index, { subtitle: event.target.value })}
                  className="input py-2 text-[0.8rem]"
                  maxLength={120}
                  placeholder="زیرنویس کارت (اختیاری)"
                  aria-label={`زیرنویس تصویر ${index + 1}`}
                />
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => move(index, -1)}
                disabled={index === 0}
                className="grid h-8 w-8 place-items-center rounded-lg text-ink-soft transition hover:bg-white hover:text-plum disabled:opacity-30"
                aria-label="جابه‌جایی به قبل"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m6 15 6-6 6 6" />
                </svg>
              </button>
              <button
                type="button"
                onClick={() => move(index, 1)}
                disabled={index === slides.length - 1}
                className="grid h-8 w-8 place-items-center rounded-lg text-ink-soft transition hover:bg-white hover:text-plum disabled:opacity-30"
                aria-label="جابه‌جایی به بعد"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m6 9 6 6 6-6" />
                </svg>
              </button>
              <button
                type="button"
                onClick={() => remove(index)}
                className="grid h-8 w-8 place-items-center rounded-lg text-red-700/60 transition hover:bg-red-50 hover:text-red-700"
                aria-label="حذف تصویر"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
