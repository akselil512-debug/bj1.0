import { describe, expect, it } from 'vitest';
import { slotRtp } from '../src/game/casino';
import {
  bonusAverage, bonusFor, bonusMax, BONUSES, buyCost, drawGamblePrize, drawTokens, freeSpinsAverage, lineReturn, playBoard, playFreeSpins,
  TOKEN_TRIGGER, triggerChance,
} from '../src/game/slotbonus';
import { SLOT_THEMES } from '../src/ui/catalog';

function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The exact averages recorded in docs/casino-math.md, in bets. */
const AVERAGES: Record<string, number> = {
  faarao: 10.472, viikingit: 12.721, viidakko: 11.137, avaruus: 12.474, hedelmat: 11.363, merirosvot: 14.462, lohikaarme: 14.204,
  karkki: 11.621, noita: 15.969, safari: 13.241, pohjola: 10.152, atlantis: 10.536, rock: 14.438, ritarit: 14.06, neon: 12.8,
  puutarha: 12.607, dino: 12.917, samurai: 11.081, sirkus: 12.5,
};

describe('slot bonus games', () => {
  it('gives every slot its own bonus', () => {
    expect(BONUSES.map((b) => b.slot).sort()).toEqual(SLOT_THEMES.map((t) => t.id).sort());
    expect(new Set(BONUSES.map((b) => b.name)).size).toBe(20);
    // No two slots share the same rules: the rule data of every bonus is different.
    const data = BONUSES.map((b) => JSON.stringify(b.type === 'spins' ? b.spins : b.type === 'board' ? b.board : b.type === 'gamble' ? b.gamble : b.type));
    expect(new Set(data).size).toBe(20);
    expect(bonusFor('noita')?.name).toBe('Noidan pata');
    expect(bonusFor('ei-ole')).toBeUndefined();
  });
  it('starts a bonus about once in a hundred spins', () => {
    expect(1 / triggerChance()).toBeCloseTo(99.3, 1);
    const rng = seeded(3);
    let hits = 0;
    const spins = 300_000;
    for (let i = 0; i < spins; i++) if (drawTokens(rng).filter(Boolean).length >= TOKEN_TRIGGER) hits++;
    expect(hits / spins).toBeGreaterThan(triggerChance() * 0.93);
    expect(hits / spins).toBeLessThan(triggerChance() * 1.07);
  });
  it('has the exact average prizes that are recorded in docs/casino-math.md', () => {
    for (const b of BONUSES) {
      if (b.type === 'holdwin') continue;
      expect(bonusAverage(b), b.slot).toBeCloseTo(AVERAGES[b.slot], 2);
      expect(buyCost(b), b.slot).toBe(Math.ceil(AVERAGES[b.slot] * 1.07));
      expect(bonusAverage(b) / buyCost(b), b.slot).toBeLessThan(1); // a bought bonus returns under 100 %
      expect(bonusMax(b), b.slot).toBeGreaterThan(bonusAverage(b));
    }
    // A free spin without modifiers returns exactly what a normal spin does.
    expect(lineReturn({ spins: 1 })).toBeCloseTo(slotRtp(), 12);
    expect(freeSpinsAverage({ spins: 6, mult: 2 })).toBeCloseTo(12 * slotRtp(), 10);
    expect(freeSpinsAverage({ spins: 5, growing: true })).toBeCloseTo(15 * slotRtp(), 10);
  });
  it('matches the exact averages when the board bonuses are played many times', () => {
    for (const b of BONUSES) {
      if (b.type !== 'board') continue;
      const rng = seeded(11);
      const plays = 300_000;
      let sum = 0;
      for (let i = 0; i < plays; i++) {
        const board = playBoard(rng, b.board);
        sum += board.total;
        if (i < 200) {
          expect(board.steps.length, b.slot).toBeGreaterThan(0);
          expect(board.steps[board.steps.length - 1].total, b.slot).toBe(board.total);
          for (const step of board.steps) expect(step.tile, b.slot).toBeLessThan(board.labels.length);
        }
      }
      const average = sum / plays;
      expect(average / bonusAverage(b), b.slot).toBeGreaterThan(0.96);
      expect(average / bonusAverage(b), b.slot).toBeLessThan(1.04);
    }
  }, 60_000);
  it('matches the exact averages when the free spins are played many times', () => {
    for (const b of BONUSES) {
      if (b.type !== 'spins') continue;
      const rng = seeded(17);
      const plays = 40_000;
      let sum = 0;
      for (let i = 0; i < plays; i++) {
        const round = playFreeSpins(rng, b.spins);
        sum += round.total;
        if (i < 50) {
          expect(round.spins.length, b.slot).toBe(b.spins.spins);
          expect(round.spins.reduce((a, s) => a + s.pay, 0), b.slot).toBeCloseTo(round.total, 9);
          if (b.spins.wildReel !== undefined) expect(round.spins.every((s) => s.grid[b.spins.wildReel!].every((x) => x === 0))).toBe(true);
          if (b.spins.keep) expect(round.spins.every((s) => s.grid.flat().every((x) => x < b.spins.keep!))).toBe(true);
        }
      }
      const average = sum / plays;
      // Rare five-of-a-kind wins make free spins swing more than the board games, so the band is wider.
      expect(average / bonusAverage(b), b.slot).toBeGreaterThan(0.9);
      expect(average / bonusAverage(b), b.slot).toBeLessThan(1.1);
    }
  }, 60_000);
  it('keeps the gamble fair whatever the player does', () => {
    const b = bonusFor('neon')!;
    if (b.type !== 'gamble') throw new Error('neon is the gamble bonus');
    const rng = seeded(5);
    const plays = 400_000;
    let never = 0;
    let always = 0;
    for (let i = 0; i < plays; i++) {
      never += drawGamblePrize(rng, b.gamble);
      let prize = drawGamblePrize(rng, b.gamble);
      for (let d = 0; d < b.gamble.doubles && prize > 0; d++) prize = rng() < 0.5 ? prize * 2 : 0;
      always += prize;
    }
    expect(never / plays / bonusAverage(b)).toBeGreaterThan(0.98);
    expect(never / plays / bonusAverage(b)).toBeLessThan(1.02);
    expect(always / plays / bonusAverage(b)).toBeGreaterThan(0.93);
    expect(always / plays / bonusAverage(b)).toBeLessThan(1.07);
    expect(bonusMax(b)).toBe(3200);
  });
});

