"use client";

import Image from "next/image";
import {
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  Backstage,
  Bike,
  type CardProps,
  Convocation,
  Cousins,
  Crew,
  Diwali,
  Farm,
  FirstJob,
  Friends,
  Hyrox,
  LilacSuit,
  Noida,
  OpenMic,
  Pondy,
  type Story,
  type StoryActions,
  Street,
  WorkCrew,
} from "@/components/about-story/cards";
import { TRAVELLERS } from "@/components/about-story/silhouettes";
import { type FoldFlow, FoldLeadOut } from "@/components/fold-flow";
import { createStorySound, type StorySound } from "@/lib/story-sound";
import { useEngine } from "@/lib/use-engine";

// Fold 4 (story variant): person. Would I want to work with them?
// One sideways strip through three cities, with something to play with on most
// cards and a road under it. It drifts by itself and holds still while someone
// is using it (hover, touch, keyboard, engine running) or has pressed Pause.
// Swipe, drag and the arrow keys move it by hand.
// The strip is drawn twice, so it loops: near either end we jump by exactly
// one set, which looks identical. Sound starts only from a tap or a key.

const CITIES: { name: string; skyline: string; cards: Card[] }[] = [
  {
    name: "Lucknow",
    skyline: "lucknow",
    cards: [Farm, Cousins, LilacSuit],
  },
  {
    name: "Goa",
    skyline: "goa",
    cards: [Backstage, Crew, OpenMic, Convocation, Friends, Street, Diwali],
  },
  {
    name: "Bangalore",
    skyline: "bangalore",
    cards: [FirstJob, Bike, Pondy, Hyrox, Noida, WorkCrew],
  },
];
type Card = (props: CardProps) => ReactNode;

const START: Story = {
  trotting: false,
  grownUp: false,
  suit: false,
  workOpen: false,
  // House lights a little up, so the crew can be seen before anyone plays.
  mix: { lights: 0.35, sound: 0, crowd: 0 },
  strums: 0,
  caps: 0,
  snaps: 0,
  reps: 0,
};

// One trip round the loop, and how long the strip waits after a touch.
const LOOP_SECONDS = 100;
const TOUCH_WAIT_MS = 4000;
const SCROLL_WAIT_MS = 1500;

const prefersCalm = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function City({
  city,
  children,
}: {
  city: (typeof CITIES)[number];
  children: ReactNode;
}) {
  return (
    <li data-chapter aria-label={city.name} className="flex shrink-0 flex-col">
      <div className="grid grid-flow-col grid-rows-[repeat(2,calc((var(--h)-var(--g))/2))] gap-[var(--g)] px-[calc(var(--g)/2)] pt-1">
        {children}
      </div>
      <div className="relative mt-5 h-[84px] overflow-hidden md:h-[112px]">
        <Image
          src={`/images/about/story/skyline-${city.skyline}.webp`}
          alt=""
          fill
          sizes="(min-width: 768px) 2600px, 1600px"
          draggable={false}
          className="story-skyline object-cover object-bottom"
        />
      </div>
      <div className="h-7 bg-fg" />
    </li>
  );
}

