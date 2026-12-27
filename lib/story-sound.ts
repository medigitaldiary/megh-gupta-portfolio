// Sounds for the About story strip, all made in the browser: no audio files.
// Nothing exists until wake() runs inside a tap or a key press, which is the
// only time a browser allows sound. The bike uses lib/engine-sound.ts.

export type Mix = { sound: number; crowd: number };

export type StorySound = {
  ctx: AudioContext;
  /** Stage levels, 0 to 1. Zero on both stops the beat. */
  mix: (levels: Mix) => void;
  /** Next chord of the progression, strummed low string first. */
  strum: () => void;
  shutter: () => void;
  close: () => void;
};

// G, Em, C, D as six-string shapes, in Hz.
const CHORDS = [
  [98, 123.5, 146.8, 196, 246.9, 392],
  [82.4, 123.5, 164.8, 196, 246.9, 329.6],
  [130.8, 164.8, 196, 261.6, 329.6, 392],
  [73.4, 110, 146.8, 220, 293.7, 370],
];
const BASS = [98, 82.4, 65.4, 73.4];
// 120 bpm in sixteenths.
const STEP = 0.125;

function noiseBuffer(ctx: AudioContext, seconds: number) {
  const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}

export function createStorySound(): StorySound {
  const ctx = new AudioContext();
  const limiter = ctx.createDynamicsCompressor();
  limiter.connect(ctx.destination);
  const noise = noiseBuffer(ctx, 2);

  const bus = () => {
    const gain = ctx.createGain();
    gain.gain.value = 0;
    gain.connect(limiter);
    return gain;
  };
  const band = bus();
  const crowd = bus();

  // Crowd: noise shaped into two vowel-like bands, swelling slowly.
  const people = ctx.createBufferSource();
  people.buffer = noise;
  people.loop = true;
  const swell = ctx.createGain();
  swell.gain.value = 0.75;
  for (const [frequency, q] of [
    [620, 1.4],
    [1500, 1.1],
  ]) {
    const vowel = ctx.createBiquadFilter();
    vowel.type = "bandpass";
    vowel.frequency.value = frequency;
    vowel.Q.value = q;
    people.connect(vowel).connect(swell);
  }
  const breath = ctx.createOscillator();
  breath.frequency.value = 0.31;
  const depth = ctx.createGain();
  depth.gain.value = 0.25;
  breath.connect(depth).connect(swell.gain);
  swell.connect(crowd);
  people.start();
  breath.start();

  const tone = (
    type: OscillatorType,
    from: number,
    to: number,
    at: number,
    length: number,
    level: number,
  ) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, at);
    osc.frequency.exponentialRampToValueAtTime(to, at + length * 0.4);
    gain.gain.setValueAtTime(level, at);
    gain.gain.exponentialRampToValueAtTime(0.001, at + length);
    osc.connect(gain).connect(band);
    osc.start(at);
    osc.stop(at + length);
  };
  const hiss = (
    at: number,
    length: number,
    level: number,
    above: number,
    out: AudioNode = band,
  ) => {
    const source = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    source.buffer = noise;
    filter.type = "highpass";
    filter.frequency.value = above;
    gain.gain.setValueAtTime(level, at);
    gain.gain.exponentialRampToValueAtTime(0.001, at + length);
    source.connect(filter).connect(gain).connect(out);
    source.start(at, Math.random());
    source.stop(at + length);
  };

  const play = (step: number, at: number) => {
    const bar = Math.floor(step / 16) % 4;
    const beat = step % 16;
    if (beat % 4 === 0) tone("sine", 150, 48, at, 0.3, 0.9);
    if (beat === 4 || beat === 12) hiss(at, 0.16, 0.4, 1800);
    if (beat % 4 === 2) hiss(at, 0.05, 0.22, 7000);
    if (beat % 4 !== 0) tone("triangle", BASS[bar], BASS[bar], at, 0.13, 0.4);
    if (beat === 0 || beat === 6 || beat === 10)
      for (const note of CHORDS[bar].slice(2))
        tone("sawtooth", note * 2, note * 2, at, 0.22, 0.045);
  };

  let step = 0;
  let due = 0;
  let timer: ReturnType<typeof setInterval> | undefined;
  const schedule = () => {
    if (due < ctx.currentTime) due = ctx.currentTime + 0.05;
    while (due < ctx.currentTime + 0.2) {
      play(step++, due);
      due += STEP;
    }
  };

  // Karplus-Strong: a burst of noise fed back through an average becomes a
  // plucked string.
  const pluck = (frequency: number, at: number) => {
    const period = Math.round(ctx.sampleRate / frequency);
    const buffer = ctx.createBuffer(
      1,
      Math.floor(ctx.sampleRate * 1.8),
      ctx.sampleRate,
    );
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++)
      data[i] =
        i <= period
          ? Math.random() * 2 - 1
          : 0.4978 * (data[i - period] + data[i - period - 1]);
    const source = ctx.createBufferSource();
    const gain = ctx.createGain();
    source.buffer = buffer;
    gain.gain.value = 0.2;
    source.connect(gain).connect(limiter);
    source.start(at);
  };
  let chord = 0;

  return {
    ctx,
    mix(levels) {
      band.gain.setTargetAtTime(levels.sound * 0.5, ctx.currentTime, 0.08);
      crowd.gain.setTargetAtTime(levels.crowd * 0.22, ctx.currentTime, 0.2);
      if (levels.sound > 0) timer ??= setInterval(schedule, 60);
      else {
        clearInterval(timer);
        timer = undefined;
      }
    },
    strum() {
      const at = ctx.currentTime + 0.02;
      CHORDS[chord++ % CHORDS.length].forEach((note, i) => {
        pluck(note, at + i * 0.04);
      });
    },
    shutter() {
      const at = ctx.currentTime + 0.01;
      hiss(at, 0.04, 0.35, 1500, limiter);
      hiss(at + 0.09, 0.05, 0.28, 1100, limiter);
    },
    close() {
      clearInterval(timer);
      void ctx.close();
    },
  };
}
