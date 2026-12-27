// A stand-in GT650 engine, made in the browser: no audio file to download.
// 648cc parallel twin with a 270 degree crank, so two uneven bangs per cycle
// (at 0 and 270 of 720 degrees) give the off-beat. One loop is rendered at
// BASE rpm and sped up with the revs; fixed filters stand in for the exhaust.
// To use a real recording, replace this file and keep the EngineSound shape.

export const IDLE_RPM = 1250;
export const TOP_RPM = 6400;

const BASE_RPM = 1200;
const CYCLES = 24;

// Frequency, width and gain of each exhaust resonance. Weighted to the mids,
// because phone and laptop speakers cannot play the low end.
const EXHAUST: [number, number, number][] = [
  [95, 1, -5],
  [230, 1.2, 9],
  [480, 1.2, 12],
  [1200, 1, 13],
  [2400, 1, 8],
];

export type EngineSound = {
  /** `load` and `volume` run 0 to 1. */
  set: (rpm: number, load: number, volume: number) => void;
  stop: () => void;
};

function renderLoop(ctx: AudioContext) {
  const rate = ctx.sampleRate;
  const cycle = Math.round((rate * 120) / BASE_RPM);
  const length = cycle * CYCLES;
  const buffer = ctx.createBuffer(1, length, rate);
  const data = buffer.getChannelData(0);
  for (let c = 0; c < CYCLES; c++) {
    for (const [at, strength] of [
      [0, 1],
      [0.375, 0.86],
    ]) {
      // No two bangs are alike: small changes in strength and timing.
      const amp = strength * (0.86 + Math.random() * 0.28);
      const start = Math.round(
        (c + at + (Math.random() - 0.5) * 0.012) * cycle,
      );
      let hiss = 0;
      for (let i = 0; i < cycle * 0.6; i++) {
        const t = i / rate;
        hiss += 0.35 * (Math.random() * 2 - 1 - hiss);
        const thump =
          (1 - Math.exp(-t * 2500)) *
          Math.exp(-t * 62) *
          Math.sin(2 * Math.PI * 58 * t + 0.6);
        data[(start + i + length) % length] +=
          amp * (thump + 1.1 * hiss * Math.exp(-t * 70));
      }
    }
  }
  return buffer;
}

export function startEngine(ctx: AudioContext): EngineSound {
  const source = ctx.createBufferSource();
  source.buffer = renderLoop(ctx);
  source.loop = true;

  const drive = ctx.createGain();
  const grit = ctx.createWaveShaper();
  grit.curve = Float32Array.from({ length: 1025 }, (_, i) =>
    Math.tanh((i / 512 - 1) * 2.6),
  );
  grit.oversample = "2x";

  let node: AudioNode = source.connect(drive).connect(grit);
  for (const [frequency, width, gain] of EXHAUST) {
    const band = ctx.createBiquadFilter();
    band.type = "peaking";
    band.frequency.value = frequency;
    band.Q.value = width;
    band.gain.value = gain;
    node = node.connect(band);
  }

  const tone = ctx.createBiquadFilter();
  tone.type = "lowpass";
  tone.Q.value = 0.6;
  const rumbleCut = ctx.createBiquadFilter();
  rumbleCut.type = "highpass";
  rumbleCut.frequency.value = 85;
  const level = ctx.createGain();
  level.gain.value = 0;
  const limiter = ctx.createDynamicsCompressor();
  const output = ctx.createGain();
  output.gain.value = 0.65;
  node
    .connect(tone)
    .connect(rumbleCut)
    .connect(level)
    .connect(limiter)
    .connect(output)
    .connect(ctx.destination);
  source.start();

  return {
    set(rpm, load, volume) {
      const now = ctx.currentTime;
      const revs = (rpm - IDLE_RPM) / (TOP_RPM - IDLE_RPM);
      source.playbackRate.setTargetAtTime(rpm / BASE_RPM, now, 0.02);
      drive.gain.setTargetAtTime(2.2 + load * 1.6, now, 0.05);
      tone.frequency.setTargetAtTime(
        1500 + revs * 1800 + load * 1700,
        now,
        0.04,
      );
      level.gain.setTargetAtTime(
        volume * (0.13 + 0.07 * revs + 0.05 * load),
        now,
        0.04,
      );
    },
    stop() {
      source.stop();
      output.disconnect();
    },
  };
}
