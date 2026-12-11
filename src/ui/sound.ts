// Roulette sound effects, synthesised in the browser with the Web Audio API. No audio files are used.
// The tones use the pitches the product owner asked for (432, 528, 963 Hz and their "solfeggio" neighbours).
// The spinning ball is filtered noise, so it sounds like a real ball; its bands are multiples of 432 Hz.

export type SoundName = 'click' | 'spin' | 'win' | 'lose' | SlotSound;
/** Sounds of the slot bonus game. They are free of the roulette pitch rule: a coin has to ring high. */
export type SlotSound = 'coin' | 'empty' | 'respin' | 'bonus' | 'jackpot' | 'collect';

export interface Tone {
  at: number; // seconds from the start of the effect
  hz: number;
  dur: number; // seconds
  gain: number; // 0..1
  type: OscillatorType;
  /** Filtered noise instead of a pure tone: `hz` is then the centre of the band. Either kind slides to `hzEnd` if given. */
  noise?: boolean;
  hzEnd?: number;
  q?: number;
}

/**
 * Clicks of the ball on a real wheel: it rolls quietly on the rim first, then drops and rattles over the
 * pocket dividers, each bounce a little later than the one before, until it settles.
 */
export function spinTicks(durationMs: number): number[] {
  const end = durationMs / 1000;
  const times: number[] = [];
  let gap = 0.05;
  for (let at = end * 0.45; at < end - 0.3; at += gap) {
    times.push(Number(at.toFixed(3)));
    gap *= 1.09;
  }
  times.push(Number((end - 0.08).toFixed(3))); // the ball settles in its pocket
  return times;
}

/** The notes of one effect. Pure data, so the plan can be tested without a speaker. */
export function tones(name: SoundName, durationMs = 4600): Tone[] {
  switch (name) {
    case 'click':
      return [{ at: 0, hz: 963, dur: 0.07, gain: 0.12, type: 'sine' }];
    case 'spin':
      return [
        // The ball rolling on the wooden rim: a hiss that drops in pitch and fades as the ball slows.
        { at: 0, hz: 1728, hzEnd: 432, dur: durationMs / 1000 - 0.1, gain: 0.22, type: 'sine', noise: true, q: 1.2 },
        // Hard, short clicks as it bounces over the metal dividers; every other one a little duller.
        ...spinTicks(durationMs).map((at, i, all): Tone => ({ at, hz: i % 2 ? 2592 : 3456, dur: 0.022, gain: i === all.length - 1 ? 0.5 : 0.32, type: 'sine', noise: true, q: 6 })),
      ];
    case 'win':
      return [432, 528, 639, 963].map((hz, i): Tone => ({ at: i * 0.13, hz, dur: i === 3 ? 0.9 : 0.3, gain: 0.16, type: 'sine' }));
    case 'lose':
      return [432, 396, 285, 174].map((hz, i): Tone => ({ at: i * 0.18, hz, dur: i === 3 ? 0.7 : 0.3, gain: 0.12, type: 'sine' }));
    case 'coin':
      return coinClink(0);
    case 'empty':
      return [{ at: 0, hz: 140, dur: 0.16, gain: 0.2, type: 'sine' }];
    case 'respin':
      return [{ at: 0, hz: 420, hzEnd: 1600, dur: 0.32, gain: 0.14, type: 'sine', noise: true, q: 1.5 }];
    case 'bonus':
      // A rising fanfare with coins raining on top of it.
      return [
        ...[523, 659, 784, 1047, 1319].map((hz, i): Tone => ({ at: i * 0.11, hz, dur: i === 4 ? 0.8 : 0.22, gain: 0.15, type: 'triangle' })),
        ...[0.55, 0.7, 0.82, 0.98, 1.1, 1.26].flatMap((at) => coinClink(at)),
      ];
    case 'jackpot':
      return [
        ...[523, 659, 784, 1047, 784, 1047, 1319, 1568].map((hz, i): Tone => ({ at: i * 0.1, hz, dur: i === 7 ? 1.2 : 0.2, gain: 0.16, type: 'triangle' })),
        ...[1047, 1319, 1568].map((hz): Tone => ({ at: 0.8, hz, dur: 1.3, gain: 0.08, type: 'sine' })),
        ...Array.from({ length: 12 }, (_, i) => coinClink(0.85 + i * 0.09)).flat(),
      ];
    case 'collect':
      return Array.from({ length: 9 }, (_, i) => coinClink(i * 0.075, 1 + i * 0.03)).flat();
  }
}

/** One coin landing: a short bright ring made of three high partials and a tiny metallic tick. */
function coinClink(at: number, pitch = 1): Tone[] {
  return [
    { at, hz: 2637 * pitch, dur: 0.22, gain: 0.13, type: 'sine' },
    { at, hz: 3951 * pitch, dur: 0.16, gain: 0.07, type: 'sine' },
    { at: at + 0.045, hz: 3136 * pitch, dur: 0.2, gain: 0.09, type: 'sine' },
    { at, hz: 6500, dur: 0.02, gain: 0.25, type: 'sine', noise: true, q: 5 },
  ];
}

