"use client";

import Image from "next/image";
import { type ReactNode, type Ref, useEffect, useRef, useState } from "react";
import { FadeWords } from "@/components/fade-words";
import { type FoldFlow, FoldLeadOut } from "@/components/fold-flow";
import { FullPhoto } from "@/components/full-photo";
import { PhotoPrints } from "@/components/photo-prints";
import { PlacePin } from "@/components/place-pin";
import { SongLink, SongPhotos } from "@/components/song-video";
import { Throttle } from "@/components/throttle";
import { PONDY_TRIP } from "@/lib/pondy-trip";
import { useLoopStrip } from "@/lib/use-loop-strip";

// Fold 4 (bento variant): person. Would I want to work with them?
// A row of mixed-size cards drifts right to left on a loop, the way a
// moodboard reads: big photos and small type cards.
// Swipe, drag, a sideways scroll and the arrow keys move it by hand
// (lib/use-loop-strip.ts, shared with the story strip). The row is drawn twice
// back to back, so the loop has no seam. Hover, a finger, keyboard focus and
// the Pause button all hold it. Reduced motion: no drift, only by hand.

type Photo = { src: string; alt: string; position?: string };

type Fade = { photo: Photo; caption: string; pin?: boolean };

type Card =
  | {
      kind: "photo";
      photo: Photo;
      /** Second shot from the same shoot. The card blends between the two. */
      blend?: Photo;
      /** Two more photos the card fades through. Each brings its own caption,
       * in place of the title. `pin` marks the caption as a place. */
      fades?: [Fade, Fade];
      /** Big word top-left, small line bottom-right. */
      title?: string;
      note?: string;
      /** The note is a finished goal: a line draws through it. */
      done?: boolean;
      /** Press-and-hold engine sound, pinned to the handlebar in the bike photo. */
      throttle?: boolean;
    }
  /** Opens the whole photo at full size on a press. The card blends
   * to the second photo and back, and both open together. */
  | { kind: "full"; photo: Photo; second?: Photo; label: string }
  | { kind: "framed"; photo: Photo; top: string; bottom: string }
  | { kind: "type"; label: string; thumbs?: Photo[] }
  | { kind: "split"; photo: Photo; words: [string, string, string] }
  /** A pile of prints: a tap brings the next to the front. null is a blank. */
  | { kind: "prints"; prints: (Photo | null)[]; caption: string }
  /** Fades through four paintings of the song. Opens the video on YouTube. */
  | { kind: "song"; label: string }
  /** Calendar page that counts down live to `date` (YYYY-MM-DD, India time). */
  | { kind: "countdown"; label: string; date: string }
  /** Holds a slot for a photo Megh has yet to send. Swap for `photo` before launch. */
  | { kind: "placeholder"; label: string };

type Shape =
  | { size: "big"; card: Card }
  | { size: "wide"; card: Card }
  | { size: "stack"; top?: Card; bottom?: Card };

type Column = { id: string } & Shape;

