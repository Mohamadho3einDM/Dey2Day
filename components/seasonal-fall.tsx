"use client";

import { useEffect, useRef } from "react";
import type { SeasonalTheme } from "@/lib/seasonal-theme";

/**
 * Animated seasonal layer drawn on a canvas above the page.
 *
 * The shapes are painted once into small offscreen sprites (with radial
 * gradients for a glossy 3D look) and then moved every frame, so hundreds of
 * particles stay cheap. Pointer events pass through, the loop stops when the
 * tab is hidden, and `prefers-reduced-motion` turns the whole layer off.
 */

type Kind =
  | "snow"
  | "flake"
  | "seed"
  | "pomegranate"
  | "egg"
  | "apple"
  | "fish"
  | "coin"
  | "sprout"
  | "hyacinth"
  | "petal"
  | "mote"
  | "citrus"
  | "leaf"
  | "candy"
  | "bat"
  | "confetti"
  | "gift"
  | "tag"
  | "tie"
  | "heart"
  | "pencil"
  | "book";

interface Particle {
  kind: Kind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  gravity: number;
  size: number;
  rot: number;
  vr: number;
  alpha: number;
  sway: number;
  swaySpeed: number;
  phase: number;
  burstAt: number;
}

const ITEMS: Kind[] = ["egg", "sprout", "apple", "fish", "coin", "hyacinth"];

const SPRITE = 120;

export function SeasonalFall({ theme }: { theme: SeasonalTheme }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (theme === "none") return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const sprites = buildSprites(theme);
    const dpr = Math.min(2, window.devicePixelRatio || 1);

    let width = 0;
    let height = 0;
    let seedCap = 0;
    let particles: Particle[] = [];
    let elapsed = 0;
    let nextFruit = 1.5;
    let frame = 0;
    let last = 0;

    const setup = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const count = densityFor(theme, width * height);

      seedCap = Math.round(count);
      particles = [];
      for (let index = 0; index < seedCap; index += 1) {
        const kind = kindFor(theme, index);
        particles.push(makeParticle(kind, width, height, false));
      }
      nextFruit = 1.5;
    };

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      if (!last) last = now;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      elapsed += dt;

      ctx.clearRect(0, 0, width, height);

      if (theme === "yalda") {
        nextFruit -= dt;
        if (nextFruit <= 0) {
          const fruit = makeParticle("pomegranate", width, height, true);
          fruit.burstAt = height * (0.32 + Math.random() * 0.3);
          particles.push(fruit);
          nextFruit = 4.5 + Math.random() * 4;
        }
      }

      const next: Particle[] = [];
      for (const particle of particles) {
        particle.y += particle.vy * dt;
        particle.x += particle.vx * dt;
        particle.vy += particle.gravity * dt;
        particle.rot += particle.vr * dt;

        if (particle.kind === "pomegranate") {
          if (particle.y > particle.burstAt) {
            const alive = particles.filter((item) => item.kind === "seed").length;
            const room = Math.max(0, seedCap - alive);
            if (room > 0) next.push(...burstSeeds(particle).slice(0, room));
            continue;
          }
        } else if (particle.y - particle.size > height + 60) {
          next.push(makeParticle(particle.kind, width, height, true));
          continue;
        }

        if (particle.x < -90) particle.x = width + 70;
        if (particle.x > width + 90) particle.x = -70;
        next.push(particle);
      }
      particles = next;

      for (const particle of particles) {
        const sprite = sprites[particle.kind];
        if (!sprite) continue;
        const x = particle.x + Math.sin(elapsed * particle.swaySpeed + particle.phase) * particle.sway;
        ctx.save();
        ctx.globalAlpha = particle.alpha;
        ctx.translate(x, particle.y);
        ctx.rotate(particle.rot);
        ctx.drawImage(sprite, -particle.size / 2, -particle.size / 2, particle.size, particle.size);
        ctx.restore();
      }
      ctx.globalAlpha = 1;
    };

    const onVisibility = () => {
      if (document.hidden) {
        cancelAnimationFrame(frame);
        frame = 0;
      } else if (!frame) {
        last = 0;
        frame = requestAnimationFrame(tick);
      }
    };

    setup();
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    frame = requestAnimationFrame(tick);
    window.addEventListener("resize", setup);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", setup);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [theme]);

  if (theme === "none") return null;

  return <canvas ref={canvasRef} className="season-fall" aria-hidden="true" />;
}

/* ---------- Motion ---------- */

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

/** How many particles a theme gets; busier weather means more of them. */
function densityFor(theme: SeasonalTheme, area: number) {
  switch (theme) {
    case "christmas":
    case "winter":
      return clamp(area / 13000, 40, 130);
    case "yalda":
    case "halloween":
      return clamp(area / 24000, 24, 62);
    case "spring":
    case "autumn":
      return clamp(area / 30000, 24, 60);
    case "summer":
      return clamp(area / 70000, 10, 26);
    case "festival":
    case "mothersday":
      return clamp(area / 26000, 26, 70);
    case "blackfriday":
    case "fathersday":
    case "backtoschool":
      return clamp(area / 30000, 20, 56);
    default:
      return clamp(area / 95000, 8, 18);
  }
}