import { scaleHz, slotTones, SlotEvent, SOUND_WORLDS } from '../src/ui/sound';

describe('slot sound worlds', () => {
  const events: SlotEvent[] = ['spin', 'win', 'bigwin', 'token', 'bonus', 'step', 'good', 'bad', 'big', 'collect'];
  it('gives every slot its own key, scale and instrument', () => {
    expect(Object.keys(SOUND_WORLDS).sort()).toEqual(SLOT_THEMES.map((t) => t.id).sort());
    const signature = Object.values(SOUND_WORLDS).map((w) => `${w.root}|${w.scale.join(',')}|${w.wave}|${w.ring}|${w.pace}`);
    expect(new Set(signature).size).toBe(20);
    // No two slots play the same win tune.
    const tunes = SLOT_THEMES.map((t) => slotTones(t.id, 'win').map((x) => `${x.hz.toFixed(1)}@${x.at.toFixed(2)}${x.type}`).join(' '));
    expect(new Set(tunes).size).toBe(20);
  });
  it('plays only notes of the slot\'s own scale', () => {
    for (const [slot, world] of Object.entries(SOUND_WORLDS)) {
      const allowed = new Set<string>();
      for (let d = -world.scale.length * 2; d <= world.scale.length * 3; d++) allowed.add(scaleHz(world, d).toFixed(2));
      for (const event of events) {
        const list = slotTones(slot, event);
        expect(list.length, `${slot} ${event}`).toBeGreaterThan(0);
        for (const tone of list) {
          if (!tone.noise) expect(allowed.has(tone.hz.toFixed(2)), `${slot} ${event} ${tone.hz}`).toBe(true);
          expect(tone.gain).toBeLessThanOrEqual(0.2);
        }
      }
    }
  });
});

