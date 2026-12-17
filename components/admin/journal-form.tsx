"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import type { JournalPost } from "@/lib/journal";
import { JalaliDatePicker } from "./jalali-date-picker";

interface JournalFormProps {
  post?: JournalPost;
}

export function JournalForm({ post }: JournalFormProps) {
  const router = useRouter();
  const isEdit = Boolean(post);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [titleFa, setTitleFa] = useState(post?.title.fa ?? "");
  const [titleEn, setTitleEn] = useState(post?.title.en ?? "");
  const [titleAr, setTitleAr] = useState(post?.title.ar ?? "");
  const [slug, setSlug] = useState(post?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(Boolean(post));
  const [publishedAt, setPublishedAt] = useState(post?.publishedAt ?? "");
  const [cover, setCover] = useState(post?.cover ?? "");
  const [excerptFa, setExcerptFa] = useState(post?.excerpt.fa ?? "");
  const [excerptEn, setExcerptEn] = useState(post?.excerpt.en ?? "");
  const [excerptAr, setExcerptAr] = useState(post?.excerpt.ar ?? "");
  const [bodyFa, setBodyFa] = useState(post?.body.fa.join("\n\n") ?? "");
  const [bodyEn, setBodyEn] = useState(post?.body.en.join("\n\n") ?? "");
  const [bodyAr, setBodyAr] = useState(post?.body.ar.join("\n\n") ?? "");

  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const localSlug = (input: string) =>
    input
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9\u0600-\u06FF]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 90);

  const handleTitleFa = (value: string) => {
    setTitleFa(value);
    if (!slugTouched) setSlug(localSlug(value));
  };

  const uploadCover = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploading(true);
    setError(null);
    try {
      const form = new FormData();
      form.append("files", files[0]);
      const response = await fetch("/api/admin/upload", { method: "POST", body: form });
      const data = (await response.json().catch(() => null)) as
        | { urls?: string[]; error?: string }
        | null;
      if (!response.ok || !data?.urls?.[0]) {
        throw new Error(data?.error ?? "آپلود تصویر ناموفق بود.");
      }
      setCover(data.urls[0]);
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "آپلود ناموفق بود.");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    setSaving(true);
    const payload = {
      titleFa,
      titleEn,
      titleAr,
      slug: slug || localSlug(titleFa),
      publishedAt: publishedAt || undefined,
      cover,
      excerptFa,
      excerptEn,
      excerptAr,
      bodyFa,
      bodyEn,
      bodyAr,
    };

    try {
      const response = await fetch(
        isEdit ? `/api/admin/journal/${post!.id}` : "/api/admin/journal",
        {
          method: isEdit ? "PATCH" : "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      const data = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) {
        setError(data?.error ?? "ذخیرهٔ ژورنال ناموفق بود.");
        return;
      }
      router.push("/admin/journal");
      router.refresh();
    } catch {
      setError("ارتباط با سرور برقرار نشد.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="mx-auto max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href="/admin/journal"
            className="inline-flex items-center gap-1.5 text-xs text-ink-soft transition hover:text-plum"
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 12h14" />
              <path d="m13 6 6 6-6 6" />
            </svg>
            بازگشت به ژورنال
          </Link>
          <h1 className="mt-2 text-[1.65rem] leading-tight text-plum-deep">
            {isEdit ? "ویرایش پست ژورنال" : "پست جدید ژورنال"}
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/admin/journal" className="btn btn-ghost btn-sm">
            انصراف
          </Link>
          <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
            {saving ? "در حال ذخیره…" : isEdit ? "ذخیرهٔ تغییرات" : "ثبت پست"}
          </button>
        </div>
      </div>

      {error && (
        <p role="alert" className="mt-6 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-[0.82rem] leading-6 text-red-700">
          {error}
        </p>
      )}

      <div className="mt-6 space-y-6">
        <section className="rounded-3xl border border-plum/10 bg-white/80 p-5 md:p-6">
          <h2 className="text-sm font-semibold text-plum-deep">اطلاعات اصلی</h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div className="field sm:col-span-2">
              <label className="label">عنوان فارسی</label>
              <input className="input" value={titleFa} onChange={(e) => handleTitleFa(e.target.value)} required />
            </div>
            <div className="field">
              <label className="label">عنوان انگلیسی</label>
              <input className="input" value={titleEn} onChange={(e) => setTitleEn(e.target.value)} dir="ltr" />
            </div>
            <div className="field">
              <label className="label">عنوان عربی</label>
              <input className="input" value={titleAr} onChange={(e) => setTitleAr(e.target.value)} />
            </div>
            <div className="field">
              <label className="label">نشانی صفحه (slug)</label>
              <input
                className="input"
                dir="ltr"
                value={slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setSlug(e.target.value);
                }}
              />
            </div>
            <div className="field">
              <label className="label">تاریخ انتشار</label>
              <JalaliDatePicker value={publishedAt} onChange={setPublishedAt} />
              <p className="text-[0.68rem] text-ink-soft/70">
                تاریخ شمسی انتخاب کنید؛ همان تاریخ ذخیره و در سایت هم شمسی نمایش داده
                می‌شود.
              </p>
            </div>
            <div className="field sm:col-span-2">
              <label className="label">تصویر کاور</label>
              <div className="flex items-center gap-2">
                <input className="input" dir="ltr" value={cover} onChange={(e) => setCover(e.target.value)} placeholder="/images/..." />
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => uploadCover(e.target.files)}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                  className="shrink-0 rounded-xl border border-plum/15 px-3 py-2 text-[0.7rem] text-plum transition hover:bg-lilac-soft"
                >
                  {uploading ? "در حال آپلود…" : "آپلود"}
                </button>
              </div>
            </div>
          </div>
        </section>

        <section className="rounded-3xl border border-plum/10 bg-white/80 p-5 md:p-6">
          <h2 className="text-sm font-semibold text-plum-deep">چکیده</h2>
          <div className="mt-4 grid gap-4">
            <textarea className="textarea" rows={3} placeholder="چکیدهٔ فارسی" value={excerptFa} onChange={(e) => setExcerptFa(e.target.value)} />
            <textarea className="textarea" rows={3} placeholder="Excerpt (English)" value={excerptEn} onChange={(e) => setExcerptEn(e.target.value)} dir="ltr" />
            <textarea className="textarea" rows={3} placeholder="ملخص (العربية)" value={excerptAr} onChange={(e) => setExcerptAr(e.target.value)} />
          </div>
        </section>

        <section className="rounded-3xl border border-plum/10 bg-white/80 p-5 md:p-6">
          <h2 className="text-sm font-semibold text-plum-deep">متن</h2>
          <p className="mt-1 text-[0.72rem] text-ink-soft">پاراگراف‌ها را با یک خط خالی جدا کنید.</p>
          <div className="mt-4 grid gap-4">
            <textarea className="textarea" rows={8} placeholder="متن فارسی" value={bodyFa} onChange={(e) => setBodyFa(e.target.value)} required />
            <textarea className="textarea" rows={8} placeholder="English body" value={bodyEn} onChange={(e) => setBodyEn(e.target.value)} dir="ltr" />
            <textarea className="textarea" rows={8} placeholder="النص العربي" value={bodyAr} onChange={(e) => setBodyAr(e.target.value)} />
          </div>
        </section>
      </div>
    </form>
  );
}