"use client";

/**
 * National Day closure popup: the store is closed on 2 and 3 December 2026, so
 * same-day delivery pauses and orders ship again from 4 December. Live from
 * 1 December 12:00 AM to 3 December 11:59 PM Gulf time (lib/seasonal.ts),
 * checked in the browser so it switches at midnight on every page, static ones
 * included. Mounted once in app/[lang]/layout.tsx.
 *
 * Rules:
 * - Once per visitor per Gulf day: it is marked seen as soon as it opens, so
 *   reloading or browsing on doesn't bring it back, but a visitor from 1 Dec
 *   sees it again on 2 and 3 Dec, the closure days themselves.
 * - Opens two seconds after hydration rather than with the first paint, so it
 *   doesn't interrupt the page loading or become its largest paint.
 * - On phones it is a bottom sheet capped well under half the screen, not a
 *   full-screen takeover (which Google counts as an intrusive interstitial).
 * - Closes on the button, the X, Esc or a tap outside (Base UI Dialog), and
 *   closes itself if the window ends while it is open.
 */

import { useEffect, useRef, useState } from "react";
import { Dialog } from "@base-ui/react/dialog";
import { X } from "lucide-react";
import { useDict } from "@/lib/locale-context";
import { useClosureNoticeLive } from "@/lib/use-closure-notice";

const STORAGE_KEY = "jnk-closure-notice-2026";
const OPEN_DELAY_MS = 2000;
const GULF_OFFSET_MS = 4 * 60 * 60 * 1000;

/** Today's date in Gulf time, e.g. "2026-12-01". */
const gulfDay = () => new Date(Date.now() + GULF_OFFSET_MS).toISOString().slice(0, 10);

// Storage can be missing or throw (private windows, blocked site data); the
// popup still works, it just can't remember being seen.
function seenToday(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) === gulfDay();
  } catch {
    return false;
  }
}

function markSeen() {
  try {
    localStorage.setItem(STORAGE_KEY, gulfDay());
  } catch {
    /* see above */
  }
}

export default function ClosureNotice() {
  const live = useClosureNoticeLive();
  const t = useDict().closure;
  const [open, setOpen] = useState(false);
  const ctaRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!live || seenToday()) return;
    const id = window.setTimeout(() => {
      markSeen();
      setOpen(true);
    }, OPEN_DELAY_MS);
    return () => window.clearTimeout(id);
  }, [live]);

  return (
    <Dialog.Root
      open={open && live}
      onOpenChange={(next) => {
        if (!next) setOpen(false);
      }}
    >
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-[65] bg-[rgba(11,15,20,0.45)] transition-opacity duration-200 data-[starting-style]:opacity-0 data-[ending-style]:opacity-0 motion-reduce:transition-none" />
        <Dialog.Popup
          initialFocus={ctaRef}
          className="fixed inset-x-0 bottom-0 z-[66] max-h-[45dvh] overflow-y-auto rounded-t-lg bg-white pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_32px_rgba(11,15,20,0.18)] outline-none transition duration-200 ease-out data-[starting-style]:translate-y-6 data-[starting-style]:opacity-0 data-[ending-style]:translate-y-6 data-[ending-style]:opacity-0 motion-reduce:transition-none md:inset-0 md:m-auto md:h-fit md:max-h-none md:w-[26rem] md:rounded-lg md:pb-0 md:shadow-[0_24px_64px_rgba(11,15,20,0.28)]"
        >
          <FlagStripe />
          <div className="relative p-5 sm:p-6">
            <Dialog.Close
              aria-label={t.close}
              className="absolute top-3 end-3 rounded p-1.5 text-[#94A3B8] transition-colors hover:bg-[#F1F5F9] hover:text-[#0B0F14]"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </Dialog.Close>
            <p className="pe-8 text-xs font-bold uppercase tracking-widest text-[#00843D]">
              {t.greeting}
            </p>
            <Dialog.Title className="mt-1.5 pe-8 text-lg font-black uppercase tracking-tight text-[#0B0F14]">
              {t.title}
            </Dialog.Title>
            <Dialog.Description className="mt-2 text-sm leading-relaxed text-[#55637A]">
              {t.body}
            </Dialog.Description>
            <Dialog.Close
              ref={ctaRef}
              className="mt-5 h-12 w-full rounded-md bg-[#F9D20F] text-sm font-bold uppercase tracking-wide text-[#0B0F14] transition-colors hover:bg-[#E7BF00] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B0F14]"
            >
              {t.cta}
            </Dialog.Close>
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/**
 * The UAE flag laid flat across the top edge: the red band at the start, then
 * green, white and black. It follows the reading direction, so on /ar the red
 * band sits on the right.
 */
function FlagStripe() {
  return (
    <div className="flex h-[9px]" aria-hidden="true">
      <span className="w-1/4 bg-[#EF3340]" />
      <span className="flex flex-1 flex-col">
        <span className="flex-1 bg-[#00843D]" />
        <span className="flex-1 bg-white" />
        <span className="flex-1 bg-[#0B0F14]" />
      </span>
    </div>
  );
}
