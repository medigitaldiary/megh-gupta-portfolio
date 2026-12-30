import Image from "next/image";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { BikeRider, Horse } from "@/components/about-story/silhouettes";
import { PlacePin } from "@/components/place-pin";
import { SongLink, SongPhotos } from "@/components/song-video";
import { PONDY_TRIP } from "@/lib/pondy-trip";

// The cards of the story strip. The strip is drawn twice so it can loop, and
// both copies read the same `story` state, so they never disagree. `copy` 1
// is for the eye and the pointer only: hidden from screen readers, no Tab stop.

export type MixLevels = { lights: number; sound: number; crowd: number };

export type Story = {
  trotting: boolean;
  suit: boolean;
  workOpen: boolean;
  mix: MixLevels;
  /** How close the horse is on the farm card: 0 far, 1 passing, 2 here. */
  ride: number;
  /** Times each one-shot has been played. A new number replays it. */
  strums: number;
  caps: number;
  snaps: number;
  reps: number;
};

export type StoryActions = {
  trot: () => void;
  trotDone: () => void;
  callHorse: () => void;
  toggle: (what: "suit" | "workOpen") => void;
  setMix: (level: keyof MixLevels, value: number) => void;
  strum: () => void;
  throwCap: () => void;
  snap: () => void;
  rep: () => void;
  revDown: (touch: boolean) => void;
  revUp: () => void;
  revTap: (alone: boolean) => void;
};

export type CardProps = { copy: number; story: Story; act: StoryActions };

const HALF = "w-[calc((var(--h)-var(--g))/2)]";
const SHAPE = {
  small: HALF,
  big: "row-span-2 w-[var(--h)]",
  wide: "row-span-2 w-[calc(100vw-2rem)] sm:w-[calc(var(--h)*1.42)]",
  tall: "row-span-2 w-[calc(var(--h)*0.82)]",
};
const SIZES = {
  small: "(min-width: 768px) 17rem, 11rem",
  big: "(min-width: 768px) 34rem, 21rem",
  wide: "(min-width: 768px) 48rem, 30rem",
  tall: "(min-width: 768px) 28rem, 18rem",
};

const CARD =
  "group relative isolate block h-full overflow-hidden rounded-[18px] text-left";
const PRESS =
  "cursor-pointer focus-visible:outline-2 focus-visible:outline-fg focus-visible:outline-offset-2";
// Pine-tinted, so oatmeal type holds contrast on any photo.
const SCRIM_FOOT =
  "bg-[linear-gradient(180deg,rgba(31,59,46,0)_52%,rgba(31,59,46,0.88)_100%)]";
const SCRIM_TOP =
  "bg-[linear-gradient(180deg,rgba(31,59,46,0.72)_0%,rgba(31,59,46,0)_30%)]";
const SCRIM_BOTH =
  "bg-[linear-gradient(180deg,rgba(31,59,46,0.72)_0%,rgba(31,59,46,0)_26%,rgba(31,59,46,0)_70%,rgba(31,59,46,0.82)_100%)]";

const HINT =
  "font-hand text-[clamp(1.0625rem,calc(var(--h)*0.036),1.25rem)] leading-[1.15]";
const CAPTION =
  "absolute inset-x-3 bottom-3 text-xs leading-tight md:inset-x-4 md:bottom-3.5 md:text-base";

function Photo({
  src,
  alt,
  sizes,
  position,
  className = "",
}: {
  src: string;
  alt: string;
  sizes: string;
  position?: string;
  className?: string;
}) {
  return (
    <Image
      src={`/images/about/${src}.webp`}
      alt={alt}
      fill
      sizes={sizes}
      draggable={false}
      className={`object-cover ${className}`}
      style={position ? { objectPosition: position } : undefined}
    />
  );
}

function City({ children }: { children: string }) {
  return (
    <h3 className="pointer-events-none absolute bottom-4 left-4 font-display text-[min(calc(var(--h)*0.16),3rem)] text-fg leading-none tracking-tight md:bottom-5 md:left-6">
      {children}
    </h3>
  );
}

