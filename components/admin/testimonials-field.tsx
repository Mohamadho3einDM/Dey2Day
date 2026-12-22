"use client";

import { useRef, useState } from "react";
import {
  MAX_TESTIMONIALS,
  parseTestimonials,
  serializeTestimonials,
  type Testimonial,
} from "@/lib/site-settings";

interface TestimonialsFieldProps {
  value: string;
  onChange: (value: string) => void;
}

/** Editable customer testimonials list: name, role, quote, rating and optional avatar. */
export function TestimonialsField({ value, onChange }: TestimonialsFieldProps) {
  const [items, setItems] = useState<Testimonial[]>(() => parseTestimonials(value));
  const [uploading, setUploading] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileInputRefs = useRef<Record<number, HTMLInputElement | null>>({});

  const commit = (next: Testimonial[]) => {
    setItems(next);
    onChange(serializeTestimonials(next));
  };

  const update = (index: number, patch: Partial<Testimonial>) => {
    commit(items.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  };

  const remove = (index: number) => commit(items.filter((_, i) => i !== index));

  const move = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    [next[index], next[target]] = [next[target], next[index]];
    commit(next);
  };

  const add = () => {
    if (items.length >= MAX_TESTIMONIALS) return;
    commit([...items, { name: "", role: "", text: "", rating: 5, avatar: "" }]);
  };

  const uploadAvatar = async (index: number, file: File) => {
    setUploading(index);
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
      update(index, { avatar: data.urls[0] });
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "آپلود ناموفق بود.");
    } finally {
      setUploading(null);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[0.68rem] leading-5 text-ink-soft/80">
          حداکثر {MAX_TESTIMONIALS} نظر نمایش داده می‌شود. امتیاز ۱ تا ۵ ستاره.
        </p>
        <button
          type="button"
          onClick={add}
          disabled={items.length >= MAX_TESTIMONIALS}
          className="btn btn-primary btn-sm"
        >
          + افزودن نظر
        </button>
      </div>

      {error && (
        <p
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-[0.8rem] leading-6 text-red-700"
        >
          {error}
        </p>
      )}

      {items.map((item, index) => (
        <div key={index} className="rounded-2xl border border-plum/10 bg-cream/60 p-3">
          <div className="flex items-center justify-between gap-3">
            <p className="text-[0.72rem] font-semibold text-plum-deep">نظر {index + 1}</p>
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
                disabled={index === items.length - 1}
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
                aria-label="حذف نظر"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
            </div>
          </div>

          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            <input
              value={item.name}
              onChange={(event) => update(index, { name: event.target.value })}
              maxLength={80}
              placeholder="نام مشتری…"
              className="input py-2 text-[0.8rem]"
              aria-label={`نام نظر ${index + 1}`}
            />
            <input
              value={item.role}
              onChange={(event) => update(index, { role: event.target.value })}
              maxLength={120}
              placeholder="نقش یا شهر، مثلاً مشتری ثابت — تنکابن"
              className="input py-2 text-[0.8rem]"
              aria-label={`نقش نظر ${index + 1}`}
            />
          </div>

          <textarea
            value={item.text}
            onChange={(event) => update(index, { text: event.target.value })}
            maxLength={600}
            placeholder="متن نظر مشتری…"
            rows={3}
            className="textarea mt-2 py-2 text-[0.8rem]"
            aria-label={`متن نظر ${index + 1}`}
          />

          <div className="mt-2 flex flex-wrap items-center gap-3">
            <label className="text-[0.7rem] text-ink-soft">امتیاز</label>
            <select
              value={item.rating}
              onChange={(event) => update(index, { rating: Number(event.target.value) })}
              className="input w-24 py-1.5 text-[0.8rem]"
              aria-label={`امتیاز نظر ${index + 1}`}
            >
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>
                  {n} ستاره
                </option>
              ))}
            </select>

            <div className="flex flex-1 items-center gap-2">
              <input
                value={item.avatar}
                onChange={(event) => update(index, { avatar: event.target.value })}
                maxLength={500}
                placeholder="نشانی عکس (اختیاری)…"
                className="input flex-1 py-1.5 text-[0.75rem]"
                dir="ltr"
                aria-label={`نشانی عکس نظر ${index + 1}`}
              />
              <input
                ref={(node) => {
                  fileInputRefs.current[index] = node;
                }}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                className="hidden"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  event.target.value = "";
                  if (file) void uploadAvatar(index, file);
                }}
              />
              <button
                type="button"
                onClick={() => fileInputRefs.current[index]?.click()}
                disabled={uploading === index}
                className="btn btn-ghost btn-sm"
              >
                {uploading === index ? "در حال آپلود…" : "آپلود عکس"}
              </button>
            </div>
          </div>

          {item.avatar && (
            <div className="mt-2 h-12 w-12 overflow-hidden rounded-full border border-plum/10">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={item.avatar} alt="" className="h-full w-full object-cover" />
            </div>
          )}
        </div>
      ))}
    </div>
  );
}