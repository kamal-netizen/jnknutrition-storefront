"use client";

/**
 * Gold confetti falling over the whole page: paper strips, round pieces and a
 * few sparkles drifting down in front of everything (z-index 50, under sheets
 * and toasts). The layout mounts it on every page while the New Year window is
 * open (lib/seasonal.ts), after the header, so it falls in front of the sticky
 * header. It took over from the Christmas snow, with the same mechanics.
 *
 * Nothing renders on the server, so the confetti adds no HTML to any page and
 * never competes with the first paint. Once the browser is idle after load,
 * this picks a random set of pieces and renders them along with their
 * stylesheet (CONFETTI_CSS, drawn in code, no images). From then on it is CSS
 * animation alone: transform and opacity, moved by the compositor, so React
 * and the main thread are not involved per frame.
 *
 * Off for anyone who asks their device for reduced motion. Purely
 * decorative: hidden from assistive tech, and the pointer passes through.
 */

import { startTransition, useEffect, useState } from "react";
import { CONFETTI_CSS } from "@/lib/seasonal";

type Kind = "strip" | "dot" | "spark";
type Tone = "gold" | "deep" | "pale";

type Piece = {
  kind: Kind;
  tone: Tone;
  /** Left edge, % of the screen width. */
  x: number;
  /** px */
  width: number;
  height: number;
  /** Seconds to fall the height of the screen, and how far into that it starts. */
  fall: number;
  fallAt: number;
  /** Seconds per flutter (or twinkle), and how far into it it starts. */
  flutter: number;
  flutterAt: number;
};

const between = (min: number, max: number) => min + Math.random() * (max - min);
const px = (n: number) => Math.round(n * 10) / 10;

const TONES: Tone[] = ["gold", "gold", "deep", "pale"];

/**
 * Over half paper strips, a quarter round pieces, the rest sparkles. Strips
 * are the heaviest shape, so they fall a little faster than the rest.
 */
function makePieces(count: number): Piece[] {
  return Array.from({ length: count }, () => {
    const roll = Math.random();
    const kind: Kind = roll < 0.55 ? "strip" : roll < 0.8 ? "dot" : "spark";
    const size =
      kind === "strip" ? between(4, 6.5) : kind === "dot" ? between(4.5, 7) : between(9, 14);
    const fall = kind === "strip" ? between(11, 18) : between(14, 23);
    const flutter = kind === "spark" ? between(1.2, 2.4) : between(1.8, 3.6);
    return {
      kind,
      tone: TONES[Math.floor(Math.random() * TONES.length)],
      x: between(-2, 98),
      width: px(size),
      height: px(kind === "strip" ? size * between(1.8, 2.5) : size),
      fall,
      fallAt: Math.random() * fall,
      flutter,
      flutterAt: Math.random() * flutter * 2,
    };
  });
}

const s = (n: number) => `${n.toFixed(2)}s`;

export default function Confetti() {
  const [pieces, setPieces] = useState<Piece[] | null>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Fewer on a phone: the same density on a smaller screen.
    const start = () =>
      startTransition(() => setPieces(makePieces(window.innerWidth < 768 ? 22 : 48)));
    if ("requestIdleCallback" in window) {
      const id = window.requestIdleCallback(start, { timeout: 3000 });
      return () => window.cancelIdleCallback(id);
    }
    const id = setTimeout(start, 1500);
    return () => clearTimeout(id);
  }, []);

  if (!pieces) return null;

  return (
    <div className="fx-confetti" aria-hidden="true">
      {/* Hoisted into <head>; the confetti shows once it has loaded. */}
      <link rel="stylesheet" href={CONFETTI_CSS} precedence="default" />
      {pieces.map((p, i) => (
        <i
          key={i}
          style={{
            left: `${p.x}%`,
            animationDuration: s(p.fall),
            // Negative, so the screen starts already full of confetti.
            animationDelay: s(-p.fallAt),
          }}
        >
          <b
            className={`fx-${p.kind} fx-${p.tone}`}
            style={{
              width: p.width,
              height: p.height,
              animationDuration: s(p.flutter),
              animationDelay: s(-p.flutterAt),
            }}
          />
        </i>
      ))}
    </div>
  );
}