function kindFor(theme: SeasonalTheme, index: number): Kind {
  switch (theme) {
    case "christmas":
      return Math.random() < 0.16 ? "flake" : "snow";
    case "winter":
      return Math.random() < 0.2 ? "flake" : "snow";
    case "yalda":
      return "seed";
    case "spring":
      return "petal";
    case "summer":
      return Math.random() < 0.22 ? "citrus" : "mote";
    case "autumn":
      return "leaf";
    case "halloween":
      return Math.random() < 0.3 ? "bat" : "candy";
    case "festival":
      return Math.random() < 0.28 ? "gift" : "confetti";
    case "blackfriday":
      return Math.random() < 0.24 ? "tag" : "confetti";
    case "fathersday":
      return Math.random() < 0.3 ? "gift" : "tie";
    case "mothersday":
      return Math.random() < 0.5 ? "heart" : "petal";
    case "backtoschool":
      return Math.random() < 0.55 ? "pencil" : "book";
    default:
      return ITEMS[index % ITEMS.length];
  }
}

function makeParticle(kind: Kind, width: number, height: number, fromTop: boolean): Particle {
  const size = sizeFor(kind);
  return {
    kind,
    x: Math.random() * width,
    y: fromTop ? -size - Math.random() * height * 0.35 : Math.random() * height,
    vx: 0,
    vy: speedFor(kind),
    gravity: 0,
    size,
    rot: Math.random() * Math.PI * 2,
    vr: spinFor(kind),
    alpha: 0.55 + Math.random() * 0.45,
    sway:
      kind === "snow" || kind === "flake"
        ? 4 + Math.random() * 16
        : kind === "bat"
          ? 26 + Math.random() * 26
          : kind === "leaf"
            ? 14 + Math.random() * 18
            : 2 + Math.random() * 7,
    swaySpeed: 0.4 + Math.random() * 0.9,
    phase: Math.random() * Math.PI * 2,
    burstAt: 0,
  };
}

function sizeFor(kind: Kind) {
  switch (kind) {
    case "snow":
      return 3 + Math.random() * 5;
    case "flake":
      return 9 + Math.random() * 9;
    case "seed":
      return 10 + Math.random() * 8;
    case "pomegranate":
      return 26 + Math.random() * 14;
    case "petal":
      return 13 + Math.random() * 9;
    case "mote":
      return 5 + Math.random() * 8;
    case "citrus":
      return 18 + Math.random() * 12;
    case "leaf":
      return 22 + Math.random() * 12;
    case "candy":
      return 20 + Math.random() * 10;
    case "bat":
      return 16 + Math.random() * 10;
    case "confetti":
      return 10 + Math.random() * 8;
    case "gift":
      return 24 + Math.random() * 14;
    case "tag":
      return 22 + Math.random() * 12;
    case "tie":
      return 22 + Math.random() * 12;
    case "heart":
      return 16 + Math.random() * 10;
    case "pencil":
      return 22 + Math.random() * 12;
    case "book":
      return 22 + Math.random() * 12;
    default:
      return 20 + Math.random() * 18;
  }
}

function speedFor(kind: Kind) {
  switch (kind) {
    case "snow":
      return 16 + Math.random() * 26;
    case "flake":
      return 20 + Math.random() * 30;
    case "seed":
      return 28 + Math.random() * 40;
    case "pomegranate":
      return 18 + Math.random() * 10;
    case "mote":
      return 7 + Math.random() * 12;
    case "petal":
      return 14 + Math.random() * 18;
    case "citrus":
      return 13 + Math.random() * 14;
    case "leaf":
      return 22 + Math.random() * 20;
    case "candy":
      return 16 + Math.random() * 16;
    case "bat":
      return 18 + Math.random() * 18;
    case "confetti":
      return 22 + Math.random() * 18;
    case "gift":
    case "heart":
      return 14 + Math.random() * 10;
    case "tag":
    case "tie":
    case "pencil":
    case "book":
      return 18 + Math.random() * 12;
    default:
      return 14 + Math.random() * 22;
  }
}

function spinFor(kind: Kind) {
  if (kind === "seed") return (Math.random() - 0.5) * 3.2;
  if (kind === "snow" || kind === "mote") return 0;
  if (kind === "leaf") return (Math.random() - 0.5) * 1.8;
  if (kind === "confetti") return (Math.random() - 0.5) * 3.2;
  return (Math.random() - 0.5) * 1.1;
}

