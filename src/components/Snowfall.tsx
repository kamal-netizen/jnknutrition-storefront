"use client";

/**
 * Snow falling over the whole page: small flakes, round snow and a few gold
 * sparkles drifting down in front of everything (z-index 50, under sheets and
 * toasts). The layout mounts it on every page while the festive window is
 * open (lib/seasonal.ts), after the header, so it falls in front of the sticky
 * header. Asked for site-wide on 16 Dec 2026, from a competitor's screenshot,
 * after a trial on a hidden page.
 *
 * Nothing renders on the server, so the snow adds no HTML to any page and
 * never competes with the first paint. Once the browser is idle after load,
 * this picks a random set of flakes and renders them along with their
 * stylesheet (SNOW_CSS, code-drawn SVG, no images). From then on it is CSS
 * animation alone: transform and opacity, moved by the compositor, so React
 * and the main thread are not involved per frame.
 *
 * Off for anyone who asks their device for reduced motion. Purely
 * decorative: hidden from assistive tech, and the pointer passes through.
 */

import { startTransition, useEffect, useState } from "react";
import { SNOW_CSS } from "@/lib/seasonal";

type Kind = "dot" | "a" | "b" | "c" | "spark";

type Flake = {
  kind: Kind;
  /** Left edge, % of the screen width. */
  x: number;
  /** Width and height, px. */
  size: number;
  opacity: number;
  /** Seconds to fall the height of the screen, and how far into that it starts. */
  fall: number;
  fallAt: number;
  /** Seconds per sway (or twinkle), and how far into it it starts. */
  sway: number;
  swayAt: number;
};

const between = (min: number, max: number) => min + Math.random() * (max - min);

const SHAPES: Kind[] = ["a", "b", "c"];

/**
 * Half round snow, a little over a third flakes, the rest sparkles: roughly
 * the mix in the reference. Bigger pieces read as nearer, so they fall
 * faster; the small round snow drifts slowly behind.
 */
function makeFlakes(count: number): Flake[] {
  return Array.from({ length: count }, () => {
    const roll = Math.random();
    const kind: Kind =
      roll < 0.5 ? "dot" : roll < 0.88 ? SHAPES[Math.floor(Math.random() * 3)] : "spark";
    const size =
      kind === "dot" ? between(4, 8) : kind === "spark" ? between(9, 14) : between(11, 20);
    const fall = kind === "dot" ? between(16, 26) : between(10, 17);
    const sway = kind === "spark" ? between(1.2, 2.4) : between(2.5, 5);
    return {
      kind,
      x: between(-2, 98),
      size: Math.round(size * 10) / 10,
      opacity: kind === "dot" ? between(0.6, 0.95) : between(0.8, 1),
      fall,
      fallAt: Math.random() * fall,
      sway,
      swayAt: Math.random() * sway,
    };
  });
}

const s = (n: number) => `${n.toFixed(2)}s`;

export default function Snowfall() {
  const [flakes, setFlakes] = useState<Flake[] | null>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Fewer on a phone: the same density on a smaller screen.
    const start = () =>
      startTransition(() => setFlakes(makeFlakes(window.innerWidth < 768 ? 26 : 56)));
    if ("requestIdleCallback" in window) {
      const id = window.requestIdleCallback(start, { timeout: 3000 });
      return () => window.cancelIdleCallback(id);
    }
    const id = setTimeout(start, 1500);
    return () => clearTimeout(id);
  }, []);

  if (!flakes) return null;

  return (
    <div className="fx-snow" aria-hidden="true">
      {/* Hoisted into <head>; the snow shows once it has loaded. */}
      <link rel="stylesheet" href={SNOW_CSS} precedence="default" />
      {flakes.map((f, i) => (
        <i
          key={i}
          style={{
            left: `${f.x}%`,
            animationDuration: s(f.fall),
            // Negative, so the screen starts already full of snow.
            animationDelay: s(-f.fallAt),
          }}
        >
          <b
            className={`fx-${f.kind}`}
            style={{
              width: f.size,
              height: f.size,
              opacity: f.opacity,
              animationDuration: s(f.sway),
              animationDelay: s(-f.swayAt),
            }}
          />
        </i>
      ))}
    </div>
  );
}
