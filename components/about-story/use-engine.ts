import { type RefObject, useEffect, useMemo, useRef } from "react";
import {
  type EngineClip,
  loadEngineClip,
  playEngineClip,
} from "@/lib/engine-clip";

// The whole bike card is the throttle, and it plays the real recording
// (lib/engine-clip.ts). A tap gives one rev, a hold keeps revving, and letting
// go finishes the rev it is in. Writes --rev (0 to 1) and --jolt (-1 to 1) on
// `target`. /preview/v5.5 keeps the made-up engine in lib/engine-sound.ts.

// A finger that starts a swipe on the card should not rev the bike.
const SWIPE_MS = 130;

export function useEngine(target: RefObject<HTMLElement | null>) {
  const closeRef = useRef<() => void>(undefined);

  const controls = useMemo(() => {
    let ctx: AudioContext | null = null;
    let clip: EngineClip | null = null;
    let frame = 0;
    let pending: ReturnType<typeof setTimeout> | undefined;
    let held = false;
    // A touch that ended before the swipe check: a tap, if a click follows.
    let quick = false;
    // Bumped by stop(), so a clip still loading knows it is no longer wanted.
    let turn = 0;

    const stop = () => {
      turn++;
      cancelAnimationFrame(frame);
      clearTimeout(pending);
      pending = undefined;
      clip?.stop();
      clip = null;
      held = false;
      target.current?.style.removeProperty("--rev");
      target.current?.style.removeProperty("--jolt");
    };
    closeRef.current = () => {
      stop();
      void ctx?.close();
      ctx = null;
    };

    const run = () => {
      const revs = clip?.revs() ?? null;
      if (revs === null) {
        stop();
        return;
      }
      target.current?.style.setProperty("--rev", revs.toFixed(3));
      target.current?.style.setProperty(
        "--jolt",
        (Math.random() * 2 - 1).toFixed(2),
      );
      frame = requestAnimationFrame(run);
    };

    const start = async () => {
      ctx ??= new AudioContext();
      void ctx.resume();
      held = true;
      if (clip) {
        clip.hold();
        return;
      }
      const mine = ++turn;
      const buffer = await loadEngineClip().catch(() => null);
      if (!buffer || !ctx || mine !== turn) return;
      clip = playEngineClip(ctx, buffer);
      if (!held) clip.release();
      frame = requestAnimationFrame(run);
    };

    return {
      /** Fetch the recording ahead of the first press. */
      load: () => void loadEngineClip().catch(() => {}),
      press: (touch: boolean) => {
        clearTimeout(pending);
        quick = false;
        if (!touch) {
          void start();
          return;
        }
        pending = setTimeout(() => {
          pending = undefined;
          void start();
        }, SWIPE_MS);
      },
      release: () => {
        if (pending !== undefined) quick = true;
        clearTimeout(pending);
        pending = undefined;
        if (!held) return;
        held = false;
        // Phones allow sound only once the first touch ends. The clip waits at
        // its start until then, so that touch still plays a full rev.
        void ctx?.resume();
        clip?.release();
      },
      /** From a click. `alone`: no pointer behind it, so nothing has played. */
      tap: (alone: boolean) => {
        if (!alone && !quick) return;
        quick = false;
        void start();
        held = false;
        clip?.release();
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
      closeRef.current?.();
    };
  }, [controls]);

  return controls;
}