/** A whole pomegranate opens into a handful of seeds where it was. */
function burstSeeds(fruit: Particle): Particle[] {
  const total = 8 + Math.floor(Math.random() * 6);
  const seeds: Particle[] = [];

  for (let index = 0; index < total; index += 1) {
    const angle = (Math.PI * 2 * index) / total + Math.random() * 0.4;
    seeds.push({
      kind: "seed",
      x: fruit.x,
      y: fruit.y,
      vx: Math.cos(angle) * (30 + Math.random() * 70),
      vy: Math.sin(angle) * (18 + Math.random() * 36) + 22,
      gravity: 90,
      size: 9 + Math.random() * 7,
      rot: Math.random() * Math.PI * 2,
      vr: (Math.random() - 0.5) * 3.4,
      alpha: 0.78 + Math.random() * 0.22,
      sway: 0,
      swaySpeed: 0,
      phase: 0,
      burstAt: 0,
    });
  }

  return seeds;
}

/* ---------- Sprites ---------- */

function buildSprites(theme: SeasonalTheme): Partial<Record<Kind, HTMLCanvasElement>> {
  switch (theme) {
    case "christmas":
    case "winter":
      return { snow: softSnow(), flake: snowflake() };
    case "yalda":
      return { seed: pomegranateSeed(), pomegranate: pomegranate() };
    case "spring":
      return { petal: springPetal() };
    case "summer":
      return { mote: sunMote(), citrus: citrusSlice() };
    case "autumn":
      return { leaf: mapleLeaf() };
    case "halloween":
      return { candy: wrappedCandy(), bat: fruitBat() };
    case "festival":
      return { confetti: festivalConfetti(), gift: giftBox("#c2185b", "#7c0a38", "#f2c14e") };
    case "blackfriday":
      return { confetti: goldConfetti(), tag: percentTag() };
    case "fathersday":
      return { tie: neckTie(), gift: giftBox("#1d4e89", "#0d2a4e", "#c98f3c") };
    case "mothersday":
      return { heart: heartSprite(), petal: springPetal() };
    case "backtoschool":
      return { pencil: pencilSprite(), book: bookSprite() };
    default:
      return {
        egg: paintedEgg(),
        apple: apple(),
        fish: goldfish(),
        coin: coin(),
        sprout: sprout(),
        hyacinth: hyacinth(),
      };
  }
}

function makeSprite(draw: (c: CanvasRenderingContext2D) => void) {
  const sprite = document.createElement("canvas");
  sprite.width = SPRITE;
  sprite.height = SPRITE;
  const context = sprite.getContext("2d");
  if (context) draw(context);
  return sprite;
}

function softSnow() {
  return makeSprite((c) => {
    const glow = c.createRadialGradient(60, 60, 2, 60, 60, 58);
    glow.addColorStop(0, "rgba(255,255,255,1)");
    glow.addColorStop(0.42, "rgba(255,255,255,0.82)");
    glow.addColorStop(0.74, "rgba(203,224,244,0.42)");
    glow.addColorStop(1, "rgba(203,224,244,0)");
    c.fillStyle = glow;
    c.beginPath();
    c.arc(60, 60, 58, 0, Math.PI * 2);
    c.fill();
  });
}

function snowflake() {
  return makeSprite((c) => {
    const halo = c.createRadialGradient(60, 60, 6, 60, 60, 58);
    halo.addColorStop(0, "rgba(190,216,240,0.55)");
    halo.addColorStop(1, "rgba(190,216,240,0)");
    c.fillStyle = halo;
    c.beginPath();
    c.arc(60, 60, 58, 0, Math.PI * 2);
    c.fill();

    c.translate(60, 60);
    c.strokeStyle = "rgba(255,255,255,0.98)";
    c.lineWidth = 5.5;
    c.lineCap = "round";
    for (let arm = 0; arm < 6; arm += 1) {
      c.save();
      c.rotate((Math.PI / 3) * arm);
      c.beginPath();
      c.moveTo(0, -46);
      c.lineTo(0, 46);
      c.stroke();
      c.beginPath();
      c.moveTo(0, -44);
      c.lineTo(-12, -30);
      c.moveTo(0, -44);
      c.lineTo(12, -30);
      c.moveTo(0, 44);
      c.lineTo(-12, 30);
      c.moveTo(0, 44);
      c.lineTo(12, 30);
      c.stroke();
      c.restore();
    }
    c.beginPath();
    c.arc(0, 0, 8, 0, Math.PI * 2);
    c.fillStyle = "rgba(255,255,255,1)";
    c.fill();
  });
}

