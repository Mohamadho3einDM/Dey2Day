import type { CSSProperties, ReactNode } from "react";
import type { SeasonalTheme } from "@/lib/seasonal-theme";

/**
 * Decorative layer for the seasonal themes.
 *
 * The shapes are inline SVG spheres with radial gradients, so they read as
 * glossy 3D objects without shipping any image. The layer is fixed behind the
 * page content, ignores pointers and disappears under `prefers-reduced-motion`.
 */
export function SeasonalDecor({ theme }: { theme: SeasonalTheme }) {
  if (theme === "none") return null;

  return (
    <div className="season-decor" aria-hidden="true">
      <span className="season-wash" />
      {theme === "yalda" ? <YaldaPieces /> : theme === "christmas" ? <ChristmasPieces /> : <NowruzPieces />}
    </div>
  );
}

function Piece({ className, style, children }: { className: string; style: CSSProperties; children: ReactNode }) {
  return (
    <span className={`season-piece ${className}`} style={style}>
      {children}
    </span>
  );
}

function YaldaPieces() {
  return (
    <>
      <Piece className="drift-a mobile-hide" style={{ top: "7vh", insetInlineEnd: "-3rem", width: "14rem" }}>
        <Pomegranate uid="yl-a" />
      </Piece>
      <Piece className="drift-b" style={{ bottom: "9vh", insetInlineStart: "-2rem", width: "7rem", opacity: 0.85 }}>
        <Pomegranate uid="yl-b" />
      </Piece>
      <Piece className="drift-c mobile-hide" style={{ top: "48vh", insetInlineStart: "0.5rem", width: "8rem", opacity: 0.9 }}>
        <SeedCluster uid="yl-c" />
      </Piece>
      <Piece className="drift-b mobile-hide" style={{ top: "17vh", insetInlineStart: "3.5rem", width: "4rem" }}>
        <Star uid="yl-d" />
      </Piece>
      <Piece className="drift-c mobile-hide" style={{ bottom: "24vh", insetInlineEnd: "3rem", width: "3.2rem", opacity: 0.95 }}>
        <SeedCluster uid="yl-e" />
      </Piece>
    </>
  );
}

function ChristmasPieces() {
  return (
    <>
      <Piece className="drift-a mobile-hide" style={{ top: "8vh", insetInlineStart: "-2.5rem", width: "9.5rem" }}>
        <Bauble uid="xm-a" top="#d22b3f" deep="#7d0a1c" />
      </Piece>
      <Piece className="drift-b" style={{ bottom: "10vh", insetInlineEnd: "-2rem", width: "10rem", opacity: 0.92 }}>
        <Bauble uid="xm-b" top="#1f8a52" deep="#0a3a22" />
      </Piece>
      <Piece className="drift-c mobile-hide" style={{ top: "19vh", insetInlineEnd: "4rem", width: "4.5rem" }}>
        <Star uid="xm-c" />
      </Piece>
      <Piece className="drift-c mobile-hide" style={{ top: "62vh", insetInlineStart: "3.5rem", width: "5.5rem", opacity: 0.8 }}>
        <Snowflake uid="xm-d" />
      </Piece>
      <Piece className="drift-a mobile-hide" style={{ top: "38vh", insetInlineEnd: "1.5rem", width: "3rem", opacity: 0.75 }}>
        <Snowflake uid="xm-e" />
      </Piece>
    </>
  );
}

function NowruzPieces() {
  return (
    <>
      <Piece className="drift-b mobile-hide" style={{ top: "12vh", insetInlineEnd: "-2rem", width: "8rem" }}>
        <Egg uid="nw-a" top="#3fb8ad" deep="#0b4f4a" />
      </Piece>
      <Piece className="drift-a mobile-hide" style={{ bottom: "12vh", insetInlineStart: "-1.5rem", width: "7rem", opacity: 0.95 }}>
        <Egg uid="nw-b" top="#e8bd52" deep="#a5761a" />
      </Piece>
      <Piece className="drift-c mobile-hide" style={{ top: "58vh", insetInlineEnd: "2.5rem", width: "6rem", opacity: 0.9 }}>
        <Sprout uid="nw-c" tint="#8ecb5a" />
      </Piece>
      <Piece className="drift-b mobile-hide" style={{ top: "22vh", insetInlineStart: "2.5rem", width: "4.8rem", opacity: 0.85 }}>
        <Sprout uid="nw-d" tint="#6fbf4f" />
      </Piece>
      <Piece className="drift-a mobile-hide" style={{ top: "40vh", insetInlineEnd: "0.5rem", width: "3.4rem", opacity: 0.9 }}>
        <Bauble uid="nw-e" top="#2aa79b" deep="#0a3f3b" />
      </Piece>
    </>
  );
}