export function AboutStory({ flow }: { flow?: FoldFlow } = {}) {
  const [story, setStory] = useState(START);
  const [chapter, setChapter] = useState(0);
  const [visible, setVisible] = useState(false);
  const [paused, setPaused] = useState(false);

  const header = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const firstSet = useRef<HTMLUListElement>(null);
  const traveller = useRef<HTMLDivElement>(null);
  const sound = useRef<StorySound | null>(null);
  const engine = useEngine(stage);

  // ---------- Sound ----------

  const wake = useCallback(() => {
    sound.current ??= createStorySound();
    void sound.current.ctx.resume();
    return sound.current;
  }, []);

  // The stage plays only while Goa is the chapter on screen.
  const { sound: soundLevel, crowd: crowdLevel } = story.mix;
  useEffect(() => {
    const on = visible && chapter === 1;
    sound.current?.mix({
      sound: on ? soundLevel : 0,
      crowd: on ? crowdLevel : 0,
    });
  }, [visible, chapter, soundLevel, crowdLevel]);

  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    let inView = false;
    const update = () => setVisible(inView && !document.hidden);
    const watcher = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      update();
    });
    watcher.observe(el);
    document.addEventListener("visibilitychange", update);
    return () => {
      watcher.disconnect();
      document.removeEventListener("visibilitychange", update);
      sound.current?.close();
      sound.current = null;
    };
  }, []);

  // ---------- Travel ----------

  const last = useRef(0);
  const resting = useRef<ReturnType<typeof setTimeout>>(undefined);

  /** Jump by one whole set. Both sets look the same, so nothing shows. */
  const jump = useCallback((sets: 1 | -1) => {
    const el = strip.current;
    const width = firstSet.current?.offsetWidth ?? 0;
    if (!el) return;
    el.scrollLeft += sets * width;
    last.current += sets * width;
  }, []);

  const chapterStarts = useCallback(() => {
    const set = firstSet.current;
    if (!set) return [];
    return [...set.querySelectorAll<HTMLElement>("[data-chapter]")].map(
      (c) => c.offsetLeft - set.offsetLeft,
    );
  }, []);

  useEffect(() => {
    const el = strip.current;
    const set = firstSet.current;
    const walker = traveller.current;
    const box = stage.current;
    if (!el || !set || !walker || !box) return;

    const sync = () => {
      const width = set.offsetWidth;
      // Only at the true ends, so a jump never cuts a glide short.
      if (el.scrollLeft > el.scrollWidth - el.clientWidth - 2) jump(-1);
      else if (el.scrollLeft < 1) jump(1);
      const x = el.scrollLeft;
      const moved = x - last.current;
      last.current = x;

      const at = (x + walker.offsetLeft + walker.offsetWidth / 2) % width;
      setChapter(chapterStarts().filter((start) => at >= start).length - 1);

      box.style.setProperty("--road", `${-x}px`);
      box.style.setProperty("--turn", `${x * 1.6}deg`);
      for (const card of box.querySelectorAll<HTMLElement>(".story-ride")) {
        const r = card.parentElement?.getBoundingClientRect();
        if (!r) continue;
        const offset = (window.innerWidth / 2 - r.left - r.width / 2) * 0.16;
        // Stays clear of the round photo on the right.
        const reach = r.width * 0.1;
        card.style.setProperty(
          "--ride",
          `${Math.max(-reach, Math.min(reach, offset)).toFixed(1)}px`,
        );
      }
      if (Math.abs(moved) > 0.1 && Math.abs(moved) < width / 2) {
        walker.dataset.slow = String(Math.abs(moved) < 3);
        walker.dataset.back = String(moved < 0);
        walker.classList.add("story-go");
        clearTimeout(resting.current);
        resting.current = setTimeout(
          () => walker.classList.remove("story-go"),
          180,
        );
      }
    };
    // Open with the first card in line with the heading, and the end of the
    // loop already fading out on its left.
    const text = header.current?.firstElementChild?.getBoundingClientRect();
    const inset = Math.min(text?.left ?? 0, window.innerWidth * 0.12);
    el.scrollLeft = set.offsetWidth - inset;
    last.current = el.scrollLeft;

    el.addEventListener("scroll", sync, { passive: true });
    const resize = new ResizeObserver(sync);
    resize.observe(set);
    return () => {
      el.removeEventListener("scroll", sync);
      resize.disconnect();
      clearTimeout(resting.current);
    };
  }, [jump, chapterStarts]);

  // ---------- Drift ----------

  useEffect(() => {
    const el = strip.current;
    const set = firstSet.current;
    const box = stage.current;
    if (!el || !set || !box || !visible || paused || prefersCalm()) return;

    let hovered = false;
    let focused = false;
    let touching = false;
    let waitUntil = 0;
    let at = el.scrollLeft;
    let then = performance.now();
    let frame = 0;

    const drift = (now: number) => {
      const dt = Math.min(0.05, (now - then) / 1000);
      then = now;
      // Someone else moved the strip (a swipe, a key, the loop): follow them.
      if (Math.abs(el.scrollLeft - at) > 1.5) {
        const looped =
          Math.abs(Math.abs(el.scrollLeft - at) - set.offsetWidth) < 3;
        at = el.scrollLeft;
        if (!looped) waitUntil = Math.max(waitUntil, now + SCROLL_WAIT_MS);
      }
      const revving = box.style.getPropertyValue("--rev") !== "";
      if (!hovered && !focused && !touching && !revving && now > waitUntil) {
        // Kept apart from scrollLeft, which some browsers round.
        at += (set.offsetWidth / LOOP_SECONDS) * dt;
        el.scrollLeft = at;
      }
      frame = requestAnimationFrame(drift);
    };
    frame = requestAnimationFrame(drift);

    const listeners = new AbortController();
    const on = { signal: listeners.signal, passive: true };
    // A tap on a phone also reports a hover, so count the mouse only.
    const hover = (inside: boolean) => (e: globalThis.PointerEvent) => {
      if (e.pointerType === "mouse") hovered = inside;
    };
    // Already under the mouse when Play is pressed or the fold scrolls in.
    el.addEventListener("pointermove", hover(true), on);
    el.addEventListener("pointerenter", hover(true), on);
    el.addEventListener("pointerleave", hover(false), on);
    // Keyboard focus only: a click also focuses, and should not hold for good.
    focused = el.matches(":focus-visible, :has(:focus-visible)");
    el.addEventListener(
      "focusin",
      (e) => {
        focused = (e.target as Element).matches(":focus-visible");
      },
      on,
    );
    el.addEventListener(
      "focusout",
      () => {
        focused = false;
      },
      on,
    );
    el.addEventListener(
      "touchstart",
      () => {
        touching = true;
      },
      on,
    );
    const lift = () => {
      touching = false;
      waitUntil = performance.now() + TOUCH_WAIT_MS;
    };
    el.addEventListener("touchend", lift, on);
    el.addEventListener("touchcancel", lift, on);
    return () => {
      cancelAnimationFrame(frame);
      listeners.abort();
    };
  }, [visible, paused]);

  // Have the engine recording ready before the bike comes round.
  const { load: loadEngine } = engine;
  useEffect(() => {
    if (visible) loadEngine();
  }, [visible, loadEngine]);

  const travelTo = (left: number) =>
    strip.current?.scrollTo({
      left,
      behavior: prefersCalm() ? "auto" : "smooth",
    });

  const step = (direction: 1 | -1) => {
    const el = strip.current;
    if (!el) return;
    const by = Math.min(el.clientWidth * 0.8, 620);
    // Make room first, so the whole glide fits before the end.
    if (direction < 0 && el.scrollLeft < by + 2) jump(1);
    if (
      direction > 0 &&
      el.scrollLeft + by > el.scrollWidth - el.clientWidth - 4
    )
      jump(-1);
    travelTo(el.scrollLeft + direction * by);
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.target instanceof HTMLInputElement) return;
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    step(e.key === "ArrowRight" ? 1 : -1);
  };

  // Drag with a mouse. Touch already scrolls by itself.
  const dragging = useRef(false);
  const onPointerDown = (e: PointerEvent) => {
    dragging.current = false;
    const el = strip.current;
    if (!el || e.target instanceof HTMLInputElement) return;
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    let from = e.clientX;
    const move = (m: globalThis.PointerEvent) => {
      const by = m.clientX - from;
      if (!dragging.current && Math.abs(by) < 6) return;
      if (!dragging.current) {
        dragging.current = true;
        engine.stop();
        el.dataset.dragging = "true";
      }
      from = m.clientX;
      if (by > 0 && el.scrollLeft <= by) jump(1);
      el.scrollLeft -= by;
    };
    const end = () => {
      delete el.dataset.dragging;
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
  };

  // ---------- Cards ----------

  const count = (key: "strums" | "caps" | "snaps" | "reps") =>
    setStory((s) => ({ ...s, [key]: s[key] + 1 }));

  const act: StoryActions = {
    trot: () => {
      if (!prefersCalm()) setStory((s) => ({ ...s, trotting: true }));
    },
    trotDone: () => setStory((s) => ({ ...s, trotting: false })),
    toggle: (what) => setStory((s) => ({ ...s, [what]: !s[what] })),
    setMix: (level, value) => {
      wake();
      setStory((s) => ({ ...s, mix: { ...s.mix, [level]: value } }));
    },
    strum: () => {
      wake().strum();
      count("strums");
    },
    throwCap: () => count("caps"),
    snap: () => {
      wake().shutter();
      count("snaps");
    },
    rep: () => count("reps"),
    revDown: engine.press,
    revUp: engine.release,
    revTap: engine.tap,
  };

  return (
    <section
      id="about"
      aria-labelledby="about-heading"
      className="overflow-hidden py-24 md:py-32"
    >
      {/* Fold 4: person. Would I want to work with them? */}
      <div ref={header} className="mx-auto max-w-6xl px-6 md:px-8">
        <div
          data-reveal
          className="grid gap-6 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] md:gap-12"
        >
          <div>
            <p className="mb-3 font-mono text-xs uppercase tracking-[0.24em] text-fg-muted">
              <span data-hl-word>
                {flow?.index ? `${flow.index} · About` : "About"}
              </span>
            </p>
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
              intersection. Founding PM at BondScanner, where I&apos;m making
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
        ref={stage}
        data-reveal
        className="story-stage relative mt-12 [--g:0.75rem] [--h:clamp(20rem,min(58svh,86vw),33.75rem)] md:mt-16 md:[--g:1rem]"
      >
        {/* biome-ignore lint/a11y/useSemanticElements: a scroll area, not a form group. */}
        <div
          ref={strip}
          role="group"
          // biome-ignore lint/a11y/noNoninteractiveTabindex: arrow keys scroll it.
          tabIndex={0}
          aria-label="My story in three cities. Scrolls sideways and loops."
          onKeyDown={onKeyDown}
          onPointerDown={onPointerDown}
          onDragStart={(e) => e.preventDefault()}
          // A drag that ends on a card is not a tap on it.
          onClickCapture={(e) => {
            if (!dragging.current) return;
            e.preventDefault();
            e.stopPropagation();
          }}
          className="story-strip flex overflow-x-auto focus-visible:outline-2 focus-visible:outline-fg focus-visible:-outline-offset-2"
        >
          {[0, 1].map((copy) => (
            <ul
              key={copy}
              ref={copy ? undefined : firstSet}
              aria-hidden={copy ? true : undefined}
              className="flex shrink-0"
            >
              {CITIES.map((city) => (
                <City key={city.name} city={city}>
                  {city.cards.map((CardView, i) => (
                    <CardView
                      // biome-ignore lint/suspicious/noArrayIndexKey: fixed list.
                      key={i}
                      copy={copy}
                      story={story}
                      act={act}
                    />
                  ))}
                </City>
              ))}
            </ul>
          ))}
        </div>
        <div
          aria-hidden="true"
          className="story-road pointer-events-none absolute inset-x-0 bottom-[13px] h-0.5"
        />
        <div
          ref={traveller}
          aria-hidden="true"
          className="pointer-events-none absolute bottom-[15px] left-[24%] w-20 text-fg data-[back=true]:-scale-x-100 md:w-26"
        >
          {TRAVELLERS.map((Traveller, i) => (
            <div
              key={CITIES[i].name}
              className={
                chapter === i ? (i === 1 ? "mx-auto w-[56%]" : "") : "hidden"
              }
            >
              <Traveller />
            </div>
          ))}
        </div>
      </div>

      <div className="mx-auto mt-6 flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 md:mt-8 md:px-8">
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
