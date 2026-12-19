"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useRef, useState } from "react";
import { parseMoney } from "@/lib/accounting/utils";
import { joinUnits, splitUnits, toLatinDigits } from "@/lib/format";
import type { MediaType, Product } from "@/lib/types";
import { JalaliDatePicker } from "./jalali-date-picker";
import { DeleteProductButton } from "./delete-product-button";
import { RichTextEditor } from "./rich-text-editor";

interface ProductFormProps {
  product?: Product;
  categories: string[];
}

interface MediaDraft {
  key: string;
  type: MediaType;
  url: string;
}

/** Selling units the panel offers as one-click chips. */
const UNIT_OPTIONS = [
  "عدد",
  "باکس۸تایی",
  "باکس ۱۶تایی",
  "کیلوگرم",
];

const NEW_CATEGORY = "__new__";

/** Latin digits with a comma every three digits, e.g. 850000 → 850,000. */
function groupDigits(value: string): string {
  const digits = toLatinDigits(value).replace(/[^\d]/g, "").replace(/^0+(?=\d)/, "");
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

function makeKey(): string {
  return Math.random().toString(36).slice(2, 10);
}

function localSlug(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 90);
}

function Toggle({
  checked,
  onChange,
  label,
  description,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  label: string;
  description: string;
}) {
  return (
    <div className="flex items-start justify-between gap-3 py-3">
      <div>
        <p className="text-[0.82rem] font-medium text-ink">{label}</p>
        <p className="mt-1 text-[0.7rem] leading-5 text-ink-soft">{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={`relative mt-1 h-6 w-11 shrink-0 rounded-full transition-colors duration-300 ${
          checked ? "bg-plum" : "bg-plum/15"
        }`}
      >
        <span
          className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-all duration-300 ${
            checked ? "start-[22px]" : "start-0.5"
          }`}
        />
      </button>
    </div>
  );
}

export function ProductForm({ product, categories }: ProductFormProps) {
  const router = useRouter();
  const isEdit = Boolean(product);
  const categoryListId = useId();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [title, setTitle] = useState(product?.title ?? "");
  const [slug, setSlug] = useState(product?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(Boolean(product));
  const initialCategory = product?.category ?? categories[0] ?? "";
  const [category, setCategory] = useState(initialCategory);
  const [customCategory, setCustomCategory] = useState(
    initialCategory.length > 0 && !categories.includes(initialCategory),
  );
  const [description, setDescription] = useState(product?.description ?? "");
  const [bakingDate, setBakingDate] = useState(product?.bakingDate ?? "");
  const [ingredients, setIngredients] = useState(product?.ingredients ?? "");
  const [bakingHistory, setBakingHistory] = useState(product?.bakingHistory ?? "");
  const [isArchived, setIsArchived] = useState(product?.isArchived ?? false);
  const [isFeatured, setIsFeatured] = useState(product?.isFeatured ?? false);
  const [units, setUnits] = useState<string[]>(() => {
    const initial = splitUnits(product?.unit);
    return initial.length > 0 ? initial : ["عدد"];
  });
  const [unitPrices, setUnitPrices] = useState<Record<string, string>>(() => {
    const initialUnits = splitUnits(product?.unit);
    const list = initialUnits.length > 0 ? initialUnits : ["عدد"];
    const prices: Record<string, string> = {};
    for (const unit of list) {
      const value = product?.unitPrices?.[unit];
      prices[unit] =
        value && value > 0
          ? groupDigits(String(value))
          : product && product.salePrice > 0
            ? groupDigits(String(product.salePrice))
            : "";
    }
    return prices;
  });
  const [sku, setSku] = useState(product?.sku ?? "");
  const [media, setMedia] = useState<MediaDraft[]>(
    product?.media.map((item) => ({
      key: item.id,
      type: item.type,
      url: item.url,
    })) ?? [],
  );

  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleTitle = (value: string) => {
    setTitle(value);
    if (!slugTouched) setSlug(localSlug(value));
  };

  /** Every chip the form shows: the fixed list plus any unit already saved. */
  const unitChoices = [
    ...UNIT_OPTIONS,
    ...units.filter((item) => !UNIT_OPTIONS.includes(item)),
  ];

  const toggleUnit = (item: string) => {
    setUnits((current) => {
      if (!current.includes(item)) {
        setUnitPrices((prices) => ({
          ...prices,
          [item]: prices[item] ?? "",
        }));
        return [...current, item];
      }
      // Keep at least one unit on every product.
      if (current.length === 1) return current;
      setUnitPrices((prices) => {
        const next = { ...prices };
        delete next[item];
        return next;
      });
      return current.filter((entry) => entry !== item);
    });
  };

  const updateMedia = (key: string, patch: Partial<MediaDraft>) => {
    setMedia((items) =>
      items.map((item) => (item.key === key ? { ...item, ...patch } : item)),
    );
  };

  const moveMedia = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= media.length) return;
    setMedia((items) => {
      const next = [...items];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const uploadFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploading(true);
    setError(null);

    try {
      const form = new FormData();
      Array.from(files)
        .slice(0, 8)
        .forEach((file) => form.append("files", file));

      const response = await fetch("/api/admin/upload", { method: "POST", body: form });
      const data = (await response.json().catch(() => null)) as
        | { urls?: string[]; error?: string }
        | null;

      if (!response.ok || !data?.urls) {
        throw new Error(data?.error ?? "آپلود تصاویر ناموفق بود.");
      }

      setMedia((items) => [
        ...items,
        ...data.urls!.map((url) => ({ key: makeKey(), type: "image" as MediaType, url })),
      ]);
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

    if (title.trim().length < 2) {
      setError("عنوان محصول را وارد کنید.");
      return;
    }
    if (!category.trim()) {
      setError("دسته‌بندی محصول را وارد کنید.");
      return;
    }
    const hasPrice = units.some((unit) => parseMoney(unitPrices[unit] ?? "") > 0);
    if (!isArchived && !hasPrice) {
      setError("قیمت فروش را برای حداقل یک واحد وارد کنید. محصول فعال بدون قیمت در فاکتور استفاده نمی‌شود.");
      return;
    }

    setSaving(true);
    const payload = {
      title,
      slug: slug || localSlug(title),
      category,
      description,
      bakingDate: bakingDate || null,
      ingredients,
      bakingHistory,
      isArchived,
      isFeatured,
      salePrice: (() => {
        for (const unit of units) {
          const price = parseMoney(unitPrices[unit] ?? "");
          if (price > 0) return price;
        }
        return 0;
      })(),
      unitPrices: Object.fromEntries(
        units.map((unit) => [unit, parseMoney(unitPrices[unit] ?? "")]),
      ),
      unit: joinUnits(units),
      sku,
      media: media
        .filter((item) => item.url.trim())
        .map((item) => ({ type: item.type, url: item.url.trim() })),
    };

    try {
      const response = await fetch(
        isEdit ? `/api/admin/products/${product!.id}` : "/api/admin/products",
        {
          method: isEdit ? "PATCH" : "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      const data = (await response.json().catch(() => null)) as { error?: string } | null;

      if (!response.ok) {
        setError(data?.error ?? "ذخیرهٔ محصول ناموفق بود.");
        return;
      }

      router.push("/admin");
      router.refresh();
    } catch {
      setError("ارتباط با سرور برقرار نشد.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="mx-auto max-w-5xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 text-xs text-ink-soft transition hover:text-plum"
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 12h14" />
              <path d="m13 6 6 6-6 6" />
            </svg>
            بازگشت به داشبورد
          </Link>
          <h1 className="mt-2 text-[1.65rem] leading-tight text-plum-deep">
            {isEdit ? "ویرایش محصول" : "ثبت محصول جدید"}
          </h1>
          <p className="mt-1.5 text-sm text-ink-soft">
            {isEdit
              ? "تغییرات پس از ذخیره بلافاصله در آرشیو عمومی دیده می‌شود."
              : "یک دستور تازه به دفتر قنادی اضافه کنید."}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link href="/admin" className="btn btn-ghost btn-sm">
            انصراف
          </Link>
          <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
            {saving ? "در حال ذخیره…" : isEdit ? "ذخیرهٔ تغییرات" : "ثبت محصول"}
          </button>
        </div>
      </div>

      {error && (
        <p
          role="alert"
          className="mt-6 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-[0.82rem] leading-6 text-red-700"
        >
          {error}
        </p>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.4fr_0.6fr]">
        <div className="space-y-6">
          {/* Identity */}
          <section className="rounded-3xl border border-plum/10 bg-white/80 p-5 shadow-[0_18px_40px_-38px_rgba(74,18,70,0.5)] md:p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-plum-deep">اطلاعات اصلی</h2>
              <span className="text-[0.65rem] tracking-[0.16em] text-ink-soft/50">IDENTITY</span>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div className="field sm:col-span-2">
                <label htmlFor="title" className="label">
                  عنوان محصول
                </label>
                <input
                  id="title"
                  value={title}
                  onChange={(event) => handleTitle(event.target.value)}
                  className="input"
                  placeholder="مثلاً کیک بنفشهٔ دی"
                  required
                />
              </div>

              <div className="field">
                <label htmlFor="slug" className="label">
                  نشانی صفحه (slug)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="slug"
                    value={slug}
                    onChange={(event) => {
                      setSlugTouched(true);
                      setSlug(event.target.value);
                    }}
                    className="input"
                    dir="ltr"
                    placeholder="kik-banafshe"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setSlug(localSlug(title));
                      setSlugTouched(true);
                    }}
                    className="shrink-0 rounded-xl border border-plum/15 px-3 py-2 text-[0.7rem] text-plum transition hover:bg-lilac-soft"
                    title="ساخت نشانی از عنوان"
                  >
                    بازسازی
                  </button>
                </div>
                <p className="text-[0.68rem] text-ink-soft/70" dir="ltr">
                  /products/{slug || "…"}
                </p>
              </div>

              <div className="field">
                <label htmlFor="category" className="label">
                  دسته‌بندی
                </label>
                {customCategory || categories.length === 0 ? (
                  <div className="flex items-center gap-2">
                    <input
                      id="category"
                      value={category}
                      onChange={(event) => setCategory(event.target.value)}
                      className="input"
                      placeholder="نام دستهٔ تازه"
                      list={categoryListId}
                      required
                    />
                    {categories.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setCustomCategory(false);
                          setCategory(categories[0] ?? "");
                        }}
                        className="shrink-0 rounded-xl border border-plum/15 px-3 py-2 text-[0.7rem] text-plum transition hover:bg-lilac-soft"
                      >
                        فهرست
                      </button>
                    )}
                  </div>
                ) : (
                  <select
                    id="category"
                    value={category}
                    onChange={(event) => {
                      if (event.target.value === NEW_CATEGORY) {
                        setCustomCategory(true);
                        setCategory("");
                        return;
                      }
                      setCategory(event.target.value);
                    }}
                    className="select"
                    required
                  >
                    {categories.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                    <option value={NEW_CATEGORY}>دستهٔ تازه…</option>
                  </select>
                )}
                <datalist id={categoryListId}>
                  {categories.map((item) => (
                    <option key={item} value={item} />
                  ))}
                </datalist>
                <p className="text-[0.68rem] leading-5 text-ink-soft/70">
                  فهرست بالا همهٔ دسته‌بندی‌های پنل را نشان می‌دهد. با گزینهٔ «دستهٔ تازه…»
                  می‌توانید نام تازه بنویسید؛ خودکار به فهرست اضافه می‌شود.
                </p>
              </div>


              <div className="field sm:col-span-2">
                <span className="label">واحد فروش</span>
                <div className="flex flex-wrap gap-2" role="group" aria-label="واحد فروش">
                  {unitChoices.map((item) => {
                    const active = units.includes(item);
                    return (
                      <button
                        key={item}
                        type="button"
                        aria-pressed={active}
                        onClick={() => toggleUnit(item)}
                        className={`rounded-xl border px-3 py-1.5 text-[0.75rem] transition ${
                          active
                            ? "border-plum bg-plum text-white"
                            : "border-plum/15 text-ink-soft hover:bg-lilac-soft hover:text-plum-deep"
                        }`}
                      >
                        {item}
                      </button>
                    );
                  })}
                </div>
                <p className="text-[0.68rem] leading-5 text-ink-soft/70">
                  می‌توانید چند واحد را هم‌زمان انتخاب کنید؛ مثلاً «عدد» و «باکس۸تایی» و
                  «باکس ۱۶تایی». حداقل یک واحد باید انتخاب شود.
                </p>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  {units.map((unit) => (
                    <div key={unit} className="field">
                      <label className="label">
                        قیمت برای «{unit}» (تومان)
                      </label>
                      <input
                        value={unitPrices[unit] ?? ""}
                        onChange={(event) =>
                          setUnitPrices((prices) => ({
                            ...prices,
                            [unit]: groupDigits(event.target.value),
                          }))
                        }
                        className="input"
                        inputMode="numeric"
                        dir="ltr"
                        placeholder="850,000"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="field sm:col-span-2">
                <label htmlFor="sku" className="label">
                  کد محصول <span className="font-normal text-ink-soft/60">(اختیاری)</span>
                </label>
                <input
                  id="sku"
                  value={sku}
                  onChange={(event) => setSku(event.target.value)}
                  className="input"
                  dir="ltr"
                  placeholder="DEY-CK-01"
                  maxLength={40}
                />
              </div>
            </div>
          </section>

          {/* Description */}
          <section className="rounded-3xl border border-plum/10 bg-white/80 p-5 shadow-[0_18px_40px_-38px_rgba(74,18,70,0.5)] md:p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-plum-deep">توضیحات محصول</h2>
              <span className="text-[0.65rem] tracking-[0.16em] text-ink-soft/50">STORY</span>
            </div>
            <p className="mt-1.5 text-[0.72rem] text-ink-soft">
              متن با قالب‌بندی ذخیره می‌شود و در صفحهٔ محصول نمایش داده می‌شود.
            </p>
            <div className="mt-4">
              <RichTextEditor value={description} onChange={setDescription} />
            </div>
          </section>

          {/* Baking record */}
          <section className="rounded-3xl border border-plum/10 bg-white/80 p-5 shadow-[0_18px_40px_-38px_rgba(74,18,70,0.5)] md:p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-plum-deep">شناسنامهٔ پخت</h2>
              <span className="text-[0.65rem] tracking-[0.16em] text-ink-soft/50">BAKING</span>
            </div>

            <div className="mt-5 grid gap-4">
              <div className="field max-w-xs">
                <label htmlFor="baking-date" className="label">
                  تاریخ پخت
                </label>
                <JalaliDatePicker id="baking-date" value={bakingDate ?? ""} onChange={setBakingDate} />
                <p className="text-[0.68rem] text-ink-soft/70">
                  تاریخ شمسی انتخاب کنید؛ همان تاریخ ذخیره و در سایت هم شمسی نمایش داده
                  می‌شود.
                </p>
              </div>

              <div className="field">
                <label htmlFor="ingredients" className="label">
                  مواد اولیه <span className="font-normal text-ink-soft/60">(هر مورد در یک خط)</span>
                </label>
                <textarea
                  id="ingredients"
                  value={ingredients}
                  onChange={(event) => setIngredients(event.target.value)}
                  className="textarea"
                  rows={6}
                  placeholder={"آرد بادام\nکرهٔ حیوانی\nشربت گل بنفشه"}
                />
              </div>

              <div className="field">
                <label htmlFor="baking-history" className="label">
                  تاریخچه و روند پخت
                </label>
                <textarea
                  id="baking-history"
                  value={bakingHistory}
                  onChange={(event) => setBakingHistory(event.target.value)}
                  className="textarea"
                  rows={7}
                  placeholder="داستان این دستور، منشأ آن و آنچه در آشپزخانه گذشته است…"
                />
                <p className="text-[0.68rem] text-ink-soft/70">
                  برای جداکردن پاراگراف‌ها یک خط خالی بگذارید.
                </p>
              </div>
            </div>
          </section>

          {/* Media */}
          <section className="rounded-3xl border border-plum/10 bg-white/80 p-5 shadow-[0_18px_40px_-38px_rgba(74,18,70,0.5)] md:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-plum-deep">رسانه‌ها</h2>
                <p className="mt-1 text-[0.72rem] text-ink-soft">
                  تصاویر و ویدیوها به همین ترتیب در گالری محصول نمایش داده می‌شوند.
                </p>
              </div>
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
                  disabled={uploading}
                  className="btn btn-ghost btn-sm"
                >
                  {uploading ? "در حال آپلود…" : "آپلود تصویر"}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setMedia((items) => [
                      ...items,
                      { key: makeKey(), type: "image", url: "" },
                    ])
                  }
                  className="btn btn-primary btn-sm"
                >
                  افزودن رسانه
                </button>
              </div>
            </div>

            <div className="mt-5 space-y-3">
              {media.length === 0 && (
                <div className="rounded-2xl border border-dashed border-plum/20 bg-cream/50 px-4 py-8 text-center text-[0.8rem] text-ink-soft">
                  هنوز رسانه‌ای اضافه نشده است. یک تصویر آپلود کنید یا نشانی ویدیو را وارد کنید.
                </div>
              )}

              {media.map((item, index) => (
                <div
                  key={item.key}
                  className="rounded-2xl border border-plum/10 bg-cream/40 p-3"
                >
                  <div className="flex flex-wrap items-start gap-3">
                    <div className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-xl border border-plum/10 bg-lilac-soft/70">
                      {item.type === "image" && item.url ? (
                        <img src={item.url} alt="پیش‌نمایش رسانه" className="h-full w-full object-cover" />
                      ) : (
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" className="text-plum/50" aria-hidden="true">
                          <path d="M8 5v14l11-7z" />
                        </svg>
                      )}
                    </div>

                    <div className="grid min-w-[200px] flex-1 gap-2 sm:grid-cols-[110px_1fr]">
                      <select
                        value={item.type}
                        onChange={(event) =>
                          updateMedia(item.key, { type: event.target.value as MediaType })
                        }
                        className="select py-2 text-[0.8rem]"
                        aria-label="نوع رسانه"
                      >
                        <option value="image">تصویر</option>
                        <option value="video">ویدیو</option>
                      </select>
                      <input
                        value={item.url}
                        onChange={(event) => updateMedia(item.key, { url: event.target.value })}
                        className="input py-2 text-[0.8rem]"
                        dir="ltr"
                        placeholder={
                          item.type === "video"
                            ? "لینک یوتیوب، ویمئو یا فایل mp4"
                            : "https://ik.imagekit.io/…"
                        }
                        aria-label="نشانی رسانه"
                      />
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => moveMedia(index, -1)}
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
                        onClick={() => moveMedia(index, 1)}
                        disabled={index === media.length - 1}
                        className="grid h-8 w-8 place-items-center rounded-lg text-ink-soft transition hover:bg-white hover:text-plum disabled:opacity-30"
                        aria-label="جابه‌جایی به بعد"
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                          <path d="m6 9 6 6 6-6" />
                        </svg>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setMedia((items) => items.filter((entry) => entry.key !== item.key))
                        }
                        className="grid h-8 w-8 place-items-center rounded-lg text-red-700/60 transition hover:bg-red-50 hover:text-red-700"
                        aria-label="حذف رسانه"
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

            <p className="mt-4 text-[0.68rem] leading-5 text-ink-soft/70">
              حداکثر ۸ تصویر در هر آپلود، هر تصویر تا ۸ مگابایت. برای ویدیو، لینک یوتیوب یا
              ویمئو یا نشانی مستقیم فایل mp4 را وارد کنید.
            </p>
          </section>
        </div>

        {/* Sidebar */}
        <div className="space-y-6 lg:sticky lg:top-8 lg:self-start">
          <section className="rounded-3xl border border-plum/10 bg-white/80 p-5 shadow-[0_18px_40px_-38px_rgba(74,18,70,0.5)]">
            <h2 className="text-sm font-semibold text-plum-deep">وضعیت انتشار</h2>
            <div className="mt-3 divide-y divide-plum/8">
              <Toggle
                checked={!isArchived}
                onChange={(value) => setIsArchived(!value)}
                label="در ویترین فعال"
                description="اگر خاموش شود، محصول با برچسب «آرشیوی» در آرشیو عمومی می‌ماند."
              />
              <Toggle
                checked={isFeatured}
                onChange={setIsFeatured}
                label="نمایش در منتخب امروز"
                description="حداکثر سه محصول منتخب در صفحهٔ اصلی نمایش داده می‌شوند."
              />
            </div>

            <button type="submit" className="btn btn-primary mt-4 w-full" disabled={saving}>
              {saving ? "در حال ذخیره…" : isEdit ? "ذخیرهٔ تغییرات" : "ثبت محصول"}
            </button>

            {isEdit && product && (
              <div className="mt-3">
                <DeleteProductButton
                  productId={product.id}
                  title={product.title}
                  redirectTo="/admin"
                />
              </div>
            )}
          </section>

          <section className="rounded-3xl border border-plum/10 bg-lilac-soft/40 p-5">
            <h3 className="text-[0.8rem] font-semibold text-plum-deep">یادآوری آرشیو</h3>
            <p className="mt-2 text-[0.72rem] leading-6 text-ink-soft">
              محصولات آرشیوی حذف نمی‌شوند؛ فقط از ویترین فعال خارج می‌شوند تا تاریخ پخت و
              داستانشان برای مرجع باقی بماند.
            </p>
            {isEdit && product && (
              <p className="mt-3 border-t border-plum/10 pt-3 text-[0.68rem] text-ink-soft/80">
                آخرین به‌روزرسانی:{" "}
                {new Date(product.updatedAt).toLocaleDateString("fa-IR")}
              </p>
            )}
          </section>
        </div>
      </div>
    </form>
  );
}
