"use client";

import { useEffect, useRef, useState } from "react";
import {
  MAX_PACK_PHOTOS,
  MAX_PARTY_PACKS,
  parsePartyPacks,
  type PartyPack,
} from "@/lib/site-settings";

interface PackItemsFieldProps {
  value: string;
  onChange: (value: string) => void;
}

/** Adds, edits, orders and removes the packs listed in the party section. */
export function PackItemsField({ value, onChange }: PackItemsFieldProps) {
  const [packs, setPacks] = useState<PartyPack[]>(() => parsePartyPacks(value));
  const [uploading, setUploading] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<Record<number, string>>({});
  const emitted = useRef(value);

  useEffect(() => {
    if (value !== emitted.current) {
      emitted.current = value;
      setPacks(parsePartyPacks(value));
    }
  }, [value]);

  const commit = (next: PartyPack[]) => {
    const serialized = JSON.stringify(next);
    emitted.current = serialized;
    setPacks(next);
    onChange(serialized);
  };

  const update = (index: number, patch: Partial<PartyPack>) => {
    commit(packs.map((pack, i) => (i === index ? { ...pack, ...patch } : pack)));
  };

  const move = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= packs.length) return;
    const next = [...packs];
    [next[index], next[target]] = [next[target], next[index]];
    commit(next);
  };

  const removePhoto = (index: number, photoIndex: number) => {
    const pack = packs[index];
    if (!pack) return;
    update(index, { photos: pack.photos.filter((_, i) => i !== photoIndex) });
  };

  const makeCover = (index: number, photoIndex: number) => {
    const pack = packs[index];
    if (!pack || photoIndex === 0) return;
    const photos = [...pack.photos];
    const [photo] = photos.splice(photoIndex, 1);
    update(index, { photos: [photo, ...photos] });
  };

  const addPhotoUrl = (index: number) => {
    const pack = packs[index];
    const url = (drafts[index] ?? "").trim();
    if (!pack || !url) return;
    if (!/^(https?:\/\/\S+|\/\S*)$/i.test(url)) {
      setError("نشانی عکس باید با https:// یا / شروع شود.");
      return;
    }
    if (pack.photos.length >= MAX_PACK_PHOTOS) {
      setError(`هر پک حداکثر ${MAX_PACK_PHOTOS} عکس دارد.`);
      return;
    }
    setError(null);
    update(index, { photos: [...pack.photos, url].slice(0, MAX_PACK_PHOTOS) });
    setDrafts((current) => ({ ...current, [index]: "" }));
  };

  const uploadPhotos = async (index: number, files: File[]) => {
    const pack = packs[index];
    if (!pack || files.length === 0) return;

    const room = MAX_PACK_PHOTOS - pack.photos.length;
    if (room <= 0) {
      setError(`هر پک حداکثر ${MAX_PACK_PHOTOS} عکس دارد.`);
      return;
    }

    setUploading(index);
    setError(null);

    try {
      const form = new FormData();
      files.slice(0, room).forEach((file) => form.append("files", file));

      const response = await fetch("/api/admin/upload", { method: "POST", body: form });
      const data = (await response.json().catch(() => null)) as
        | { urls?: string[]; error?: string }
        | null;

      if (!response.ok || !data?.urls) {
        throw new Error(data?.error ?? "آپلود عکس‌های پک ناموفق بود.");
      }

      update(index, {
        photos: [...pack.photos, ...data.urls].slice(0, MAX_PACK_PHOTOS),
      });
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
          ترتیب همین فهرست روی اسلایدر سایت دیده می‌شود. حداکثر {MAX_PARTY_PACKS} پک و برای هر
          پک حداکثر {MAX_PACK_PHOTOS} عکس.
        </p>
        <button
          type="button"
          onClick={() => commit([...packs, { title: "", detail: "", photos: [] }])}
          disabled={packs.length >= MAX_PARTY_PACKS}
          className="btn btn-primary btn-sm"
        >
          افزودن پک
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

      {packs.map((pack, index) => (
        <div key={index} className="rounded-2xl border border-plum/10 bg-cream/40 p-3">
          <div className="flex flex-wrap items-start gap-3">
            <div className="grid min-w-[220px] flex-1 gap-2">
              <input
                value={pack.title}
                onChange={(event) => update(index, { title: event.target.value })}
                className="input py-2 text-[0.8rem]"
                maxLength={80}
                placeholder="عنوان پک، مثلاً پک جشن"
                aria-label={`عنوان پک ${index + 1}`}
              />
              <textarea
                value={pack.detail}
                onChange={(event) => update(index, { detail: event.target.value })}
                className="textarea py-2 text-[0.8rem]"
                rows={2}
                maxLength={300}
                placeholder="داخل پک چه چیزی هست؟"
                aria-label={`توضیح پک ${index + 1}`}
              />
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
                disabled={index === packs.length - 1}
                className="grid h-8 w-8 place-items-center rounded-lg text-ink-soft transition hover:bg-white hover:text-plum disabled:opacity-30"
                aria-label="جابه‌جایی به بعد"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m6 9 6 6 6-6" />
                </svg>
              </button>
              <button
                type="button"
                onClick={() => commit(packs.filter((_, i) => i !== index))}
                className="grid h-8 w-8 place-items-center rounded-lg text-red-700/60 transition hover:bg-red-50 hover:text-red-700"
                aria-label="حذف پک"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
            </div>
          </div>

          <div className="mt-3 rounded-xl border border-plum/8 bg-white/60 p-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[0.66rem] text-ink-soft">
                عکس‌های این پک ({pack.photos.length} از {MAX_PACK_PHOTOS}) — عکس اول کاور است و
                بقیه در آرشیو پک دیده می‌شوند.
              </p>
              <div className="flex items-center gap-2">
                <input
                  id={`pack-photos-${index}`}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                  multiple
                  className="hidden"
                  onChange={(event) => {
                    const files = Array.from(event.target.files ?? []);
                    event.target.value = "";
                    void uploadPhotos(index, files);
                  }}
                />
                <label
                  htmlFor={`pack-photos-${index}`}
                  className={`btn btn-ghost btn-sm cursor-pointer ${
                    uploading === index || pack.photos.length >= MAX_PACK_PHOTOS
                      ? "pointer-events-none opacity-50"
                      : ""
                  }`}
                >
                  {uploading === index ? "در حال آپلود…" : "آپلود عکس"}
                </label>
              </div>
            </div>

            {pack.photos.length > 0 && (
              <div className="mt-2.5 flex flex-wrap gap-2">
                {pack.photos.map((photo, photoIndex) => (
                  <div
                    key={`${photoIndex}-${photo}`}
                    className="group relative h-16 w-24 overflow-hidden rounded-lg border border-plum/10 bg-lilac-soft/60"
                  >
                    <img src={photo} alt="پیش‌نمایش عکس پک" className="h-full w-full object-cover" />
                    {photoIndex === 0 && (
                      <span className="absolute bottom-0 inset-x-0 bg-plum-night/70 py-0.5 text-center text-[0.55rem] text-cream">
                        کاور
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => removePhoto(index, photoIndex)}
                      className="absolute end-0.5 top-0.5 grid h-6 w-6 place-items-center rounded-full bg-white/85 text-red-700 transition hover:bg-red-600 hover:text-white"
                      aria-label={`حذف عکس ${photoIndex + 1} از پک ${index + 1}`}
                    >
                      <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                        <path d="M6 6l12 12M18 6L6 18" />
                      </svg>
                    </button>
                    {photoIndex > 0 && (
                      <button
                        type="button"
                        onClick={() => makeCover(index, photoIndex)}
                        className="absolute start-0.5 top-0.5 rounded-full bg-white/85 px-1.5 py-0.5 text-[0.55rem] text-plum-deep transition hover:bg-plum hover:text-white"
                        aria-label={`انتخاب عکس ${photoIndex + 1} به‌عنوان کاور پک ${index + 1}`}
                      >
                        کاور
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}

            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              <input
                value={drafts[index] ?? ""}
                onChange={(event) =>
                  setDrafts((current) => ({ ...current, [index]: event.target.value }))
                }
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    addPhotoUrl(index);
                  }
                }}
                className="input flex-1 py-1.5 text-[0.75rem]"
                dir="ltr"
                maxLength={500}
                placeholder="https://ik.imagekit.io/…"
                aria-label={`نشانی عکس برای پک ${index + 1}`}
              />
              <button
                type="button"
                onClick={() => addPhotoUrl(index)}
                disabled={
                  !(drafts[index] ?? "").trim() || pack.photos.length >= MAX_PACK_PHOTOS
                }
                className="btn btn-ghost btn-sm"
              >
                افزودن با نشانی
              </button>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
