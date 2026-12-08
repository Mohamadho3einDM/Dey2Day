"use client";

import { useEffect, useRef, type ReactNode } from "react";

interface TiltProps {
  children: ReactNode;
  className?: string;
  /** Maximum rotation in degrees on each axis. */
  max?: number;
  /** Slight zoom while the pointer is inside. */
  scale?: number;
}

/**
 * Pointer-driven 3D tilt. Pointer events are used so touch scrolling is never
 * blocked and keyboard navigation is unaffected.
 */
export function Tilt({ children, className = "", max = 9, scale = 1.02 }: TiltProps) {
  const ref = useRef<HTMLDivElement>(null);
  const frame = useRef(0);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const reset = () => {
    const element = ref.current;
    if (!element) return;
    cancelAnimationFrame(frame.current);
    element.style.transform = "";
    element.classList.remove("is-tilting");
  };

  const move = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "mouse") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const element = ref.current;
    if (!element) return;

    const rect = element.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const px = (event.clientX - rect.left) / rect.width - 0.5;
    const py = (event.clientY - rect.top) / rect.height - 0.5;

    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      element.classList.add("is-tilting");
      element.style.setProperty("--tilt-x", `${((px + 0.5) * 100).toFixed(1)}%`);
      element.style.setProperty("--tilt-y", `${((py + 0.5) * 100).toFixed(1)}%`);
      element.style.transform = `perspective(1100px) rotateX(${(-py * max).toFixed(2)}deg) rotateY(${(px * max).toFixed(2)}deg) scale(${scale})`;
    });
  };

  return (
    <div
      ref={ref}
      className={`tilt ${className}`}
      onPointerMove={move}
      onPointerLeave={reset}
      onPointerCancel={reset}
    >
      <span className="tilt-glare" aria-hidden="true" />
      {children}
    </div>
  );
}
