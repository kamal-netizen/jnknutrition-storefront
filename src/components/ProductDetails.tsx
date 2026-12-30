"use client";

import { useRef, useState } from "react";
import Link from "@/components/LocaleLink";
import {
  Truck,
  ShieldCheck,
  BadgeCheck,
  RotateCcw,
  ChevronRight,
  TicketX,
} from "lucide-react";
import type {
  Product,
  ProductCardData,
  ProductVariant,
} from "@/lib/queries/products";
import { useDict, useLocale } from "@/lib/locale-context";
import ProductGallery from "@/components/ProductGallery";
import AddToCart from "@/components/AddToCart";
import StickyAddToCart from "@/components/StickyAddToCart";
import ProductCard from "@/components/ProductCard";
import type { VariantMedia } from "@/lib/flavours";
import { isBuyOneGetOne } from "@/lib/offers";
import { productFaq } from "@/lib/product-faq";
import { shipsFree } from "@/lib/shipping";

type Props = {
  product: Product;
  media: Record<string, VariantMedia>;
  recommendations: ProductCardData[];
  descriptionHtml: string;
};

export default function ProductDetails({ product, media, recommendations, descriptionHtml }: Props) {
  const dict = useDict();
  const locale = useLocale();
  const c = dict.common;
  const t = dict.product;
  const variants = product.variants.edges.map((e) => e.node);
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant>(
    variants.find((v) => v.availableForSale) ?? variants[0]
  );
  // Buy 1 get 1 free: the second box copies the first until it is chosen, so
  // someone who only picks once gets two of what they picked.
  const isPair = isBuyOneGetOne(product) && variants.length > 1;
  const [secondBox, setSecondBox] = useState<ProductVariant | null>(null);
  // The gallery follows whichever box was picked last.
  const [shownVariant, setShownVariant] = useState(selectedVariant);
  const [activeIndex, setActiveIndex] = useState(0);
  const buyBoxRef = useRef<HTMLDivElement>(null);

  function handleVariantChange(variant: ProductVariant) {
    setSelectedVariant(variant);
    showVariant(variant);
  }

  function handleSecondBoxChange(variant: ProductVariant) {
    setSecondBox(variant);
    showVariant(variant);
  }

  function showVariant(variant: ProductVariant) {
    setShownVariant(variant);
    // Each flavour's gallery leads with its own front shot.
    setActiveIndex(0);
  }

  const images =
    (shownVariant && media[shownVariant.id]?.images) ??
    product.images.edges.map((e) => e.node);

  return (
    <>
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="mb-6">
        <ol className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-[#55637A]">
          <li>
            <Link href="/" className="hover:text-[#0B0F14] transition-colors">
              {c.home}
            </Link>
          </li>
          <ChevronRight className="w-3.5 h-3.5 text-[#94A3B8] rtl:rotate-180" aria-hidden="true" />
          <li>
            <Link
              href="/products"
              className="hover:text-[#0B0F14] transition-colors"
            >
              {c.products}
            </Link>
          </li>
          <ChevronRight className="w-3.5 h-3.5 text-[#94A3B8] rtl:rotate-180" aria-hidden="true" />
          <li>
            <span className="text-[#0B0F14] line-clamp-1" aria-current="page">
              {product.title}
            </span>
          </li>
        </ol>
      </nav>

      <div className="grid lg:grid-cols-2 gap-10 lg:gap-16">
        {/* Gallery */}
        <ProductGallery
          images={images}
          title={product.title}
          active={activeIndex}
          onActiveChange={setActiveIndex}
        />

        {/* Details */}
        <div>
          {product.vendor && (
            <p className="text-xs font-bold uppercase tracking-widest text-[#55637A] mb-2">
              {product.vendor}
            </p>
          )}
          <h1 className="text-3xl md:text-4xl font-black text-[#0B0F14] uppercase tracking-tight leading-tight">
            {product.title}
          </h1>

          <div ref={buyBoxRef} className="mt-6">
            <AddToCart
              product={product}
              media={media}
              onVariantChange={handleVariantChange}
              secondBox={isPair ? secondBox : undefined}
              onSecondBoxChange={handleSecondBoxChange}
            />
          </div>

          {/* Trust / benefit strip */}
          <ul className="mt-6 grid grid-cols-2 gap-3">
            <li className="flex items-center gap-2 text-sm text-[#55637A]">
              <BadgeCheck className="w-4 h-4 text-[#F9D20F] shrink-0" aria-hidden="true" />
              <span>{t.authentic}</span>
            </li>
            <li className="flex items-center gap-2 text-sm text-[#55637A]">
              <ShieldCheck className="w-4 h-4 text-[#F9D20F] shrink-0" aria-hidden="true" />
              <span>{t.secureCheckout}</span>
            </li>
            <li className="flex items-center gap-2 text-sm text-[#55637A]">
              <Truck className="w-4 h-4 text-[#F9D20F] shrink-0" aria-hidden="true" />
              <span>{t.fastShipping}</span>
            </li>
            <li className="flex items-center gap-2 text-sm text-[#55637A]">
              <RotateCcw className="w-4 h-4 text-[#F9D20F] shrink-0" aria-hidden="true" />
              <span>{t.easyReturns}</span>
            </li>
          </ul>

          <div className="mt-4 flex items-center gap-2 text-sm text-[#55637A]">
            <Truck className="w-4 h-4 text-[#F9D20F] shrink-0" />
            {shipsFree(product) ? (
              <span className="font-bold text-[#0B0F14]">{t.freeDeliveryOffer}</span>
            ) : (
              <span>
                {t.freeShippingOver}{" "}
                <span className="font-bold text-[#0B0F14]">{locale.code === "ar" ? "149 د.إ" : "AED149"}</span>
              </span>
            )}
          </div>

          {isPair && (
            <div className="mt-3 flex items-center gap-2 text-sm">
              <TicketX className="w-4 h-4 text-[#F9D20F] shrink-0" aria-hidden="true" />
              <span className="font-bold text-[#0B0F14]">{t.noCouponsOffer}</span>
            </div>
          )}

          <div className="mt-10 divide-y divide-[#E2E8F0] border-y border-[#E2E8F0]">
            {descriptionHtml && (
              <details className="group py-5" open>
                <summary className="flex cursor-pointer items-center justify-between gap-4 list-none text-sm font-bold uppercase tracking-widest text-[#0B0F14]">
                  {t.details}
                  <ChevronRight
                    className="w-4 h-4 text-[#F9D20F] shrink-0 transition-transform group-open:rotate-90 rtl:rotate-180 rtl:group-open:-rotate-90"
                    aria-hidden="true"
                  />
                </summary>
                <div
                  dir="auto"
                  className="mt-4 prose prose-sm max-w-none text-[#55637A] [&_a]:text-[#F9D20F] [&_strong]:text-[#0B0F14]"
                  dangerouslySetInnerHTML={{ __html: descriptionHtml }}
                />
              </details>
            )}

            {/* Shipping & returns */}
            <details className="group py-5">
              <summary className="flex cursor-pointer items-center justify-between gap-4 list-none text-sm font-bold uppercase tracking-widest text-[#0B0F14]">
                {t.shippingReturns}
                <ChevronRight
                  className="w-4 h-4 text-[#F9D20F] shrink-0 transition-transform group-open:rotate-90 rtl:rotate-180 rtl:group-open:-rotate-90"
                  aria-hidden="true"
                />
              </summary>
              <div className="mt-4 space-y-3 text-sm text-[#55637A]">
                <p>
                  <span className="font-bold text-[#0B0F14]">{t.fastDelivery}</span>{" "}
                  {t.fastDeliveryBody}
                </p>
                <p>
                  <span className="font-bold text-[#0B0F14]">{t.freeShippingLabel}</span>{" "}
                  {shipsFree(product) ? t.freeDeliveryOfferBody : t.freeShippingBody}
                </p>
                <p>
                  <span className="font-bold text-[#0B0F14]">{t.easyReturnsLabel}</span>{" "}
                  {t.easyReturnsBody}
                </p>
              </div>
            </details>
          </div>
        </div>
      </div>

      {/* Sticky mobile add-to-cart */}
      {selectedVariant && (
        <StickyAddToCart
          product={product}
          selectedVariant={selectedVariant}
          secondBox={isPair ? (secondBox ?? selectedVariant) : undefined}
          watchRef={buyBoxRef}
        />
      )}

      {/* FAQ */}
      <section className="mt-20" aria-labelledby="product-faq-heading">
        <h2
          id="product-faq-heading"
          className="text-2xl md:text-3xl font-black text-[#0B0F14] uppercase tracking-tight mb-8"
        >
          {t.faq}
        </h2>
        <div className="max-w-3xl divide-y divide-[#E2E8F0] border-y border-[#E2E8F0]">
          {productFaq(product).map((item) => (
            <details key={item.question} className="group py-4">
              <summary className="flex cursor-pointer items-center justify-between gap-4 list-none font-bold text-[#0B0F14]">
                <span>{item.question}</span>
                <ChevronRight
                  className="w-4 h-4 text-[#F9D20F] shrink-0 transition-transform group-open:rotate-90 rtl:rotate-180 rtl:group-open:-rotate-90"
                  aria-hidden="true"
                />
              </summary>
              <p className="mt-3 text-sm text-[#55637A]">{item.answer}</p>
            </details>
          ))}
        </div>
      </section>

      {recommendations.length > 0 && (
        <section className="mt-20">
          <h2 className="text-2xl md:text-3xl font-black text-[#0B0F14] uppercase tracking-tight mb-8">
            {t.youMightAlsoLike}
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
            {recommendations.slice(0, 4).map((rec) => (
              <ProductCard key={rec.id} product={rec} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}