const P = {
  bike: {
    src: "/images/about/gt650.webp",
    alt: "Megh standing over a green GT650 motorcycle in front of a gated house.",
    // Low crop: the whole bike shows. The throttle dot is placed for this.
    position: "50% 90%",
  },
  hyrox: {
    src: "/images/about/hyrox.webp",
    alt: "Megh flexing in a HYROX Delhi shirt after the race.",
    position: "50% 30%",
  },
  guitar: {
    src: "/images/about/guitar.webp",
    alt: "Megh playing an acoustic guitar on stage, leaning into a microphone.",
    position: "50% 40%",
  },
  goa: {
    src: "/images/about/goa-convocation.webp",
    alt: "Megh in BITS Pilani Goa convocation robes in front of campus.",
  },
  studio: {
    src: "/images/about/studio-tank.webp",
    alt: "Megh in a black tank top under studio light.",
    position: "50% 25%",
  },
  horse: {
    src: "/images/about/horse.webp",
    alt: "Megh riding a horse through tall trees and green hills.",
  },
  lilac: {
    src: "/images/about/lilac-suit.webp",
    alt: "Megh in a lilac suit on stone stairs.",
    position: "50% 0%",
  },
  nehru: {
    src: "/images/about/evening-nehru.webp",
    alt: "Megh in a blue kurta and Nehru jacket under string lights on a Diwali evening at BITS Goa.",
    position: "50% 25%",
  },
  lilacAdjust: {
    src: "/images/about/lilac-suit-adjust.webp",
    alt: "Megh in a lilac suit, looking down as he adjusts the jacket.",
    position: "50% 0%",
  },
  crew: {
    src: "/images/about/backstage-crew.webp",
    alt: "The Backstage crew in matching black polo shirts, three rows deep.",
  },
  friends: {
    src: "/images/about/goa-friends.webp",
    alt: "Four friends, arms around each other, in front of a red jeep on campus.",
    position: "50% 60%",
  },
  street: {
    src: "/images/about/goa-street.webp",
    alt: "Megh with a crochet tote bag, between a yellow and a blue Goan house.",
    position: "50% 60%",
  },
  techie: {
    src: "/images/about/backstage-techie.webp",
    alt: "Megh from behind, filming a stage on a phone, in a black T-shirt that says Techie and Megh.",
    position: "50% 42%",
  },
  farmFront: {
    src: "/images/about/farm-front.webp",
    alt: "Megh riding a dark brown horse towards the camera on a farm, patting its neck.",
    position: "50% 42%",
  },
  // Cropped close: the horse is small in the full pictures.
  farmSide: {
    src: "/images/about/farm-side-crop.webp",
    alt: "Megh riding the horse across the farm, seen from the side.",
  },
  farmAway: {
    src: "/images/about/farm-away-crop.webp",
    alt: "Megh on the horse from behind, facing the trees.",
  },
} satisfies Record<string, Photo>;

// Eleven frames in story order: Lucknow (1 to 3), Goa (4 to 7), Bangalore
// (8 to 11), then the loop starts again. Each photo sits in the chapter it was
// taken in. The strip carries no year or chapter labels on purpose. The card
// shapes and gaps are Megh's Figma layout: change what a card holds, not the grid.
const COLUMNS: Column[] = [
  // Lucknow
  {
    id: "lucknow-style",
    size: "big",
    card: {
      kind: "photo",
      photo: P.lilacAdjust,
      blend: P.lilac,
      title: "Lucknow",
    },
  },
  {
    id: "lucknow-early",
    size: "stack",
    top: {
      kind: "photo",
      photo: P.farmFront,
      title: "Farm days",
      fades: [
        { photo: P.farmSide, caption: "Slow laps" },
        { photo: P.farmAway, caption: "One more round" },
      ],
    },
    bottom: { kind: "type", label: "Fashion came early" },
  },
  {
    id: "lucknow-song",
    size: "stack",
    top: { kind: "song", label: "Someone to Me" },
  },
  // Goa
  {
    id: "goa-convocation",
    size: "big",
    card: {
      kind: "framed",
      photo: P.goa,
      top: "BITS Pilani",
      bottom: "Goa campus",
    },
  },
  {
    id: "goa-open-mic",
    size: "stack",
    top: {
      kind: "photo",
      photo: P.guitar,
      title: "Open mic",
      fades: [
        { photo: P.street, caption: "Fontainhas, Panaji", pin: true },
        { photo: P.nehru, caption: "Diwali on campus" },
      ],
    },
    bottom: {
      kind: "full",
      photo: P.crew,
      second: P.techie,
      label: "Backstage",
    },
  },
  {
    id: "goa-studio",
    size: "wide",
    card: {
      kind: "split",
      photo: P.studio,
      words: ["Train", "Perform", "Travel"],
    },
  },
  {
    id: "goa-trips",
    size: "stack",
    top: { kind: "photo", photo: P.friends },
    bottom: { kind: "photo", photo: P.horse },
  },
  // Bangalore
  {
    id: "bangalore-bike",
    size: "big",
    card: {
      kind: "photo",
      photo: P.bike,
      note: "Own a GT650",
      done: true,
      throttle: true,
    },
  },
  {
    // From the Pondicherry bike trip, so it sits beside the GT650.
    id: "bangalore-camera",
    size: "stack",
    top: {
      kind: "prints",
      prints: PONDY_TRIP,
      caption: "Bangalore to Pondy, by bike.",
    },
  },
  {
    id: "bangalore-hyrox",
    size: "big",
    card: {
      kind: "photo",
      photo: P.hyrox,
      title: "HYROX",
      note: "Delhi 2026",
    },
  },
  {
    id: "bangalore-next-race",
    size: "stack",
    bottom: { kind: "countdown", label: "Noida next", date: "2027-01-17" },
  },
];