// A goal crossed off the list. The pen line draws each time the words come
// into view. Same stroke as the GT650 note on /preview/v5.5.
function Goal({ children }: { children: string }) {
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
      { threshold: [0, 1] },
    );
    watcher.observe(el);
    return () => watcher.disconnect();
  }, []);
  return (
    <span className="absolute top-4 right-4 md:top-5 md:right-6">
      <s
        ref={ref}
        data-struck={struck}
        className="bento-done relative inline-block whitespace-nowrap font-hand text-[clamp(1.25rem,calc(var(--h)*0.05),1.6875rem)] text-fg leading-[1.1] no-underline"
      >
        <span className="sr-only">Done: </span>
        {children}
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
    </span>
  );
}

// A blank print for a photo Megh has yet to send. Swap for <Photo> before launch.
function BlankPrint({
  className = "",
  label = "Photo to come",
}: {
  className?: string;
  label?: string;
}) {
  return (
    <span
      className={`absolute top-[9%] left-1/2 flex h-[58%] w-[62%] md:top-[12%] md:h-[62%] md:w-[66%] flex-col rounded-[4px] bg-bg-elevated p-[4%] pb-[11%] shadow-md ${className}`}
    >
      <span className="grid flex-1 place-items-center rounded-[4px] border border-border bg-bg px-1 text-center font-mono text-[9px] text-fg-muted uppercase leading-relaxed tracking-[0.12em] md:text-[10px]">
        {label}
      </span>
    </span>
  );
}

// ---------- Lucknow ----------

export function Farm({ copy, story, act }: CardProps) {
  return (
    <div className={`tone-pine ${CARD} ${SHAPE.wide} bg-bg`}>
      <div className="story-scene">
        <Photo src="story/farm" alt="" sizes={SIZES.wide} />
        <button
          type="button"
          aria-label="Tap the horse to make it trot"
          tabIndex={copy ? -1 : undefined}
          onClick={act.trot}
          className="absolute bottom-[20%] left-[33%] z-1 w-[21%] cursor-pointer touch-manipulation rounded-[18px] text-[#0e1c16] focus-visible:outline-2 focus-visible:outline-fg focus-visible:outline-offset-2"
        >
          <span
            className={`block ${story.trotting ? "story-trot story-go" : ""}`}
            onAnimationEnd={(e) => {
              if (e.animationName === "story-trot") act.trotDone();
            }}
          >
            <Horse className="block w-full overflow-visible" />
          </span>
        </button>
        <div className="pointer-events-none absolute inset-0 z-2">
          <Photo src="story/farm-grass" alt="" sizes={SIZES.wide} />
        </div>
      </div>
      <div className="pointer-events-none absolute inset-0 z-3 text-fg">
        <City>Lucknow</City>
        <span
          className={`absolute right-4 bottom-5 md:right-6 md:bottom-7 ${HINT} max-sm:right-auto max-sm:bottom-auto max-sm:top-4 max-sm:left-4`}
        >
          Tap the horse
        </span>
      </div>
    </div>
  );
}

// The same ride, three pictures: facing away, passing by, right here.
const RIDE = ["farm-away", "farm-side", "farm-front"];

export function FarmRide({ copy, story, act }: CardProps) {
  return (
    <button
      type="button"
      aria-label={`Megh riding a horse at the farm, photo ${story.ride + 1} of ${RIDE.length}. Tap for the next one.`}
      tabIndex={copy ? -1 : undefined}
      onClick={act.callHorse}
      className={`tone-pine ${CARD} ${PRESS} ${SHAPE.tall} bg-bg text-fg`}
    >
      {RIDE.map((src, i) => (
        <Photo
          key={src}
          src={src}
          alt=""
          sizes={SIZES.tall}
          className={`transition-opacity duration-700 motion-reduce:transition-none ${
            i <= story.ride ? "opacity-100" : "opacity-0"
          }`}
        />
      ))}
      <span className={`absolute inset-0 ${SCRIM_FOOT}`} />
      <span className={CAPTION}>Farm days</span>
      <span
        className={`absolute right-3 bottom-3 md:right-4 md:bottom-3.5 ${HINT}`}
      >
        {story.ride === RIDE.length - 1 ? "Send it back" : "Call the horse"}
      </span>
    </button>
  );
}

