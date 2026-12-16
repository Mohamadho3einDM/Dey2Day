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
      <SeasonPieces theme={theme} />
    </div>
  );
}

function SeasonPieces({ theme }: { theme: SeasonalTheme }) {
  switch (theme) {
    case "yalda":
      return <YaldaPieces />;
    case "christmas":
      return <ChristmasPieces />;
    case "nowruz":
      return <NowruzPieces />;
    case "spring":
      return <SpringPieces />;
    case "summer":
      return <SummerPieces />;
    case "autumn":
      return <AutumnPieces />;
    case "winter":
      return <WinterPieces />;
    case "halloween":
      return <HalloweenPieces />;
    case "festival":
      return <FestivalPieces />;
    case "blackfriday":
      return <BlackFridayPieces />;
    case "fathersday":
      return <FathersDayPieces />;
    case "mothersday":
      return <MothersDayPieces />;
    case "backtoschool":
      return <BackToSchoolPieces />;
    default:
      return null;
  }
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

function SpringPieces() {
  return (
    <>
      <Piece className="drift-a mobile-hide" style={{ top: "9vh", insetInlineEnd: "-2rem", width: "8.5rem" }}>
        <Blossom uid="sp-a" />
      </Piece>
      <Piece className="drift-b" style={{ bottom: "11vh", insetInlineStart: "-1.5rem", width: "6.5rem", opacity: 0.92 }}>
        <Blossom uid="sp-b" />
      </Piece>
      <Piece className="drift-c mobile-hide" style={{ top: "46vh", insetInlineStart: "1.5rem", width: "6rem", opacity: 0.9 }}>
        <Tulip uid="sp-c" />
      </Piece>
      <Piece className="drift-b mobile-hide" style={{ top: "20vh", insetInlineStart: "4rem", width: "3.6rem", opacity: 0.85 }}>
        <Blossom uid="sp-d" />
      </Piece>
      <Piece className="drift-a mobile-hide" style={{ bottom: "22vh", insetInlineEnd: "3.5rem", width: "4.4rem" }}>
        <Tulip uid="sp-e" />
      </Piece>
    </>
  );
}

function SummerPieces() {
  return (
    <>
      <Piece className="drift-a mobile-hide" style={{ top: "7vh", insetInlineStart: "-2rem", width: "10rem" }}>
        <Sun uid="sm-a" />
      </Piece>
      <Piece className="drift-b" style={{ bottom: "10vh", insetInlineEnd: "-1.5rem", width: "7rem", opacity: 0.95 }}>
        <Citrus uid="sm-b" />
      </Piece>
      <Piece className="drift-c mobile-hide" style={{ top: "52vh", insetInlineStart: "2rem", width: "5.4rem", opacity: 0.9 }}>
        <Citrus uid="sm-c" />
      </Piece>
      <Piece className="drift-b mobile-hide" style={{ top: "26vh", insetInlineEnd: "4rem", width: "4.2rem", opacity: 0.85 }}>
        <Sun uid="sm-d" />
      </Piece>
    </>
  );
}

function AutumnPieces() {
  return (
    <>
      <Piece className="drift-a mobile-hide" style={{ top: "8vh", insetInlineEnd: "-2.5rem", width: "9rem" }}>
        <MapleLeaf uid="au-a" />
      </Piece>
      <Piece className="drift-b" style={{ bottom: "9vh", insetInlineStart: "-1.5rem", width: "7.5rem", opacity: 0.92 }}>
        <MapleLeaf uid="au-b" />
      </Piece>
      <Piece className="drift-c mobile-hide" style={{ top: "54vh", insetInlineEnd: "2.5rem", width: "5.5rem", opacity: 0.9 }}>
        <Acorn uid="au-c" />
      </Piece>
      <Piece className="drift-b mobile-hide" style={{ top: "22vh", insetInlineStart: "3rem", width: "4.4rem", opacity: 0.85 }}>
        <Acorn uid="au-d" />
      </Piece>
      <Piece className="drift-a mobile-hide" style={{ top: "38vh", insetInlineEnd: "0.5rem", width: "3.6rem", opacity: 0.9 }}>
        <MapleLeaf uid="au-e" />
      </Piece>
    </>
  );
}

function WinterPieces() {
  return (
    <>
      <Piece className="drift-a mobile-hide" style={{ top: "8vh", insetInlineEnd: "-2rem", width: "8rem" }}>
        <Icicle uid="wt-a" />
      </Piece>
      <Piece className="drift-b" style={{ bottom: "10vh", insetInlineStart: "-1.5rem", width: "6rem", opacity: 0.9 }}>
        <Snowflake uid="wt-b" />
      </Piece>
      <Piece className="drift-c mobile-hide" style={{ top: "48vh", insetInlineEnd: "2rem", width: "7rem", opacity: 0.85 }}>
        <Icicle uid="wt-c" />
      </Piece>
      <Piece className="drift-b mobile-hide" style={{ top: "24vh", insetInlineStart: "3rem", width: "4.8rem", opacity: 0.9 }}>
        <Snowflake uid="wt-d" />
      </Piece>
      <Piece className="drift-a mobile-hide" style={{ bottom: "26vh", insetInlineEnd: "4rem", width: "3.6rem", opacity: 0.8 }}>
        <Snowflake uid="wt-e" />
      </Piece>
    </>
  );
}

function HalloweenPieces() {
  return (
    <>
      <Piece className="drift-b mobile-hide" style={{ top: "9vh", insetInlineStart: "-2rem", width: "9rem" }}>
        <Pumpkin uid="hw-a" />
      </Piece>
      <Piece className="drift-a" style={{ bottom: "10vh", insetInlineEnd: "-1.5rem", width: "6.4rem", opacity: 0.94 }}>
        <Ghost uid="hw-b" />
      </Piece>
      <Piece className="drift-c mobile-hide" style={{ top: "52vh", insetInlineStart: "2rem", width: "4.6rem", opacity: 0.9 }}>
        <Candy uid="hw-c" />
      </Piece>
      <Piece className="drift-b mobile-hide" style={{ top: "26vh", insetInlineEnd: "3rem", width: "5rem", opacity: 0.85 }}>
        <Candy uid="hw-d" />
      </Piece>
    </>
  );
}

function FestivalPieces() {
  return (
    <>
      <Piece className="drift-a mobile-hide" style={{ top: "8vh", insetInlineEnd: "-2rem", width: "8rem" }}>
        <Balloon uid="fs-a" top="#e8457a" deep="#8a0e3c" />
      </Piece>
      <Piece className="drift-b" style={{ bottom: "9vh", insetInlineStart: "-1.5rem", width: "7.5rem", opacity: 0.94 }}>
        <Gift uid="fs-b" box="#c2185b" deep="#7c0a38" ribbon="#f2c14e" />
      </Piece>
      <Piece className="drift-c mobile-hide" style={{ top: "46vh", insetInlineStart: "2rem", width: "5.4rem", opacity: 0.9 }}>
        <Balloon uid="fs-c" top="#f2a33a" deep="#a85d0a" />
      </Piece>
      <Piece className="drift-b mobile-hide" style={{ top: "22vh", insetInlineStart: "4rem", width: "4rem", opacity: 0.85 }}>
        <Star uid="fs-d" />
      </Piece>
      <Piece className="drift-a mobile-hide" style={{ top: "62vh", insetInlineEnd: "3rem", width: "5rem" }}>
        <Gift uid="fs-e" box="#f2a33a" deep="#a85d0a" ribbon="#c2185b" />
      </Piece>
    </>
  );
}

function BlackFridayPieces() {
  return (
    <>
      <Piece className="drift-a mobile-hide" style={{ top: "9vh", insetInlineStart: "-2rem", width: "9rem" }}>
        <PercentTag uid="bf-a" />
      </Piece>
      <Piece className="drift-b" style={{ bottom: "10vh", insetInlineEnd: "-1.5rem", width: "8rem", opacity: 0.94 }}>
        <Gift uid="bf-b" box="#1d1d22" deep="#050507" ribbon="#f5c518" />
      </Piece>
      <Piece className="drift-c mobile-hide" style={{ top: "50vh", insetInlineStart: "2rem", width: "5rem", opacity: 0.92 }}>
        <PercentTag uid="bf-c" small />
      </Piece>
      <Piece className="drift-b mobile-hide" style={{ top: "24vh", insetInlineEnd: "4rem", width: "3.8rem" }}>
        <Star uid="bf-d" />
      </Piece>
      <Piece className="drift-a mobile-hide" style={{ top: "66vh", insetInlineEnd: "2.5rem", width: "4rem", opacity: 0.8 }}>
        <Star uid="bf-e" />
      </Piece>
    </>
  );
}

function FathersDayPieces() {
  return (
    <>
      <Piece className="drift-a mobile-hide" style={{ top: "8vh", insetInlineEnd: "-1.5rem", width: "7.5rem" }}>
        <Tie uid="fd-a" />
      </Piece>
      <Piece className="drift-b" style={{ bottom: "10vh", insetInlineStart: "-1.5rem", width: "8rem", opacity: 0.94 }}>
        <Gift uid="fd-b" box="#1d4e89" deep="#0d2a4e" ribbon="#c98f3c" />
      </Piece>
      <Piece className="drift-c mobile-hide" style={{ top: "48vh", insetInlineStart: "2rem", width: "5rem", opacity: 0.9 }}>
        <Tie uid="fd-c" small />
      </Piece>
      <Piece className="drift-b mobile-hide" style={{ top: "24vh", insetInlineStart: "3.5rem", width: "3.6rem" }}>
        <Star uid="fd-d" />
      </Piece>
    </>
  );
}

function MothersDayPieces() {
  return (
    <>
      <Piece className="drift-a mobile-hide" style={{ top: "8vh", insetInlineStart: "-2rem", width: "8.5rem" }}>
        <Blossom uid="md-a" />
      </Piece>
      <Piece className="drift-b" style={{ bottom: "10vh", insetInlineEnd: "-1.5rem", width: "7rem", opacity: 0.94 }}>
        <Heart uid="md-b" />
      </Piece>
      <Piece className="drift-c mobile-hide" style={{ top: "48vh", insetInlineStart: "2rem", width: "5rem", opacity: 0.9 }}>
        <Heart uid="md-c" />
      </Piece>
      <Piece className="drift-b mobile-hide" style={{ top: "22vh", insetInlineEnd: "3.5rem", width: "4.4rem" }}>
        <Blossom uid="md-d" />
      </Piece>
      <Piece className="drift-a mobile-hide" style={{ top: "64vh", insetInlineEnd: "3rem", width: "5.5rem" }}>
        <Gift uid="md-e" box="#d64b83" deep="#8c1e4c" ribbon="#f7d9e6" />
      </Piece>
    </>
  );
}

function BackToSchoolPieces() {
  return (
    <>
      <Piece className="drift-a mobile-hide" style={{ top: "8vh", insetInlineEnd: "-2rem", width: "9rem" }}>
        <Pencil uid="bs-a" />
      </Piece>
      <Piece className="drift-b" style={{ bottom: "10vh", insetInlineStart: "-1.5rem", width: "8rem", opacity: 0.94 }}>
        <Book uid="bs-b" />
      </Piece>
      <Piece className="drift-c mobile-hide" style={{ top: "48vh", insetInlineStart: "2rem", width: "5.6rem", opacity: 0.9 }}>
        <Pencil uid="bs-c" />
      </Piece>
      <Piece className="drift-b mobile-hide" style={{ top: "22vh", insetInlineStart: "3.5rem", width: "4.4rem" }}>
        <Book uid="bs-d" />
      </Piece>
      <Piece className="drift-a mobile-hide" style={{ top: "64vh", insetInlineEnd: "3rem", width: "4.4rem" }}>
        <Star uid="bs-e" />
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

function Blossom({ uid }: { uid: string }) {
  return (
    <svg viewBox="0 0 120 120" role="presentation">
      <defs>
        <radialGradient id={`${uid}-petal`} cx="38%" cy="30%" r="78%">
          <stop offset="0%" stopColor="#ffe8f0" />
          <stop offset="42%" stopColor="#f78bae" />
          <stop offset="100%" stopColor="#a82a58" />
        </radialGradient>
        <radialGradient id={`${uid}-core`} cx="40%" cy="34%" r="72%">
          <stop offset="0%" stopColor="#fff3c4" />
          <stop offset="62%" stopColor="#f0c04a" />
          <stop offset="100%" stopColor="#a97a12" />
        </radialGradient>
      </defs>
      <ellipse cx="60" cy="112" rx="26" ry="5" fill="#7c1f43" opacity="0.14" />
      {[0, 72, 144, 216, 288].map((angle) => (
        <ellipse
          key={angle}
          cx="60"
          cy="37"
          rx="20"
          ry="29"
          fill={`url(#${uid}-petal)`}
          transform={`rotate(${angle} 60 60)`}
        />
      ))}
      <circle cx="60" cy="60" r="15" fill={`url(#${uid}-core)`} />
      <ellipse cx="54" cy="54" rx="5" ry="3.4" fill="#ffffff" opacity="0.55" />
    </svg>
  );
}

function Tulip({ uid }: { uid: string }) {
  return (
    <svg viewBox="0 0 100 140" role="presentation">
      <defs>
        <linearGradient id={`${uid}-cup`} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#ffb3c8" />
          <stop offset="45%" stopColor="#e34f7b" />
          <stop offset="100%" stopColor="#8c1c42" />
        </linearGradient>
        <linearGradient id={`${uid}-stem`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#8ecb5a" />
          <stop offset="100%" stopColor="#2f7d46" />
        </linearGradient>
      </defs>
      <ellipse cx="50" cy="133" rx="24" ry="5" fill="#2f7d46" opacity="0.14" />
      <path d="M50 128V58" stroke={`url(#${uid}-stem)`} strokeWidth="5" strokeLinecap="round" fill="none" />
      <path d="M50 104C36 96 26 84 22 68c16 0 26 12 28 32Z" fill={`url(#${uid}-stem)`} />
      <path d="M50 96c12-8 20-20 22-34-14 2-22 14-22 34Z" fill={`url(#${uid}-stem)`} opacity="0.9" />
      <path
        d="M50 58C34 58 26 40 28 20c8 6 12 14 14 24 2-12 4-20 8-26 4 6 6 14 8 26 2-10 6-18 14-24 2 20-6 38-22 38Z"
        fill={`url(#${uid}-cup)`}
      />
      <ellipse cx="42" cy="38" rx="6" ry="9" fill="#ffffff" opacity="0.28" transform="rotate(-14 42 38)" />
    </svg>
  );
}

function Sun({ uid }: { uid: string }) {
  return (
    <svg viewBox="0 0 120 120" role="presentation">
      <defs>
        <radialGradient id={`${uid}-disc`} cx="36%" cy="30%" r="76%">
          <stop offset="0%" stopColor="#fff6c9" />
          <stop offset="30%" stopColor="#ffc94a" />
          <stop offset="78%" stopColor="#ef8a1c" />
          <stop offset="100%" stopColor="#b4530a" />
        </radialGradient>
      </defs>
      <circle cx="60" cy="60" r="52" fill="#ffd98a" opacity="0.16" />
      <g stroke={`url(#${uid}-disc)`} strokeWidth="6" strokeLinecap="round">
        {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((angle) => (
          <path
            key={angle}
            d="M60 34V20"
            transform={`rotate(${angle} 60 60)`}
          />
        ))}
      </g>
      <circle cx="60" cy="60" r="29" fill={`url(#${uid}-disc)`} />
      <ellipse cx="50" cy="49" rx="9" ry="6" fill="#ffffff" opacity="0.45" transform="rotate(-22 50 49)" />
    </svg>
  );
}

function Citrus({ uid }: { uid: string }) {
  return (
    <svg viewBox="0 0 120 120" role="presentation">
      <defs>
        <radialGradient id={`${uid}-flesh`} cx="42%" cy="34%" r="72%">
          <stop offset="0%" stopColor="#fffbd8" />
          <stop offset="40%" stopColor="#ffe066" />
          <stop offset="100%" stopColor="#dc9a0b" />
        </radialGradient>
      </defs>
      <circle cx="60" cy="60" r="53" fill="#fff6d8" />
      <circle cx="60" cy="60" r="45" fill={`url(#${uid}-flesh)`} />
      <g stroke="#fff6d8" strokeWidth="4" strokeLinecap="round">
        {[0, 45, 90, 135].map((angle) => (
          <path key={angle} d="M60 18V102" transform={`rotate(${angle} 60 60)`} />
        ))}
      </g>
      <circle cx="60" cy="60" r="7" fill="#fff6d8" />
      <ellipse cx="46" cy="44" rx="11" ry="7" fill="#ffffff" opacity="0.4" transform="rotate(-30 46 44)" />
    </svg>
  );
}

function MapleLeaf({ uid }: { uid: string }) {
  return (
    <svg viewBox="0 0 120 130" role="presentation">
      <defs>
        <linearGradient id={`${uid}-leaf`} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#ffd27a" />
          <stop offset="46%" stopColor="#e08b1f" />
          <stop offset="100%" stopColor="#a4470c" />
        </linearGradient>
      </defs>
      <ellipse cx="60" cy="124" rx="24" ry="5" fill="#5c2408" opacity="0.14" />
      <path d="M60 106v14" stroke="#7a4a1c" strokeWidth="5" strokeLinecap="round" />
      <path
        d="M60 8l10 20 14-5-4 17 20 4-12 14 16 11-17 6 7 16-17-4-6 18-11-11-11 11-6-18-17 4 7-16-17-6 16-11-12-14 20-4-4-17 14 5Z"
        fill={`url(#${uid}-leaf)`}
        stroke="#8a3d0a"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <path d="M60 30v58M60 48l-16-10M60 48l16-10M60 72l-13-8M60 72l13-8" stroke="#8a3d0a" strokeWidth="1.6" opacity="0.4" fill="none" strokeLinecap="round" />
    </svg>
  );
}

function Acorn({ uid }: { uid: string }) {
  return (
    <svg viewBox="0 0 100 132" role="presentation">
      <defs>
        <linearGradient id={`${uid}-cap`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#c08a4e" />
          <stop offset="100%" stopColor="#5b3413" />
        </linearGradient>
        <radialGradient id={`${uid}-nut`} cx="38%" cy="30%" r="76%">
          <stop offset="0%" stopColor="#ffe0a8" />
          <stop offset="42%" stopColor="#d99a45" />
          <stop offset="100%" stopColor="#83460f" />
        </radialGradient>
      </defs>
      <ellipse cx="50" cy="124" rx="26" ry="6" fill="#5c2408" opacity="0.14" />
      <path d="M50 20V8" stroke="#6b3f1d" strokeWidth="5" strokeLinecap="round" />
      <path d="M14 54c0-22 16-36 36-36s36 14 36 36c-12 7-60 7-72 0Z" fill={`url(#${uid}-cap)`} />
      <g stroke="#4a2a0e" strokeWidth="1.6" opacity="0.45" fill="none">
        <path d="M22 44c10 6 18 8 28 8s18-2 28-8" />
        <path d="M24 34c9 5 17 7 26 7s17-2 26-7" />
      </g>
      <path d="M20 60c0 32 14 56 30 56s30-24 30-56c-12 9-48 9-60 0Z" fill={`url(#${uid}-nut)`} />
      <ellipse cx="38" cy="82" rx="8" ry="13" fill="#ffffff" opacity="0.28" transform="rotate(-16 38 82)" />
    </svg>
  );
}

function Icicle({ uid }: { uid: string }) {
  return (
    <svg viewBox="0 0 100 150" role="presentation">
      <defs>
        <linearGradient id={`${uid}-ice`} x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
          <stop offset="52%" stopColor="#bfe6f7" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#5f9ec4" stopOpacity="0.85" />
        </linearGradient>
      </defs>
      <rect x="8" y="10" width="84" height="12" rx="6" fill="#e8f6ff" />
      <path d="M18 22h20l-6 62-4 22-4-22-6-62Z" fill={`url(#${uid}-ice)`} />
      <path d="M44 22h16l-4 88-4 22-4-22-4-88Z" fill={`url(#${uid}-ice)`} />
      <path d="M66 22h16l-4 54-4 18-4-18-4-54Z" fill={`url(#${uid}-ice)`} />
      <path d="M22 26l3 48" stroke="#ffffff" strokeWidth="3" opacity="0.7" strokeLinecap="round" />
    </svg>
  );
}

function Pumpkin({ uid }: { uid: string }) {
  return (
    <svg viewBox="0 0 140 132" role="presentation">
      <defs>
        <radialGradient id={`${uid}-body`} cx="36%" cy="28%" r="80%">
          <stop offset="0%" stopColor="#ffd08a" />
          <stop offset="34%" stopColor="#f08a25" />
          <stop offset="82%" stopColor="#b4530d" />
          <stop offset="100%" stopColor="#6b2c05" />
        </radialGradient>
        <linearGradient id={`${uid}-stem`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#8ecb5a" />
          <stop offset="100%" stopColor="#2f6031" />
        </linearGradient>
        <radialGradient id={`${uid}-glow`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ffe9a3" />
          <stop offset="100%" stopColor="#f2a92c" />
        </radialGradient>
      </defs>
      <ellipse cx="70" cy="122" rx="38" ry="7" fill="#6b2c05" opacity="0.16" />
      <path d="M64 34c0-10 6-16 14-16 0 8-2 14-6 18" fill={`url(#${uid}-stem)`} />
      <ellipse cx="70" cy="78" rx="52" ry="40" fill={`url(#${uid}-body)`} />
      <ellipse cx="32" cy="78" rx="22" ry="36" fill={`url(#${uid}-body)`} opacity="0.92" />
      <ellipse cx="108" cy="78" rx="22" ry="36" fill={`url(#${uid}-body)`} opacity="0.85" />
      <path d="M48 76l9-13 9 13Z" fill={`url(#${uid}-glow)`} />
      <path d="M74 76l9-13 9 13Z" fill={`url(#${uid}-glow)`} />
      <path d="M46 92h48l-7 9-9-6-9 8-9-8-9 6Z" fill={`url(#${uid}-glow)`} />
      <ellipse cx="52" cy="62" rx="12" ry="7" fill="#ffffff" opacity="0.22" transform="rotate(-20 52 62)" />
    </svg>
  );
}

function Ghost({ uid }: { uid: string }) {
  return (
    <svg viewBox="0 0 120 144" role="presentation">
      <defs>
        <radialGradient id={`${uid}-sheet`} cx="38%" cy="24%" r="82%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="62%" stopColor="#ece7f7" />
          <stop offset="100%" stopColor="#b7a8d6" />
        </radialGradient>
      </defs>
      <ellipse cx="60" cy="136" rx="28" ry="6" fill="#2c1438" opacity="0.14" />
      <path
        d="M60 10c21 0 32 17 32 38v66l-10-9-9 9-9-9-9 9-9-9-10 9V48c0-21 11-38 32-38Z"
        fill={`url(#${uid}-sheet)`}
      />
      <ellipse cx="48" cy="60" rx="6" ry="9" fill="#40305a" />
      <ellipse cx="72" cy="60" rx="6" ry="9" fill="#40305a" />
      <ellipse cx="60" cy="84" rx="8" ry="6" fill="#40305a" opacity="0.75" />
      <ellipse cx="40" cy="78" rx="7" ry="4" fill="#f0a6c4" opacity="0.5" />
      <ellipse cx="80" cy="78" rx="7" ry="4" fill="#f0a6c4" opacity="0.5" />
    </svg>
  );
}

function Candy({ uid }: { uid: string }) {
  return (
    <svg viewBox="0 0 150 104" role="presentation">
      <defs>
        <linearGradient id={`${uid}-wrap`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#a45fd0" />
          <stop offset="100%" stopColor="#4a1f6b" />
        </linearGradient>
        <radialGradient id={`${uid}-body`} cx="34%" cy="28%" r="78%">
          <stop offset="0%" stopColor="#ffd0a1" />
          <stop offset="36%" stopColor="#f0872c" />
          <stop offset="100%" stopColor="#a2460c" />
        </radialGradient>
      </defs>
      <path d="M46 52 12 30l8 22-8 22 34-22Z" fill={`url(#${uid}-wrap)`} />
      <path d="M104 52l34-22-8 22 8 22-34-22Z" fill={`url(#${uid}-wrap)`} />
      <ellipse cx="75" cy="52" rx="32" ry="23" fill={`url(#${uid}-body)`} />
      <path d="M58 40c10 8 24 8 34 0M56 64c10-8 24-8 34 0" stroke="#7b3fa0" strokeWidth="5" fill="none" strokeLinecap="round" opacity="0.55" />
      <ellipse cx="62" cy="41" rx="10" ry="6" fill="#ffffff" opacity="0.35" transform="rotate(-18 62 41)" />
    </svg>
  );
}

function Gift({ uid, box, deep, ribbon }: { uid: string; box: string; deep: string; ribbon: string }) {
  return (
    <svg viewBox="0 0 130 130" role="presentation">
      <defs>
        <linearGradient id={`${uid}-box`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={box} />
          <stop offset="100%" stopColor={deep} />
        </linearGradient>
      </defs>
      <ellipse cx="65" cy="122" rx="42" ry="7" fill="#000000" opacity="0.14" />
      <rect x="18" y="56" width="94" height="62" rx="10" fill={`url(#${uid}-box)`} />
      <rect x="12" y="42" width="106" height="22" rx="8" fill={`url(#${uid}-box)`} />
      <rect x="57" y="42" width="16" height="76" fill={ribbon} />
      <path d="M65 42c-8-18-28-20-28-6 0 8 14 8 28 6Zm0 0c8-18 28-20 28-6 0 8-14 8-28 6Z" fill={ribbon} />
      <ellipse cx="36" cy="72" rx="9" ry="18" fill="#ffffff" opacity="0.18" />
    </svg>
  );
}

function Balloon({ uid, top, deep }: { uid: string; top: string; deep: string }) {
  return (
    <svg viewBox="0 0 90 150" role="presentation">
      <defs>
        <radialGradient id={`${uid}-skin`} cx="34%" cy="26%" r="80%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.85" />
          <stop offset="28%" stopColor={top} />
          <stop offset="100%" stopColor={deep} />
        </radialGradient>
      </defs>
      <path d="M45 116c-2 14 6 18 2 30" stroke="#8a7a6a" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      <path d="M45 110l-5 10h10Z" fill={deep} />
      <ellipse cx="45" cy="62" rx="38" ry="48" fill={`url(#${uid}-skin)`} />
      <ellipse cx="32" cy="42" rx="9" ry="15" fill="#ffffff" opacity="0.45" transform="rotate(-20 32 42)" />
    </svg>
  );
}

function PercentTag({ uid, small }: { uid: string; small?: boolean }) {
  return (
    <svg viewBox="0 0 130 130" role="presentation">
      <defs>
        <linearGradient id={`${uid}-tag`} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#fff2b8" />
          <stop offset="45%" stopColor="#f5c518" />
          <stop offset="100%" stopColor="#a97c08" />
        </linearGradient>
      </defs>
      <path d="M18 24h56l44 41-44 41H18a8 8 0 0 1-8-8V32a8 8 0 0 1 8-8Z" fill={`url(#${uid}-tag)`} stroke="#8f6806" strokeWidth="2" strokeLinejoin="round" />
      <circle cx="28" cy="65" r="6" fill="#2b2118" />
      {!small && (
        <g fill="#261c10" fontFamily="sans-serif" fontWeight="700" fontSize="34" textAnchor="middle">
          <text x="68" y="77">%</text>
        </g>
      )}
      <ellipse cx="48" cy="38" rx="20" ry="5" fill="#ffffff" opacity="0.35" transform="rotate(-12 48 38)" />
    </svg>
  );
}

function Tie({ uid, small }: { uid: string; small?: boolean }) {
  return (
    <svg viewBox="0 0 90 150" role="presentation">
      <defs>
        <linearGradient id={`${uid}-silk`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#3f86d6" />
          <stop offset="55%" stopColor="#1d4e89" />
          <stop offset="100%" stopColor="#0d2a4e" />
        </linearGradient>
      </defs>
      <ellipse cx="45" cy="142" rx="24" ry="5" fill="#0d2a4e" opacity="0.14" />
      <path d="M30 14h30l-7 22H37Z" fill={`url(#${uid}-silk)`} stroke="#0d2a4e" strokeWidth="2" strokeLinejoin="round" />
      <path d="M37 36h16l10 66-18 30-18-30Z" fill={`url(#${uid}-silk)`} stroke="#0d2a4e" strokeWidth="2" strokeLinejoin="round" />
      {!small && (
        <g stroke="#c98f3c" strokeWidth="3" opacity="0.65" fill="none">
          <path d="M38 58l14 14M38 86l14 14M52 58L38 72M52 86L38 100" />
        </g>
      )}
      <path d="M44 44l-6 60" stroke="#ffffff" strokeWidth="3" opacity="0.25" strokeLinecap="round" />
    </svg>
  );
}

function Heart({ uid }: { uid: string }) {
  return (
    <svg viewBox="0 0 120 110" role="presentation">
      <defs>
        <radialGradient id={`${uid}-heart`} cx="36%" cy="28%" r="80%">
          <stop offset="0%" stopColor="#ffd6e6" />
          <stop offset="36%" stopColor="#f06a9c" />
          <stop offset="100%" stopColor="#9c2458" />
        </radialGradient>
      </defs>
      <ellipse cx="60" cy="104" rx="30" ry="5" fill="#9c2458" opacity="0.14" />
      <path d="M60 98C30 76 10 58 10 36 10 20 23 8 39 8c10 0 18 5 21 13 3-8 11-13 21-13 16 0 29 12 29 28 0 22-20 40-50 62Z" fill={`url(#${uid}-heart)`} />
      <ellipse cx="36" cy="32" rx="9" ry="6" fill="#ffffff" opacity="0.45" transform="rotate(-24 36 32)" />
    </svg>
  );
}

function Pencil({ uid }: { uid: string }) {
  return (
    <svg viewBox="0 0 130 130" role="presentation">
      <defs>
        <linearGradient id={`${uid}-wood`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffe2a8" />
          <stop offset="100%" stopColor="#c98a3c" />
        </linearGradient>
        <linearGradient id={`${uid}-body`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffd166" />
          <stop offset="50%" stopColor="#f0a63a" />
          <stop offset="100%" stopColor="#b86e12" />
        </linearGradient>
      </defs>
      <g transform="rotate(-38 65 65)">
        <rect x="18" y="46" width="62" height="38" rx="4" fill={`url(#${uid}-body)`} />
        <rect x="18" y="46" width="62" height="10" rx="4" fill="#ffffff" opacity="0.22" />
        <rect x="80" y="46" width="14" height="38" fill="#c9c9cf" />
        <rect x="94" y="46" width="12" height="38" rx="4" fill="#f58aa8" />
        <path d="M18 46 2 65l16 19Z" fill={`url(#${uid}-wood)`} />
        <path d="M10 59 2 65l8 6Z" fill="#2f2a26" />
      </g>
    </svg>
  );
}

function Book({ uid }: { uid: string }) {
  return (
    <svg viewBox="0 0 130 120" role="presentation">
      <defs>
        <linearGradient id={`${uid}-cover`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#4b9c78" />
          <stop offset="100%" stopColor="#1f5a3f" />
        </linearGradient>
      </defs>
      <ellipse cx="65" cy="112" rx="46" ry="6" fill="#1f5a3f" opacity="0.14" />
      <rect x="14" y="20" width="102" height="82" rx="8" fill={`url(#${uid}-cover)`} />
      <rect x="24" y="28" width="84" height="66" rx="5" fill="#fffdf4" />
      <rect x="58" y="20" width="14" height="82" fill="#f0a63a" />
      <path d="M34 44h16M34 56h16M34 68h16M84 44h14M84 56h14" stroke="#b9c9c0" strokeWidth="4" strokeLinecap="round" />
      <ellipse cx="32" cy="34" rx="8" ry="4" fill="#ffffff" opacity="0.2" transform="rotate(-20 32 34)" />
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
