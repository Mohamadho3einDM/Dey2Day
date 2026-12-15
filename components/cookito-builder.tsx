"use client";

import { useMemo, useState } from "react";
import { TOPPINGS, toppingLabel, type ToppingId } from "@/lib/cookito-toppings";
import {
  DEFAULT_COOKITO_CONFIG,
  cookitoToppingLabel,
  enabledToppings,
  type CookitoConfig,
} from "@/lib/cookito-config";
import { t, type Locale } from "@/lib/i18n";

/** Deterministic sprinkle spots on the cookie face (percent of the disc). */
const SPOTS: [number, number][] = [
  [22, 30], [40, 18], [58, 26], [74, 34], [30, 48], [52, 44], [70, 54],
  [24, 64], [44, 62], [64, 70], [36, 78], [56, 80], [78, 62], [48, 32],
  [32, 40], [68, 44], [50, 56], [60, 66], [28, 74], [76, 74],
];

const CHIP_COLORS = ["#4a2410", "#6b3a16", "#8a5a2b", "#3d1d08"];

function spotFor(toppingIndex: number, pieceIndex: number): [number, number, number] {
  const base = SPOTS[(toppingIndex * 7 + pieceIndex * 3) % SPOTS.length];
  const jitter = ((toppingIndex * 37 + pieceIndex * 53) % 13) - 6;
  const rotate = (toppingIndex * 41 + pieceIndex * 67) % 180;
  return [base[0] + jitter * 0.4, base[1] + jitter * 0.3, rotate];
}