export const Channel = ({ copy }: CardProps) => (
  <SongLink
    duplicate={copy > 0}
    className={`${CARD} ${PRESS} ${SHAPE.small} bg-highlight text-fg`}
  >
    <span className="absolute top-[6%] left-1/2 aspect-[4/5] h-[54%] md:h-[66%] -translate-x-1/2 -rotate-2 rounded-[4px] bg-bg-elevated p-[2.5%] shadow-md">
      <span className="relative block size-full overflow-hidden rounded-[4px]">
        <SongPhotos sizes="(min-width: 768px) 10rem, 7rem" />
      </span>
    </span>
    <span className={CAPTION}>
      Started a YouTube channel
      <span className="block text-[10px] md:text-xs">
        Someone to Me, acoustic
      </span>
    </span>
  </SongLink>
);

export function LilacSuit({ copy, story, act }: CardProps) {
  return (
    <button
      type="button"
      aria-pressed={story.suit}
      aria-label="Megh in a lilac suit. Tap for the second photo."
      tabIndex={copy ? -1 : undefined}
      onClick={() => act.toggle("suit")}
      className={`${CARD} ${PRESS} ${SHAPE.small}`}
    >
      <Photo
        src="lilac-suit-adjust"
        alt=""
        sizes={SIZES.small}
        position="50% 8%"
      />
      <Photo
        src="lilac-suit"
        alt=""
        sizes={SIZES.small}
        position="50% 8%"
        className={`transition-opacity duration-700 motion-reduce:transition-none ${
          story.suit ? "opacity-100" : "opacity-0"
        }`}
      />
    </button>
  );
}

// ---------- Goa ----------

const FADERS = [
  ["lights", "Lights"],
  ["sound", "Sound"],
  ["crowd", "Crowd"],
] as const;

export function Backstage({ copy, story, act }: CardProps) {
  const { lights, sound, crowd } = story.mix;
  const showtime = lights > 0.8 && sound > 0.8 && crowd > 0.8;
  return (
    <div className={`tone-pine ${CARD} ${SHAPE.wide} bg-[#0e1c16] text-fg`}>
      <div className="story-scene" data-beat={sound > 0 ? "true" : undefined}>
        <Photo src="story/stage" alt="" sizes={SIZES.wide} />
        <div className="absolute inset-0" style={{ opacity: lights }}>
          <Photo
            src="story/stage-lit"
            alt=""
            sizes={SIZES.wide}
            className="story-lit"
          />
        </div>
        <svg
          viewBox="0 0 1536 1080"
          aria-hidden="true"
          className="absolute inset-0 size-full text-fg-subtle"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          style={{ "--level": sound } as React.CSSProperties}
        >
          {[167, 1369].flatMap((x) =>
            [423, 529, 635].map((y) => (
              <g key={`${x}-${y}`} className="story-cone" opacity="0.7">
                <circle cx={x} cy={y} r="40" />
                <circle cx={x} cy={y} r="27" />
                <circle cx={x} cy={y} r="11" fill="currentColor" />
              </g>
            )),
          )}
        </svg>
        <div
          className="absolute inset-x-0 bottom-0 h-[51.85%]"
          style={{ transform: `translateY(${(1 - crowd) * 78}%)` }}
        >
          <div className={`relative size-full ${showtime ? "story-jump" : ""}`}>
            <Photo src="story/crowd" alt="" sizes={SIZES.wide} />
          </div>
        </div>
      </div>
      <p className="pointer-events-none absolute top-4 left-4 text-[clamp(0.9375rem,calc(var(--h)*0.038),1.25rem)] leading-tight md:top-5 md:left-6">
        <span className="font-medium">Backstage</span>
        <br />
        Chief coordinator, 54+ crew
      </p>
      <p
        aria-live={copy ? undefined : "polite"}
        className={`pointer-events-none absolute max-w-[8rem] sm:top-5 sm:right-6 sm:max-w-none max-sm:bottom-[24%] max-sm:left-4 ${HINT}`}
      >
        {showtime ? "That's a Waves night" : "Run the show"}
      </p>
      <City>Goa</City>
      <div className="absolute right-3 bottom-3 flex gap-1 rounded-[12px] border border-border bg-bg-elevated/90 px-2 pt-3 pb-2 shadow-md md:right-4 md:bottom-4 md:px-3">
        {FADERS.map(([key, label]) => (
          <label
            key={key}
            className="grid w-12 justify-items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.08em] md:w-14"
          >
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(story.mix[key] * 100)}
              onChange={(e) => act.setMix(key, Number(e.target.value) / 100)}
              tabIndex={copy ? -1 : undefined}
              className="story-fader"
              style={
                { "--fill": `${story.mix[key] * 100}%` } as React.CSSProperties
              }
            />
            {label}
          </label>
        ))}
      </div>
    </div>
  );
}

