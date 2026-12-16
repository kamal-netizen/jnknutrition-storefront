/**
 * A garland of fairy lights under the site header while the festive window is
 * open (lib/seasonal.ts — the layout gates it). It hangs where the National Day
 * flags did.
 *
 * The garland is a rendered image (public/seasonal/festive-2026/garland.webp,
 * one swag whose wire ends meet at the same height), tiled across the page as
 * a CSS background: one element, however wide the screen. The bulbs blink: a
 * darkened copy of the tile shows them unlit, and two blurred, brighter copies,
 * each masked to alternate bulbs, light them in turn for as long as the page
 * is open. All of it is `.fx-lights*` rules in the festive stylesheet. The
 * same garland hangs through both acts.
 *
 * Purely decorative: hidden from assistive tech and from the pointer. It sits
 * in normal flow under the sticky header with its height fixed in the server
 * HTML, so it scrolls away with the page and costs no layout shift. Server
 * markup and CSS only.
 */

import { FESTIVE_CSS } from "@/lib/seasonal";

export default function FestiveLights() {
  return (
    <div className="fx-lights" aria-hidden="true">
      {/* Hoisted into <head> and deduped by React; see FESTIVE_CSS. */}
      <link rel="stylesheet" href={FESTIVE_CSS} precedence="default" />
      {/* The bulbs unlit, under the two blinking sets (`.fx-lights > i`). */}
      <i />
    </div>
  );
}
