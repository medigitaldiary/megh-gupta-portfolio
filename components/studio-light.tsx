"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";

// Three studio poses stand in the dark and one soft pool of light slides over
// them. It follows a mouse or a tap, and drifts by itself the rest of the time.
// The light is a dark sheet with a soft hole in it (.studio-shade), three times
// the card, so moving it is one cheap transform.

// How long the light stays put after someone lets go of it.
const REST_MS = 3000;
const SWAY_SECONDS = 14;
// Where the middle pose stands in the picture. New picture, new number.
const MIDDLE = 0.48;

export function StudioLight({
  src,
  alt,
  sizes,
}: {
  src: string;
  alt: string;
  sizes: string;
}) {
  const card = useRef<HTMLDivElement>(null);
  const shade = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = card.current;
    const sheet = shade.current;
    if (!el || !sheet) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");

    // 0 to 1 across and down the card. Opens on the middle pose.
    const at = { x: MIDDLE, y: 0.5 };
    const to = { x: MIDDLE, y: 0.5 };
    let restUntil = 0;
    let sway = 0;
    let then = 0;
    let frame = 0;

    const draw = () => {
      // The sheet is three cards wide and tall, so a third of a percent each.
      const x = ((at.x - 0.5) / 3) * 100;
      const y = ((at.y - 0.5) / 3) * 100;
      sheet.style.transform = `translate3d(${x.toFixed(3)}%, ${y.toFixed(3)}%, 0)`;
    };
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - then) / 1000);
      then = now;
      const paused = el.closest('[data-paused="true"]') !== null;
      if (now > restUntil && !paused && !calm.matches) {
        sway += (dt / SWAY_SECONDS) * Math.PI * 2;
        to.x = MIDDLE + Math.sin(sway) * 0.32;
        to.y = 0.5;
      }
      const ease = calm.matches ? 1 : 1 - Math.exp(-dt * 7);
      at.x += (to.x - at.x) * ease;
      at.y += (to.y - at.y) * ease;
      draw();
      frame = requestAnimationFrame(tick);
    };

    const follow = (e: PointerEvent) => {
      const box = el.getBoundingClientRect();
      const x = (e.clientX - box.left) / box.width;
      const y = (e.clientY - box.top) / box.height;
      to.x = Math.min(1, Math.max(0, x));
      // Mostly sideways: the poses fill the height of the card.
      to.y = 0.4 + Math.min(1, Math.max(0, y)) * 0.2;
      restUntil = performance.now() + REST_MS;
    };

    // Runs only while the card is on screen.
    const watcher = new IntersectionObserver((entries) => {
      cancelAnimationFrame(frame);
      if (!entries.at(-1)?.isIntersecting) return;
      then = performance.now();
      frame = requestAnimationFrame(tick);
    });
    watcher.observe(el);
    el.addEventListener("pointermove", follow, { passive: true });
    el.addEventListener("pointerdown", follow, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      watcher.disconnect();
      el.removeEventListener("pointermove", follow);
      el.removeEventListener("pointerdown", follow);
    };
  }, []);

  return (
    <div
      ref={card}
      className="tone-pine absolute inset-0 overflow-hidden rounded-[18px]"
    >
      <Image src={src} alt={alt} fill sizes={sizes} className="object-cover" />
      <div
        ref={shade}
        aria-hidden="true"
        className="studio-shade pointer-events-none absolute -inset-full will-change-transform"
      />
      {/* A tip for the eye only. Touch screens have no hover. */}
      <p
        aria-hidden="true"
        className="studio-foot pointer-events-none absolute right-0 bottom-0 pt-8 pr-3 pb-2.5 pl-14 text-[10px] text-fg leading-none md:pr-4 md:pb-3.5 md:text-[11px]"
      >
        <span className="pointer-coarse:hidden">Hover to move the light</span>
        <span className="hidden pointer-coarse:inline">
          Tap to move the light
        </span>
      </p>
    </div>
  );
}