// Pine-tinted scrim so oatmeal type holds contrast on any photo.
const SCRIM =
  "bg-[linear-gradient(180deg,rgba(31,59,46,0.55)_0%,rgba(31,59,46,0)_38%,rgba(31,59,46,0)_45%,rgba(31,59,46,0.88)_100%)]";

function Fill({ photo, sizes }: { photo: Photo; sizes: string }) {
  return (
    <Image
      src={photo.src}
      alt={photo.alt}
      fill
      sizes={sizes}
      className="object-cover"
      style={photo.position ? { objectPosition: photo.position } : undefined}
    />
  );
}

// A goal crossed off the list. The line draws once the words are well inside
// the screen, and resets only after they have left it, so each pass of the
// strip shows it again. Reduced motion: the line is simply there.
function DoneGoal({ children }: { children: string }) {
  const ref = useRef<HTMLElement>(null);
  const [struck, setStruck] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const watcher = new IntersectionObserver(
      ([entry]) => {
        if (entry.intersectionRatio === 0) setStruck(false);
        else if (entry.intersectionRatio > 0.95) setStruck(true);
      },
      { threshold: [0, 1], rootMargin: "0px -15% 0px 0px" },
    );
    watcher.observe(el);
    return () => watcher.disconnect();
  }, []);
  return (
    <s
      ref={ref}
      data-struck={struck}
      className="bento-done relative inline-block whitespace-nowrap font-hand text-xs leading-[1.1] no-underline md:text-[1.0625rem] md:leading-[1.1]"
    >
      <span className="sr-only">Done: </span>
      {children}
      {/* A slightly uneven pen stroke, so the line matches the handwriting. */}
      <svg
        viewBox="0 0 100 20"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="absolute top-0 -left-[4%] h-full w-[108%] overflow-visible"
      >
        <path
          d="M1 11.5C22 8.5 40 11.5 58 9.6S86 8.6 99 9.8"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    </s>
  );
}

// Seconds left until `date` begins, midnight in India.
function secondsUntil(date: string) {
  return Math.floor((Date.parse(`${date}T00:00:00+05:30`) - Date.now()) / 1000);
}

// The page is prerendered, so the count is worked out in the browser. Before
// that, and once the day has passed, the page shows the plain date.
function Countdown({ date }: { date: string }) {
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setLeft(secondsUntil(date));
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [date]);

  const counting = left !== null && left > 0;
  const raceDay = left !== null && left <= 0 && left > -86_400;
  const days = counting ? Math.floor(left / 86_400) : 0;
  const pad = (n: number) => String(n).padStart(2, "0");
  const day = new Date(date);
  const line = counting
    ? `${pad(Math.floor(left / 3600) % 24)}h ${pad(Math.floor(left / 60) % 60)}m ${pad(left % 60)}s`
    : raceDay
      ? "Race day"
      : day.toLocaleDateString("en-GB", { month: "long", timeZone: "UTC" });

  return (
    <div className="flex flex-1 flex-col items-center justify-center">
      <span className="font-display text-4xl leading-none tracking-[-0.04em] text-fg tabular-nums md:text-5xl">
        {counting ? days : day.getUTCDate()}
        {counting && (
          <span className="ml-1 font-mono text-[9px] uppercase tracking-normal md:text-[11px]">
            {days === 1 ? "day" : "days"}
          </span>
        )}
      </span>
      <span className="mt-1 whitespace-nowrap font-mono text-[9px] uppercase text-fg tabular-nums md:mt-1.5 md:text-[11px]">
        {line}
      </span>
    </div>
  );
}

function Frame({
  className,
  children,
}: {
  className: string;
  children: ReactNode;
}) {
  return (
    <div className={`relative overflow-hidden rounded-[18px] ${className}`}>
      {children}
    </div>
  );
}