export function OpenMic({ copy, story, act }: CardProps) {
  return (
    <button
      type="button"
      aria-label="Megh on guitar at an open mic. Tap to strum."
      tabIndex={copy ? -1 : undefined}
      onClick={act.strum}
      className={`tone-pine ${CARD} ${PRESS} ${SHAPE.small} text-fg`}
    >
      <Photo src="guitar" alt="" sizes={SIZES.small} position="50% 40%" />
      {/* Laid over the strings in the photo. New photo, new lines. */}
      {story.strums > 0 && (
        <svg
          key={story.strums}
          viewBox="0 0 100 100"
          aria-hidden="true"
          className="story-strings absolute inset-0 size-full"
        >
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <path
              key={i}
              d={`M38 ${69.5 + i * 1.5}L100 ${51 + i * 1.25}`}
              style={{ animationDelay: `${i * 40}ms` }}
              fill="none"
              stroke="currentColor"
              strokeWidth="0.45"
            />
          ))}
        </svg>
      )}
      <span className={`absolute inset-0 ${SCRIM_FOOT}`} />
      <span className={CAPTION}>Open mic, give it a strum</span>
    </button>
  );
}

export function Convocation({ copy, story, act }: CardProps) {
  return (
    <button
      type="button"
      aria-label="Megh at the BITS Pilani convocation. Tap to throw the cap."
      tabIndex={copy ? -1 : undefined}
      onClick={act.throwCap}
      className={`tone-pine ${CARD} ${PRESS} ${SHAPE.small} text-fg`}
    >
      <Photo src="goa-convocation" alt="" sizes={SIZES.small} />
      <span className={`absolute inset-0 ${SCRIM_FOOT}`} />
      {story.caps > 0 && (
        <svg
          key={story.caps}
          viewBox="0 0 100 70"
          aria-hidden="true"
          className="story-cap absolute top-[13%] left-[26%] w-[42%]"
        >
          <path fill="#0e1c16" d="M25 33v17q25 13 50 0V33z" />
          <path fill="var(--bg)" d="M50 9l47 19-47 19L3 28z" />
          <path
            fill="var(--bg-elevated)"
            d="M50 9l47 19-6 2.4L50 14 9 30.4 3 28z"
          />
          <path
            fill="none"
            stroke="var(--highlight)"
            strokeWidth="2"
            d="M50 28l33 8v18"
          />
          <path fill="var(--highlight)" d="M80.5 53h5l1.5 12h-8z" />
        </svg>
      )}
      <span className={CAPTION}>BITS Pilani</span>
    </button>
  );
}

function PrintCard({ caption }: { caption: string }) {
  return (
    <div
      className={`${CARD} ${SHAPE.small} bg-bg-elevated text-fg ring-1 ring-border ring-inset`}
    >
      <BlankPrint className="-translate-x-1/2 -rotate-2" />
      <span className={CAPTION}>{caption}</span>
    </div>
  );
}

