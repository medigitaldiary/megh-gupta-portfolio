import { type RefObject, useEffect, useMemo } from "react";
import {
  type EngineClip,
  loadEngineClip,
  playEngineClip,
} from "@/lib/engine-clip";

// The GT650 throttle, playing the real recording (lib/engine-clip.ts). Used by
// the bike card on /preview/v5.6 and the handlebar dot on v5.4 and v5.5
// (components/throttle.tsx). A tap gives one rev, a hold climbs and
// stays at the top, and letting go drops it back to idle. While it sounds, `target` carries
// data-live, --rev (0 to 1) and --jolt (-1 to 1).

// A finger that starts a swipe on the card should not rev the bike.
const SWIPE_MS = 130;

// One audio context for the page, shared by both copies of a looping card.
let ctx: AudioContext | null = null;

// Phones allow sound only from inside a finished tap, never while a finger is
// going down. Any tap on the page unlocks it, so a later hold sounds at once.
// If the hold is the first touch, its own end unlocks it and the rev plays then.
const UNLOCKS = ["touchend", "click", "keydown"] as const;
function unlock() {
  ctx ??= new AudioContext();
  if (ctx.state !== "running") void ctx.resume().catch(() => {});
}

// iPhones mute web sound in silent mode unless it is marked as playback. Set
// only while the engine runs, so it does not hold up the visitor's own music.
// Safari only, and not in TypeScript's DOM types yet.
function playOnSilent(on: boolean) {
  const { audioSession } = navigator as Navigator & {
    audioSession?: { type: string };
  };
  if (audioSession) audioSession.type = on ? "playback" : "auto";
}

export function useEngine(target: RefObject<HTMLElement | null>) {
  const controls = useMemo(() => {
    let clip: EngineClip | null = null;
    let frame = 0;
    let pending: ReturnType<typeof setTimeout> | undefined;
    let held = false;
    // From a press until its sound ends.
    let sounding = false;
    // A touch that ended before the swipe check: a tap, if a click follows.
    let quick = false;
    // Bumped by stop(), so a clip still loading knows it is no longer wanted.
    let turn = 0;

    const stop = () => {
      turn++;
      if (sounding) playOnSilent(false);
      sounding = false;
      cancelAnimationFrame(frame);
      clearTimeout(pending);
      pending = undefined;
      clip?.stop();
      clip = null;
      held = false;
      target.current?.style.removeProperty("--rev");
      target.current?.style.removeProperty("--jolt");
      target.current?.removeAttribute("data-live");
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
      sounding = true;
      playOnSilent(true);
      unlock();
      held = true;
      if (clip) {
        clip.hold();
        return;
      }
      const mine = ++turn;
      const buffer = await loadEngineClip().catch(() => null);
      if (mine !== turn) return;
      if (!buffer || !ctx) {
        stop();
        return;
      }
      clip = playEngineClip(ctx, buffer);
      if (!held) clip.release();
      target.current?.setAttribute("data-live", "true");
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
        // Still locked: the clip waits at its start until unlock() runs, so
        // that touch plays a full rev.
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
    for (const type of UNLOCKS) document.addEventListener(type, unlock, true);
    return () => {
      for (const type of UNLOCKS)
        document.removeEventListener(type, unlock, true);
      document.removeEventListener("visibilitychange", onHide);
      controls.stop();
    };
  }, [controls]);

  return controls;
}