/* ---------- Ornaments ---------- */

function Pomegranate({ uid }: { uid: string }) {
  return (
    <svg viewBox="0 0 120 136" role="presentation">
      <defs>
        <radialGradient id={`${uid}-skin`} cx="32%" cy="26%" r="82%">
          <stop offset="0%" stopColor="#f18b7f" />
          <stop offset="36%" stopColor="#c0283c" />
          <stop offset="78%" stopColor="#8a0f24" />
          <stop offset="100%" stopColor="#46040f" />
        </radialGradient>
        <radialGradient id={`${uid}-shine`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="60" cy="130" rx="32" ry="6" fill="#3d0410" opacity="0.16" />
      <path d="M50 25l3-14 6 9 4-12 5 12 5-9 2 14" fill="#7c1226" stroke="#42040f" strokeWidth="2" strokeLinejoin="round" />
      <path d="M60 22c25 0 44 21 44 48s-19 52-44 52-44-25-44-52 19-48 44-48Z" fill={`url(#${uid}-skin)`} />
      <ellipse cx="41" cy="52" rx="14" ry="20" fill={`url(#${uid}-shine)`} opacity="0.6" transform="rotate(-20 41 52)" />
      <ellipse cx="80" cy="98" rx="16" ry="22" fill="#46040f" opacity="0.22" transform="rotate(22 80 98)" />
    </svg>
  );
}

const SEED_PATH = "M22 4c11 13 15 24 0 39C7 28 11 17 22 4Z";

function SeedCluster({ uid }: { uid: string }) {
  return (
    <svg viewBox="0 0 120 120" role="presentation">
      <defs>
        <radialGradient id={`${uid}-ruby`} cx="34%" cy="26%" r="80%">
          <stop offset="0%" stopColor="#ffe2d9" />
          <stop offset="34%" stopColor="#f45b68" />
          <stop offset="100%" stopColor="#7d0a20" />
        </radialGradient>
      </defs>
      {[
        { x: 4, y: 48, r: -22, s: 1 },
        { x: 46, y: 20, r: 8, s: 0.86 },
        { x: 52, y: 66, r: -8, s: 0.94 },
        { x: 26, y: 88, r: 16, s: 0.8 },
        { x: 80, y: 44, r: 30, s: 0.72 },
      ].map((seed) => (
        <g key={`${seed.x}-${seed.y}`} transform={`translate(${seed.x} ${seed.y}) rotate(${seed.r}) scale(${seed.s})`}>
          <path d={SEED_PATH} fill={`url(#${uid}-ruby)`} />
          <ellipse cx="17" cy="17" rx="3.6" ry="6" fill="#ffffff" opacity="0.55" transform="rotate(-24 17 17)" />
        </g>
      ))}
    </svg>
  );
}

function Star({ uid }: { uid: string }) {
  return (
    <svg viewBox="0 0 100 100" role="presentation">
      <defs>
        <linearGradient id={`${uid}-gold`} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#fff5cb" />
          <stop offset="42%" stopColor="#f0c968" />
          <stop offset="100%" stopColor="#b07c22" />
        </linearGradient>
      </defs>
      <path
        d="M50 4l11.8 32.2L96 37.2 68.8 57.8l9.7 32.7L50 71.4 21.5 90.5l9.7-32.7L4 37.2l34.2-1z"
        fill={`url(#${uid}-gold)`}
        stroke="#a2761f"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <path
        d="M50 18l7.6 22L80 40.7 62 54l6.6 22.6L50 63.4 31.4 76.6 38 54 20 40.7 42.4 40z"
        fill="#fff8dc"
        opacity="0.3"
      />
    </svg>
  );
}

function Bauble({ uid, top, deep }: { uid: string; top: string; deep: string }) {
  return (
    <svg viewBox="0 0 112 146" role="presentation">
      <defs>
        <radialGradient id={`${uid}-glass`} cx="34%" cy="26%" r="78%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.92" />
          <stop offset="18%" stopColor={top} />
          <stop offset="74%" stopColor={deep} />
          <stop offset="100%" stopColor="#08120c" stopOpacity="0.92" />
        </radialGradient>
        <linearGradient id={`${uid}-cap`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f8e3a6" />
          <stop offset="55%" stopColor="#cfa64a" />
          <stop offset="100%" stopColor="#86641c" />
        </linearGradient>
      </defs>
      <ellipse cx="56" cy="136" rx="26" ry="7" fill="#000000" opacity="0.16" />
      <path d="M56 4c-6 0-8 4-8 4" fill="none" />
      <rect x="45" y="6" width="22" height="15" rx="5" fill={`url(#${uid}-cap)`} />
      <path d="M56 6c0-5 8-5 8 0" fill="none" stroke="#cfa64a" strokeWidth="3" strokeLinecap="round" />
      <circle cx="56" cy="90" r="52" fill={`url(#${uid}-glass)`} />
      <ellipse cx="37" cy="66" rx="14" ry="21" fill="#ffffff" opacity="0.4" transform="rotate(-22 37 66)" />
      <path d="M29 50c8-10 21-15 33-13" stroke="#ffffff" strokeOpacity="0.32" strokeWidth="4" fill="none" strokeLinecap="round" />
    </svg>
  );
}

function Snowflake({ uid }: { uid: string }) {
  return (
    <svg viewBox="0 0 100 100" role="presentation">
      <defs>
        <linearGradient id={`${uid}-ice`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#a8dcf0" />
        </linearGradient>
      </defs>
      <g stroke={`url(#${uid}-ice)`} strokeWidth="3.4" strokeLinecap="round" fill="none">
        <path d="M50 8v84M14 29l72 42M86 29 14 71" />
        <path d="M50 22l-9-9M50 22l9-9M50 78l-9 9M50 78l9 9" />
        <path d="M27 34l-3-12M27 34l-11 3M73 66l3 12M73 66l11-3" />
        <path d="M73 34l3-12M73 34l11 3M27 66l-3 12M27 66l-11-3" />
      </g>
      <circle cx="50" cy="50" r="6" fill="#ffffff" />
    </svg>
  );
}

function Egg({ uid, top, deep }: { uid: string; top: string; deep: string }) {
  return (
    <svg viewBox="0 0 96 132" role="presentation">
      <defs>
        <radialGradient id={`${uid}-shell`} cx="32%" cy="24%" r="80%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
          <stop offset="26%" stopColor={top} />
          <stop offset="82%" stopColor={deep} />
          <stop offset="100%" stopColor="#0b1a19" stopOpacity="0.6" />
        </radialGradient>
      </defs>
      <ellipse cx="48" cy="124" rx="28" ry="6" fill="#0b1a19" opacity="0.14" />
      <ellipse cx="48" cy="66" rx="42" ry="56" fill={`url(#${uid}-shell)`} />
      <path d="M10 76c9-8 18 8 27 0s18 8 27 0 10-1 12 0" stroke="#f4d67a" strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.85" />
      <g fill="#f4d67a" opacity="0.7">
        <circle cx="26" cy="60" r="2.4" />
        <circle cx="42" cy="54" r="2.4" />
        <circle cx="58" cy="58" r="2.4" />
        <circle cx="72" cy="52" r="2.4" />
      </g>
      <ellipse cx="32" cy="42" rx="10" ry="17" fill="#ffffff" opacity="0.5" transform="rotate(-16 32 42)" />
    </svg>
  );
}

function Sprout({ uid, tint }: { uid: string; tint: string }) {
  return (
    <svg viewBox="0 0 100 130" role="presentation">
      <defs>
        <linearGradient id={`${uid}-leaf`} x1="0" y1="1" x2="0.6" y2="0">
          <stop offset="0%" stopColor="#1f6b3a" />
          <stop offset="100%" stopColor={tint} />
        </linearGradient>
      </defs>
      <path d="M50 126c0-30-2-58-10-86" stroke="#2f7d46" strokeWidth="4" strokeLinecap="round" fill="none" />
      <path d="M40 40C28 34 22 20 24 8c12 2 20 14 22 28Z" fill={`url(#${uid}-leaf)`} />
      <path d="M42 62C54 54 66 42 68 28c-14 0-24 12-28 26Z" fill={`url(#${uid}-leaf)`} />
      <path d="M46 88C34 80 22 72 14 58c14-2 26 6 34 20Z" fill={`url(#${uid}-leaf)`} opacity="0.9" />
      <path d="M48 106c10-6 20-12 28-22-12-2-22 4-30 14Z" fill={`url(#${uid}-leaf)`} opacity="0.85" />
    </svg>
  );
}
