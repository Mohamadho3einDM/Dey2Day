"use client";

import { SEASONAL_THEME_OPTIONS } from "@/lib/seasonal-theme";

interface SeasonPickerProps {
  value: string;
  onChange: (value: string) => void;
}

/** Radio cards for the seasonal look; the swatches preview each palette. */
export function SeasonPicker({ value, onChange }: SeasonPickerProps) {
  return (
    <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="تم فصلی سایت">
      {SEASONAL_THEME_OPTIONS.map((option) => {
        const active = value === option.id;
        return (
          <button
            key={option.id}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(option.id)}
            className={`group relative overflow-hidden rounded-2xl border p-4 text-start transition ${
              active
                ? "border-plum/35 bg-white shadow-[0_18px_40px_-30px_rgba(74,18,70,0.6)]"
                : "border-plum/12 bg-white/70 hover:border-plum/25 hover:bg-white"
            }`}
          >
            <span
              className="block h-9 w-full rounded-xl"
              style={{
                background: `linear-gradient(115deg, ${option.swatch[0]} 0%, ${option.swatch[1]} 58%, ${option.swatch[2]} 100%)`,
              }}
              aria-hidden="true"
            />
            <span className="mt-3 flex items-center gap-1.5" aria-hidden="true">
              {option.swatch.map((color) => (
                <span
                  key={color}
                  className="h-2.5 w-2.5 rounded-full ring-1 ring-black/5"
                  style={{ background: color }}
                />
              ))}
            </span>
            <span className="mt-2 flex items-center justify-between gap-2">
              <span className="text-[0.85rem] font-semibold text-plum-deep">{option.label}</span>
              {active && (
                <span className="grid h-5 w-5 place-items-center rounded-full bg-plum text-white">
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="m5 13 4 4L19 7" />
                  </svg>
                </span>
              )}
            </span>
            <span className="mt-1 block text-[0.68rem] leading-5 text-ink-soft">{option.hint}</span>
          </button>
        );
      })}
    </div>
  );
}
