"use client";

import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import Image from "next/image";
import { ChevronRight } from "lucide-react";
import Link from "@/components/LocaleLink";
import { useDict } from "@/lib/locale-context";
import { GRENADE_OFFER } from "@/lib/offers";

/** How long the strip is on screen before it fades out. */
const SHOW_MS = 20_000;

/** The strip has had its turn on this page load. Only ever set in the browser. */
let shown = false;

/**
 * The Grenade buy 1 get 1 free strip at the very top of every page, phones
 * included, while the offer runs (lib/offers.ts: the layout gates it and takes
 * the navy announcement bar down meanwhile).
 *
 * In the server HTML at a fixed height, so it costs no layout shift. After
 * SHOW_MS on screen (a hidden tab does not count) it fades out and the page
 * closes up, and it stays gone while the shopper moves around, a switch of
 * language included; a fresh page load shows it again. The whole strip is one
 * link; "Shop now" is only drawn as a button.
 */
export default function OfferStrip() {
  const dict = useDict();
  const t = dict.offerStrip;
  const ref = useRef<HTMLAnchorElement>(null);
  const [gone, setGone] = useState(() => shown);

  useEffect(() => {
    if (shown) return;
    let left = SHOW_MS;
    let since = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;

    function run() {
      since = performance.now();
      timer = setTimeout(leave, left);
    }

    function onVisibility() {
      if (document.visibilityState === "visible") {
        if (timer === undefined) run();
      } else if (timer !== undefined) {
        clearTimeout(timer);
        timer = undefined;
        left = Math.max(0, left - (performance.now() - since));
      }
    }

    async function leave() {
      const strip = ref.current;
      if (!strip) return;
      // Never out from under a pointer or keyboard focus about to use it.
      const pointed =
        strip.matches(":hover") && matchMedia("(hover: hover)").matches;
      if (pointed || strip.matches(":focus-visible")) {
        left = 1000;
        run();
        return;
      }
      shown = true;
      document.removeEventListener("visibilitychange", onVisibility);
      const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (!still) {
        await strip.animate(
          { opacity: [1, 0] },
          { duration: 600, easing: "ease-out", fill: "forwards" }
        ).finished;
      }
      if (!strip.isConnected) return;
      closeUp(strip, () => flushSync(() => setGone(true)), still);
    }

    document.addEventListener("visibilitychange", onVisibility);
    if (document.visibilityState === "visible") run();
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      clearTimeout(timer);
    };
  }, []);

  if (gone) return null;

  return (
    <Link
      ref={ref}
      href={GRENADE_OFFER.href}
      className="group block bg-[#F9D20F] text-[#0B0F14] focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-[#0B0F14]"
    >
      <span className="mx-auto flex h-14 max-w-7xl items-center justify-center gap-2.5 px-4 md:gap-3 lg:gap-5">
        <Image
          src={GRENADE_OFFER.stripBoxes}
          alt=""
          width={231}
          height={168}
          loading="eager"
          className="h-14 w-auto shrink-0"
        />
        <span className="grid grid-cols-[auto_1fr] items-center gap-x-2 gap-y-1 md:flex md:gap-3 lg:gap-4">
          <span className="whitespace-nowrap text-sm font-black uppercase leading-none tracking-tight md:text-xl">
            {t.title}
          </span>
          <span className="order-last col-span-2 whitespace-nowrap text-xs font-semibold leading-none md:order-none md:text-sm">
            {t.detail}
          </span>
          <span className="justify-self-start whitespace-nowrap rounded-full bg-gradient-to-b from-[#12925A] to-[#0B7A48] px-2 py-1 text-[9.5px] font-bold uppercase leading-none tracking-[0.04em] text-white md:px-2.5 md:py-1.5 md:text-[11px]">
            {t.freeDelivery}
          </span>
        </span>
        <span className="hidden shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-[#0B0F14] px-4 py-2 text-xs font-bold uppercase leading-none tracking-wide text-white md:inline-flex">
          {dict.common.shopNow}
          <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5" aria-hidden="true" />
        </span>
      </span>
    </Link>
  );
}

/**
 * Takes the strip out of the page without the page jumping.
 *
 * With any of the strip on screen, everything below slides up into its place.
 * The slide is a transform, which browsers do not count as layout shift;
 * animating the strip's height would add about 0.07 to CLS on a phone. Each
 * part slides by its own distance: the sticky header moves less than the page
 * once the shopper has begun to scroll.
 *
 * Scrolled past the strip, nothing should move at all: browsers with scroll
 * anchoring see to that, and Safari gets the scroll position corrected by hand.
 */
function closeUp(strip: HTMLElement, remove: () => void, still: boolean) {
  const height = strip.offsetHeight;

  if (window.scrollY >= height) {
    remove();
    if (!CSS.supports("overflow-anchor", "auto")) window.scrollBy(0, -height);
    return;
  }

  const below: { el: Element; top: number }[] = [];
  for (let el = strip.nextElementSibling; el; el = el.nextElementSibling) {
    if (getComputedStyle(el).position !== "fixed") {
      below.push({ el, top: el.getBoundingClientRect().top });
    }
    if (el.tagName === "FOOTER") break;
  }

  remove();
  if (still) return;

  const moved = below.map(({ el, top }) => ({
    el,
    by: top - el.getBoundingClientRect().top,
  }));
  for (const { el, by } of moved) {
    if (!by) continue;
    el.animate(
      { transform: [`translateY(${by}px)`, "none"] },
      { duration: 350, easing: "ease-out" }
    );
  }
}