function ToppingPiece({ id, x, y, rotate, seed, color }: { id: ToppingId; x: number; y: number; rotate: number; seed: number; color?: string }) {
  const style: React.CSSProperties = {
    left: `${x}%`,
    top: `${y}%`,
    transform: `translate(-50%, -50%) rotate(${rotate}deg)`,
  };
  switch (id) {
    case "choco-chips":
      return (
        <span aria-hidden="true" className="cookito-piece" style={style}>
          <svg viewBox="0 0 20 20" width="18" height="18">
            <path d="M10 2 L17 9 L14 18 L5 18 L2 9 Z" fill={CHIP_COLORS[seed % CHIP_COLORS.length]} />
          </svg>
        </span>
      );
    case "pecan": {
      const nuts = [[0, 0], [9, 3], [4, 8]];
      return (
        <span aria-hidden="true" className="cookito-piece" style={style}>
          <svg viewBox="0 0 24 18" width="24" height="18">
            {nuts.map(([cx, cy], i) => (
              <ellipse key={i} cx={cx + 6} cy={cy + 6} rx="5.5" ry="4.5" fill="#8a5a2b" stroke="#6b3a16" strokeWidth="1" />
            ))}
          </svg>
        </span>
      );
    }
    case "hazelnut":
      return (
        <span aria-hidden="true" className="cookito-piece" style={style}>
          <svg viewBox="0 0 20 20" width="17" height="17">
            <circle cx="10" cy="11" r="7.5" fill="#7a4a22" />
            <path d="M3 9 Q10 1 17 9 Q10 12 3 9Z" fill="#a67c44" />
          </svg>
        </span>
      );
    case "raisin":
      return (
        <span aria-hidden="true" className="cookito-piece" style={style}>
          <svg viewBox="0 0 20 16" width="16" height="13">
            <ellipse cx="7" cy="8" rx="5" ry="4.4" fill="#5b2333" transform="rotate(-18 7 8)" />
            <ellipse cx="14" cy="7" rx="4.4" ry="3.8" fill="#6e2b3f" transform="rotate(14 14 7)" />
          </svg>
        </span>
      );
    case "coconut":
      return (
        <span aria-hidden="true" className="cookito-piece cookito-flake" style={style}>
          <svg viewBox="0 0 22 12" width="20" height="11">
            <path d="M2 8 Q8 1 14 5 Q19 8 20 10 Q11 12 2 8Z" fill="#fdf6ec" stroke="#e3d3ba" strokeWidth="0.8" />
          </svg>
        </span>
      );
    case "mms": {
      const colors = ["#e23b3b", "#2b7de2", "#37b24d", "#f2b705", "#8b5cf6", "#f06ba8"];
      const dots = [[-6, -3], [2, -5], [8, 0], [-2, 3], [5, 6]];
      return (
        <span aria-hidden="true" className="cookito-piece" style={style}>
          <svg viewBox="0 0 24 18" width="24" height="18">
            {dots.map(([cx, cy], i) => (
              <circle key={i} cx={cx + 12} cy={cy + 9} r="3.4" fill={colors[(seed + i) % colors.length]} />
            ))}
          </svg>
        </span>
      );
    }
    case "caramel":
      return (
        <span aria-hidden="true" className="cookito-piece" style={style}>
          <svg viewBox="0 0 24 18" width="26" height="20">
            <path d="M3 9 Q8 3 13 8 Q18 13 21 8 Q16 15 9 14 Q4 13 3 9Z" fill="#c97b2d" opacity="0.92" />
          </svg>
        </span>
      );
    case "strawberry":
      return (
        <span aria-hidden="true" className="cookito-piece" style={style}>
          <svg viewBox="0 0 18 20" width="16" height="18">
            <path d="M9 18 C3 13 2 6 6 3.5 C8 2.3 10 2.3 12 3.5 C16 6 15 13 9 18Z" fill="#e23b57" />
            <path d="M4 4 Q9 0 14 4 Q9 6 4 4Z" fill="#3f9e4d" />
          </svg>
        </span>
      );
    case "pistachio":
      return (
        <span aria-hidden="true" className="cookito-piece" style={style}>
          <svg viewBox="0 0 20 16" width="18" height="15">
            <path d="M10 15 C4 13 2 8 4 4 C6 1 14 1 16 4 C18 8 16 13 10 15Z" fill="#d9c9a3" />
            <ellipse cx="10" cy="8" rx="4.4" ry="5.4" fill="#7da33c" />
          </svg>
        </span>
      );
    case "white-choco":
      return (
        <span aria-hidden="true" className="cookito-piece" style={style}>
          <svg viewBox="0 0 22 16" width="20" height="15">
            <rect x="2" y="4" width="18" height="9" rx="2.5" fill="#f7ead2" stroke="#e0cda3" />
            <path d="M8 4v9M14 4v9" stroke="#e0cda3" strokeWidth="1.2" />
          </svg>
        </span>
      );
    case "oreo":
      return (
        <span aria-hidden="true" className="cookito-piece" style={style}>
          <svg viewBox="0 0 20 20" width="17" height="17">
            <circle cx="10" cy="10" r="8" fill="#3a2a20" />
            <circle cx="10" cy="10" r="8" fill="none" stroke="#241a12" strokeWidth="1" />
            <path d="M6 10h8" stroke="#f3e4cf" strokeWidth="1.6" />
          </svg>
        </span>
      );
    case "lotus":
      return (
        <span aria-hidden="true" className="cookito-piece" style={style}>
          <svg viewBox="0 0 22 16" width="20" height="15">
            <rect x="2" y="3" width="18" height="10" rx="2" fill="#b4551e" />
            <path d="M6 8h10" stroke="#e8c39a" strokeWidth="1.4" />
          </svg>
        </span>
      );
    default:
      return (
        <span aria-hidden="true" className="cookito-piece" style={style}>
          <svg viewBox="0 0 24 18" width="22" height="16">
            <circle cx="6" cy="8" r="3.2" fill={color ?? "#8a5a2b"} />
            <circle cx="13" cy="5" r="2.8" fill={color ?? "#6b3a16"} opacity="0.85" />
            <circle cx="18" cy="10" r="2.6" fill={color ?? "#a67c44"} opacity="0.75" />
            <circle cx="10" cy="13" r="2.4" fill={color ?? "#8a5a2b"} opacity="0.9" />
          </svg>
        </span>
      );
  }
}

const TEXTURES: Record<string, number> = {
  "choco-chips": 5,
  pecan: 3,
  hazelnut: 4,
  raisin: 4,
  coconut: 6,
  mms: 3,
  caramel: 2,
  strawberry: 3,
  pistachio: 4,
  "white-choco": 2,
  oreo: 3,
  lotus: 2,
};

