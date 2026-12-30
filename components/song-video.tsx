import Image from "next/image";
import type { ReactNode } from "react";

// The acoustic version Megh arranged, as a link card on both About strips
// (bento row and story strip). The whole card opens the video in a new tab.

// Four 4:5 paintings of stills from the video. The card fades through them.
const PICTURES = [1, 2, 3, 4].map((n) => `/images/about/song-${n}.webp`);
const FADES = [
  "",
  "bento-blend song-fade-2",
  "bento-blend song-fade-3",
  "bento-blend song-fade-4",
];

export function SongPhotos({ sizes }: { sizes: string }) {
  return PICTURES.map((src, i) => (
    <span key={src} className={`absolute inset-0 ${FADES[i]}`}>
      <Image
        src={src}
        alt=""
        fill
        sizes={sizes}
        draggable={false}
        className="object-cover object-[50%_12%]"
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
  /** The photo fills the card: a small arrow at the foot, clear of the face. */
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
        className={`absolute grid place-items-center rounded-full transition-transform duration-150 group-hover/song:translate-x-0.5 group-hover/song:-translate-y-0.5 motion-reduce:transition-none ${small ? "bg-fg text-bg right-1.5 bottom-1.5 size-5 md:right-2 md:bottom-2 md:size-6" : "tone-pine bg-bg text-fg top-2 right-2 size-6 md:top-3 md:right-3 md:size-8"}`}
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
