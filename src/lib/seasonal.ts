// ─── Seasonal decoration windows ─────────────────────────────────────────────
// Festive dressing that switches itself on and off by date, so nobody has to
// remember to deploy on the first morning of a festival or to take it down
// afterwards.
//
// The decoration's check runs whenever a page is generated, not on every
// request, so a window opens and closes on each page's own revalidate
// schedule: within 30 minutes for the homepage, products, collections and
// brands, within a day for the content pages, and immediately for search. The
// cart, news and wholesale pages are fully static and only change on a deploy —
// deploy once when each act opens and once after the window closes.

/**
 * Christmas and New Year 2026, in two acts. Decoration only: no offer or
 * discount goes with it ("no discount", 14 Dec 2026). Just the garland under
 * the header, a line in the header strip and a hero slide leading the
 * carousel, linking to the gift guide ("just header decoration and hero",
 * 14 Dec 2026). The Arabic slides name the festive season and the new year
 * rather than Christmas. Snow falls over every page through both acts
 * (site-wide snow, 16 Dec 2026), and the garland's bulbs blink.
 */
const FESTIVE = {
  /** Manual kill switch. Set false to pull everything regardless of the date. */
  enabled: true,
  // Gulf time. Act 1 ("Let it snow in Dubai") from Wednesday 16 December
  // (planned for the 17th; brought forward on the 16th: "live now") through
  // Christmas Day; act 2 (the new year) from Saturday 26 December through
  // Sunday 3 January. `end` is exclusive.
  start: Date.parse("2026-12-16T00:00:00+04:00"),
  newYear: Date.parse("2026-12-26T00:00:00+04:00"),
  end: Date.parse("2027-01-04T00:00:00+04:00"),
  /** Locale codes (see lib/i18n.ts) that show it. Both are UAE storefronts. */
  locales: ["en-ae", "ar"] as readonly string[],
};

export type FestiveAct = "christmas" | "new-year";

/**
 * Each act's hero artwork, 1920 x 640 (3:1): it leads the homepage carousel and
 * heads the gift guide. The Arabic files carry their own Arabic text.
 *
 * Christmas v2 (22 Dec): the first art was a whole ChatGPT render whose product
 * labels were redrawn and wrong. It is now composited: ChatGPT painted only an
 * empty, text-free snowy-dune plate, and the real Shopify packshots (in-stock
 * flavours) and the type are set in code (banner-work/2026-12/hero2/build.py).
 * New Year v2 (22 Dec): the same route, a ChatGPT gym plate with fireworks in the
 * window and the real packshots (banner-work/2026-12/hero2/build_ny.py).
 *
 * /banners is cached immutable for a year (next.config.ts): new art needs a
 * new file name.
 */
export const FESTIVE_HERO: Record<FestiveAct, { en: string; ar: string }> = {
  christmas: {
    en: "/banners/2026-12/festive-v2-en-1920x640.webp",
    ar: "/banners/2026-12/festive-v2-ar-1920x640.webp",
  },
  "new-year": {
    en: "/banners/2026-12/new-year-v2-en-1920x640.webp",
    ar: "/banners/2026-12/new-year-v2-ar-1920x640.webp",
  },
};

/**
 * The festive stylesheet (the garland), outside the global bundle so it costs
 * nothing while the theme is off (see the header of the file itself). Served
 * immutable for a year: an edit to the file needs a new name here as well.
 */
export const FESTIVE_CSS = "/seasonal/festive-2026.css";

/**
 * The snow stylesheet (components/Snowfall.tsx): code-drawn flakes, no
 * images. Loaded by the snow itself, after the page has settled. Immutable
 * like FESTIVE_CSS: rename the file to change it once it has shipped.
 */
export const SNOW_CSS = "/seasonal/snow-2026.css";

/**
 * The Santa hat on the header logo (Header.tsx): a ChatGPT render, 72 x 58,
 * cut by banner-work/2026-12/make-hat.mjs. Christmas act only, and only on
 * the English site: the Arabic site names the festive season, not Christmas.
 */
export const SANTA_HAT = "/seasonal/festive-2026/santa-hat.webp";

/** The gift guide, linked from the hero slides. Redirects outside the window. */
export const GIFT_GUIDE_PATH = "/gift-guide";

/**
 * "Now", unless `SEASONAL_DATE` (YYYY-MM-DD) pins a day for review: midday
 * Gulf time on that date. Read on the server only. Unset everywhere by default.
 */
export function festiveNow(): number {
  const pinned = process.env.SEASONAL_DATE;
  if (pinned && /^\d{4}-\d{2}-\d{2}$/.test(pinned)) {
    return Date.parse(`${pinned}T12:00:00+04:00`);
  }
  return Date.now();
}

/** Which act of the festive decoration shows for `localeCode`, if any. */
export function festiveAct(localeCode: string, now = festiveNow()): FestiveAct | null {
  if (!FESTIVE.enabled || !FESTIVE.locales.includes(localeCode)) return null;
  if (now < FESTIVE.start || now >= FESTIVE.end) return null;
  return now < FESTIVE.newYear ? "christmas" : "new-year";
}