function pomegranateSeed() {
  return makeSprite((c) => {
    const skin = c.createRadialGradient(50, 42, 4, 60, 62, 46);
    skin.addColorStop(0, "#ffe3d9");
    skin.addColorStop(0.3, "#f75f6b");
    skin.addColorStop(0.78, "#a3102a");
    skin.addColorStop(1, "#4d030e");

    c.beginPath();
    c.moveTo(60, 18);
    c.bezierCurveTo(86, 44, 84, 78, 60, 100);
    c.bezierCurveTo(36, 78, 34, 44, 60, 18);
    c.closePath();
    c.fillStyle = skin;
    c.fill();

    c.beginPath();
    c.ellipse(50, 46, 6, 12, -0.45, 0, Math.PI * 2);
    c.fillStyle = "rgba(255,255,255,0.62)";
    c.fill();
  });
}

function pomegranate() {
  return makeSprite((c) => {
    c.beginPath();
    c.moveTo(50, 36);
    c.lineTo(53, 16);
    c.lineTo(59, 28);
    c.lineTo(63, 13);
    c.lineTo(68, 28);
    c.lineTo(73, 17);
    c.lineTo(74, 36);
    c.closePath();
    c.fillStyle = "#7c1226";
    c.fill();

    const body = c.createRadialGradient(48, 48, 6, 60, 76, 46);
    body.addColorStop(0, "#f28f82");
    body.addColorStop(0.35, "#c0283c");
    body.addColorStop(0.78, "#891024");
    body.addColorStop(1, "#43030e");
    c.beginPath();
    c.ellipse(60, 76, 40, 42, 0, 0, Math.PI * 2);
    c.fillStyle = body;
    c.fill();

    c.beginPath();
    c.ellipse(44, 62, 10, 15, -0.5, 0, Math.PI * 2);
    c.fillStyle = "rgba(255,255,255,0.3)";
    c.fill();
  });
}

function paintedEgg() {
  return makeSprite((c) => {
    const shell = c.createRadialGradient(46, 34, 6, 60, 66, 52);
    shell.addColorStop(0, "#ffffff");
    shell.addColorStop(0.28, "#37b3a8");
    shell.addColorStop(0.82, "#0b5550");
    shell.addColorStop(1, "#062b28");

    c.beginPath();
    c.ellipse(60, 62, 38, 50, 0, 0, Math.PI * 2);
    c.fillStyle = shell;
    c.fill();

    c.strokeStyle = "#f4d67a";
    c.lineWidth = 4;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(26, 74);
    c.bezierCurveTo(38, 64, 50, 84, 62, 74);
    c.bezierCurveTo(74, 64, 86, 84, 96, 72);
    c.stroke();

    c.fillStyle = "rgba(244,214,122,0.8)";
    for (const [x, y] of [
      [38, 58],
      [54, 52],
      [70, 56],
      [84, 50],
    ]) {
      c.beginPath();
      c.arc(x, y, 3, 0, Math.PI * 2);
      c.fill();
    }

    c.beginPath();
    c.ellipse(44, 40, 9, 16, -0.35, 0, Math.PI * 2);
    c.fillStyle = "rgba(255,255,255,0.45)";
    c.fill();
  });
}

function apple() {
  return makeSprite((c) => {
    const skin = c.createRadialGradient(48, 40, 6, 62, 72, 50);
    skin.addColorStop(0, "#ff9b8a");
    skin.addColorStop(0.3, "#d81f33");
    skin.addColorStop(0.8, "#8c0c1d");
    skin.addColorStop(1, "#4d0410");

    c.beginPath();
    c.ellipse(60, 68, 42, 46, 0, 0, Math.PI * 2);
    c.fillStyle = skin;
    c.fill();

    c.strokeStyle = "#6b3f1d";
    c.lineWidth = 6;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(60, 26);
    c.lineTo(58, 12);
    c.stroke();

    c.beginPath();
    c.ellipse(76, 18, 16, 8, -0.5, 0, Math.PI * 2);
    c.fillStyle = "#4f9c3a";
    c.fill();

    c.beginPath();
    c.ellipse(42, 54, 11, 16, -0.4, 0, Math.PI * 2);
    c.fillStyle = "rgba(255,255,255,0.28)";
    c.fill();
  });
}

function goldfish() {
  return makeSprite((c) => {
    const body = c.createLinearGradient(26, 60, 100, 60);
    body.addColorStop(0, "#ffb03a");
    body.addColorStop(0.55, "#f07a1d");
    body.addColorStop(1, "#c9450f");

    c.beginPath();
    c.moveTo(28, 60);
    c.lineTo(6, 38);
    c.lineTo(13, 60);
    c.lineTo(6, 82);
    c.closePath();
    c.fillStyle = "rgba(240,122,29,0.92)";
    c.fill();

    c.beginPath();
    c.ellipse(64, 60, 36, 24, -0.06, 0, Math.PI * 2);
    c.fillStyle = body;
    c.fill();

    c.beginPath();
    c.moveTo(62, 38);
    c.quadraticCurveTo(76, 20, 88, 36);
    c.closePath();
    c.fillStyle = "rgba(255,176,58,0.85)";
    c.fill();

    c.beginPath();
    c.arc(86, 55, 4.5, 0, Math.PI * 2);
    c.fillStyle = "#2b1508";
    c.fill();

    c.beginPath();
    c.ellipse(58, 48, 16, 7, -0.2, 0, Math.PI * 2);
    c.fillStyle = "rgba(255,255,255,0.28)";
    c.fill();
  });
}

