"use client";

import { useSyncExternalStore } from "react";
import { isClosureNoticeLive } from "@/lib/seasonal";

// Re-check once a minute so a tab left open across midnight flips on its own.
function subscribe(onChange: () => void) {
  const id = window.setInterval(onChange, 60_000);
  return () => window.clearInterval(id);
}

const getSnapshot = () => isClosureNoticeLive();
// The server (and the first client render) always says "off", so static HTML
// never carries the notice and hydration never mismatches; the browser switches
// it on straight after hydration when the window is open.
const getServerSnapshot = () => false;

/** Whether the National Day closure notice applies right now (lib/seasonal.ts). */
export function useClosureNoticeLive(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