function PhotoCard({
  src,
  alt,
  position,
  caption,
  place = false,
}: {
  src: string;
  alt: string;
  position: string;
  caption: string;
  /** The caption names a place: give it a map pin. */
  place?: boolean;
}) {
  return (
    <div className={`tone-pine ${CARD} ${SHAPE.small} text-fg`}>
      <Photo src={src} alt={alt} sizes={SIZES.small} position={position} />
      <span className={`absolute inset-0 ${SCRIM_FOOT}`} />
      <span className={CAPTION}>
        {place ? <PlacePin>{caption}</PlacePin> : caption}
      </span>
    </div>
  );
}

export const Crew = () => (
  <PhotoCard
    src="backstage-crew"
    alt="The Backstage crew in matching black polo shirts, three rows deep."
    position="50% 50%"
    caption="The Backstage crew"
  />
);

export const Techie = () => (
  <div className={`tone-pine ${CARD} ${SHAPE.tall} text-fg`}>
    <Photo
      src="backstage-techie"
      alt="Megh from behind, filming a stage on a phone, in a black T-shirt that says Techie and Megh."
      sizes={SIZES.tall}
    />
    <span className="absolute inset-0 bg-[linear-gradient(180deg,rgba(31,59,46,0)_80%,rgba(31,59,46,0.88)_100%)]" />
    <span className={CAPTION}>Backstage, on duty</span>
  </div>
);

export const Friends = () => (
  <PhotoCard
    src="goa-friends"
    alt="Four friends, arms around each other, in front of a red jeep on campus."
    position="50% 60%"
    caption="College friends"
  />
);

export const Street = () => (
  <PhotoCard
    src="goa-street"
    alt="Megh with a crochet tote bag, between a yellow and a blue Goan house."
    position="50% 60%"
    caption="Fontainhas, Panaji"
    place
  />
);

// TODO: photo of Megh with colleagues.
export const WorkCrew = () => <PrintCard caption="The work crew" />;

export const Diwali = () => (
  <PhotoCard
    src="evening-nehru"
    alt="Megh in a blue kurta and Nehru jacket under string lights at BITS Goa."
    position="50% 20%"
    caption="Diwali on campus"
  />
);

// ---------- Bangalore ----------

// The four case studies, as their own cover art. `closed` is the pile.
const WORK = [
  {
    slug: "product-led-seo-engine",
    label: "Organic Growth Engine",
    position: "50% 0%",
    closed: "translate-x-[24%] translate-y-[22%] rotate-6",
    open: "translate-x-0 translate-y-0 -rotate-2",
  },
  {
    slug: "freshdesk-support-stack",
    label: "Support at Scale",
    position: "50% 78%",
    closed: "translate-x-[-26%] translate-y-[16%] -rotate-9",
    open: "translate-x-0 translate-y-0 rotate-2",
  },
  {
    slug: "ultra-web-platform",
    label: "Beyond Mobile",
    position: "50% 82%",
    closed: "translate-x-[28%] translate-y-[-24%] -rotate-3",
    open: "translate-x-0 translate-y-0 rotate-1",
  },
  {
    slug: "ai-call-analysis-pipeline",
    label: "AI Call Analysis Pipeline",
    position: "50% 50%",
    closed: "translate-x-[-30%] translate-y-[-30%] rotate-2",
    open: "translate-x-0 translate-y-0 -rotate-1",
  },
];