function coin() {
  return makeSprite((c) => {
    const gold = c.createLinearGradient(30, 26, 92, 96);
    gold.addColorStop(0, "#fff2bb");
    gold.addColorStop(0.42, "#f0c65a");
    gold.addColorStop(1, "#a97a20");

    c.beginPath();
    c.arc(60, 60, 42, 0, Math.PI * 2);
    c.fillStyle = gold;
    c.fill();

    c.beginPath();
    c.arc(60, 60, 33, 0, Math.PI * 2);
    c.strokeStyle = "rgba(139,99,24,0.55)";
    c.lineWidth = 4;
    c.stroke();

    c.beginPath();
    c.ellipse(48, 44, 11, 7, -0.6, 0, Math.PI * 2);
    c.fillStyle = "rgba(255,255,255,0.55)";
    c.fill();
  });
}

function sprout() {
  return makeSprite((c) => {
    const leaf = c.createLinearGradient(40, 100, 76, 24);
    leaf.addColorStop(0, "#1f6b3a");
    leaf.addColorStop(1, "#9ada63");

    c.strokeStyle = "#2f7d46";
    c.lineWidth = 6;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(60, 108);
    c.quadraticCurveTo(58, 72, 52, 42);
    c.stroke();

    c.fillStyle = leaf;
    c.beginPath();
    c.moveTo(52, 44);
    c.bezierCurveTo(34, 38, 26, 18, 30, 8);
    c.bezierCurveTo(48, 12, 58, 28, 52, 44);
    c.closePath();
    c.fill();

    c.beginPath();
    c.moveTo(56, 66);
    c.bezierCurveTo(74, 58, 88, 40, 86, 26);
    c.bezierCurveTo(68, 30, 58, 46, 56, 66);
    c.closePath();
    c.fill();

    c.beginPath();
    c.moveTo(60, 88);
    c.bezierCurveTo(42, 82, 28, 70, 22, 56);
    c.bezierCurveTo(40, 54, 56, 66, 60, 88);
    c.closePath();
    c.fillStyle = "rgba(90,170,80,0.92)";
    c.fill();
  });
}

function hyacinth() {
  return makeSprite((c) => {
    c.strokeStyle = "#4f8c46";
    c.lineWidth = 5;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(60, 112);
    c.lineTo(60, 62);
    c.stroke();

    c.beginPath();
    c.ellipse(60, 112, 22, 7, 0, 0, Math.PI * 2);
    c.fillStyle = "rgba(79,140,70,0.55)";
    c.fill();

    const petals: [number, number, number][] = [
      [60, 19, 9],
      [46, 28, 8],
      [74, 28, 8],
      [52, 42, 8.5],
      [68, 42, 8.5],
      [60, 32, 9.5],
      [60, 53, 8],
      [45, 52, 7],
      [75, 52, 7],
    ];

    for (const [x, y, r] of petals) {
      const bloom = c.createRadialGradient(x - r * 0.4, y - r * 0.5, 1, x, y, r);
      bloom.addColorStop(0, "#f0d2f7");
      bloom.addColorStop(0.45, "#a95ec4");
      bloom.addColorStop(1, "#5c2474");
      c.beginPath();
      c.arc(x, y, r, 0, Math.PI * 2);
      c.fillStyle = bloom;
      c.fill();
    }
  });
}

function springPetal() {
  return makeSprite((c) => {
    const skin = c.createRadialGradient(48, 40, 4, 60, 62, 48);
    skin.addColorStop(0, "#ffe8f0");
    skin.addColorStop(0.4, "#f78bae");
    skin.addColorStop(0.85, "#d1477a");
    skin.addColorStop(1, "#8c1c42");

    c.beginPath();
    c.moveTo(60, 14);
    c.bezierCurveTo(92, 38, 88, 82, 60, 104);
    c.bezierCurveTo(32, 82, 28, 38, 60, 14);
    c.closePath();
    c.fillStyle = skin;
    c.fill();

    c.beginPath();
    c.ellipse(52, 46, 6, 14, -0.5, 0, Math.PI * 2);
    c.fillStyle = "rgba(255,255,255,0.5)";
    c.fill();
  });
}

