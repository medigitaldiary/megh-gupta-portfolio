// The GT650 from a real recording: three stretches of revving, cut out of a
// longer video and joined where the engine is idling, so the clip loops.
// First a single clean rev (what a quick tap plays), then two double revs.

const SRC = "/audio/gt650-revs.mp3";
/** Loop length in seconds. The file may carry a little padding after it. */
const LENGTH = 7.11;
/** Where each stretch has dropped back to idle: a safe place to stop. */
const RESTS = [2.12, 4.65, LENGTH];

// How far the throttle is open through the clip, timed by eye against its
// spectrogram. Drives the rev counter. [seconds, 0 to 1]
const REVS: [number, number][] = [
  [0, 0],
  [0.08, 0.05],
  [0.45, 0.85],
  [0.6, 0.8],
  [1.1, 0.4],
  [1.6, 0.08],
  [2.15, 0],
  [2.45, 0.75],
  [2.75, 0.55],
  [3.15, 0.92],
  [3.65, 0.65],
  [4.05, 0.15],
  [4.4, 0],
  [4.72, 0.05],
  [5.05, 0.82],
  [5.4, 0.55],
  [5.82, 1],
  [6.3, 0.5],
  [6.8, 0.08],
  [LENGTH, 0],
];

const FADE = 0.3;

let loading: Promise<AudioBuffer> | null = null;

/** Fetch and decode. Safe to call early: needs no tap, plays nothing. */
export function loadEngineClip() {
  loading ??= fetch(SRC)
    .then((r) => {
      if (!r.ok) throw new Error(`Engine clip: ${r.status}`);
      return r.arrayBuffer();
    })
    .then((data) => new OfflineAudioContext(1, 1, 44100).decodeAudioData(data))
    .catch((error) => {
      loading = null;
      throw error;
    });
  return loading;
}

export type EngineClip = {
  /** 0 to 1, or null once the sound has ended. */
  revs: () => number | null;
  /** Keep revving, even if it was about to stop. */
  hold: () => void;
  /** Finish the rev it is in, then fade at idle. */
  release: () => void;
  stop: () => void;
};

export function playEngineClip(
  ctx: AudioContext,
  buffer: AudioBuffer,
): EngineClip {
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  source.loopEnd = LENGTH;
  const level = ctx.createGain();
  source.connect(level).connect(ctx.destination);
  const from = ctx.currentTime;
  source.start();
  let end = Number.POSITIVE_INFINITY;

  return {
    revs() {
      const now = ctx.currentTime;
      if (now >= end) return null;
      const at = (now - from) % LENGTH;
      const next = REVS.findIndex(([t]) => t > at);
      if (next < 1) return 0;
      const [t0, a] = REVS[next - 1];
      const [t1, b] = REVS[next];
      return a + ((b - a) * (at - t0)) / (t1 - t0);
    },
    hold() {
      end = Number.POSITIVE_INFINITY;
      level.gain.cancelScheduledValues(ctx.currentTime);
      level.gain.setTargetAtTime(1, ctx.currentTime, 0.02);
    },
    release() {
      const now = ctx.currentTime;
      const at = (now - from) % LENGTH;
      const rest = RESTS.find((t) => t > at + FADE) ?? LENGTH + RESTS[0];
      end = now + rest - at;
      level.gain.cancelScheduledValues(now);
      level.gain.setValueAtTime(1, end - FADE);
      level.gain.linearRampToValueAtTime(0, end);
    },
    stop() {
      source.stop();
      level.disconnect();
    },
  };
}
