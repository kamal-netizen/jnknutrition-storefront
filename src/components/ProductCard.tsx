import Image from "next/image";
import Link from "@/components/LocaleLink";
import type { ProductCardData } from "@/lib/queries/products";
import Price from "@/components/Price";
import QuickAddButton from "@/components/QuickAddButton";
import ProductBadges from "@/components/ProductBadges";
import { FREE_SHIPPING_THRESHOLD, shipsFree } from "@/lib/shipping";
import { isBuyOneGetOne } from "@/lib/offers";

type Props = {
  product: ProductCardData;
};

export default function ProductCard({ product }: Props) {
  const image = product.images.edges[0]?.node;
  const secondImage = product.images.edges[1]?.node;
  const minPrice = product.priceRange.minVariantPrice;

  // Find the variant with the highest discount to use for badge + strikethrough
  const saleVariant =
    product.variants.edges
      .map((e) => e.node)
      .filter(
        (v) =>
          v.compareAtPrice !== null &&
          parseFloat(v.compareAtPrice.amount) > parseFloat(v.price.amount)
      )
      .sort(
        (a, b) =>
          parseFloat(b.compareAtPrice!.amount) / parseFloat(b.price.amount) -
          parseFloat(a.compareAtPrice!.amount) / parseFloat(a.price.amount)
      )[0] ?? null;

  // The variant Quick Add targets: first sellable one, else the first listed.
  const defaultVariant =
    product.variants.edges.find((e) => e.node.availableForSale)?.node ??
    product.variants.edges[0]?.node ??
    null;

  const isOnSale = saleVariant !== null && product.availableForSale;
  const discountPercent = saleVariant
    ? Math.round(
        (1 -
          parseFloat(saleVariant.price.amount) /
            parseFloat(saleVariant.compareAtPrice!.amount)) *
          100
      )
    : 0;

  const priceStr = `${minPrice.currencyCode} ${parseFloat(minPrice.amount).toFixed(2)}`;
  const qualifiesForFreeShipping =
    minPrice.currencyCode === "AED" &&
    parseFloat(minPrice.amount) >= FREE_SHIPPING_THRESHOLD;
  const a11yLabel = `${product.title}${product.vendor ? `, by ${product.vendor}` : ""}${isOnSale ? `, ${discountPercent}% off` : ""}, ${priceStr}${qualifiesForFreeShipping ? ", free delivery" : ""}`;

  return (
    <div className="group relative flex h-full flex-col rounded-2xl bg-white border border-[#E2E8F0] shadow-card hover:border-[#F9D20F] hover:shadow-card-hover hover:-translate-y-1 transition-all duration-300 focus-within:ring-2 focus-within:ring-[#F9D20F] focus-within:ring-offset-2 focus-within:ring-offset-white">
      {/* Image layer — z-[1] sits below the stretched link (z-[2]) */}
      <div className="relative z-[1] aspect-square bg-[#FAFBFC] overflow-hidden rounded-t-2xl">
        {image ? (
          <>
            <Image
              src={image.url}
              alt={image.altText ?? product.title}
              fill
              // Phones: two-up grid cells are 50vw less the gutter and gap, and
              // scroll-row cards (45% of the row) are narrower still. Saying
              // 50vw made a 1.75x phone ask for 360px and land on 384.
              sizes="(max-width: 640px) calc(50vw - 24px), (max-width: 1024px) 33vw, 25vw"
              className={`object-contain p-3 transition-opacity duration-300${secondImage ? " group-hover:opacity-0" : ""}`}
            />
            {secondImage && (
              // Hidden below sm, matching the Quick Add split below: this image
              // exists only for the desktop hover swap, and `group-hover` never
              // fires on a touch device. `display: none` keeps a lazy image out
              // of the fetch queue entirely, so a phone stops downloading a
              // second picture per tile that it can never show. Wrapped rather
              // than classed directly because `fill` owns the img's own
              // positioning — the wrapper is what carries the breakpoint.
              <div className="hidden sm:block absolute inset-0">
                <Image
                  src={secondImage.url}
                  alt={secondImage.altText ?? product.title}
                  fill
                  sizes="(max-width: 1024px) 33vw, 25vw"
                  className="object-contain p-3 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                />
              </div>
            )}
          </>
        ) : (
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-4xl font-black text-[#E2E8F0] opacity-20">JNK</span>
          </div>
        )}

        {/* Badges (localized labels via a small client island) */}
        <ProductBadges
          soldOut={!product.availableForSale}
          discountPercent={isOnSale ? discountPercent : 0}
          isNew={product.tags.includes("new") && product.availableForSale}
          // A listing tagged as shipping free has the badge in its photo.
          freeDelivery={qualifiesForFreeShipping && !shipsFree(product)}
        />

        {/* No Quick Add on buy 1 get 1 free: it would add a single box at full
            price, so the card opens the product page to pick both. */}
        {!isBuyOneGetOne(product) && (
          <>
            {/* Quick Add — desktop: slides up from bottom of image on hover/focus */}
            <div className="hidden sm:block absolute bottom-0 inset-x-0 translate-y-full group-hover:translate-y-0 group-focus-within:translate-y-0 transition-transform duration-200 ease-out z-[3]">
              <QuickAddButton
                title={product.title}
                variantId={defaultVariant?.id ?? null}
                soldOut={!product.availableForSale}
                price={minPrice}
              />
            </div>

            {/* Quick Add — mobile/touch: always-visible compact button */}
            <div className="sm:hidden absolute bottom-2 right-2 z-[3]">
              <QuickAddButton
                title={product.title}
                variantId={defaultVariant?.id ?? null}
                soldOut={!product.availableForSale}
                price={minPrice}
                variant="icon"
              />
            </div>
          </>
        )}
      </div>

      {/* Details */}
      <div className="flex flex-1 flex-col p-4">
        {product.vendor && (
          <p className="text-[10px] uppercase tracking-widest text-[#55637A] mb-1 truncate" aria-hidden="true">
            {product.vendor}
          </p>
        )}
        <h3 className="text-sm font-bold text-[#0B0F14] leading-tight line-clamp-2 mb-2">
          {product.title}
        </h3>
        <div className="mt-auto flex items-baseline gap-1.5 flex-wrap">
          <Price
            amount={minPrice.amount}
            currencyCode={minPrice.currencyCode}
            className="text-sm font-bold text-[#0B0F14]"
          />
          {saleVariant?.compareAtPrice && (
            <Price
              amount={saleVariant.compareAtPrice.amount}
              currencyCode={saleVariant.compareAtPrice.currencyCode}
              className="text-xs text-[#55637A] line-through"
            />
          )}
        </div>
      </div>

      {/* Stretched link — covers the full card at z-[1]; image layer (z-[2]) and quick-add sit above it */}
      <Link
        href={`/products/${product.handle}`}
        className="absolute inset-0 z-[1] rounded-2xl"
        aria-label={a11yLabel}
      />
    </div>
  );
}
