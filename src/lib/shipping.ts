// ─── Free shipping ───────────────────────────────────────────────────────────
// Single source of truth for the free-shipping threshold. Keep this in sync
// with any copy shown to customers (announcement bar, footer, FAQ, etc.).

export const FREE_SHIPPING_THRESHOLD = 149;
export const FREE_SHIPPING_CURRENCY = "AED";

/** Amount left to reach free shipping. Returns 0 once the threshold is met. */
export function freeShippingRemaining(subtotal: number): number {
  const remaining = FREE_SHIPPING_THRESHOLD - subtotal;
  return remaining > 0 ? remaining : 0;
}

/**
 * Shopify product tag for a listing that ships free in the UAE at any price.
 *
 * The tag only changes what the site says. The free rate itself is the
 * product's own shipping profile in Shopify, so the two go on and come off
 * together. Checkout applies it only while everything in the cart is on that
 * profile: add another product and the usual threshold decides for the whole
 * order, which is why the cart asks about every line.
 *
 * The product's photos carry their own free-delivery badge, so the product card
 * leaves its pill off a tagged listing.
 */
const FREE_DELIVERY_TAG = "FREE DELIVERY";

export function shipsFree(product: { tags: string[] }): boolean {
  return product.tags.includes(FREE_DELIVERY_TAG);
}

/** Amount left to reach free shipping for a cart holding these products. */
export function cartFreeShippingRemaining(
  subtotal: number,
  products: { tags: string[] }[]
): number {
  if (products.length > 0 && products.every(shipsFree)) return 0;
  return freeShippingRemaining(subtotal);
}

/** Progress toward free shipping as a 0–1 fraction. */
export function freeShippingProgress(subtotal: number): number {
  if (subtotal <= 0) return 0;
  const fraction = subtotal / FREE_SHIPPING_THRESHOLD;
  return fraction > 1 ? 1 : fraction;
}
