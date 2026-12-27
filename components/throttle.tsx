"use client";

import { type KeyboardEvent, useEffect, useRef } from "react";
import {
  type EngineSound,
  IDLE_RPM,
  startEngine,
  TOP_RPM,
} from "@/lib/engine-sound";

// Press and hold the dot on the handlebar and the engine revs. It is silent
// until someone presses, and fades out about two seconds after they let go.
// `--rev` (0 to 1) on the button drives the glow around the dot. `data-live`
// holds the drifting strip still while there is sound.

// Shortest rev, so a quick tap still gives a proper blip.
const TAP_MS = 420;
// Phones allow sound only once the first touch ends, so that touch is
// followed by a longer blip instead of silence.
const UNLOCK_MS = 1100;

let sharedContext: AudioContext | null = null;

const isPressKey = (e: KeyboardEvent) => e.key === " " || e.key === "Enter";

export function Throttle({ duplicate }: { duplicate: boolean }) {
  const button = useRef<HTMLButtonElement>(null);
  const engine = useRef<EngineSound | null>(null);
  const frame = useRef(0);
  const letGo = useRef<ReturnType<typeof setTimeout>>(undefined);
  const state = useRef({ held: false, rpm: IDLE_RPM, load: 0, since: 0 });

  const silence = () => {
    cancelAnimationFrame(frame.current);
    clearTimeout(letGo.current);
    engine.current?.stop();
    engine.current = null;
    state.current.held = false;
    button.current?.style.removeProperty("--rev");
    button.current?.removeAttribute("data-live");
  };

  // biome-ignore lint/correctness/useExhaustiveDependencies: `silence` only touches refs; run once.
  useEffect(() => {
    const onHide = () => {
      if (document.hidden) silence();
    };
    document.addEventListener("visibilitychange", onHide);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      silence();
    };
  }, []);

  const press = () => {
    sharedContext ??= new AudioContext();
    void sharedContext.resume();
    clearTimeout(letGo.current);
    const s = state.current;
    s.held = true;
    s.since = performance.now();
    if (engine.current) return;

    engine.current = startEngine(sharedContext);
    s.rpm = IDLE_RPM;
    s.load = 0;
    button.current?.setAttribute("data-live", "true");
    let last = performance.now();
    let resting = 0;
    const run = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, now - last) / 1000);
      last = now;
      const goal = s.held ? TOP_RPM : IDLE_RPM;
      s.rpm += (goal - s.rpm) * (1 - Math.exp(-dt / (s.held ? 0.55 : 0.5)));
      // Bounce off the rev limiter.
      if (s.held && s.rpm > TOP_RPM - 120) s.rpm -= 260 * Math.random();
      s.load += ((s.held ? 1 : 0) - s.load) * (1 - Math.exp(-dt / 0.08));
      const revs = Math.max(0, (s.rpm - IDLE_RPM) / (TOP_RPM - IDLE_RPM));
      resting = !s.held && revs < 0.03 ? resting + dt : 0;
      const volume = 1 - Math.max(0, resting - 0.5) / 0.7;
      if (volume <= 0) {
        silence();
        return;
      }
      engine.current?.set(s.rpm, s.load, volume);
      button.current?.style.setProperty("--rev", revs.toFixed(3));
      frame.current = requestAnimationFrame(run);
    };
    frame.current = requestAnimationFrame(run);
  };

  const release = () => {
    const s = state.current;
    if (!s.held) return;
    const locked = sharedContext?.state !== "running";
    void sharedContext?.resume();
    const wait = locked
      ? UNLOCK_MS
      : Math.max(0, TAP_MS - (performance.now() - s.since));
    clearTimeout(letGo.current);
    letGo.current = setTimeout(() => {
      s.held = false;
    }, wait);
  };

  return (
    <button
      ref={button}
      type="button"
      aria-label="Twist the throttle. Press and hold to rev the engine."
      // The strip is drawn twice; the copy is for the eye and the pointer only.
      tabIndex={duplicate ? -1 : undefined}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        press();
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
        if (!e.repeat) press();
      }}
      onKeyUp={(e) => {
        if (!isPressKey(e)) return;
        e.preventDefault();
        release();
      }}
      // Screen readers send a click with no pointer or key behind it.
      onClick={(e) => {
        if (e.detail !== 0) return;
        press();
        release();
      }}
      className="bento-throttle pointer-events-none absolute bottom-0 left-0 h-[64%] w-[66%] select-none rounded-[18px] text-fg"
    >
      {/* Sits on the throttle hand in the GT650 photo. New photo, new spot. */}
      <span
        aria-hidden="true"
        className="pointer-events-auto absolute top-[20.3%] left-[44.2%] grid size-14 -translate-x-1/2 -translate-y-1/2 cursor-pointer touch-none place-items-center rounded-full"
      >
        <span className="bento-throttle-dot relative size-3 rounded-full bg-fg" />
      </span>
      <svg
        viewBox="0 0 50 100"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="absolute top-[27%] left-[14%] h-[51%] w-[26%] overflow-visible"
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
