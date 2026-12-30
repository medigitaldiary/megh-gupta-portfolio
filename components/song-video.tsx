import Image from "next/image";
import type { ReactNode } from "react";

// The acoustic version Megh arranged, as a link card on both About strips
// (bento row and story strip). The whole card opens the video in a new tab.

// Three 4:5 pictures the card fades through.
// TODO: stills from the video. Swap the files for Megh's illustrated versions.
const PICTURES = [1, 2, 3].map((n) => `/images/about/someone-to-me-${n}.webp`);
const FADES = ["", "bento-blend bento-fade-2", "bento-blend bento-fade-3"];

export function SongPhotos({ sizes }: { sizes: string }) {
  return PICTURES.map((src, i) => (
    <span key={src} className={`absolute inset-0 ${FADES[i]}`}>
      <Image
        src={src}
        alt=""
        fill
        sizes={sizes}
        draggable={false}
        className="object-cover object-[50%_25%]"
      />
    </span>
  ));
}

export function SongLink({
  className,
  duplicate = false,
  small = false,
  children,
}: {
  className: string;
  /** Second copy in a loop: hidden from screen readers and the Tab key. */
  duplicate?: boolean;
  /** A smaller arrow, tucked into the corner, for the bento card. */
  small?: boolean;
  children: ReactNode;
}) {
  return (
    <a
      href="https://www.youtube.com/watch?v=dyf9sgsw9S8"
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Someone to Me, acoustic version. Original by Ujjwal. Watch on YouTube, opens in a new tab."
      tabIndex={duplicate ? -1 : undefined}
      // Keep mouse focus off the card, or it would hold the strip still.
      onMouseDown={(e) => e.preventDefault()}
      className={`group/song ${className}`}
    >
      {children}
      <span
        className={`tone-pine absolute grid place-items-center rounded-full bg-bg text-fg transition-transform duration-150 group-hover/song:translate-x-0.5 group-hover/song:-translate-y-0.5 motion-reduce:transition-none ${small ? "top-1.5 right-1.5 size-5 md:top-2 md:right-2 md:size-6" : "top-2 right-2 size-6 md:top-3 md:right-3 md:size-8"}`}
      >
        <svg
          viewBox="0 0 24 24"
          aria-hidden="true"
          className="size-[58%]"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M7 17 17 7M8.5 7H17v8.5" />
        </svg>
      </span>
    </a>
  );
}
