// Roulette sound effects, synthesised in the browser with the Web Audio API. No audio files are used.
// The pitches are the tones the product owner asked for (432, 528, 963 Hz and their "solfeggio" neighbours).

export type SoundName = 'click' | 'spin' | 'win' | 'lose';

export interface Tone {
  at: number; // seconds from the start of the effect
  hz: number;
  dur: number; // seconds
  gain: number; // 0..1
  type: OscillatorType;
}

/** Ticks of the ball passing the pockets: fast at first, slowing down until the ball settles. */
export function spinTicks(durationMs: number): number[] {
  const end = durationMs / 1000;
  const times: number[] = [];
  let gap = 0.055;
  for (let at = 0; at < end - 0.25; at += gap) {
    times.push(Number(at.toFixed(3)));
    gap *= 1.07;
  }
  return times;
}

/** The notes of one effect. Pure data, so the plan can be tested without a speaker. */
export function tones(name: SoundName, durationMs = 4600): Tone[] {
  switch (name) {
    case 'click':
      return [{ at: 0, hz: 963, dur: 0.07, gain: 0.12, type: 'sine' }];
    case 'spin':
      return [
        { at: 0, hz: 432, dur: durationMs / 1000, gain: 0.05, type: 'sine' },
        ...spinTicks(durationMs).map((at, i): Tone => ({ at, hz: i % 2 ? 528 : 432, dur: 0.035, gain: 0.1, type: 'triangle' })),
      ];
    case 'win':
      return [432, 528, 639, 963].map((hz, i): Tone => ({ at: i * 0.13, hz, dur: i === 3 ? 0.9 : 0.3, gain: 0.16, type: 'sine' }));
    case 'lose':
      return [432, 396, 285, 174].map((hz, i): Tone => ({ at: i * 0.18, hz, dur: i === 3 ? 0.7 : 0.3, gain: 0.12, type: 'sine' }));
  }
}

let ctx: AudioContext | undefined;

/** Plays an effect. Call it from a tap the first time, because browsers only start audio after a user action. */
export function playSound(name: SoundName, durationMs?: number) {
  try {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    ctx ??= new Ctor();
    if (ctx.state === 'suspended') void ctx.resume();
    const now = ctx.currentTime + 0.01;
    for (const tone of tones(name, durationMs)) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = tone.type;
      osc.frequency.value = tone.hz;
      gain.gain.setValueAtTime(0, now + tone.at);
      gain.gain.linearRampToValueAtTime(tone.gain, now + tone.at + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + tone.at + tone.dur);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now + tone.at);
      osc.stop(now + tone.at + tone.dur + 0.02);
    }
  } catch {
    // Sound is decoration; a browser that refuses audio must not break the game.
  }
}
