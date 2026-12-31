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
// deploy once after the window closes.

/**
 * New Year 2027. Decoration only: no offer or discount goes with it ("no
 * discount", 14 Dec 2026). Gold party lights under the header, a line in the
 * header strip (not seen while an offer strip has that place, lib/offers.ts), a
 * party hat on the logo, gold confetti over every page and a hero slide near
 * the front of the carousel. It took over from the Christmas dressing
 * (35dac87), whose snow, Santa hat and gift guide were removed on 28 Dec 2026.
 */
const NEW_YEAR = {
  /** Manual kill switch. Set false to pull everything regardless of the date. */
  enabled: true,
  // Gulf time: Saturday 26 December through Sunday 3 January. `end` is
  // exclusive.
  start: Date.parse("2026-12-26T00:00:00+04:00"),
  end: Date.parse("2027-01-04T00:00:00+04:00"),
  /** Locale codes (see lib/i18n.ts) that show it. Both are UAE storefronts. */
  locales: ["en-ae", "ar"] as readonly string[],
};

/**
 * The hero artwork, 1920 x 640 (3:1), for the homepage carousel. The
 * Arabic file carries its own Arabic text. Composited: a ChatGPT gym plate with
 * fireworks in the window, with the real Shopify packshots (in-stock flavours)
 * and the type set in code (banner-work/2026-12/hero2/build_ny.py).
 *
 * /banners is cached immutable for a year (next.config.ts): new art needs a
 * new file name.
 */
export const NEW_YEAR_HERO = {
  en: "/banners/2026-12/new-year-v2-en-1920x640.webp",
  ar: "/banners/2026-12/new-year-v2-ar-1920x640.webp",
};

/**
 * The stylesheet for the lights (components/NewYearLights.tsx), outside the
 * global bundle so it costs nothing while the theme is off (see the header of
 * the file itself). Served immutable for a year: once it has shipped, an edit
 * to the file needs a new name here as well.
 */
export const NEW_YEAR_CSS = "/seasonal/new-year-2027.css";

/**
 * The confetti stylesheet (components/Confetti.tsx): drawn in code, no images.
 * Loaded by the confetti itself, after the page has settled. Immutable like
 * NEW_YEAR_CSS: rename the file to change it once it has shipped.
 */
export const CONFETTI_CSS = "/seasonal/confetti-2027.css";

/**
 * The party hat on the header logo (Header.tsx): a ChatGPT render, 66 x 88,
 * cut by banner-work/2026-12/make-new-year.mjs. On both sites.
 */
export const PARTY_HAT = "/seasonal/new-year-2027/party-hat.webp";

/**
 * "Now", unless `SEASONAL_DATE` (YYYY-MM-DD) pins a day for review: midday
 * Gulf time on that date. Read on the server only. Unset everywhere by default.
 */
export function seasonalNow(): number {
  const pinned = process.env.SEASONAL_DATE;
  if (pinned && /^\d{4}-\d{2}-\d{2}$/.test(pinned)) {
    return Date.parse(`${pinned}T12:00:00+04:00`);
  }
  return Date.now();
}

/**
 * No same-day delivery on 1 January 2027: a New Year wish and the notice, in
 * the navy bar above the header (Header.tsx). While it runs the bar carries
 * nothing else, and it shows under an offer strip too, which otherwise takes
 * the bar down (lib/offers.ts). The words name the day (`newYearWish` and
 * `noSameDay` in the dictionaries), so another day needs new words.
 */
const NO_SAME_DAY = {
  /** Manual kill switch. */
  enabled: true,
  // Through Friday 1 January, Gulf time. Exclusive.
  end: Date.parse("2027-01-02T00:00:00+04:00"),
};

/**
 * Whether the no-same-day notice shows. The header asks again in the browser,
 * so a page generated before the end, the fully static cart included, drops
 * the notice on time without a deploy.
 */
export function isNoSameDayLive(now = seasonalNow()): boolean {
  return NO_SAME_DAY.enabled && now < NO_SAME_DAY.end;
}

/** Whether the New Year decoration shows for `localeCode`. */
export function isNewYearLive(localeCode: string, now = seasonalNow()): boolean {
  return (
    NEW_YEAR.enabled &&
    NEW_YEAR.locales.includes(localeCode) &&
    now >= NEW_YEAR.start &&
    now < NEW_YEAR.end
  );
}
