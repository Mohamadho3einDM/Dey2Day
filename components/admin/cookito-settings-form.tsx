"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  MAX_COOKITO_TOPPINGS,
  MAX_LIMIT_TOPPINGS,
  isBuiltinTopping,
  newToppingId,
  type CookitoConfig,
  type CookitoToppingConfig,
} from "@/lib/cookito-config";

interface CookitoSettingsFormProps {
  initial: CookitoConfig;
}

/**
 * «تنظیمات کوکیتو»: how many toppings a visitor may pick and the topping
 * list itself — names in three languages, dot colour, picture choice and
 * on/off. A topping that is switched off stays saved; it only disappears
 * from the public builder. Custom toppings land on the cookie as a
 * coloured dot-cluster piece.
 */
export function CookitoSettingsForm({ initial }: CookitoSettingsFormProps) {
  const router = useRouter();
  const [toppings, setToppings] = useState<CookitoToppingConfig[]>(initial.toppings);
  const [maxToppings, setMaxToppings] = useState(initial.maxToppings);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const enabledCount = toppings.filter((topping) => topping.enabled).length;
  const effectiveMax = Math.min(
    Math.max(1, Math.min(MAX_LIMIT_TOPPINGS, maxToppings || 1)),
    Math.max(1, enabledCount),
  );

  const markChanged = () => {
    setSaved(false);
    setError(null);
  };

  const update = (index: number, patch: Partial<CookitoToppingConfig>) => {
    markChanged();
    setToppings((rows) => rows.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  };

  const remove = (index: number) => {
    markChanged();
    setToppings((rows) => rows.filter((_, i) => i !== index));
  };

  const add = () => {
    if (toppings.length >= MAX_COOKITO_TOPPINGS) return;
    markChanged();
    setToppings((rows) => [
      ...rows,
      {
        id: newToppingId(rows.map((row) => row.id)),
        fa: "",
        en: "",
        ar: "",
        enabled: true,
        color: "#8a5a2b",
      },
    ]);
  };

  const restore = () => {
    if (!window.confirm("تنظیمات کوکیتو به حالت پیش‌فرض برگردد؟ (۱۲ تاپینگ فعلی و حداکثر ۶ تاپینگ)")) return;
    markChanged();
    setToppings(initial.toppings);
    setMaxToppings(initial.maxToppings);
  };

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      const response = await fetch("/api/admin/cookito", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ maxToppings, toppings }),
      });
      const data = (await response.json().catch(() => null)) as
        | { config?: CookitoConfig; error?: string }
        | null;
      if (!response.ok) {
        setError(data?.error ?? "ذخیرهٔ تنظیمات کوکیتو ناموفق بود.");
        return;
      }
      if (data?.config) {
        setToppings(data.config.toppings);
        setMaxToppings(data.config.maxToppings);
      }
      setSaved(true);
      router.refresh();
    } catch {
      setError("ارتباط با سرور برقرار نشد.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-6">
      <section className="rounded-3xl border border-plum/10 bg-white/80 p-5 md:p-6">
        <div className="border-b border-plum/8 pb-4">
          <h2 className="text-sm font-semibold text-plum-deep">حداکثر تعداد تاپینگ</h2>
          <p className="mt-1 text-[0.72rem] leading-6 text-ink-soft">
            مشتری حداکثر چند تاپینگ می‌تواند روی کوکی‌اش انتخاب کند؟ بین ۱ تا {MAX_LIMIT_TOPPINGS}.
            اگر کمتر از تعداد تاپینگ‌های فعال باشد، به تعداد تاپینگ‌های فعال محدود می‌شود.
          </p>
        </div>

        <div className="mt-4 flex max-w-xs items-center gap-3">
          <input
            type="number"
            min={1}
            max={MAX_LIMIT_TOPPINGS}
            value={maxToppings}
            onChange={(event) => {
              markChanged();
              setMaxToppings(Number(event.target.value));
            }}
            className="input"
            aria-label="حداکثر تعداد تاپینگ"
          />
          <span className="text-[0.75rem] whitespace-nowrap text-ink-soft">
            تاپینگ فعال: {enabledCount} — سقف مؤثر: {effectiveMax}
          </span>
        </div>
      </section>

      <section className="rounded-3xl border border-plum/10 bg-white/80 p-5 md:p-6">
        <div className="border-b border-plum/8 pb-4">
          <h2 className="text-sm font-semibold text-plum-deep">تاپینگ‌ها</h2>
          <p className="mt-1 text-[0.72rem] leading-6 text-ink-soft">
            نام هر تاپینگ در سه زبان، رنگ نقطه‌اش در صفحهٔ ساخت کوکی و فعال یا غیرفعال بودنش را
            اینجا عوض کنید. تاپینگ غیرفعال از صفحهٔ عمومی حذف می‌شود ولی تنظیماتش می‌ماند.
            تاپینگ‌های سفارشی در صفحهٔ کوکی با چند نقطهٔ رنگی نشان داده می‌شوند.
          </p>
        </div>

        <div className="mt-5 space-y-3">
          {toppings.map((topping, index) => {
            const builtin = isBuiltinTopping(topping.id);
            return (
              <div
                key={topping.id}
                className={`rounded-2xl border p-3 transition ${topping.enabled ? "border-plum/10 bg-cream/60" : "border-plum/5 bg-cream/30 opacity-70"}`}
              >
                <div className="flex flex-wrap items-center gap-3">
                  <span
                    aria-hidden="true"
                    className="grid h-9 w-9 shrink-0 place-items-center rounded-full ring-1 ring-black/10"
                    style={{ background: `linear-gradient(145deg, ${topping.color}, ${topping.color}cc)` }}
                  >
                    <span className="h-2.5 w-2.5 rounded-full bg-white/55" />
                  </span>

                  <label className="flex items-center gap-2 text-[0.74rem] text-ink-soft">
                    <input
                      type="checkbox"
                      checked={topping.enabled}
                      onChange={(event) => update(index, { enabled: event.target.checked })}
                      className="h-4 w-4 accent-plum"
                      aria-label={`فعال بودن ${topping.fa || topping.en || "تاپینگ"}`}
                    />
                    فعال در صفحهٔ عمومی
                  </label>

                  <span className="text-[0.68rem] text-ink-soft/70" dir="ltr">
                    {topping.id}
                  </span>

                  <input
                    type="color"
                    value={topping.color}
                    onChange={(event) => update(index, { color: event.target.value })}
                    className="ms-auto h-9 w-12 cursor-pointer rounded-lg border border-plum/15 bg-white p-1"
                    aria-label={`رنگ ${topping.fa || "تاپینگ"}`}
                  />

                  {!builtin && (
                    <button
                      type="button"
                      onClick={() => remove(index)}
                      className="text-[0.7rem] font-medium text-red-600 transition hover:text-red-700"
                    >
                      حذف این تاپینگ
                    </button>
                  )}
                </div>

                <div className="mt-3 grid gap-2 sm:grid-cols-3">
                  <label className="block">
                    <span className="label">نام فارسی</span>
                    <input
                      value={topping.fa}
                      onChange={(event) => update(index, { fa: event.target.value })}
                      maxLength={60}
                      placeholder="مثلاً چیپس شکلات"
                      className="input mt-1"
                    />
                  </label>
                  <label className="block">
                    <span className="label">نام انگلیسی</span>
                    <input
                      value={topping.en}
                      onChange={(event) => update(index, { en: event.target.value })}
                      maxLength={60}
                      dir="ltr"
                      placeholder="Chocolate chips"
                      className="input mt-1"
                    />
                  </label>
                  <label className="block">
                    <span className="label">نام عربی</span>
                    <input
                      value={topping.ar}
                      onChange={(event) => update(index, { ar: event.target.value })}
                      maxLength={60}
                      placeholder="رقائق الشوكولاتة"
                      className="input mt-1"
                    />
                  </label>
                </div>

                {builtin ? (
                  <p className="mt-2 text-[0.68rem] leading-5 text-ink-soft/70">
                    تصویر این تاپینگ در صفحهٔ ساخت کوکی ثابت است؛ برای تغییر فقط فعال/غیرفعالش کنید یا نام و رنگش را عوض کنید.
                  </p>
                ) : (
                  <p className="mt-2 text-[0.68rem] leading-5 text-ink-soft/70">
                    این تاپینگ سفارشی است و در صفحهٔ کوکی به‌صورت چند نقطهٔ رنگی (با رنگ بالا) روی کوکی می‌نشیند.
                  </p>
                )}
              </div>
            );
          })}
        </div>

        <div className="mt-4 flex items-center gap-3">
          {toppings.length < MAX_COOKITO_TOPPINGS ? (
            <button
              type="button"
              onClick={add}
              className="rounded-full border border-plum/25 px-4 py-2 text-[0.78rem] font-semibold text-plum-deep transition hover:bg-plum hover:text-white"
            >
              + افزودن تاپینگ
            </button>
          ) : (
            <p className="text-[0.7rem] text-ink-soft">حداکثر {MAX_COOKITO_TOPPINGS} تاپینگ مجاز است.</p>
          )}
          <button
            type="button"
            onClick={restore}
            className="text-[0.75rem] font-medium text-ink-soft transition hover:text-plum"
          >
            برگرداندن تنظیماتِ بازشده به حالت اولیه
          </button>
        </div>
      </section>

      {error && (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-[0.8rem] leading-6 text-red-700">
          {error}
        </p>
      )}

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-plum/10 bg-cream/95 px-5 py-3 backdrop-blur lg:ps-[288px]">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-4">
          <p className="text-[0.72rem] text-ink-soft" aria-live="polite">
            {saved ? "تغییرات ذخیره شد و در صفحهٔ کوکیتو اعمال شد." : "تغییرات بلافاصله در صفحهٔ «کوکی خودتو بساز» دیده می‌شود."}
          </p>
          <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
            {saving ? "در حال ذخیره…" : "ذخیرهٔ تنظیمات کوکیتو"}
          </button>
        </div>
      </div>
    </form>
  );
}
