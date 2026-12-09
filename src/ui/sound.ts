// Roulette sound effects, synthesised in the browser with the Web Audio API. No audio files are used.
// The tones use the pitches the product owner asked for (432, 528, 963 Hz and their "solfeggio" neighbours).
// The spinning ball is filtered noise, so it sounds like a real ball; its bands are multiples of 432 Hz.

export type SoundName = 'click' | 'spin' | 'win' | 'lose';

export interface Tone {
  at: number; // seconds from the start of the effect
  hz: number;
  dur: number; // seconds
  gain: number; // 0..1
  type: OscillatorType;
  /** Filtered noise instead of a pure tone: `hz` is then the centre of the band, sliding to `hzEnd` if given. */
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
  }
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
  try {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    ctx ??= new Ctor();
    if (ctx.state === 'suspended') void ctx.resume();
    const now = ctx.currentTime + 0.01;
    for (const tone of tones(name, durationMs)) {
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
        osc.frequency.value = tone.hz;
        osc.connect(gain);
        osc.start(start);
        osc.stop(start + tone.dur + 0.02);
      }
    }
  } catch {
    // Sound is decoration; a browser that refuses audio must not break the game.
  }
}
