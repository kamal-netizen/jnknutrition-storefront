"use client";

import { useState } from "react";
import { ShoppingBag, Check } from "lucide-react";
import type { VariantMedia } from "@/lib/flavours";
import type { Product, ProductVariant } from "@/lib/queries/products";
import { useCartStore } from "@/lib/store/cart";
import { useDict } from "@/lib/locale-context";
import { pairLines } from "@/lib/offers";
import { Button } from "@/components/ui/button";
import Price from "@/components/Price";
import TamaraWidget from "@/components/TamaraWidget";

type Props = {
  product: Product;
  media: Record<string, VariantMedia>;
  onVariantChange?: (variant: ProductVariant) => void;
  /**
   * Buy 1 get 1 free (lib/offers.ts): the second box's flavour, or null while
   * it still follows the first. Left out on every other product.
   */
  secondBox?: ProductVariant | null;
  onSecondBoxChange?: (variant: ProductVariant) => void;
};

function VariantButtons({
  variants,
  media,
  selectedId,
  onSelect,
}: {
  variants: ProductVariant[];
  media: Record<string, VariantMedia>;
  selectedId: string;
  onSelect: (variant: ProductVariant) => void;
}) {
  const c = useDict().common;
  return (
    <div className="flex flex-wrap gap-2">
      {variants.map((variant) => {
        const active = variant.id === selectedId;
        const icons = media[variant.id]?.icons ?? [];
        return (
          <button
            key={variant.id}
            onClick={() => onSelect(variant)}
            // A sold-out flavour stays selectable: its photos are only
            // shown while it is chosen, and Add to Cart blocks the sale.
            aria-pressed={active}
            className={`inline-flex items-center gap-2 py-2 rounded border text-sm font-medium text-start transition-colors ${
              icons.length > 0 ? "ps-2 pe-4" : "px-4"
            } ${
              active
                ? "bg-[#F9D20F] text-[#0B0F14] border-[#F9D20F]"
                : "bg-white text-[#0B0F14] border-[#E2E8F0] hover:border-[#F9D20F]"
            } ${variant.availableForSale ? "" : "opacity-40 line-through"}`}
          >
            {icons.length > 0 && (
              // White behind the art, so a banana still shows on the
              // selected button's yellow.
              <span className="flex shrink-0 items-center gap-0.5 rounded-full bg-white p-0.5">
                {icons.map((icon) => (
                  // eslint-disable-next-line @next/next/no-img-element -- 1 KB SVG, nothing to resize
                  <img
                    key={icon}
                    src={`/flavours/${icon}.svg`}
                    alt=""
                    width={24}
                    height={24}
                    loading="lazy"
                    decoding="async"
                    className="w-6 h-6"
                  />
                ))}
              </span>
            )}
            {/* Own direction, or "1000 mg" reads "mg 1000" on Arabic pages. */}
            <span dir="auto">{variant.title}</span>
            {!variant.availableForSale && <span className="sr-only">({c.soldOut})</span>}
          </button>
        );
      })}
    </div>
  );
}

