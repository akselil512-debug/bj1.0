import { describe, expect, it } from 'vitest';
import { slotRtp } from '../src/game/casino';
import {
  bonusPay, buyStart, coinPay, coinsAfter, drawCoins, drawValue, finalCounts, holdWinMath, HW_BUY_COST, HW_CELLS, HW_RESPINS,
  HW_TRIGGER, HW_VALUES, jackpotOf, playBonus,
} from '../src/game/holdwin';

/** Small seeded generator so the simulation gives the same result every run. */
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

describe('Hold & Win bonus', () => {
  it('has the exact figures that are recorded in docs/casino-math.md', () => {
    const m = holdWinMath();
    expect(m.coinValue).toBeCloseTo(1.67995, 10);
    expect(1 / m.trigger).toBeCloseTo(100.3, 1); // the owner asked for a bonus about every 100 spins
    expect(m.averageBonus).toBeCloseTo(15.218, 3);
    expect(m.rtp * 100).toBeCloseTo(15.176, 3);
    // With a bonus this frequent and the prizes unchanged, the slot pays back more than it takes in.
    expect((slotRtp() + m.rtp) * 100).toBeCloseTo(109.87, 2);
    expect(m.buyValue).toBeCloseTo(15.018, 3);
    expect(m.buyRtp * 100).toBeCloseTo(93.86, 2); // buying costs 16 bets and returns 15.018 on average
    expect(1 / m.grandPerSpin / 1e6).toBeCloseTo(111.6, 1); // a Grand coin about once in 112 million spins
  });
  it('pays up to a million times the bet from one coin, and the weights add up', () => {
    expect(Math.max(...HW_VALUES.map((v) => v.mult))).toBe(1_000_000);
    expect(HW_VALUES.reduce((sum, v) => sum + v.weight, 0)).toBe(10_000_000);
    expect(jackpotOf(1_000_000)).toBe('Grand');
    expect(jackpotOf(1)).toBeUndefined();
    expect(coinPay(0.2, 90)).toBe(18);
    expect(coinPay(1_000_000, 9000)).toBe(9_000_000_000);
    expect(drawValue(() => 0)).toBe(0.2);
    expect(drawValue(() => 0.99999999)).toBe(1_000_000);
  });
  it('gives every final coin count a chance that sums to one', () => {
    for (let start = HW_TRIGGER; start <= HW_CELLS; start++) {
      const counts = finalCounts(start);
      expect(counts.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12);
      expect(counts.slice(0, start).every((p) => p === 0)).toBe(true);
    }
    expect(finalCounts(HW_CELLS)[HW_CELLS]).toBe(1);
  });
  it('follows the respin rules in every played bonus', () => {
    const rng = seeded(7);
    for (let i = 0; i < 3000; i++) {
      const start = buyStart(rng);
      expect(new Set(start).size).toBe(HW_TRIGGER);
      const bonus = playBonus(rng, start);
      let respins = HW_RESPINS;
      const seen = new Set(start);
      bonus.steps.forEach((step, n) => {
        for (const coin of step.added) {
          expect(seen.has(coin.cell)).toBe(false);
          seen.add(coin.cell);
        }
        respins = step.added.length > 0 ? HW_RESPINS : respins - 1;
        expect(step.respins).toBe(respins);
        if (n < bonus.steps.length - 1) expect(respins > 0 && seen.size < HW_CELLS).toBe(true);
      });
      expect(respins === 0 || seen.size === HW_CELLS).toBe(true);
      expect(bonus.full).toBe(seen.size === HW_CELLS);
      expect(coinsAfter(bonus, bonus.steps.length).length).toBe(seen.size);
      expect(bonusPay(bonus, 90)).toBeGreaterThanOrEqual(HW_TRIGGER * 18);
    }
  });
  it('doubles the prizes on a full grid', () => {
    const bonus = { start: Array.from({ length: HW_CELLS }, (_, cell) => ({ cell, mult: 1 })), steps: [], full: true };
    expect(bonusPay(bonus, 90)).toBe(HW_CELLS * 90 * 2);
    expect(bonusPay({ ...bonus, start: bonus.start.slice(0, 6), full: false }, 90)).toBe(6 * 90);
  });
  it('matches the exact figures in a simulation', () => {
    const rng = seeded(21);
    const spins = 400_000;
    let triggers = 0;
    for (let i = 0; i < spins; i++) if (drawCoins(rng).filter(Boolean).length >= HW_TRIGGER) triggers++;
    expect(triggers / spins).toBeGreaterThan(holdWinMath().trigger * 0.9);
    expect(triggers / spins).toBeLessThan(holdWinMath().trigger * 1.1);
    // Coin count of bought bonuses: the count decides the prize, and it has no rare jackpots to blur the average.
    const bonuses = 100_000;
    let coins = 0;
    for (let i = 0; i < bonuses; i++) {
      const b = playBonus(rng, buyStart(rng));
      coins += coinsAfter(b, b.steps.length).length;
    }
    const exact = finalCounts(HW_TRIGGER).reduce((sum, p, m) => sum + p * m, 0);
    expect(coins / bonuses).toBeCloseTo(exact, 1);
    expect(HW_BUY_COST).toBe(16);
  });
});