// Card surfaces flip with the fold. On pine, type cards lift to
// pine-elevated and cream panels stay oatmeal. On oatmeal, type cards turn
// solid pine (the dark tiles in the reference) and cream panels lift to
// --bg-elevated with a toasted-oat hairline so they don't melt into the page.
function surfaces(onPine: boolean) {
  return {
    ink: onPine ? "bg-bg-elevated" : "tone-pine bg-bg",
    cream: onPine
      ? "tone-oat bg-bg"
      : "tone-oat bg-bg-elevated ring-1 ring-border ring-inset",
  };
}

function CardBody({
  card,
  big,
  onPine,
  duplicate = false,
}: {
  card: Card;
  big: boolean;
  onPine: boolean;
  /** Second copy of the strip: hidden from screen readers and the Tab key. */
  duplicate?: boolean;
}) {
  const { ink, cream } = surfaces(onPine);
  const sizes = big
    ? "(min-width: 768px) 18rem, 12rem"
    : "(min-width: 768px) 9rem, 6rem";
  switch (card.kind) {
    case "photo":
      return (
        <>
          <Fill photo={card.photo} sizes={sizes} />
          {card.blend && (
            <div aria-hidden="true" className="bento-blend absolute inset-0">
              <Fill photo={{ ...card.blend, alt: "" }} sizes={sizes} />
            </div>
          )}
          {(card.title || card.note) && !card.fades && (
            // Small line top-right, big word bottom-left: type stays off faces.
            <div
              className={`tone-pine absolute inset-0 flex flex-col justify-end p-3 md:p-4 ${SCRIM}`}
            >
              {card.note && (
                <span className="mb-auto max-w-[11rem] self-end text-right text-sm leading-tight text-fg md:text-lg">
                  {card.done ? <DoneGoal>{card.note}</DoneGoal> : card.note}
                </span>
              )}
              <span
                className={`font-display leading-none tracking-[-0.04em] text-fg ${
                  big
                    ? // Seven letters is the longest word that fits, one step down.
                      (card.title?.length ?? 0) > 6
                      ? "text-[2.5rem] md:text-[4rem]"
                      : "text-[2.75rem] md:text-[4.5rem]"
                    : (card.title?.length ?? 0) > 6
                      ? "whitespace-nowrap text-base md:text-2xl"
                      : "text-2xl md:text-4xl"
                }`}
              >
                {card.title}
              </span>
              {card.throttle && <Throttle duplicate={duplicate} />}
            </div>
          )}
          {card.fades && (
            <FadeWords className="bento-words-1">{card.title}</FadeWords>
          )}
          {card.fades?.map((fade, i) => (
            // On top of the title, so each photo shows only its own words.
            <div
              key={fade.caption}
              aria-hidden="true"
              className={`bento-blend absolute inset-0 ${i === 0 ? "bento-fade-2" : "bento-fade-3"}`}
            >
              <Fill photo={{ ...fade.photo, alt: "" }} sizes={sizes} />
              <FadeWords
                className={i === 0 ? "bento-words-2" : "bento-words-3"}
              >
                {fade.pin ? <PlacePin>{fade.caption}</PlacePin> : fade.caption}
              </FadeWords>
            </div>
          ))}
        </>
      );
    case "full":
      return (
        <FullPhoto
          src={card.photo.src}
          alt={card.photo.alt}
          second={card.second}
          label={card.label}
          sizes={sizes}
          duplicate={duplicate}
        />
      );
    case "framed":
      // Words sit on the lilac mat, not over the face.
      return (
        <div className="tone-oat absolute inset-0 flex flex-col items-center bg-highlight px-[14%] text-fg">
          <span className="flex h-[16%] items-center font-display text-lg leading-none md:text-3xl">
            {card.top}
          </span>
          <div className="relative w-full flex-1 overflow-hidden rounded-[4px]">
            <Fill photo={card.photo} sizes="(min-width: 768px) 13rem, 9rem" />
          </div>
          <span className="flex h-[16%] items-center font-mono text-[10px] uppercase tracking-[0.16em] md:text-xs">
            {card.bottom}
          </span>
        </div>
      );
    case "type":
      return (
        <div
          className={`absolute inset-0 flex flex-col justify-between p-3 md:p-4 ${ink}`}
        >
          <span className="font-mono text-[10px] uppercase leading-snug tracking-[0.16em] text-fg md:text-xs">
            {card.label}
          </span>
          {card.thumbs && (
            <span className="flex gap-1.5">
              {card.thumbs.map((t) => (
                <span
                  key={t.src}
                  className="relative size-6 overflow-hidden rounded-[4px] md:size-9"
                >
                  <Image
                    src={t.src}
                    alt=""
                    fill
                    sizes="36px"
                    className="object-cover"
                  />
                </span>
              ))}
            </span>
          )}
        </div>
      );
    case "split":
      return (
        <div className="absolute inset-0 grid grid-cols-2">
          <div className="relative">
            <Fill photo={card.photo} sizes="(min-width: 768px) 13.5rem, 9rem" />
          </div>
          <div
            className={`flex flex-col justify-between px-4 py-5 font-display text-xl text-fg md:px-6 md:py-8 md:text-3xl ${cream}`}
          >
            <span>{card.words[0]}</span>
            <span>{card.words[1]}</span>
            <span>{card.words[2]}</span>
          </div>
        </div>
      );
    case "prints":
      return (
        <PhotoPrints
          prints={card.prints}
          caption={card.caption}
          sizes="(min-width: 768px) 6rem, 4rem"
          duplicate={duplicate}
        />
      );
    case "song":
      return (
        <SongLink
          small
          duplicate={duplicate}
          className="tone-pine absolute inset-0 overflow-hidden rounded-[18px] focus-visible:outline-2 focus-visible:outline-fg focus-visible:-outline-offset-4"
        >
          <SongPhotos sizes={sizes} />
          {/* Two lines on phones, so the words stay clear of the arrow. */}
          <FadeWords className="max-w-12 md:max-w-none">{card.label}</FadeWords>
        </SongLink>
      );
    case "countdown":
      return (
        <div className={`absolute inset-0 flex flex-col ${cream}`}>
          <div className="tone-pine bg-bg py-2 text-center font-mono text-[9px] uppercase tracking-[0.12em] text-fg md:py-3 md:text-[11px]">
            {/* A soft pulse, like a live signal. */}
            <span
              aria-hidden="true"
              className="bento-live relative mr-1.5 inline-block size-1 rounded-full bg-highlight align-middle md:size-1.5"
            />
            {card.label}
          </div>
          <Countdown date={card.date} />
        </div>
      );
    case "placeholder":
      return (
        <div className="absolute inset-0 flex items-center justify-center rounded-[18px] border-2 border-fg-muted border-dashed p-3">
          <span className="text-center font-mono text-[9px] uppercase leading-relaxed tracking-[0.12em] text-fg-muted md:text-[11px]">
            {card.label}
          </span>
        </div>
      );
  }
}

