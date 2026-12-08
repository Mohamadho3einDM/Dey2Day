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
  | "hyacinth";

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

      const area = width * height;
      const count =
        theme === "christmas"
          ? clamp(area / 13000, 40, 130)
          : theme === "yalda"
            ? clamp(area / 24000, 24, 62)
            : clamp(area / 95000, 8, 18);

      seedCap = Math.round(count);
      particles = [];
      for (let index = 0; index < seedCap; index += 1) {
        const kind: Kind =
          theme === "christmas"
            ? Math.random() < 0.16
              ? "flake"
              : "snow"
            : theme === "yalda"
              ? "seed"
              : ITEMS[index % ITEMS.length];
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
    sway: kind === "snow" || kind === "flake" ? 4 + Math.random() * 16 : 2 + Math.random() * 7,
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
    default:
      return 14 + Math.random() * 22;
  }
}

function spinFor(kind: Kind) {
  if (kind === "seed") return (Math.random() - 0.5) * 3.2;
  if (kind === "snow") return 0;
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
  if (theme === "christmas") return { snow: softSnow(), flake: snowflake() };
  if (theme === "yalda") return { seed: pomegranateSeed(), pomegranate: pomegranate() };
  return {
    egg: paintedEgg(),
    apple: apple(),
    fish: goldfish(),
    coin: coin(),
    sprout: sprout(),
    hyacinth: hyacinth(),
  };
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
