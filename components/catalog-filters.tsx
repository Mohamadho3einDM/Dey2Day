"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { formatNumber } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";
import { categoryLabel } from "@/lib/i18n/category-label";
import type { CategoryCount } from "@/lib/types";

interface CatalogFiltersProps {
  categories: CategoryCount[];
  total: number;
  locale?: Locale;
}

export function CatalogFilters({ categories, total, locale = "fa" }: CatalogFiltersProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const activeCategory = searchParams.get("category") ?? "all";
  const activeStatus = searchParams.get("status") ?? "all";
  const activeQuery = searchParams.get("q") ?? "";

  const [term, setTerm] = useState(activeQuery);
  const initial = useRef(true);

  const statusOptions = [
    { value: "all", label: t(locale, "filters.statusAll") },
    { value: "active", label: t(locale, "filters.statusActive") },
    { value: "archived", label: t(locale, "filters.statusArchived") },
  ];

  useEffect(() => {
    if (initial.current) {
      initial.current = false;
      return;
    }
    const timer = setTimeout(() => {
      const params = new URLSearchParams(searchParams.toString());
      if (term.trim()) params.set("q", term.trim());
      else params.delete("q");
      const next = params.toString();
      router.replace(next ? `${pathname}?${next}` : pathname, { scroll: false });
    }, 350);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [term]);

  const updateParam = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (!value || value === "all") params.delete(key);
    else params.set(key, value);
    const next = params.toString();
    router.replace(next ? `${pathname}?${next}` : pathname, { scroll: false });
  };

  const clearAll = () => {
    setTerm("");
    router.replace(pathname, { scroll: false });
  };

  const hasFilters = Boolean(activeQuery) || activeCategory !== "all" || activeStatus !== "all";

  return (
    <div className="rounded-[28px] border border-plum/10 bg-white/70 p-5 shadow-[0_24px_60px_-50px_rgba(74,18,70,0.6)] backdrop-blur md:p-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center">
        <label className="relative flex-1">
          <span className="sr-only">{t(locale, "filters.search")}</span>
          <svg
            className="pointer-events-none absolute end-4 top-1/2 -translate-y-1/2 text-plum/50"
            width="17"
            height="17"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.2-3.2" />
          </svg>
          <input
            value={term}
            onChange={(event) => setTerm(event.target.value)}
            placeholder={t(locale, "filters.placeholder")}
            className="input py-3 pe-11"
            type="search"
          />
        </label>

        <div className="flex items-center justify-between gap-2 rounded-full border border-plum/10 bg-cream/70 p-1">
          {statusOptions.map((option) => {
            const active = activeStatus === option.value;
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => updateParam("status", option.value)}
                aria-pressed={active}
                className={`rounded-full px-4 py-2 text-[0.78rem] font-medium transition ${
                  active
                    ? "bg-plum text-white shadow-[0_8px_18px_-12px_rgba(128,0,128,0.9)]"
                    : "text-ink-soft hover:text-plum"
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => updateParam("category", "all")}
          aria-pressed={activeCategory === "all"}
          className={`rounded-full border px-4 py-1.5 text-[0.78rem] font-medium transition ${
            activeCategory === "all"
              ? "border-plum bg-plum text-white"
              : "border-plum/15 bg-white/60 text-ink-soft hover:border-plum/40 hover:text-plum"
          }`}
        >
          {t(locale, "filters.allCategories")}
        </button>

        {categories.map((category) => {
          const active = activeCategory === category.category;
          return (
            <button
              key={category.category}
              type="button"
              onClick={() => updateParam("category", category.category)}
              aria-pressed={active}
              className={`inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-[0.78rem] font-medium transition ${
                active
                  ? "border-plum bg-plum text-white"
                  : "border-plum/15 bg-white/60 text-ink-soft hover:border-plum/40 hover:text-plum"
              }`}
            >
              {categoryLabel(category.category, locale)}
              <span className={`text-[0.68rem] ${active ? "text-white/60" : "text-ink-soft/50"}`}>
                {formatNumber(category.count, locale)}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-plum/8 pt-4 text-xs text-ink-soft">
        <span>{t(locale, "filters.count", { n: formatNumber(total, locale) })}</span>
        {hasFilters && (
          <button
            type="button"
            onClick={clearAll}
            className="inline-flex items-center gap-1.5 text-plum transition hover:text-plum-deep"
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
            {t(locale, "filters.clear")}
          </button>
        )}
      </div>
    </div>
  );
}
