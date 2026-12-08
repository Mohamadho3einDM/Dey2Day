"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Category } from "@/lib/categories";
import { faNumber } from "@/lib/format";

interface CategoryManagerProps {
  categories: Category[];
}

export function CategoryManager({ categories }: CategoryManagerProps) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [activeOnCreate, setActiveOnCreate] = useState(true);
  const [busy, setBusy] = useState(false);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const resetMessages = () => {
    setError(null);
    setNotice(null);
  };

  const create = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    resetMessages();

    const trimmed = name.trim();
    if (!trimmed) {
      setError("نام دسته را وارد کنید.");
      return;
    }

    setBusy(true);
    try {
      const response = await fetch("/api/admin/categories", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: trimmed, isActive: activeOnCreate }),
      });
      const data = (await response.json().catch(() => null)) as
        | { error?: string }
        | null;

      if (!response.ok) {
        setError(data?.error ?? "ساخت دسته ناموفق بود.");
        return;
      }

      setName("");
      setActiveOnCreate(true);
      setNotice(`دستهٔ «${trimmed}» ساخته شد.`);
      router.refresh();
    } catch {
      setError("ارتباط با سرور برقرار نشد.");
    } finally {
      setBusy(false);
    }
  };

  const toggle = async (category: Category) => {
    resetMessages();
    setPendingId(category.id);
    try {
      const response = await fetch(`/api/admin/categories/${category.id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ isActive: !category.isActive }),
      });
      const data = (await response.json().catch(() => null)) as
        | { error?: string }
        | null;

      if (!response.ok) {
        setError(data?.error ?? "تغییر وضعیت دسته ناموفق بود.");
        return;
      }

      router.refresh();
    } catch {
      setError("ارتباط با سرور برقرار نشد.");
    } finally {
      setPendingId(null);
    }
  };

  const remove = async (category: Category) => {
    resetMessages();

    if (
      !window.confirm(
        `دستهٔ «${category.name}» حذف شود؟ این کار فقط برچسب دسته را پاک می‌کند و به محصولات دست نمی‌زند.`,
      )
    ) {
      return;
    }

    setPendingId(category.id);
    try {
      const response = await fetch(`/api/admin/categories/${category.id}`, {
        method: "DELETE",
      });
      const data = (await response.json().catch(() => null)) as
        | { error?: string }
        | null;

      if (!response.ok) {
        setError(data?.error ?? "حذف دسته ناموفق بود.");
        return;
      }

      setNotice(`دستهٔ «${category.name}» حذف شد.`);
      router.refresh();
    } catch {
      setError("ارتباط با سرور برقرار نشد.");
    } finally {
      setPendingId(null);
    }
  };

  return (
    <div className="mt-7 space-y-6">
      <section className="rounded-3xl border border-plum/10 bg-white/80 p-5 md:p-6">
        <h2 className="text-sm font-semibold text-plum-deep">دستهٔ تازه</h2>
        <p className="mt-1 text-[0.72rem] leading-6 text-ink-soft">
          دستهٔ ساخته‌شده در فیلتر آرشیو، بخش فصل‌های صفحهٔ اصلی و فهرست دسته‌های فرم محصول
          دیده می‌شود.
        </p>

        <form onSubmit={create} className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            className="input flex-1"
            placeholder="مثلاً براونی، تارت، نان صبحانه…"
            maxLength={48}
            aria-label="نام دستهٔ تازه"
          />

          <button
            type="button"
            role="switch"
            aria-checked={activeOnCreate}
            aria-label="نمایش دسته در سایت"
            onClick={() => setActiveOnCreate((value) => !value)}
            className={`relative h-6 w-11 shrink-0 rounded-full transition-colors duration-300 ${
              activeOnCreate ? "bg-goose" : "bg-plum/20"
            }`}
          >
            <span
              className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-all duration-300 ${
                activeOnCreate ? "start-[22px]" : "start-0.5"
              }`}
            />
          </button>
          <span className="text-[0.72rem] text-ink-soft sm:w-16">
            {activeOnCreate ? "فعال" : "غیرفعال"}
          </span>

          <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
            {busy ? "در حال ساخت…" : "افزودن دسته"}
          </button>
        </form>

        {(error || notice) && (
          <p
            role="alert"
            className={`mt-4 rounded-xl border px-3.5 py-2.5 text-[0.78rem] leading-6 ${
              error
                ? "border-red-200 bg-red-50 text-red-700"
                : "border-goose/30 bg-mint/40 text-plum-deep"
            }`}
          >
            {error ?? notice}
          </p>
        )}
      </section>

      <section className="overflow-hidden rounded-3xl border border-plum/10 bg-white/80">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-plum/8 px-5 py-4">
          <h2 className="text-sm font-semibold text-plum-deep">همهٔ دسته‌ها</h2>
          <span className="text-[0.7rem] text-ink-soft">
            {faNumber(categories.length)} دسته
          </span>
        </div>

        {categories.length > 0 ? (
          <ul className="divide-y divide-plum/6 px-5">
            {categories.map((category) => {
              const pending = pendingId === category.id;
              return (
                <li
                  key={category.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-4"
                >
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2 text-[0.88rem] font-medium text-ink">
                      {category.name}
                      {!category.isActive && (
                        <span className="rounded-full bg-plum/10 px-2 py-0.5 text-[0.6rem] text-plum/70">
                          پنهان در سایت
                        </span>
                      )}
                    </p>
                    <p className="mt-1 text-[0.7rem] text-ink-soft">
                      {faNumber(category.productCount)} محصول
                    </p>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={category.isActive}
                      aria-label={
                        category.isActive
                          ? `غیرفعال‌کردن دستهٔ ${category.name}`
                          : `فعال‌کردن دستهٔ ${category.name}`
                      }
                      onClick={() => toggle(category)}
                      disabled={pending}
                      className={`relative h-6 w-11 shrink-0 rounded-full transition-colors duration-300 disabled:opacity-50 ${
                        category.isActive ? "bg-goose" : "bg-plum/20"
                      }`}
                    >
                      <span
                        className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-all duration-300 ${
                          category.isActive ? "start-[22px]" : "start-0.5"
                        }`}
                      />
                    </button>
                    <span
                      className={`w-12 text-[0.7rem] font-medium ${
                        category.isActive ? "text-goose" : "text-plum/60"
                      }`}
                    >
                      {category.isActive ? "فعال" : "غیرفعال"}
                    </span>

                    <button
                      type="button"
                      onClick={() => remove(category)}
                      disabled={pending}
                      className="grid h-8 w-8 place-items-center rounded-lg text-red-700/70 transition hover:bg-red-50 hover:text-red-700 disabled:opacity-40"
                      aria-label={`حذف دستهٔ ${category.name}`}
                      title="حذف دسته"
                    >
                      <svg
                        width="15"
                        height="15"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.7"
                        strokeLinecap="round"
                        aria-hidden="true"
                      >
                        <path d="M4 7h16" />
                        <path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
                        <path d="M6 7l1 13a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-13" />
                      </svg>
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="px-6 py-14 text-center">
            <p className="font-display text-2xl italic text-plum/25">No chapters yet</p>
            <p className="mt-3 text-sm text-ink-soft">
              هنوز دسته‌ای ساخته نشده است. با فرم بالا اولین دسته را اضافه کنید.
            </p>
          </div>
        )}

        <p className="border-t border-plum/8 px-5 py-4 text-[0.68rem] leading-6 text-ink-soft/80">
          دستهٔ غیرفعال از سایت عمومی، فیلترها و فصل‌های صفحهٔ اصلی پنهان می‌شود و محصولاتش هم
          در ویترین دیده نمی‌شوند؛ اما اطلاعاتشان در پنل باقی می‌ماند. حذف دسته فقط زمانی انجام
          می‌شود که هیچ محصولی در آن نباشد.
        </p>
      </section>
    </div>
  );
}
