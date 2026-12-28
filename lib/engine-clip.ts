// The GT650 from a real recording. The file holds two takes of one clean rev:
//
//   0 s        the climb, then a long note at the top that loops while held
//   REV        the same climb with its real fall back to idle
//
// The recording has only short revs, so the long note is built from its
// open-throttle beats, held at one pitch, with a flutter for the rev limiter.

const SRC = "/audio/gt650-revs.mp3";
/** The part of the long note that repeats. */
const LOOP_START = 0.485;
const LOOP_END = 4.0696;
/** Where the second take starts, how long it is, and when it starts to fall. */
const REV = 4.2546;
const REV_LENGTH = 2.12;
const TOP = 0.43;

/** Crossfade between the takes, and the fade at idle. */
const BLEND = 0.04;
const FADE = 0.3;

// How far the throttle is open through the rev, timed by eye against its
// spectrogram. Drives the rev counter. [seconds, 0 to 1]
const REVS: [number, number][] = [
  [0, 0],
  [0.08, 0.05],
  [TOP, 1],
  [0.6, 0.8],
  [1.1, 0.4],
  [1.6, 0.08],
  [REV_LENGTH, 0],
];

function revsAt(at: number) {
  const next = REVS.findIndex(([t]) => t > at);
  if (next < 1) return 0;
  const [t0, a] = REVS[next - 1];
  const [t1, b] = REVS[next];
  return a + ((b - a) * (at - t0)) / (t1 - t0);
}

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
  /** Climb to the top and stay there until release. */
  hold: () => void;
  /** Finish the climb if it is still climbing, then fall and fade at idle. */
  release: () => void;
  stop: () => void;
};

export function playEngineClip(
  ctx: AudioContext,
  buffer: AudioBuffer,
): EngineClip {
  let held = true;
  // When the current take would have started from zero.
  let from = 0;
  let source: AudioBufferSourceNode;
  let level: GainNode;

  // Swap to a take, `at` seconds in, blending out whatever is playing.
  const play = (hold: boolean, at: number) => {
    const now = ctx.currentTime;
    const blend = source ? BLEND : 0;
    if (source) {
      level.gain.cancelScheduledValues(now);
      level.gain.setValueAtTime(1, now);
      level.gain.linearRampToValueAtTime(0, now + blend);
      source.stop(now + blend);
    }
    held = hold;
    from = now - at;
    source = ctx.createBufferSource();
    source.buffer = buffer;
    level = ctx.createGain();
    source.connect(level).connect(ctx.destination);
    level.gain.setValueAtTime(blend ? 0 : 1, now);
    if (blend) level.gain.linearRampToValueAtTime(1, now + blend);
    if (hold) {
      source.loop = true;
      source.loopStart = LOOP_START;
      source.loopEnd = LOOP_END;
      source.start(now, at);
      return;
    }
    const end = from + REV_LENGTH;
    level.gain.setValueAtTime(1, end - FADE);
    level.gain.linearRampToValueAtTime(0, end);
    source.start(now, REV + at, REV_LENGTH - at);
  };
  play(true, 0);

  return {
    revs() {
      const at = ctx.currentTime - from;
      if (!held) return at < REV_LENGTH ? revsAt(at) : null;
      // At the top the needle shivers against the limiter.
      return at < TOP ? revsAt(at) : 1 - Math.random() * 0.05;
    },
    hold() {
      if (held) return;
      // Pressed again on the way down: climb from the revs it still has.
      const at = ctx.currentTime - from;
      play(true, at < TOP ? at : revsAt(at) * TOP);
    },
    release() {
      if (held) play(false, Math.min(ctx.currentTime - from, TOP));
    },
    stop() {
      source.stop();
      level.disconnect();
    },
  };
}