/** Tiny coloured dot used on the picker button, so the choice reads at a glance. */
function ToppingDot({ id, color }: { id: ToppingId; color?: string }) {
  const resolved =
    color ||
    (id === "choco-chips" ? "#4a2410"
    : id === "pecan" ? "#8a5a2b"
    : id === "hazelnut" ? "#7a4a22"
    : id === "raisin" ? "#5b2333"
    : id === "coconut" ? "#fdf6ec"
    : id === "mms" ? "#e23b3b"
    : id === "caramel" ? "#c97b2d"
    : id === "strawberry" ? "#e23b57"
    : id === "pistachio" ? "#7da33c"
    : id === "white-choco" ? "#f7ead2"
    : id === "oreo" ? "#3a2a20"
    : "#b4551e");
  return (
    <span
      aria-hidden="true"
      className="grid h-9 w-9 shrink-0 place-items-center rounded-full ring-1 ring-black/10"
      style={{ background: `linear-gradient(145deg, ${resolved}, ${resolved}cc)` }}
    >
      <span className="h-2.5 w-2.5 rounded-full bg-white/55" />
    </span>
  );
}

export function CookitoBuilder({
  locale,
  config,
}: {
  locale: Locale;
  config?: CookitoConfig | null;
}) {
  const liveConfig = config ?? DEFAULT_COOKITO_CONFIG;
  const available = useMemo(() => enabledToppings(liveConfig), [liveConfig]);
  const maxToppings = Math.max(1, Math.min(liveConfig.maxToppings, available.length || 1));
  const [selected, setSelected] = useState<ToppingId[]>([]);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const full = selected.length >= maxToppings;

  const pieces = useMemo(() => {
    const list: { id: ToppingId; x: number; y: number; rotate: number; seed: number; key: string }[] = [];
    selected.forEach((id, toppingIndex) => {
      const count = TEXTURES[id] ?? 3;
      for (let piece = 0; piece < count; piece += 1) {
        const [x, y, rotate] = spotFor(toppingIndex, piece);
        list.push({ id, x, y, rotate, seed: toppingIndex * 7 + piece, key: `${id}-${piece}` });
      }
    });
    return list;
  }, [selected]);

  const summary = useMemo(
    () => selected.map((id) => cookitoToppingLabel(liveConfig.toppings, id, locale)).join(t(locale, "cookito.listSeparator")),
    [selected, locale, liveConfig],
  );

  const toggle = (id: ToppingId) => {
    setDone(false);
    setError(null);
    setSelected((current) => {
      if (current.includes(id)) return current.filter((item) => item !== id);
      if (current.length >= maxToppings) return current;
      return [...current, id];
    });
  };

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    if (selected.length === 0) {
      setError(t(locale, "cookito.pickAtLeast"));
      return;
    }
    if (!phone.trim()) {
      setError(t(locale, "cookito.phoneRequired"));
      return;
    }
    setBusy(true);
    try {
      const response = await fetch("/api/cookito", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name, phone, toppings: selected, locale }),
      });
      const data = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) {
        setError(data?.error ?? t(locale, "cookito.failed"));
        return;
      }
      setDone(true);
    } catch {
      setError(t(locale, "cookito.failed"));
    } finally {
      setBusy(false);
    }
  };

  const clear = () => {
    setSelected([]);
    setDone(false);
    setError(null);
  };

  return (
    <div className="grid items-start gap-10 lg:grid-cols-[1.05fr_0.95fr]">
      {/* The big cookie */}
      <div className="cookito-stage relative mx-auto w-full max-w-[460px]">
        <div className="cookito-scene">
          <div
            className="cookito-cookie"
            data-full={full ? "true" : undefined}
            style={{ ["--cookito-wobble" as string]: `${selected.length * 0.35 + 2}s` }}
          >
            <div className="cookito-face">
              {/* baked craters */}
              <svg className="cookito-craters" viewBox="0 0 100 100" aria-hidden="true" preserveAspectRatio="none">
                <ellipse cx="24" cy="32" rx="9" ry="6" fill="#a06a34" opacity="0.5" />
                <ellipse cx="66" cy="22" rx="7" ry="5" fill="#a06a34" opacity="0.45" />
                <ellipse cx="78" cy="58" rx="8" ry="6" fill="#a06a34" opacity="0.5" />
                <ellipse cx="34" cy="72" rx="10" ry="6" fill="#a06a34" opacity="0.45" />
                <ellipse cx="56" cy="84" rx="7" ry="5" fill="#a06a34" opacity="0.5" />
              </svg>
              {pieces.map((piece) => (
                <ToppingPiece key={piece.key} id={piece.id} x={piece.x} y={piece.y} rotate={piece.rotate} seed={piece.seed} color={liveConfig.toppings.find((t) => t.id === piece.id)?.color} />
              ))}
            </div>
            <div className="cookito-side" aria-hidden="true" />
          </div>
        </div>

        <div className="cookito-shadow" aria-hidden="true" />

        <p className="mt-4 text-center text-[0.8rem] text-ink-soft">
          {selected.length === 0
            ? t(locale, "cookito.emptyHint")
            : t(locale, "cookito.selectedCount", { n: selected.length, max: maxToppings })}
        </p>
        {summary && (
          <p className="mt-1 text-center text-[0.82rem] font-medium leading-7 text-plum-deep">
            {t(locale, "cookito.yourMix")} {summary}
          </p>
        )}
      </div>

      {/* Picker + form */}
      <div>
        <p className="eyebrow">{t(locale, "cookito.pickTitle")}</p>
        <h2 className="mt-3 text-[1.5rem] leading-snug text-plum-deep md:text-[1.9rem]">
          {t(locale, "cookito.pickTitle")}
        </h2>
        <p className="mt-2 text-sm leading-8 text-ink-soft">{t(locale, "cookito.pickHint", { max: maxToppings })}</p>

        <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {available.map((topping) => {
            const active = selected.includes(topping.id);
            return (
              <button
                key={topping.id}
                type="button"
                onClick={() => toggle(topping.id)}
                aria-pressed={active}
                disabled={!active && full}
                className={`flex items-center gap-2.5 rounded-2xl border px-3 py-2.5 text-start text-[0.82rem] font-semibold transition ${
                  active
                    ? "border-plum bg-plum text-white shadow-[0_12px_24px_-14px_rgba(128,0,128,0.8)]"
                    : "border-plum/15 bg-white/80 text-plum-deep hover:border-plum/40 disabled:opacity-45"
                }`}
              >
                <ToppingDot id={topping.id} color={topping.color} />
                <span className="leading-5">{cookitoToppingLabel(liveConfig.toppings, topping.id, locale)}</span>
                {active && (
                  <svg className="ms-auto shrink-0" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M20 6 9 17l-5-5" />
                  </svg>
                )}
              </button>
            );
          })}
        </div>

        {full && (
          <p className="mt-3 rounded-xl border border-plum/20 bg-lilac-soft/60 px-3 py-2 text-[0.78rem] leading-6 text-plum-deep">
            {t(locale, "cookito.fullHint", { max: maxToppings })}
          </p>
        )}

        {done ? (
          <div role="status" className="mt-6 rounded-3xl border border-goose/40 bg-mint/40 p-5">
            <p className="text-lg font-bold leading-8 text-plum-deep">{t(locale, "cookito.doneTitle")}</p>
            <p className="mt-2 text-sm leading-8 text-ink">{t(locale, "cookito.doneBody")}</p>
            <button type="button" onClick={clear} className="btn btn-ghost btn-sm mt-4">
              {t(locale, "cookito.buildAnother")}
            </button>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-6 space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="ck-name" className="mb-1 block text-[0.72rem] font-medium text-ink-soft">
                  {t(locale, "cookito.nameLabel")} <span className="text-ink-soft/60">({t(locale, "cookito.optional")})</span>
                </label>
                <input
                  id="ck-name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  maxLength={80}
                  autoComplete="name"
                  className="w-full rounded-xl border border-plum/15 bg-white/90 px-3 py-2.5 text-[0.85rem] text-ink outline-none transition focus:border-plum/40"
                />
              </div>
              <div>
                <label htmlFor="ck-phone" className="mb-1 block text-[0.72rem] font-medium text-ink-soft">
                  {t(locale, "cookito.phoneLabel")} *
                </label>
                <input
                  id="ck-phone"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  maxLength={32}
                  dir="ltr"
                  inputMode="tel"
                  autoComplete="tel"
                  required
                  className="w-full rounded-xl border border-plum/15 bg-white/90 px-3 py-2.5 text-right text-[0.85rem] text-ink outline-none transition focus:border-plum/40"
                />
              </div>
            </div>

            {error && (
              <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-[0.78rem] leading-5 text-red-700">
                {error}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={busy || selected.length === 0}
                className="btn btn-primary disabled:opacity-50"
              >
                {busy ? t(locale, "cookito.sending") : t(locale, "cookito.submit")}
              </button>
              <button type="button" onClick={clear} className="btn btn-ghost" disabled={selected.length === 0}>
                {t(locale, "cookito.clear")}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