function sunMote() {
  return makeSprite((c) => {
    const glow = c.createRadialGradient(60, 60, 2, 60, 60, 56);
    glow.addColorStop(0, "rgba(255,251,214,1)");
    glow.addColorStop(0.34, "rgba(255,206,86,0.9)");
    glow.addColorStop(0.72, "rgba(239,138,28,0.32)");
    glow.addColorStop(1, "rgba(239,138,28,0)");
    c.fillStyle = glow;
    c.beginPath();
    c.arc(60, 60, 56, 0, Math.PI * 2);
    c.fill();
  });
}

function citrusSlice() {
  return makeSprite((c) => {
    c.beginPath();
    c.arc(60, 60, 52, 0, Math.PI * 2);
    c.fillStyle = "#fff6d8";
    c.fill();

    const flesh = c.createRadialGradient(48, 44, 4, 60, 60, 46);
    flesh.addColorStop(0, "#fffbd8");
    flesh.addColorStop(0.42, "#ffe066");
    flesh.addColorStop(1, "#dc9a0b");
    c.beginPath();
    c.arc(60, 60, 44, 0, Math.PI * 2);
    c.fillStyle = flesh;
    c.fill();

    c.strokeStyle = "#fff6d8";
    c.lineWidth = 4;
    for (let spoke = 0; spoke < 4; spoke += 1) {
      c.save();
      c.translate(60, 60);
      c.rotate((Math.PI / 4) * spoke);
      c.beginPath();
      c.moveTo(0, -42);
      c.lineTo(0, 42);
      c.stroke();
      c.restore();
    }

    c.beginPath();
    c.arc(60, 60, 7, 0, Math.PI * 2);
    c.fillStyle = "#fff6d8";
    c.fill();

    c.beginPath();
    c.ellipse(44, 44, 10, 6, -0.5, 0, Math.PI * 2);
    c.fillStyle = "rgba(255,255,255,0.45)";
    c.fill();
  });
}

function mapleLeaf() {
  return makeSprite((c) => {
    const leaf = c.createLinearGradient(30, 20, 90, 100);
    leaf.addColorStop(0, "#ffd27a");
    leaf.addColorStop(0.46, "#e08b1f");
    leaf.addColorStop(1, "#a4470c");

    c.strokeStyle = "#7a4a1c";
    c.lineWidth = 5;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(60, 92);
    c.lineTo(60, 110);
    c.stroke();

    c.beginPath();
    c.moveTo(60, 10);
    c.lineTo(70, 30);
    c.lineTo(84, 25);
    c.lineTo(80, 42);
    c.lineTo(96, 46);
    c.lineTo(84, 58);
    c.lineTo(98, 68);
    c.lineTo(81, 72);
    c.lineTo(86, 86);
    c.lineTo(70, 82);
    c.lineTo(66, 96);
    c.lineTo(60, 86);
    c.lineTo(54, 96);
    c.lineTo(50, 82);
    c.lineTo(34, 86);
    c.lineTo(39, 72);
    c.lineTo(22, 68);
    c.lineTo(36, 58);
    c.lineTo(24, 46);
    c.lineTo(40, 42);
    c.lineTo(36, 25);
    c.lineTo(50, 30);
    c.closePath();
    c.fillStyle = leaf;
    c.fill();

    c.strokeStyle = "rgba(122,74,28,0.4)";
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(60, 34);
    c.lineTo(60, 88);
    c.moveTo(60, 52);
    c.lineTo(44, 42);
    c.moveTo(60, 52);
    c.lineTo(76, 42);
    c.moveTo(60, 72);
    c.lineTo(46, 64);
    c.moveTo(60, 72);
    c.lineTo(74, 64);
    c.stroke();
  });
}

function wrappedCandy() {
  return makeSprite((c) => {
    const wrap = c.createLinearGradient(16, 30, 104, 82);
    wrap.addColorStop(0, "#a45fd0");
    wrap.addColorStop(1, "#4a1f6b");

    c.fillStyle = wrap;
    c.beginPath();
    c.moveTo(46, 52);
    c.lineTo(12, 30);
    c.lineTo(20, 52);
    c.lineTo(12, 74);
    c.closePath();
    c.fill();

    c.beginPath();
    c.moveTo(74, 52);
    c.lineTo(108, 30);
    c.lineTo(100, 52);
    c.lineTo(108, 74);
    c.closePath();
    c.fill();

    const body = c.createRadialGradient(46, 36, 4, 60, 52, 40);
    body.addColorStop(0, "#ffd0a1");
    body.addColorStop(0.36, "#f0872c");
    body.addColorStop(1, "#a2460c");
    c.beginPath();
    c.ellipse(60, 52, 32, 24, 0, 0, Math.PI * 2);
    c.fillStyle = body;
    c.fill();

    c.strokeStyle = "rgba(123,63,160,0.55)";
    c.lineWidth = 5;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(42, 40);
    c.bezierCurveTo(52, 48, 66, 48, 78, 40);
    c.moveTo(40, 64);
    c.bezierCurveTo(52, 56, 66, 56, 80, 64);
    c.stroke();

    c.beginPath();
    c.ellipse(48, 40, 10, 6, -0.35, 0, Math.PI * 2);
    c.fillStyle = "rgba(255,255,255,0.35)";
    c.fill();
  });
}

