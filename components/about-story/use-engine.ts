import { type RefObject, useEffect, useMemo, useRef } from "react";
import {
  type EngineSound,
  IDLE_RPM,
  startEngine,
  TOP_RPM,
} from "@/lib/engine-sound";

// The whole bike card is the throttle here. Same engine and the same feel as
// components/throttle.tsx, which keeps its own copy because it is a dot on a
// drifting strip. Writes --rev (0 to 1) and --jolt (-1 to 1) on `target`.

// Shortest rev, so a quick tap still gives a proper blip.
const TAP_MS = 420;
// Phones allow sound only once the first touch ends, so that touch is
// followed by a longer blip instead of silence.
const UNLOCK_MS = 1100;
// A finger that starts a swipe on the card should not rev the bike.
const SWIPE_MS = 130;

export function useEngine(target: RefObject<HTMLElement | null>) {
  const stopRef = useRef<() => void>(undefined);

  const controls = useMemo(() => {
    let ctx: AudioContext | null = null;
    let engine: EngineSound | null = null;
    let frame = 0;
    let letGo: ReturnType<typeof setTimeout> | undefined;
    let pending: ReturnType<typeof setTimeout> | undefined;
    let held = false;
    let rpm = IDLE_RPM;
    let load = 0;
    let since = 0;

    const stop = () => {
      cancelAnimationFrame(frame);
      clearTimeout(letGo);
      clearTimeout(pending);
      pending = undefined;
      engine?.stop();
      engine = null;
      held = false;
      target.current?.style.removeProperty("--rev");
      target.current?.style.removeProperty("--jolt");
    };
    stopRef.current = () => {
      stop();
      void ctx?.close();
      ctx = null;
    };

    const start = () => {
      ctx ??= new AudioContext();
      void ctx.resume();
      clearTimeout(letGo);
      held = true;
      since = performance.now();
      if (engine) return;
      engine = startEngine(ctx);
      rpm = IDLE_RPM;
      load = 0;
      let last = performance.now();
      let resting = 0;
      const run = (now: number) => {
        const dt = Math.min(0.05, Math.max(0, now - last) / 1000);
        last = now;
        const goal = held ? TOP_RPM : IDLE_RPM;
        rpm += (goal - rpm) * (1 - Math.exp(-dt / (held ? 0.55 : 0.5)));
        // Bounce off the rev limiter.
        if (held && rpm > TOP_RPM - 120) rpm -= 260 * Math.random();
        load += ((held ? 1 : 0) - load) * (1 - Math.exp(-dt / 0.08));
        const revs = Math.max(0, (rpm - IDLE_RPM) / (TOP_RPM - IDLE_RPM));
        resting = !held && revs < 0.03 ? resting + dt : 0;
        const volume = 1 - Math.max(0, resting - 0.5) / 0.7;
        if (volume <= 0) {
          stop();
          return;
        }
        engine?.set(rpm, load, volume);
        target.current?.style.setProperty("--rev", revs.toFixed(3));
        target.current?.style.setProperty(
          "--jolt",
          (Math.random() * 2 - 1).toFixed(2),
        );
        frame = requestAnimationFrame(run);
      };
      frame = requestAnimationFrame(run);
    };

    const press = (touch: boolean) => {
      clearTimeout(pending);
      if (touch) {
        pending = setTimeout(() => {
          pending = undefined;
          start();
        }, SWIPE_MS);
      } else start();
    };

    const release = () => {
      clearTimeout(pending);
      pending = undefined;
      if (!held) return;
      const locked = ctx?.state !== "running";
      void ctx?.resume();
      const wait = locked
        ? UNLOCK_MS
        : Math.max(0, TAP_MS - (performance.now() - since));
      clearTimeout(letGo);
      letGo = setTimeout(() => {
        held = false;
      }, wait);
    };

    return {
      press,
      release,
      tap: () => {
        start();
        release();
      },
      stop,
    };
  }, [target]);

  useEffect(() => {
    const onHide = () => {
      if (document.hidden) controls.stop();
    };
    document.addEventListener("visibilitychange", onHide);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      stopRef.current?.();
    };
  }, [controls]);

  return controls;
}
