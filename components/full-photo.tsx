"use client";

import Image from "next/image";
import { useState } from "react";
import { createPortal } from "react-dom";
import { IconButton } from "@/components/ui";

// A small card that shows a whole 4:3 photo, uncropped, with its name laid over
// the foot. Pressing it opens the photo at full size. Esc, the close button or
// a click anywhere outside the photo closes it.

type Props = {
  src: string;
  alt: string;
  /** A 4:5 photo the card blends to. It opens beside the first one. */
  second?: { src: string; alt: string; position?: string };
  /** Short name, on the card and under the full photo. */
  label: string;
  sizes: string;
  /** Second copy in a loop: hidden from screen readers and the Tab key. */
  duplicate?: boolean;
};

export function FullPhoto({
  src,
  alt,
  second,
  label,
  sizes,
  duplicate,
}: Props) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label={`${label}: see the full photo${second ? "s" : ""}`}
        tabIndex={duplicate ? -1 : undefined}
        // Keep mouse focus off the card, or it would hold the strip still
        // after the photo closes. Keyboard focus still works.
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => setOpen(true)}
        className="tone-pine absolute inset-0 cursor-pointer rounded-[18px] bg-bg text-left text-fg focus-visible:outline-2 focus-visible:outline-fg focus-visible:-outline-offset-4"
      >
        <span className="absolute inset-x-0 top-0 block aspect-[4/3]">
          <Image src={src} alt="" fill sizes={sizes} className="object-cover" />
          {second && (
            <span className="bento-blend absolute inset-0">
              <Image
                src={second.src}
                alt=""
                fill
                sizes={sizes}
                className="object-cover"
                style={
                  second.position
                    ? { objectPosition: second.position }
                    : undefined
                }
              />
            </span>
          )}
          <span className="absolute inset-0 bg-[linear-gradient(180deg,rgba(31,59,46,0)_80%,var(--bg)_100%)]" />
        </span>
        <span className="absolute inset-x-2 bottom-2 whitespace-nowrap text-[10px] leading-none md:inset-x-3 md:bottom-3 md:text-sm md:leading-none">
          {label}
        </span>
      </button>
      {open &&
        createPortal(
          <dialog
            ref={(el) => {
              if (el && !el.open) el.showModal();
            }}
            aria-label={label}
            onClose={() => setOpen(false)}
            onClick={(e) => {
              if (e.target === e.currentTarget) e.currentTarget.close();
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape") e.currentTarget.close();
            }}
            className={`full-photo tone-pine m-auto max-w-none overflow-visible bg-transparent text-fg ${
              second
                ? // Stacked on phones, side by side at one height from md up.
                  "w-[min(94vw,calc((100svh-9rem)/2))] md:w-[min(94vw,calc(78svh*32/15),90rem)]"
                : "w-[min(94vw,calc(80svh*4/3),90rem)]"
            }`}
          >
            <div className="flex flex-col gap-3 md:flex-row">
              <div className="relative aspect-[4/3] overflow-hidden rounded-[12px] md:flex-[5]">
                <Image src={src} alt={alt} fill sizes="94vw" />
              </div>
              {second && (
                <div className="relative aspect-[4/5] overflow-hidden rounded-[12px] md:flex-[3]">
                  <Image
                    src={second.src}
                    alt={second.alt}
                    fill
                    sizes="(min-width: 768px) 36vw, 94vw"
                  />
                </div>
              )}
            </div>
            <div className="mt-3 flex items-center justify-between">
              <p className="text-base">{label}</p>
              <IconButton
                aria-label="Close"
                onClick={(e) => e.currentTarget.closest("dialog")?.close()}
              >
                <svg
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                  className="size-5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                >
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </IconButton>
            </div>
          </dialog>,
          document.body,
        )}
    </>
  );
}