export function FirstJob({ copy, story, act }: CardProps) {
  return (
    <button
      type="button"
      aria-expanded={story.workOpen}
      aria-label="Done: get my first PM job. Tap to spread out the work: Organic Growth Engine, Support at Scale, Beyond Mobile, AI Call Analysis Pipeline."
      tabIndex={copy ? -1 : undefined}
      onClick={() => act.toggle("workOpen")}
      className={`tone-pine ${CARD} ${PRESS} ${SHAPE.big} bg-bg text-fg`}
    >
      <span className="absolute inset-x-[12%] top-[14%] grid h-[64%] grid-cols-2 gap-[4%]">
        {WORK.map((w) => (
          <span
            key={w.slug}
            className={`tone-oat flex min-h-0 flex-col rounded-[8px] bg-bg-elevated p-1.5 text-fg shadow-md transition-transform duration-500 ease-[cubic-bezier(0.22,0.61,0.36,1)] motion-reduce:transition-none md:p-2 ${
              story.workOpen ? w.open : w.closed
            }`}
          >
            <span className="relative min-h-0 flex-1 overflow-hidden rounded-[4px]">
              <Image
                src={`/images/work/${w.slug}/cover.webp`}
                alt=""
                fill
                sizes="(min-width: 768px) 13rem, 8rem"
                draggable={false}
                className="object-cover"
                style={{ objectPosition: w.position }}
              />
            </span>
            <span className="line-clamp-2 pt-1.5 text-[0.625rem] leading-tight md:pt-2 md:text-sm">
              {w.label}
            </span>
          </span>
        ))}
      </span>
      <Goal>Get my first PM job</Goal>
      <span
        className={`absolute top-4 left-4 md:top-5 md:left-6 ${HINT} transition-opacity duration-150 ${
          story.workOpen ? "opacity-0" : ""
        }`}
      >
        Open it up
      </span>
      <City>Bangalore</City>
    </button>
  );
}

const isPressKey = (key: string) => key === " " || key === "Enter";

export function Bike({ copy, act }: CardProps) {
  return (
    <button
      type="button"
      aria-label="Done: own a GT650. Press and hold to twist the throttle."
      tabIndex={copy ? -1 : undefined}
      onPointerDown={(e) => {
        if (e.button === 0) act.revDown(e.pointerType === "touch");
      }}
      onPointerUp={act.revUp}
      onPointerCancel={act.revUp}
      onPointerLeave={act.revUp}
      onBlur={act.revUp}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if (!isPressKey(e.key)) return;
        e.preventDefault();
        if (!e.repeat) act.revDown(false);
      }}
      onKeyUp={(e) => {
        if (isPressKey(e.key)) act.revUp();
      }}
      // Quick taps, and screen readers, which click with no pointer behind it.
      onClick={(e) => {
        act.revTap(e.detail === 0);
      }}
      className={`tone-pine ${CARD} ${PRESS} ${SHAPE.big} select-none text-fg [-webkit-touch-callout:none]`}
    >
      <span className="story-shake absolute inset-0">
        <Photo src="gt650" alt="" sizes={SIZES.big} position="50% 70%" />
      </span>
      <span className={`absolute inset-0 ${SCRIM_BOTH}`} />
      {/* Runs up to the throttle hand in the photo. New photo, new arrow. */}
      <svg
        viewBox="0 0 100 100"
        aria-hidden="true"
        className="absolute inset-0 size-full"
        fill="none"
        stroke="currentColor"
        strokeWidth="0.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M13 84C7 70 10 55 22 47M16.5 47.5L22.5 46.7L21.5 52.5" />
      </svg>
      <Goal>Own a GT650</Goal>
      <span className={`absolute bottom-5 left-4 md:left-6 ${HINT}`}>
        Twist the throttle, hold it
      </span>
    </button>
  );
}

