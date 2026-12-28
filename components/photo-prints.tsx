"use client";

import Image from "next/image";
import { useState } from "react";

// A small pile of prints. The front one is straight-ish, the next two peek out
// behind it, and a tap brings the next to the front. A print with no photo yet
// shows "Photo to come" (preview only).

export type Print = { src: string; alt: string; position?: string } | null;

// Where a print sits, counted from the front of the pile.
const PLACE = [
  "z-3 -translate-x-1/2 -rotate-2",
  "z-2 -translate-x-[40%] rotate-6",
  "z-1 -translate-x-[60%] -rotate-9",
];
const HIDDEN = "z-0 -translate-x-1/2 opacity-0";

type Props = {
  prints: Print[];
  caption: string;
  sizes: string;
  /** Second copy in a loop: hidden from screen readers and the Tab key. */
  duplicate?: boolean;
};

export function PhotoPrints({ prints, caption, sizes, duplicate }: Props) {
  const [front, setFront] = useState(0);
  const alt = prints[front]?.alt ?? "Photo to come";
  return (
    <button
      type="button"
      aria-label={`${caption} Photo ${front + 1} of ${prints.length}: ${alt} Tap for the next one.`}
      tabIndex={duplicate ? -1 : undefined}
      // Keep mouse focus off the card, or it would hold the strip still.
      onMouseDown={(e) => e.preventDefault()}
      onClick={() => setFront((front + 1) % prints.length)}
      className="tone-oat absolute inset-0 isolate cursor-pointer touch-manipulation rounded-[18px] bg-highlight text-fg focus-visible:outline-2 focus-visible:outline-fg focus-visible:-outline-offset-4"
    >
      {prints.map((print, i) => (
        <span
          // biome-ignore lint/suspicious/noArrayIndexKey: a fixed pile, and blanks have no name.
          key={i}
          className={`absolute top-[7%] left-1/2 flex h-[54%] md:top-[8%] md:h-[58%] w-[56%] flex-col rounded-[4px] bg-bg-elevated p-[3.5%] pb-[8%] shadow-md transition-[transform,opacity] duration-400 motion-reduce:transition-none ${
            PLACE[(i - front + prints.length) % prints.length] ?? HIDDEN
          }`}
        >
          {print ? (
            <span className="relative flex-1 overflow-hidden rounded-[4px]">
              <Image
                src={print.src}
                alt=""
                fill
                sizes={sizes}
                draggable={false}
                className="object-cover"
                style={
                  print.position
                    ? { objectPosition: print.position }
                    : undefined
                }
              />
            </span>
          ) : (
            <span className="grid flex-1 place-items-center rounded-[4px] border border-border bg-bg text-center font-mono text-[8px] text-fg-muted uppercase leading-tight tracking-[0.08em] md:text-[9px]">
              Photo to come
            </span>
          )}
        </span>
      ))}
      <span className="absolute inset-x-1.5 bottom-1.5 text-center text-[10px] leading-tight md:inset-x-2 md:bottom-2.5 md:text-xs md:leading-tight">
        {caption}
      </span>
    </button>
  );
}
