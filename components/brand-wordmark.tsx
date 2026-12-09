"use client";

import { useState } from "react";

/**
 * The brand wordmark. Hover or tap it and it turns over from "Dey2day"
 * to "Deytoday"; hover or tap again and it turns back.
 */
export function BrandWordmark({
  className = "",
  accentClassName = "text-lilac",
}: {
  className?: string;
  accentClassName?: string;
}) {
  const [flipped, setFlipped] = useState(false);

  return (
    <span
      className={`inline-grid cursor-pointer select-none [perspective:700px] ${className}`}
      onMouseEnter={() => setFlipped(true)}
      onMouseLeave={() => setFlipped(false)}
      onPointerDown={(event) => {
        // A mouse already flips the mark on hover; a finger or pen needs a tap.
        if (event.pointerType !== "mouse") setFlipped((value) => !value);
      }}
    >
      <span
        className="grid transition-transform duration-700 [transform-style:preserve-3d]"
        style={{
          transform: flipped ? "rotateY(180deg)" : "rotateY(0deg)",
          transitionTimingFunction: "cubic-bezier(0.2, 0.7, 0.2, 1)",
        }}
      >
        <span className="[grid-area:1/1] whitespace-nowrap [backface-visibility:hidden]">
          Dey<span className={accentClassName}>2</span>day
        </span>
        <span
          aria-hidden="true"
          className="[grid-area:1/1] whitespace-nowrap [backface-visibility:hidden] [transform:rotateY(180deg)]"
        >
          Dey<span className={accentClassName}>to</span>day
        </span>
      </span>
    </span>
  );
}