export function Pondy({ copy, story, act }: CardProps) {
  // Each tap takes a photo: a flash, then the next one from the trip.
  const shown = story.snaps % PONDY_TRIP.length;
  return (
    <button
      type="button"
      aria-label={`Done: ride to Pondy. Photo ${shown + 1} of ${PONDY_TRIP.length}: ${PONDY_TRIP[shown].alt} Tap for the next one.`}
      tabIndex={copy ? -1 : undefined}
      onClick={act.snap}
      className={`tone-pine ${CARD} ${PRESS} ${SHAPE.tall} bg-bg text-fg`}
    >
      <Photo src="story/pondy" alt="" sizes={SIZES.tall} />
      <span className="story-ride absolute bottom-[9.5%] left-[11%] w-[40%] text-[#0e1c16]">
        <BikeRider className="block w-full overflow-visible" />
      </span>
      <span className={`absolute inset-0 ${SCRIM_TOP}`} />
      <Goal>Ride to Pondy</Goal>
      <span
        key={`print-${story.snaps}`}
        className={`absolute right-3 bottom-3 aspect-square w-[34%] overflow-hidden rounded-full border-4 border-fg md:right-4 md:bottom-4 ${
          story.snaps > 0 ? "story-pump" : ""
        }`}
      >
        {PONDY_TRIP.map((photo, i) => (
          <Image
            key={photo.src}
            src={photo.src}
            alt=""
            fill
            sizes="(min-width: 768px) 10rem, 6rem"
            draggable={false}
            className={`object-cover ${i === shown ? "" : "opacity-0"}`}
            style={{ objectPosition: photo.position }}
          />
        ))}
      </span>
      {story.snaps > 0 && (
        <span
          key={`flash-${story.snaps}`}
          className="story-flash pointer-events-none absolute inset-0 bg-fg opacity-0"
        />
      )}
    </button>
  );
}

export function Hyrox({ copy, story, act }: CardProps) {
  const { reps } = story;
  return (
    <button
      type="button"
      aria-label="Done: finish a HYROX. Delhi 2026. Tap for a rep."
      tabIndex={copy ? -1 : undefined}
      onClick={act.rep}
      className={`tone-pine ${CARD} ${PRESS} ${SHAPE.big} text-fg`}
    >
      <span
        key={reps}
        className={`absolute inset-0 ${reps > 0 ? "story-flex" : ""}`}
      >
        <Photo src="hyrox" alt="" sizes={SIZES.big} position="50% 40%" />
      </span>
      <span className={`absolute inset-0 ${SCRIM_BOTH}`} />
      <Goal>Finish a HYROX</Goal>
      <span
        aria-live={copy ? undefined : "polite"}
        className={`absolute bottom-5 left-4 md:left-6 ${HINT}`}
      >
        {reps === 0
          ? "Delhi 2026. Tap for a rep"
          : `${reps} ${reps === 1 ? "rep" : "reps"}${reps > 9 ? ". Ready for Noida" : ""}`}
      </span>
    </button>
  );
}

// Midnight on race day, in India.
const NOIDA = "2027-01-17T00:00:00+05:30";
const pad = (n: number) => String(n).padStart(2, "0");

export function Noida() {
  // Worked out in the browser, since the page is prerendered. Before that, and
  // once the race is over, the card shows the plain date.
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    const tick = () =>
      setLeft(Math.floor((Date.parse(NOIDA) - Date.now()) / 1000));
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, []);

  let big: ReactNode = 17;
  let line = "January 2027";
  if (left !== null && left > 0) {
    const days = Math.floor(left / 86_400);
    big = days;
    line = `${days === 1 ? "day" : "days"} ${pad(Math.floor(left / 3600) % 24)}h ${pad(Math.floor(left / 60) % 60)}m ${pad(left % 60)}s`;
  } else if (left !== null && left > -86_400) line = "Race day";

  return (
    <div
      className={`${CARD} ${SHAPE.small} flex flex-col bg-bg-elevated text-fg ring-1 ring-border ring-inset`}
    >
      <p className="tone-pine flex items-center gap-2 bg-bg px-3 py-2 text-fg text-sm md:px-4 md:py-3 md:text-base">
        <span
          aria-hidden="true"
          className="bento-live relative inline-block size-1.5 rounded-full bg-highlight"
        />
        Noida next
      </p>
      <p className="flex flex-1 flex-col justify-center px-3 tabular-nums md:px-4">
        <span className="font-display font-medium text-[calc(var(--h)*0.15)] leading-none tracking-[-0.05em]">
          {big}
        </span>
        <span className="mt-1 whitespace-nowrap font-mono text-[10px] md:mt-2 md:text-sm">
          {line}
        </span>
      </p>
    </div>
  );
}