let ctx: AudioContext | undefined;
let noise: AudioBuffer | undefined;

/** One second of white noise, made once and reused for the rolling and clicking sounds. */
function noiseBuffer(audio: AudioContext): AudioBuffer {
  if (!noise) {
    noise = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  return noise;
}

/** Plays an effect. Call it from a tap the first time, because browsers only start audio after a user action. */
export function playSound(name: SoundName, durationMs?: number) {
  playTones(tones(name, durationMs));
}

/** Plays a list of notes. */
export function playTones(list: Tone[]) {
  try {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    ctx ??= new Ctor();
    if (ctx.state === 'suspended') void ctx.resume();
    const now = ctx.currentTime + 0.01;
    for (const tone of list) {
      const start = now + tone.at;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(tone.gain, start + (tone.noise ? 0.002 : 0.008));
      gain.gain.exponentialRampToValueAtTime(0.0001, start + tone.dur);
      gain.connect(ctx.destination);
      if (tone.noise) {
        const source = ctx.createBufferSource();
        source.buffer = noiseBuffer(ctx);
        source.loop = true;
        const band = ctx.createBiquadFilter();
        band.type = 'bandpass';
        band.Q.value = tone.q ?? 1;
        band.frequency.setValueAtTime(tone.hz, start);
        if (tone.hzEnd) band.frequency.exponentialRampToValueAtTime(tone.hzEnd, start + tone.dur);
        source.connect(band).connect(gain);
        source.start(start);
        source.stop(start + tone.dur + 0.02);
      } else {
        const osc = ctx.createOscillator();
        osc.type = tone.type;
        osc.frequency.setValueAtTime(tone.hz, start);
        if (tone.hzEnd) osc.frequency.exponentialRampToValueAtTime(tone.hzEnd, start + tone.dur);
        osc.connect(gain);
        osc.start(start);
        osc.stop(start + tone.dur + 0.02);
      }
    }
  } catch {
    // Sound is decoration; a browser that refuses audio must not break the game.
  }
}

// ---- A sound world for every slot machine ----
// Each slot has its own key, scale, instrument and pace, so its reels, wins and bonus game sound like its theme.
// Everything is synthesised; the notes of an effect always come from the slot's own scale.

export interface SoundWorld {
  /** Pitch of the first note of the scale, in Hz. */
  root: number;
  /** The scale as semitone steps above the root. */
  scale: number[];
  wave: OscillatorType;
  /** Length of one note in seconds: short is plucked, long rings. */
  ring: number;
  /** Seconds between notes of a run. */
  pace: number;
}

export const SOUND_WORLDS: Record<string, SoundWorld> = {
  kultakuume: { root: 392, scale: [0, 2, 4, 7, 9], wave: 'square', ring: 0.16, pace: 0.09 }, // saloon piano, major pentatonic
  faarao: { root: 293.66, scale: [0, 1, 4, 5, 7, 8, 10], wave: 'sawtooth', ring: 0.26, pace: 0.13 }, // desert reed, Phrygian dominant
  viikingit: { root: 146.83, scale: [0, 2, 3, 5, 7, 9, 10], wave: 'sawtooth', ring: 0.42, pace: 0.17 }, // low war horns, Dorian
  viidakko: { root: 220, scale: [0, 3, 5, 7, 10], wave: 'sine', ring: 0.13, pace: 0.08 }, // marimba, minor pentatonic
  avaruus: { root: 329.63, scale: [0, 2, 4, 6, 8, 10], wave: 'sine', ring: 0.5, pace: 0.11 }, // weightless whole-tone
  hedelmat: { root: 523.25, scale: [0, 2, 4, 5, 7, 9, 11], wave: 'square', ring: 0.11, pace: 0.07 }, // classic fruit-machine bells
  merirosvot: { root: 196, scale: [0, 2, 3, 5, 7, 8, 10], wave: 'triangle', ring: 0.2, pace: 0.12 }, // sea shanty, natural minor
  lohikaarme: { root: 261.63, scale: [0, 2, 4, 7, 9], wave: 'triangle', ring: 0.3, pace: 0.12 }, // plucked strings, pentatonic
  karkki: { root: 659.25, scale: [0, 2, 4, 5, 7, 9, 11], wave: 'sine', ring: 0.22, pace: 0.08 }, // music box, high major
  noita: { root: 233.08, scale: [0, 2, 3, 5, 6, 8, 9, 11], wave: 'triangle', ring: 0.3, pace: 0.14 }, // eerie eight-note scale
  safari: { root: 174.61, scale: [0, 2, 5, 7, 9], wave: 'sine', ring: 0.12, pace: 0.1 }, // thumb piano
  pohjola: { root: 349.23, scale: [0, 2, 4, 6, 7, 9, 11], wave: 'sine', ring: 0.7, pace: 0.16 }, // icy Lydian, long ring
  atlantis: { root: 277.18, scale: [0, 2, 4, 6, 8, 9, 11], wave: 'sine', ring: 0.55, pace: 0.13 }, // underwater shimmer
  rock: { root: 164.81, scale: [0, 3, 5, 6, 7, 10], wave: 'sawtooth', ring: 0.18, pace: 0.085 }, // guitar, blues scale
  ritarit: { root: 261.63, scale: [0, 2, 4, 5, 7, 9, 10], wave: 'square', ring: 0.26, pace: 0.15 }, // herald trumpets, Mixolydian
  neon: { root: 207.65, scale: [0, 2, 3, 5, 7, 8, 10], wave: 'square', ring: 0.09, pace: 0.06 }, // fast synth arpeggios, minor
  puutarha: { root: 440, scale: [0, 2, 4, 7, 9], wave: 'triangle', ring: 0.34, pace: 0.12 }, // soft chimes
  dino: { root: 110, scale: [0, 1, 3, 5, 6, 8, 10], wave: 'sawtooth', ring: 0.34, pace: 0.16 }, // deep and heavy, Locrian
  samurai: { root: 293.66, scale: [0, 1, 5, 7, 8], wave: 'triangle', ring: 0.24, pace: 0.14 }, // koto, Japanese In scale
  sirkus: { root: 349.23, scale: [0, 2, 4, 5, 7, 9, 11], wave: 'square', ring: 0.15, pace: 0.1 }, // fairground organ
};

export type SlotEvent = 'spin' | 'win' | 'bigwin' | 'token' | 'bonus' | 'step' | 'good' | 'bad' | 'big' | 'collect';

/** Pitch of a scale step; steps past the end of the scale continue an octave higher. */
export function scaleHz(world: SoundWorld, degree: number): number {
  const n = world.scale.length;
  const octave = Math.floor(degree / n);
  return world.root * 2 ** ((world.scale[((degree % n) + n) % n] + 12 * octave) / 12);
}

export function slotTones(slot: string, event: SlotEvent): Tone[] {
  const w = SOUND_WORLDS[slot] ?? SOUND_WORLDS.kultakuume;
  const soft = w.wave === 'square' || w.wave === 'sawtooth' ? 0.07 : 0.13;
  const note = (degree: number, at: number, dur = w.ring, gain = soft): Tone => ({ at, hz: scaleHz(w, degree), dur, gain, type: w.wave });
  const run = (degrees: number[], last = w.ring * 2.5): Tone[] => degrees.map((d, i) => note(d, i * w.pace, i === degrees.length - 1 ? last : w.ring));
  const n = w.scale.length;
  switch (event) {
    case 'spin':
      // A soft whirr, then every reel stops on its own note of the scale.
      return [
        { at: 0, hz: w.root * 6, hzEnd: w.root * 3, dur: 1.15, gain: 0.05, type: 'sine', noise: true, q: 1.4 },
        ...[0, 1, 2, 3, 4].map((reel) => note(reel, 0.5 + reel * 0.17, Math.min(w.ring, 0.2))),
      ];
    case 'win':
      return run([0, 2, 4, n]);
    case 'bigwin':
      return [...run([0, 2, 4, n, 4, n, n + 2, n + 4], w.ring * 4), note(0, 8 * w.pace, w.ring * 4, soft * 0.7), note(2, 8 * w.pace, w.ring * 4, soft * 0.7)];
    case 'token':
      return [note(n + 2, 0, Math.min(w.ring, 0.2)), { at: 0, hz: 5200, dur: 0.02, gain: 0.16, type: 'sine', noise: true, q: 5 }];
    case 'bonus':
      return [note(-n, 0, 1.1, soft), ...run([0, 2, 4, n, 4, n, n + 2], w.ring * 4).map((tone) => ({ ...tone, at: tone.at + 0.12 }))];
    case 'step':
      return [note(2, 0, Math.min(w.ring, 0.16))];
    case 'good':
      return [note(4, 0), note(n, w.pace)];
    case 'bad':
      return [{ ...note(1 - n, 0, 0.3), hzEnd: scaleHz(w, -n) * 0.7 }];
    case 'big':
      return [...run([4, n, n + 2, n + 4], w.ring * 3), note(0, 4 * w.pace, w.ring * 3, soft * 0.7)];
    case 'collect':
      return run([n + 4, n + 2, n, 4, 2, 0], w.ring * 3);
  }
}

export function playSlot(slot: string, event: SlotEvent) {
  playTones(slotTones(slot, event));
}