function festivalConfetti() {
  return makeSprite((c) => {
    const colors = ["#e8457a", "#f2a33a", "#f2c14e", "#5aa9e6", "#8f5bd6"];
    c.fillStyle = colors[Math.floor(Math.random() * colors.length)];
    c.beginPath();
    c.moveTo(30, 44);
    c.quadraticCurveTo(60, 32, 92, 46);
    c.quadraticCurveTo(94, 62, 88, 74);
    c.quadraticCurveTo(58, 62, 30, 78);
    c.quadraticCurveTo(26, 60, 30, 44);
    c.closePath();
    c.fill();
    c.fillStyle = "rgba(255,255,255,0.28)";
    c.beginPath();
    c.ellipse(52, 52, 12, 4, -0.2, 0, Math.PI * 2);
    c.fill();
  });
}

function goldConfetti() {
  return makeSprite((c) => {
    const gold = c.createLinearGradient(30, 30, 92, 90);
    gold.addColorStop(0, "#fff3b8");
    gold.addColorStop(0.5, "#f5c518");
    gold.addColorStop(1, "#a97c08");
    c.fillStyle = gold;
    c.beginPath();
    c.moveTo(32, 46);
    c.lineTo(86, 40);
    c.lineTo(92, 82);
    c.lineTo(38, 88);
    c.closePath();
    c.fill();
    c.fillStyle = "rgba(255,255,255,0.3)";
    c.fillRect(44, 52, 26, 4);
  });
}

function giftBox(box: string, deep: string, ribbon: string) {
  return makeSprite((c) => {
    const body = c.createLinearGradient(24, 46, 96, 104);
    body.addColorStop(0, box);
    body.addColorStop(1, deep);
    c.fillStyle = body;
    c.beginPath();
    c.roundRect(24, 50, 72, 52, 8);
    c.fill();
    c.beginPath();
    c.roundRect(20, 38, 80, 18, 6);
    c.fill();
    c.fillStyle = ribbon;
    c.fillRect(54, 38, 12, 64);
    c.beginPath();
    c.moveTo(60, 38);
    c.bezierCurveTo(52, 20, 30, 22, 34, 34);
    c.bezierCurveTo(38, 42, 52, 38, 60, 38);
    c.fill();
    c.beginPath();
    c.moveTo(60, 38);
    c.bezierCurveTo(68, 20, 90, 22, 86, 34);
    c.bezierCurveTo(82, 42, 68, 38, 60, 38);
    c.fill();
    c.fillStyle = "rgba(255,255,255,0.2)";
    c.beginPath();
    c.ellipse(38, 64, 5, 12, 0, 0, Math.PI * 2);
    c.fill();
  });
}

function percentTag() {
  return makeSprite((c) => {
    const gold = c.createLinearGradient(20, 26, 100, 94);
    gold.addColorStop(0, "#fff2b8");
    gold.addColorStop(0.45, "#f5c518");
    gold.addColorStop(1, "#a97c08");
    c.fillStyle = gold;
    c.beginPath();
    c.moveTo(18, 26);
    c.lineTo(70, 26);
    c.lineTo(106, 60);
    c.lineTo(70, 94);
    c.lineTo(18, 94);
    c.closePath();
    c.fill();
    c.fillStyle = "#2b2118";
    c.beginPath();
    c.arc(30, 60, 6, 0, Math.PI * 2);
    c.fill();
    c.font = "bold 34px sans-serif";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText("%", 66, 62);
  });
}

function neckTie() {
  return makeSprite((c) => {
    const silk = c.createLinearGradient(32, 16, 88, 110);
    silk.addColorStop(0, "#3f86d6");
    silk.addColorStop(0.55, "#1d4e89");
    silk.addColorStop(1, "#0d2a4e");
    c.fillStyle = silk;
    c.beginPath();
    c.moveTo(40, 16);
    c.lineTo(80, 16);
    c.lineTo(70, 40);
    c.lineTo(50, 40);
    c.closePath();
    c.fill();
    c.beginPath();
    c.moveTo(50, 40);
    c.lineTo(70, 40);
    c.lineTo(82, 84);
    c.lineTo(60, 110);
    c.lineTo(38, 84);
    c.closePath();
    c.fill();
    c.strokeStyle = "rgba(201,143,60,0.7)";
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(48, 58);
    c.lineTo(72, 82);
    c.moveTo(72, 58);
    c.lineTo(48, 82);
    c.stroke();
  });
}