// One trip round the loop.
const LOOP_SECONDS = 70;

function Strip({
  copy,
  onPine,
  ref,
}: {
  copy: number;
  onPine: boolean;
  ref?: Ref<HTMLUListElement>;
}) {
  return (
    // Every copy carries a trailing gap (pr) equal to the column gap, so
    // two copies side by side are exactly twice one copy: no seam.
    <ul
      ref={ref}
      className="flex shrink-0 items-start gap-[var(--g)] pr-[var(--g)]"
      aria-hidden={copy > 0 ? true : undefined}
    >
      {COLUMNS.map((col) => (
        <li key={col.id} className="shrink-0">
          {col.size === "big" && (
            <Frame className="size-[var(--h)]">
              <CardBody
                card={col.card}
                big
                onPine={onPine}
                duplicate={copy > 0}
              />
            </Frame>
          )}
          {col.size === "wide" && (
            <Frame className="h-[var(--h)] w-[calc(var(--h)*1.5)]">
              <CardBody
                card={col.card}
                big
                onPine={onPine}
                duplicate={copy > 0}
              />
            </Frame>
          )}
          {col.size === "stack" && (
            <div className="flex h-[var(--h)] w-[calc((var(--h)-var(--g))/2)] flex-col justify-between">
              {col.top ? (
                <Frame className="size-[calc((var(--h)-var(--g))/2)]">
                  <CardBody
                    card={col.top}
                    big={false}
                    onPine={onPine}
                    duplicate={copy > 0}
                  />
                </Frame>
              ) : (
                <span />
              )}
              {col.bottom ? (
                <Frame className="size-[calc((var(--h)-var(--g))/2)]">
                  <CardBody
                    card={col.bottom}
                    big={false}
                    onPine={onPine}
                    duplicate={copy > 0}
                  />
                </Frame>
              ) : (
                <span />
              )}
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}

export function AboutBento({
  flow,
}: {
  /** Fold-flow previews: chapter number, pine tone, handoff. */
  flow?: FoldFlow;
} = {}) {
  const [paused, setPaused] = useState(false);
  const onPine = flow?.tone === "pine";
  const strip = useRef<HTMLDivElement>(null);
  const firstSet = useRef<HTMLUListElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = strip.current;
    if (!el) return;
    const watcher = new IntersectionObserver(([entry]) =>
      setVisible(entry.isIntersecting),
    );
    watcher.observe(el);
    return () => watcher.disconnect();
  }, []);
  const travel = useLoopStrip({
    strip,
    firstSet,
    running: visible && !paused,
    seconds: LOOP_SECONDS,
    // The engine is running, or a photo is open at full size.
    busy: () =>
      !!strip.current?.querySelector('[data-live="true"]') ||
      !!document.querySelector(".full-photo"),
  });

  return (
    <section
      id="about"
      aria-labelledby="about-heading"
      className={`overflow-hidden py-24 md:py-32 ${
        flow?.tone === "pine" ? "tone-pine bg-bg text-fg" : ""
      }`}
    >
      {/* Fold 4: person. Would I want to work with them? */}
      <div className="mx-auto max-w-[76rem] px-6 md:px-8">
        <div
          data-reveal
          className="grid gap-6 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] md:gap-12"
        >
          <div>
            <h2
              id="about-heading"
              className="font-display text-3xl leading-[1.1] tracking-tight text-fg md:text-5xl"
            >
              A bit about me.
            </h2>
          </div>
          <div className="space-y-4 text-base leading-[1.6] text-fg-muted">
            <p>
              I&apos;m a product manager at the fintech × AI-tooling
              intersection. I was the founding PM at BondScanner, where I made
              the retail bond market feel less like a spreadsheet and more like
              an app. Before that, platform PM at Ultra: growth loops and
              reinvestment that added a real ₹50cr of AUM.
            </p>
            <p>
              Financial products in India still feel hostile to the person using
              them. That&apos;s the fix I keep chasing. Outside work: I read too
              much, run in Bangalore weather badly, and vibe-code the tools I
              wish existed.
            </p>
          </div>
        </div>
      </div>

      <div
        data-reveal
        data-paused={paused ? "true" : undefined}
        className="bento-marquee relative mt-12 [--g:0.75rem] [--h:12rem] md:mt-16 md:[--g:1rem] md:[--h:18rem]"
      >
        {/* biome-ignore lint/a11y/useSemanticElements: a scroll area, not a form group. */}
        <div
          ref={strip}
          role="group"
          // biome-ignore lint/a11y/noNoninteractiveTabindex: arrow keys scroll it.
          tabIndex={0}
          aria-label="Photos from Lucknow, Goa and Bangalore. Scrolls sideways and loops."
          {...travel}
          className="loop-strip flex overflow-x-auto focus-visible:outline-2 focus-visible:outline-fg focus-visible:-outline-offset-2"
        >
          <Strip ref={firstSet} copy={0} onPine={onPine} />
          <Strip copy={1} onPine={onPine} />
        </div>
      </div>

      <div className="mx-auto mt-6 flex max-w-[76rem] flex-wrap items-center justify-between gap-4 px-6 md:mt-8 md:px-8">
        {flow?.leadOut ? (
          <FoldLeadOut {...flow.leadOut} className="" />
        ) : (
          <span />
        )}
        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          aria-pressed={paused}
          className="bento-toggle inline-flex min-h-11 items-center gap-2 rounded-full px-3 font-mono text-fg-muted text-xs uppercase tracking-[0.16em] transition-colors duration-150 hover:text-fg focus-visible:outline-2 focus-visible:outline-fg focus-visible:outline-offset-2"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="size-4"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.8}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            {paused ? (
              <path d="M8 5.5v13l10-6.5z" />
            ) : (
              <>
                <path d="M9 5.5v13" />
                <path d="M15 5.5v13" />
              </>
            )}
          </svg>
          {paused ? "Play" : "Pause"}
        </button>
      </div>
    </section>
  );
}
