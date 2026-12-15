/**
 * Editable «کوکیتو» settings: how many toppings a visitor may pick, and the
 * topping list itself (names in three languages, dot colour, on/off).
 *
 * Client-safe like `cookito-toppings.ts`: the public builder and the admin
 * form both import this file, so it must never pull in the database layer.
 * Persistence lives in `lib/cookito.ts` (one JSON row in `settings`).
 */
import { TOPPINGS, type Topping } from "./cookito-toppings";

export interface CookitoToppingConfig extends Topping {
  /** Shown on the public builder? Disabled toppings stay saved for later. */
  enabled: boolean;
  /** Dot / generic-piece colour, `#rrggbb`. */
  color: string;
}

export interface CookitoConfig {
  maxToppings: number;
  toppings: CookitoToppingConfig[];
}

export const MAX_COOKITO_TOPPINGS = 24;
export const MAX_LIMIT_TOPPINGS = 12;
export const DEFAULT_MAX_TOPPINGS = 6;

const TOPPING_COLORS: Record<string, string> = {
  "choco-chips": "#4a2410",
  pecan: "#8a5a2b",
  hazelnut: "#7a4a22",
  raisin: "#5b2333",
  coconut: "#fdf6ec",
  mms: "#e23b3b",
  caramel: "#c97b2d",
  strawberry: "#e23b57",
  pistachio: "#7da33c",
  "white-choco": "#f7ead2",
  oreo: "#3a2a20",
  lotus: "#b4551e",
};

export const DEFAULT_TOPPING_COLOR = "#8a5a2b";

function defaultToppings(): CookitoToppingConfig[] {
  return TOPPINGS.map((topping) => ({
    ...topping,
    enabled: true,
    color: TOPPING_COLORS[topping.id] ?? DEFAULT_TOPPING_COLOR,
  }));
}

export const DEFAULT_COOKITO_CONFIG: CookitoConfig = {
  maxToppings: DEFAULT_MAX_TOPPINGS,
  toppings: defaultToppings(),
};

function cleanColor(value: unknown): string {
  const text = typeof value === "string" ? value.trim() : "";
  return /^#[0-9a-f]{6}$/i.test(text) ? text.toLowerCase() : DEFAULT_TOPPING_COLOR;
}

function cleanName(value: unknown, max = 60): string {
  return (typeof value === "string" ? value.trim() : "").slice(0, max);
}

function clampMax(value: unknown, enabledCount: number): number {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n)) return DEFAULT_MAX_TOPPINGS;
  const bounded = Math.max(1, Math.min(MAX_LIMIT_TOPPINGS, Math.trunc(n)));
  return enabledCount > 0 ? Math.min(bounded, enabledCount) : bounded;
}

/** The toppings a visitor can pick: enabled ones, in admin order. */
export function enabledToppings(config: CookitoConfig): CookitoToppingConfig[] {
  return config.toppings.filter((topping) => topping.enabled);
}

/** Effective ceiling on the builder: the saved max, never above the enabled list. */
export function effectiveMaxToppings(config: CookitoConfig): number {
  return clampMax(config.maxToppings, enabledToppings(config).length);
}

/** Display name of a topping id in a configured list; falls back to the id. */
export function cookitoToppingLabel(
  toppings: CookitoToppingConfig[],
  id: string,
  locale: string,
): string {
  const topping = toppings.find((item) => item.id === id);
  if (!topping) return id;
  if (locale === "en") return topping.en || topping.fa || id;
  if (locale === "ar") return topping.ar || topping.fa || id;
  return topping.fa || topping.en || id;
}

export type CookitoConfigValidation =
  | { ok: true; value: CookitoConfig }
  | { ok: false; error: string };

/**
 * Validates an admin submission. Built-in toppings the payload no longer
 * carries come back as disabled defaults, so a bad payload cannot erase the
 * built-in drawings. At least one topping must stay enabled.
 */
export function normalizeCookitoConfig(raw: unknown): CookitoConfigValidation {
  if (!raw || typeof raw !== "object") {
    return { ok: false, error: "داده‌های تنظیمات کوکیتو معتبر نیست." };
  }
  const body = raw as Record<string, unknown>;
  const list = Array.isArray(body.toppings) ? body.toppings : [];

  const toppings: CookitoToppingConfig[] = [];
  const seen = new Set<string>();
  for (const entry of list) {
    if (!entry || typeof entry !== "object") continue;
    const item = entry as Record<string, unknown>;
    const id = (typeof item.id === "string" ? item.id.trim() : "").slice(0, 40);
    if (!/^[a-z0-9][a-z0-9-]*$/.test(id) || seen.has(id)) continue;
    const fa = cleanName(item.fa);
    const en = cleanName(item.en);
    const ar = cleanName(item.ar);
    if (!fa && !en && !ar) continue;
    seen.add(id);
    toppings.push({
      id: id as CookitoToppingConfig["id"],
      fa: fa || en || id,
      en: en || fa || id,
      ar: ar || fa || id,
      enabled: item.enabled !== false,
      color: cleanColor(item.color),
    });
    if (toppings.length > MAX_COOKITO_TOPPINGS) {
      return { ok: false, error: `حداکثر ${MAX_COOKITO_TOPPINGS} تاپینگ مجاز است.` };
    }
  }

  for (const builtin of defaultToppings()) {
    if (!seen.has(builtin.id)) toppings.push({ ...builtin, enabled: false });
  }

  if (!toppings.some((topping) => topping.enabled)) {
    return { ok: false, error: "دست‌کم یک تاپینگ باید فعال باشد تا مشتری بتواند کوکی بسازد." };
  }

  const requested = Number(body.maxToppings);
  if (!Number.isFinite(requested) || requested < 1 || requested > MAX_LIMIT_TOPPINGS) {
    return {
      ok: false,
      error: `حداکثر تعداد تاپینگ باید بین ۱ تا ${MAX_LIMIT_TOPPINGS} باشد.`,
    };
  }

  return {
    ok: true,
    value: { maxToppings: clampMax(requested, toppings.filter((t) => t.enabled).length), toppings },
  };
}

/** Reads a stored config for rendering; never throws, always returns a config. */
export function parseCookitoConfig(raw: string): CookitoConfig {
  const text = (raw ?? "").trim();
  if (!text) return { maxToppings: DEFAULT_COOKITO_CONFIG.maxToppings, toppings: defaultToppings() };
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { maxToppings: DEFAULT_COOKITO_CONFIG.maxToppings, toppings: defaultToppings() };
  }
  const result = normalizeCookitoConfig(parsed);
  if (!result.ok) {
    return { maxToppings: DEFAULT_COOKITO_CONFIG.maxToppings, toppings: defaultToppings() };
  }
  return result.value;
}

export function serializeCookitoConfig(config: CookitoConfig): string {
  return JSON.stringify(config);
}

/** A fresh id for a topping the admin adds on the settings page. */
export function newToppingId(existing: string[]): string {
  const stamp = Date.now().toString(36);
  let n = existing.length + 1;
  let id = `custom-${stamp}-${n}`;
  while (existing.includes(id)) {
    n += 1;
    id = `custom-${stamp}-${n}`;
  }
  return id;
}

export function isBuiltinTopping(id: string): boolean {
  return TOPPINGS.some((topping) => topping.id === id);
}
