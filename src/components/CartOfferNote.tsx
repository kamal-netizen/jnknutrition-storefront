"use client";

import { useRef } from "react";
import { Gift, TicketX } from "lucide-react";
import { useCartLines, useCartStore } from "@/lib/store/cart";
import { isBoxMissing, isBuyOneGetOne } from "@/lib/offers";
import { useDict } from "@/lib/locale-context";

type Props = {
  className?: string;
};

/**
 * Shown above the checkout button while a buy 1 get 1 free listing is in the
 * cart: coupons are not accepted on it, and a box without its free partner has
 * to be paired before checkout (lib/offers.ts, isBoxMissing).
 */
export default function CartOfferNote({ className }: Props) {
  const lines = useCartLines();
  const { updateLine, isLoading } = useCartStore();
  const ct = useDict().cart;
  const noteRef = useRef<HTMLDivElement>(null);

  const last = lines
    .filter((l) => isBuyOneGetOne(l.merchandise.product))
    .at(-1);
  if (!last) return null;
  const { id, quantity } = last;
  const boxMissing = isBoxMissing(lines);

  async function addFreeBox() {
    await updateLine(id, quantity + 1);
    const { cart, error } = useCartStore.getState();
    // Shopify does not fail when a flavour has run out, it just adds nothing.
    if (!error && isBoxMissing(cart?.lines.edges.map((e) => e.node) ?? [])) {
      useCartStore.setState({ error: "stock" });
    }
    // The button is gone once the pair is complete.
    noteRef.current?.focus();
  }

  return (
    <div ref={noteRef} tabIndex={-1} className={`outline-none ${className ?? ""}`}>
      <div className={boxMissing ? "mb-3 flex items-center gap-2" : undefined}>
        {boxMissing && (
          <Gift className="w-4 h-4 text-[#F9D20F] shrink-0" aria-hidden="true" />
        )}
        {/* Stays mounted, so screen readers announce the text when it appears. */}
        <p role="status" className="flex-1 text-xs font-semibold text-[#0B0F14]">
          {boxMissing && ct.freeBoxMissing}
        </p>
        {boxMissing && (
          <button
            type="button"
            onClick={addFreeBox}
            disabled={isLoading}
            className="shrink-0 rounded-lg bg-[#0B0F14] px-3 py-2 text-xs font-bold text-white hover:bg-[#1A2333] transition-colors disabled:opacity-40"
          >
            {ct.addFreeBox}
          </button>
        )}
      </div>
      <div className="flex items-center gap-2">
        <TicketX className="w-4 h-4 text-[#F9D20F] shrink-0" aria-hidden="true" />
        <p className="text-xs font-semibold text-[#0B0F14]">{ct.noCoupons}</p>
      </div>
    </div>
  );
}
