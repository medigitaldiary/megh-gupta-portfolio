import {
  type DragEvent,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type RefObject,
  useCallback,
  useEffect,
  useRef,
} from "react";

// A sideways strip that loops, drifts by itself and can be moved by hand:
// swipe, mouse drag, sideways wheel or trackpad, and the arrow keys. Used by
// both About strips (components/about-bento.tsx, components/about-story).
// The set of cards is drawn twice, so near either end we jump by exactly one
// set, which looks identical. The drift holds still under a mouse, keyboard
// focus or a finger, and whenever `busy` says so.

// How long the strip waits after a touch, and after any other scroll.
const TOUCH_WAIT_MS = 4000;
const SCROLL_WAIT_MS = 1500;

const prefersCalm = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

type Options = {
  strip: RefObject<HTMLElement | null>;
  /** The first of the two sets. */
  firstSet: RefObject<HTMLElement | null>;
  /** On screen, and not paused. */
  running: boolean;
  /** One trip round the loop. */
  seconds: number;
  /** Something on the strip needs it to hold still. Read on every frame. */
  busy: () => boolean;
  /** Where the first card opens, in px from the left edge. */
  inset?: () => number;
  /** After every scroll and resize: position, distance moved, set width. */
  onMove?: (x: number, moved: number, width: number) => void;
  /** A press turned into a drag. */
  onDrag?: () => void;
};

export function useLoopStrip({
  strip,
  firstSet,
  running,
  seconds,
  ...latest
}: Options) {
  // The newest callbacks, without restarting the effects when they change.
  const calls = useRef(latest);
  calls.current = latest;
  const last = useRef(0);
  const dragging = useRef(false);

  /** Jump by one whole set. Both sets look the same, so nothing shows. */
  const jump = useCallback(
    (sets: 1 | -1) => {
      const el = strip.current;
      const width = firstSet.current?.offsetWidth ?? 0;
      if (!el) return;
      el.scrollLeft += sets * width;
      last.current += sets * width;
    },
    [strip, firstSet],
  );

  useEffect(() => {
    const el = strip.current;
    const set = firstSet.current;
    if (!el || !set) return;
    const sync = () => {
      // Only at the true ends, so a jump never cuts a glide short.
      if (el.scrollLeft > el.scrollWidth - el.clientWidth - 2) jump(-1);
      else if (el.scrollLeft < 1) jump(1);
      const moved = el.scrollLeft - last.current;
      last.current = el.scrollLeft;
      calls.current.onMove?.(el.scrollLeft, moved, set.offsetWidth);
    };
    // Open on the second set, so there is room to go back at once.
    el.scrollLeft = set.offsetWidth - (calls.current.inset?.() ?? 0);
    last.current = el.scrollLeft;

    el.addEventListener("scroll", sync, { passive: true });
    const resize = new ResizeObserver(sync);
    resize.observe(set);
    return () => {
      el.removeEventListener("scroll", sync);
      resize.disconnect();
    };
  }, [strip, firstSet, jump]);

  useEffect(() => {
    const el = strip.current;
    const set = firstSet.current;
    if (!el || !set || !running || prefersCalm()) return;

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
      const held = hovered || focused || touching || dragging.current;
      if (!held && now > waitUntil && !calls.current.busy()) {
        // Kept apart from scrollLeft, which some browsers round.
        at += (set.offsetWidth / seconds) * dt;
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
  }, [strip, firstSet, running, seconds]);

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
    el.scrollTo({
      left: el.scrollLeft + direction * by,
      behavior: prefersCalm() ? "auto" : "smooth",
    });
  };

  // A photo opened from a card sits over the page, but React still passes its
  // events up to the strip. Only what happens on the strip itself counts.
  const outside = (target: EventTarget) =>
    !strip.current?.contains(target as Node);

  /** Spread on the strip. */
  return {
    onKeyDown: (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || outside(e.target)) return;
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      e.preventDefault();
      step(e.key === "ArrowRight" ? 1 : -1);
    },
    // Drag with a mouse. Touch already scrolls by itself.
    onPointerDown: (e: PointerEvent) => {
      dragging.current = false;
      const el = strip.current;
      if (!el || outside(e.target)) return;
      if (e.target instanceof HTMLInputElement) return;
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      let from = e.clientX;
      const move = (m: globalThis.PointerEvent) => {
        const by = m.clientX - from;
        if (!dragging.current && Math.abs(by) < 6) return;
        if (!dragging.current) {
          dragging.current = true;
          calls.current.onDrag?.();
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
        // After the click that follows, so only that one is swallowed.
        setTimeout(() => {
          dragging.current = false;
        });
      };
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", end);
      window.addEventListener("pointercancel", end);
    },
    onDragStart: (e: DragEvent) => e.preventDefault(),
    // A drag that ends on a card is not a tap on it.
    onClickCapture: (e: MouseEvent) => {
      if (!dragging.current) return;
      e.preventDefault();
      e.stopPropagation();
    },
  };
}