export default function AddToCart({
  product,
  media,
  onVariantChange,
  secondBox,
  onSecondBoxChange,
}: Props) {
  const variants = product.variants.edges.map((e) => e.node);
  const { addLine, addPair, isLoading } = useCartStore();
  const dict = useDict();
  const c = dict.common;
  const p = dict.product;

  const [selectedVariant, setSelectedVariant] = useState<ProductVariant>(
    variants.find((v) => v.availableForSale) ?? variants[0]
  );

  function selectVariant(v: ProductVariant) {
    setSelectedVariant(v);
    onVariantChange?.(v);
  }
  const [quantity, setQuantity] = useState(1);
  const [justAdded, setJustAdded] = useState(false);

  // Options → available values (only render selector when there are real options)
  const hasVariants =
    variants.length > 1 ||
    (variants[0]?.selectedOptions.length ?? 0) > 0 &&
      variants[0]?.selectedOptions[0]?.value !== "Default Title";

  const isPair = secondBox !== undefined;
  const second = secondBox ?? selectedVariant;
  const soldOut =
    !selectedVariant?.availableForSale || (isPair && !second.availableForSale);

  async function handleAdd() {
    if (soldOut) return;
    // Only flip to "Added" if it really was — the store surfaces the failure
    // as a toast, and a tick next to it would contradict the message.
    const added = isPair
      ? await addPair(pairLines(selectedVariant, second))
      : await addLine(selectedVariant.id, quantity);
    if (!added) return;
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 2000);
  }

  const priceAmount = parseFloat(selectedVariant.price.amount);
  const compareAmount = selectedVariant.compareAtPrice
    ? parseFloat(selectedVariant.compareAtPrice.amount)
    : 0;
  const discountPercent =
    compareAmount > priceAmount
      ? Math.round(((compareAmount - priceAmount) / compareAmount) * 100)
      : 0;

  return (
    <div className="space-y-6">
      {/* Price */}
      <div className="flex items-baseline flex-wrap gap-3">
        <Price
          amount={selectedVariant.price.amount}
          currencyCode={selectedVariant.price.currencyCode}
          className="text-3xl font-black text-[#F9D20F]"
        />
        {selectedVariant.compareAtPrice && compareAmount > priceAmount && (
          <Price
            amount={selectedVariant.compareAtPrice.amount}
            currencyCode={selectedVariant.compareAtPrice.currencyCode}
            className="text-lg text-[#55637A] line-through"
          />
        )}
        {discountPercent > 0 && (
          <span className="rounded bg-[#F9D20F] px-2 py-0.5 text-xs font-bold uppercase tracking-wider text-[#0B0F14]">
            {p.save} {discountPercent}%
          </span>
        )}
        {isPair && <span className="text-lg text-[#55637A]">{p.forTwoBoxes}</span>}
      </div>

      {/* Tamara — buy now, pay later */}
      <TamaraWidget
        amount={selectedVariant.price.amount}
        currencyCode={selectedVariant.price.currencyCode}
      />

      {/* Variant selector: one choice, or one per box on buy 1 get 1 free */}
      {isPair ? (
        <>
          <div role="group" aria-labelledby="box-1-label" className="space-y-2">
            <p
              id="box-1-label"
              className="text-xs font-bold uppercase tracking-widest text-[#55637A]"
            >
              {p.box} 1
            </p>
            <VariantButtons
              variants={variants}
              media={media}
              selectedId={selectedVariant.id}
              onSelect={selectVariant}
            />
          </div>
          <div role="group" aria-labelledby="box-2-label" className="space-y-2">
            <p
              id="box-2-label"
              className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#55637A]"
            >
              {p.box} 2
              <span className="rounded bg-[#F9D20F] px-2 py-0.5 tracking-wider text-[#0B0F14]">
                {p.free}
              </span>
            </p>
            <VariantButtons
              variants={variants}
              media={media}
              selectedId={second.id}
              onSelect={(v) => onSecondBoxChange?.(v)}
            />
          </div>
        </>
      ) : (
        <>
          {hasVariants && (
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-widest text-[#55637A]">
                {p.options}
              </label>
              <VariantButtons
                variants={variants}
                media={media}
                selectedId={selectedVariant.id}
                onSelect={selectVariant}
              />
            </div>
          )}

          {/* Quantity */}
          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-widest text-[#55637A]">
              {p.quantity}
            </label>
            <div className="inline-flex items-center border border-[#E2E8F0] rounded">
              <button
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="px-4 py-2 text-[#0B0F14] hover:text-[#F9D20F] transition-colors"
                aria-label="Decrease quantity"
              >
                −
              </button>
              <span className="px-4 py-2 text-[#0B0F14] font-medium w-12 text-center">
                {quantity}
              </span>
              <button
                onClick={() => setQuantity((q) => q + 1)}
                className="px-4 py-2 text-[#0B0F14] hover:text-[#F9D20F] transition-colors"
                aria-label="Increase quantity"
              >
                +
              </button>
            </div>
          </div>
        </>
      )}

      {/* Add to cart */}
      <Button
        onClick={handleAdd}
        disabled={soldOut || isLoading}
        className="w-full h-14 bg-[#F9D20F] text-[#0B0F14] font-bold hover:bg-[#E7BF00] uppercase tracking-wide text-base disabled:bg-[#E2E8F0] disabled:text-[#94A3B8]"
      >
        {soldOut ? (
          c.soldOut
        ) : justAdded ? (
          <>
            <Check className="w-5 h-5" /> {p.addedToCart}
          </>
        ) : isLoading ? (
          p.adding
        ) : (
          <>
            <ShoppingBag className="w-5 h-5" /> {isPair ? p.addTwoBoxes : c.addToCart}
          </>
        )}
      </Button>
    </div>
  );
}
