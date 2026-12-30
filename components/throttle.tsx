"use client";

import { type KeyboardEvent, useEffect, useRef } from "react";
import { useEngine } from "@/lib/use-engine";

// Press and hold the dot on the handlebar and the GT650 revs, from a real
// recording. It is silent until someone presses, holds the note at the
// top, and drops back to idle when they let go. `--rev` (0 to 1) on the button drives the glow around the
// dot. `data-live` holds the drifting strip still while there is sound.

const isPressKey = (e: KeyboardEvent) => e.key === " " || e.key === "Enter";

export function Throttle({ duplicate }: { duplicate: boolean }) {
  const button = useRef<HTMLButtonElement>(null);
  const { load, press, release, tap } = useEngine(button);

  // Have the recording ready by the time the fold is on screen.
  useEffect(() => {
    const fold = button.current?.closest("section");
    if (!fold) return;
    const watcher = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      load();
      watcher.disconnect();
    });
    watcher.observe(fold);
    return () => watcher.disconnect();
  }, [load]);

  return (
    <button
      ref={button}
      type="button"
      aria-label="Twist the throttle. Press and hold to rev the engine."
      // The strip is drawn twice; the copy is for the eye and the pointer only.
      tabIndex={duplicate ? -1 : undefined}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        // Twisting the throttle is not a drag of the strip.
        e.stopPropagation();
        e.currentTarget.setPointerCapture(e.pointerId);
        press(false);
      }}
      // Keeps a click from taking focus, which would hold the strip for good.
      onMouseDown={(e) => e.preventDefault()}
      onPointerUp={release}
      onPointerCancel={release}
      onLostPointerCapture={release}
      onBlur={release}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if (!isPressKey(e)) return;
        e.preventDefault();
        if (!e.repeat) press(false);
      }}
      onKeyUp={(e) => {
        if (!isPressKey(e)) return;
        e.preventDefault();
        release();
      }}
      // Screen readers send a click with no pointer or key behind it.
      onClick={(e) => {
        if (e.detail === 0) tap(true);
      }}
      className="bento-throttle pointer-events-none absolute bottom-0 left-0 h-[78%] w-[66%] select-none [-webkit-touch-callout:none] rounded-[18px] text-fg"
    >
      {/* Sits on the throttle hand in the GT650 photo. New photo, new spot. */}
      <span
        aria-hidden="true"
        className="pointer-events-auto absolute top-[16.9%] left-[44.2%] grid size-14 -translate-x-1/2 -translate-y-1/2 cursor-pointer touch-none place-items-center rounded-full"
      >
        <span className="bento-throttle-dot relative size-3 rounded-full bg-fg" />
      </span>
      <svg
        viewBox="0 0 50 100"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="absolute top-[24%] left-[14%] h-[57%] w-[26%] overflow-visible"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path
          vectorEffect="non-scaling-stroke"
          d="M16 98C2 66 12 30 46 6M29 8L47 5L43 20"
        />
      </svg>
      <span
        aria-hidden="true"
        className="pointer-events-auto absolute bottom-0 left-0 flex min-h-11 cursor-pointer touch-none items-end whitespace-nowrap pb-2 pl-3 font-hand text-[0.9375rem] leading-[1.1] md:pb-3 md:pl-4 md:text-[1.1875rem]"
      >
        Twist the throttle
      </span>
    </button>
  );
}
