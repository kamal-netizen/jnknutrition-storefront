"use client";

import { useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent } from "react";
import Image from "next/image";
import { ZoomIn } from "lucide-react";
import { useDict } from "@/lib/locale-context";
import type { ProductImage } from "@/lib/queries/products";

type Props = {
  images: ProductImage[];
  title: string;
  active: number;
  onActiveChange: (i: number) => void;
};

/** How far the main photo magnifies: enough to read the small print on a label. */
const ZOOM = 2.5;

/** The point of the photo that stays put while it magnifies, % of the frame. */
type Origin = { x: number; y: number };

const CENTRE: Origin = { x: 50, y: 50 };
const clamp = (n: number) => Math.min(100, Math.max(0, n));

/** Arrow keys pan the zoomed photo, for anyone without a pointer. */
const PAN_KEYS: Record<string, [number, number]> = {
  ArrowLeft: [-12, 0],
  ArrowRight: [12, 0],
  ArrowUp: [0, -12],
  ArrowDown: [0, 12],
};

/**
 * The main photo and its thumbnails. Clicking the photo magnifies it in place
 * around the pointer, moving the mouse then pans it, and a second click or
 * leaving the frame puts it back. On a touch screen a tap zooms and a drag
 * pans; the page scrolls as usual until the photo is zoomed.
 */
export default function ProductGallery({ images, title, active, onActiveChange }: Props) {
  const t = useDict().product;
  /** URL of the photo that is zoomed, so a different photo never opens zoomed. */
  const [zoomedUrl, setZoomedUrl] = useState<string | null>(null);
  const [origin, setOrigin] = useState<Origin>(CENTRE);
  /** The finger panning the zoomed photo: where it last was, how far it has gone. */
  const drag = useRef<{ x: number; y: number; moved: number } | null>(null);

  const activeUrl = (images[active] ?? images[0])?.url;
  // Another thumbnail or flavour was picked: forget the old photo's zoom.
  if (zoomedUrl && zoomedUrl !== activeUrl) setZoomedUrl(null);

  if (images.length === 0) {
    return (
      <div className="aspect-square rounded-lg bg-[#F5F7FA] border border-[#E2E8F0] flex items-center justify-center">
        <span className="text-6xl font-black text-[#E2E8F0] opacity-40">JNK</span>
      </div>
    );
  }

  const activeImage = images[active] ?? images[0];
  const zoomed = zoomedUrl === activeImage.url;
  const alt = activeImage.altText ?? title;

  function pointIn(e: MouseEvent<HTMLElement>): Origin {
    const box = e.currentTarget.getBoundingClientRect();
    return {
      x: clamp(((e.clientX - box.left) / box.width) * 100),
      y: clamp(((e.clientY - box.top) / box.height) * 100),
    };
  }

  function handleClick(e: MouseEvent<HTMLButtonElement>) {
    // `detail` is 0 when the click came from the keyboard: no point to aim at.
    const byKeyboard = e.detail === 0;
    const moved = drag.current?.moved ?? 0;
    drag.current = null;
    // The end of a pan, not a tap.
    if (moved > 8 && !byKeyboard) return;
    if (!zoomed) {
      setOrigin(byKeyboard ? CENTRE : pointIn(e));
      // Safari doesn't focus a clicked button, and Escape and blur need it.
      e.currentTarget.focus({ preventScroll: true });
    }
    setZoomedUrl(zoomed ? null : activeImage.url);
  }

  function handlePointerDown(e: PointerEvent<HTMLButtonElement>) {
    // One finger pans; a second one would make the photo jump between them.
    if (!e.isPrimary) return;
    drag.current =
      e.pointerType === "mouse" ? null : { x: e.clientX, y: e.clientY, moved: 0 };
  }

  function handlePointerMove(e: PointerEvent<HTMLButtonElement>) {
    if (!zoomed || !e.isPrimary) return;
    if (e.pointerType === "mouse") {
      setOrigin(pointIn(e));
      return;
    }
    const d = drag.current;
    // No buttons: a lifted pen hovering over the photo.
    if (!d || e.buttons === 0) return;
    const box = e.currentTarget.getBoundingClientRect();
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    drag.current = { x: e.clientX, y: e.clientY, moved: d.moved + Math.hypot(dx, dy) };
    // Moving the origin by 1px shifts the photo by ZOOM - 1 px the other way,
    // so this keeps the photo under the finger.
    setOrigin((o) => ({
      x: clamp(o.x - (dx / box.width / (ZOOM - 1)) * 100),
      y: clamp(o.y - (dy / box.height / (ZOOM - 1)) * 100),
    }));
  }

  function handlePointerLeave(e: PointerEvent<HTMLButtonElement>) {
    // A lifted finger also "leaves"; only the mouse zooms back out.
    if (e.pointerType === "mouse") setZoomedUrl(null);
  }

  function handleKeyDown(e: KeyboardEvent<HTMLButtonElement>) {
    if (!zoomed) return;
    if (e.key === "Escape") setZoomedUrl(null);
    const pan = PAN_KEYS[e.key];
    if (!pan) return;
    e.preventDefault();
    setOrigin((o) => ({ x: clamp(o.x + pan[0]), y: clamp(o.y + pan[1]) }));
  }

  return (
    <div className="space-y-4">
      {/* Main image */}
      <button
        type="button"
        onClick={handleClick}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        onKeyDown={handleKeyDown}
        onBlur={() => setZoomedUrl(null)}
        aria-label={`${zoomed ? t.zoomOut : t.zoomIn}: ${alt}`}
        className={`relative block w-full aspect-square rounded-xl overflow-hidden bg-[#FAFBFC] border border-[#E2E8F0] shadow-card select-none ${
          zoomed ? "cursor-zoom-out touch-none" : "cursor-zoom-in"
        }`}
      >
        <Image
          src={activeImage.url}
          alt={alt}
          fill
          // The larger file is only asked for once someone zooms.
          sizes={
            zoomed
              ? "(max-width: 1024px) 250vw, 125vw"
              : "(max-width: 1024px) 100vw, 50vw"
          }
          priority
          draggable={false}
          className="object-contain p-4 transition-transform duration-200 ease-out motion-reduce:transition-none"
          style={{
            transform: zoomed ? `scale(${ZOOM})` : undefined,
            transformOrigin: `${origin.x}% ${origin.y}%`,
          }}
        />
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute bottom-3 end-3 flex h-9 w-9 items-center justify-center rounded-full border border-[#E2E8F0] bg-white/95 text-[#0B0F14] transition-opacity ${
            zoomed ? "opacity-0" : ""
          }`}
        >
          <ZoomIn className="h-4 w-4" />
        </span>
      </button>

      {/* Thumbnails */}
      {images.length > 1 && (
        <div className="grid grid-cols-5 gap-2">
          {images.map((image, i) => (
            <button
              key={image.url}
              onClick={() => onActiveChange(i)}
              className={`relative aspect-square rounded-lg overflow-hidden border transition-colors ${
                i === active
                  ? "border-[#F9D20F] ring-2 ring-[#F9D20F]/30"
                  : "border-[#E2E8F0] hover:border-[#94A3B8]"
              }`}
            >
              <Image
                src={image.url}
                alt={image.altText ?? `${title} ${i + 1}`}
                fill
                sizes="20vw"
                className="object-contain p-1"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
