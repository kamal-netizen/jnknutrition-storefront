import type { ProductVariant } from "@/lib/queries/products";
import { seasonalNow } from "@/lib/seasonal";

/**
 * Shopify product tag that turns the product page's flavour choice into two:
 * Box 1 and the free Box 2, added to the cart together.
 *
 * The tag also tells the cart to say coupons are refused and to hold checkout on an odd
 * number of boxes (isBoxMissing). The free box itself comes from the automatic
 * "Buy X get Y" discount in Shopify, so the two go on and come off together:
 * the tag without the discount would charge for both boxes.
 */
const BUY_ONE_GET_ONE_TAG = "BUY 1 GET 1";

export function isBuyOneGetOne(product: { tags: string[] }): boolean {
  return product.tags.includes(BUY_ONE_GET_ONE_TAG);
}

/**
 * True while the cart holds a box without its free partner. Checkout waits for
 * it: Shopify refuses coupons beside the "Buy X get Y" discount, but that
 * discount needs a pair, so a single box would let a coupon through (and cost
 * as much as two). On a big order a coupon worth more than the free box still
 * wins, and then both boxes are charged. Only our own buttons wait: other sales
 * channels, such as the mobile app, can still sell one box.
 */
export function isBoxMissing(
  lines: { quantity: number; merchandise: { product: { tags: string[] } } }[]
): boolean {
  const boxes = lines
    .filter((l) => isBuyOneGetOne(l.merchandise.product))
    .reduce((sum, l) => sum + l.quantity, 0);
  return boxes % 2 === 1;
}

/**
 * The Grenade buy 1 get 1 free promotion: the slide that leads the homepage
 * carousel and the strip at the top of every page (components/OfferStrip.tsx).
 * Both spell out the price, so a price change needs new art and new strip
 * words (`offerStrip` in the dictionaries).
 *
 * The bars are best before March 2027, so both stop on 1 March, Gulf time, as
 * each page regenerates. The cart, news and wholesale pages are fully static
 * and keep the strip until a deploy: deploy that day, and take the Shopify
 * listing, its discount and its free-delivery shipping profile down too. If the stock sells out sooner, set
 * `enabled` to false.
 */
export const GRENADE_OFFER = {
  enabled: true,
  end: Date.parse("2027-03-01T00:00:00+04:00"),
  href: "/products/grenade-protein-bar-box-of-12",
  /**
   * 1920 x 640 (3:1). Real box photos and coded type on a ChatGPT-painted empty
   * set (banner-work/2026-12/grenade/build.py). Cached immutable: new art needs
   * a new file name.
   */
  hero: {
    en: "/banners/2026-12/grenade-bogo-150-en-1920x640.webp",
    ar: "/banners/2026-12/grenade-bogo-150-ar-1920x640.webp",
  },
  /** Two of the boxes cut out, for the strip (banner-work/2026-12/grenade/strip.py). */
  stripBoxes: "/banners/2026-12/grenade-strip-boxes.webp",
};

export function isGrenadeOfferLive(now = seasonalNow()): boolean {
  return GRENADE_OFFER.enabled && now < GRENADE_OFFER.end;
}

/** Cart lines for a pair of boxes: one line of two when the flavour repeats. */
export function pairLines(first: ProductVariant, second: ProductVariant) {
  return first.id === second.id
    ? [{ merchandiseId: first.id, quantity: 2 }]
    : [first, second].map((v) => ({ merchandiseId: v.id, quantity: 1 }));
}