function heartSprite() {
  return makeSprite((c) => {
    const skin = c.createRadialGradient(46, 40, 4, 62, 68, 48);
    skin.addColorStop(0, "#ffd6e6");
    skin.addColorStop(0.36, "#f06a9c");
    skin.addColorStop(1, "#9c2458");
    c.fillStyle = skin;
    c.beginPath();
    c.moveTo(60, 102);
    c.bezierCurveTo(28, 78, 12, 60, 12, 40);
    c.bezierCurveTo(12, 24, 24, 14, 38, 14);
    c.bezierCurveTo(47, 14, 55, 19, 60, 28);
    c.bezierCurveTo(65, 19, 73, 14, 82, 14);
    c.bezierCurveTo(96, 14, 108, 24, 108, 40);
    c.bezierCurveTo(108, 60, 92, 78, 60, 102);
    c.closePath();
    c.fill();
    c.fillStyle = "rgba(255,255,255,0.4)";
    c.beginPath();
    c.ellipse(38, 36, 8, 6, -0.4, 0, Math.PI * 2);
    c.fill();
  });
}

function pencilSprite() {
  return makeSprite((c) => {
    c.save();
    c.translate(60, 60);
    c.rotate(-0.6);
    c.translate(-60, -60);
    const body = c.createLinearGradient(0, 44, 0, 76);
    body.addColorStop(0, "#ffd166");
    body.addColorStop(0.5, "#f0a63a");
    body.addColorStop(1, "#b86e12");
    c.fillStyle = body;
    c.beginPath();
    c.roundRect(20, 44, 60, 32, 4);
    c.fill();
    c.fillStyle = "#c9c9cf";
    c.fillRect(80, 44, 12, 32);
    c.fillStyle = "#f58aa8";
    c.beginPath();
    c.roundRect(92, 44, 14, 32, 5);
    c.fill();
    c.fillStyle = "#ffe2a8";
    c.beginPath();
    c.moveTo(20, 44);
    c.lineTo(4, 60);
    c.lineTo(20, 76);
    c.closePath();
    c.fill();
    c.fillStyle = "#2f2a26";
    c.beginPath();
    c.moveTo(12, 54);
    c.lineTo(4, 60);
    c.lineTo(12, 66);
    c.closePath();
    c.fill();
    c.restore();
  });
}

function bookSprite() {
  return makeSprite((c) => {
    const cover = c.createLinearGradient(20, 20, 100, 100);
    cover.addColorStop(0, "#4b9c78");
    cover.addColorStop(1, "#1f5a3f");
    c.fillStyle = cover;
    c.beginPath();
    c.roundRect(16, 24, 88, 72, 8);
    c.fill();
    c.fillStyle = "#fffdf4";
    c.beginPath();
    c.roundRect(26, 32, 72, 56, 5);
    c.fill();
    c.fillStyle = "#f0a63a";
    c.fillRect(54, 24, 12, 72);
    c.strokeStyle = "#b9c9c0";
    c.lineWidth = 4;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(34, 46);
    c.lineTo(48, 46);
    c.moveTo(34, 58);
    c.lineTo(48, 58);
    c.moveTo(78, 46);
    c.lineTo(90, 46);
    c.moveTo(78, 58);
    c.lineTo(90, 58);
    c.stroke();
  });
}

function fruitBat() {
  return makeSprite((c) => {
    const wing = c.createLinearGradient(10, 30, 110, 90);
    wing.addColorStop(0, "#4d2766");
    wing.addColorStop(0.55, "#331a45");
    wing.addColorStop(1, "#1b0c25");

    c.fillStyle = wing;
    c.beginPath();
    c.moveTo(60, 44);
    c.bezierCurveTo(44, 26, 26, 28, 12, 40);
    c.bezierCurveTo(24, 46, 22, 62, 30, 74);
    c.bezierCurveTo(38, 62, 46, 66, 56, 74);
    c.closePath();
    c.fill();

    c.beginPath();
    c.moveTo(60, 44);
    c.bezierCurveTo(76, 26, 94, 28, 108, 40);
    c.bezierCurveTo(96, 46, 98, 62, 90, 74);
    c.bezierCurveTo(82, 62, 74, 66, 64, 74);
    c.closePath();
    c.fill();

    c.beginPath();
    c.ellipse(60, 58, 13, 20, 0, 0, Math.PI * 2);
    c.fillStyle = "#2a1338";
    c.fill();

    c.beginPath();
    c.moveTo(53, 40);
    c.lineTo(57, 28);
    c.lineTo(61, 38);
    c.closePath();
    c.fillStyle = "#2a1338";
    c.fill();
    c.beginPath();
    c.moveTo(67, 40);
    c.lineTo(63, 28);
    c.lineTo(59, 38);
    c.closePath();
    c.fill();

    c.fillStyle = "#ffc857";
    c.beginPath();
    c.arc(55, 54, 2.6, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.arc(65, 54, 2.6, 0, Math.PI * 2);
    c.fill();
  });
}
