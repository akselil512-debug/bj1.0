// Hold & Win bonus for the Kultakuume slot. Pure rules; the expected return is computed exactly in
// holdWinMath() and checked by tests in tests/holdwin.test.ts. The numbers are recorded in docs/casino-math.md.
//
// Base game: every one of the 15 positions can carry a gold coin. Six or more coins start the bonus.
// Bonus: the coins lock and show a prize. The player gets three respins; every empty position can land
// a new coin, and any new coin sets the respins back to three. The bonus ends when the respins run out
// or the grid is full. A full grid doubles every prize.

import type { Rng } from './casino';

export const HW_CELLS = 15;
/** Chance that one position carries a coin on a normal spin. 0.1345 starts the bonus once in about 100 spins. */
export const HW_COIN_CHANCE = 0.1345;
/** Coins needed on one spin to start the bonus. */
export const HW_TRIGGER = 6;
export const HW_RESPINS = 3;
/** Chance that one empty position lands a coin on a respin. */
export const HW_HIT_CHANCE = 0.06;
export const HW_FULL_MULTIPLIER = 2;
/** Price of buying the bonus directly, in bets. The bought bonus starts with exactly six coins. */
export const HW_BUY_COST = 16;

export type Jackpot = 'Mini' | 'Minor' | 'Major' | 'Grand';
/** Coin prizes as multiples of the bet. The weights add up to ten million. */
export const HW_VALUES: { mult: number; weight: number; jackpot?: Jackpot }[] = [
  { mult: 0.2, weight: 3_000_000 },
  { mult: 0.5, weight: 3_000_000 },
  { mult: 1, weight: 2_200_000 },
  { mult: 2, weight: 1_000_000 },
  { mult: 5, weight: 550_000 },
  { mult: 10, weight: 200_000, jackpot: 'Mini' },
  { mult: 50, weight: 45_000, jackpot: 'Minor' },
  { mult: 500, weight: 4_999, jackpot: 'Major' },
  { mult: 1_000_000, weight: 1, jackpot: 'Grand' },
];
const VALUE_WEIGHT = HW_VALUES.reduce((sum, v) => sum + v.weight, 0);

export const jackpotOf = (mult: number): Jackpot | undefined => HW_VALUES.find((v) => v.mult === mult)?.jackpot;

/** Which positions carry a coin on a normal spin. Index = reel * 3 + row. */
export function drawCoins(rng: Rng): boolean[] {
  return Array.from({ length: HW_CELLS }, () => rng() < HW_COIN_CHANCE);
}

export function drawValue(rng: Rng): number {
  let x = rng() * VALUE_WEIGHT;
  for (const v of HW_VALUES) {
    x -= v.weight;
    if (x < 0) return v.mult;
  }
  return HW_VALUES[0].mult;
}

/** Six different positions for a bought bonus. */
export function buyStart(rng: Rng): number[] {
  const cells = Array.from({ length: HW_CELLS }, (_, i) => i);
  for (let i = cells.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [cells[i], cells[j]] = [cells[j], cells[i]];
  }
  return cells.slice(0, HW_TRIGGER).sort((a, b) => a - b);
}

export interface Coin {
  cell: number;
  mult: number;
}
export interface BonusStep {
  added: Coin[];
  /** Respins left after this respin. */
  respins: number;
}
export interface Bonus {
  start: Coin[];
  steps: BonusStep[];
  full: boolean;
}

/** Plays the whole bonus at once. The screen then shows it one respin at a time. */
export function playBonus(rng: Rng, startCells: number[]): Bonus {
  const filled = new Set(startCells);
  const start = startCells.map((cell) => ({ cell, mult: drawValue(rng) }));
  const steps: BonusStep[] = [];
  let respins = HW_RESPINS;
  while (respins > 0 && filled.size < HW_CELLS) {
    const added: Coin[] = [];
    for (let cell = 0; cell < HW_CELLS; cell++) {
      if (!filled.has(cell) && rng() < HW_HIT_CHANCE) added.push({ cell, mult: drawValue(rng) });
    }
    for (const coin of added) filled.add(coin.cell);
    respins = added.length > 0 ? HW_RESPINS : respins - 1;
    steps.push({ added, respins });
  }
  return { start, steps, full: filled.size === HW_CELLS };
}

/** Prize of one coin for a bet, in whole units of play money. */
export const coinPay = (mult: number, bet: number) => Math.round(mult * bet);

/** Coins on the grid after `shown` respins. */
export function coinsAfter(bonus: Bonus, shown: number): Coin[] {
  return [...bonus.start, ...bonus.steps.slice(0, shown).flatMap((s) => s.added)];
}

export function bonusPay(bonus: Bonus, bet: number): number {
  const sum = coinsAfter(bonus, bonus.steps.length).reduce((total, c) => total + coinPay(c.mult, bet), 0);
  return bonus.full ? sum * HW_FULL_MULTIPLIER : sum;
}

const choose = (n: number, k: number) => {
  let c = 1;
  for (let i = 0; i < k; i++) c = (c * (n - i)) / (i + 1);
  return c;
};
const binomial = (n: number, k: number, p: number) => choose(n, k) * p ** k * (1 - p) ** (n - k);

/** Chance of every final coin count for a bonus that starts with `start` coins. Exact. */
export function finalCounts(start: number): number[] {
  const memo = new Map<string, number[]>();
  const from = (n: number, respins: number): number[] => {
    const key = `${n}-${respins}`;
    const known = memo.get(key);
    if (known) return known;
    const out = new Array<number>(HW_CELLS + 1).fill(0);
    if (n === HW_CELLS || respins === 0) out[n] = 1;
    else {
      const empty = HW_CELLS - n;
      for (let j = 0; j <= empty; j++) {
        const p = binomial(empty, j, HW_HIT_CHANCE);
        const next = j === 0 ? from(n, respins - 1) : from(n + j, HW_RESPINS);
        next.forEach((q, m) => (out[m] += p * q));
      }
    }
    memo.set(key, out);
    return out;
  };
  return from(start, HW_RESPINS);
}

/** Exact long-run figures of the bonus. Amounts are in bets. */
export function holdWinMath() {
  const coinValue = HW_VALUES.reduce((sum, v) => sum + v.mult * v.weight, 0) / VALUE_WEIGHT;
  const value = (start: number) => finalCounts(start).reduce((sum, p, m) => sum + p * m * coinValue * (m === HW_CELLS ? HW_FULL_MULTIPLIER : 1), 0);
  const coins = (start: number) => finalCounts(start).reduce((sum, p, m) => sum + p * m, 0);
  let trigger = 0;
  let pay = 0;
  let coinCount = 0;
  for (let k = HW_TRIGGER; k <= HW_CELLS; k++) {
    const p = binomial(HW_CELLS, k, HW_COIN_CHANCE);
    trigger += p;
    pay += p * value(k);
    coinCount += p * coins(k);
  }
  const grandPerCoin = HW_VALUES.find((v) => v.jackpot === 'Grand')!.weight / VALUE_WEIGHT;
  return {
    coinValue, // average prize of one coin
    trigger, // chance that a normal spin starts the bonus
    averageBonus: pay / trigger, // average prize of a triggered bonus
    rtp: pay, // what the bonus adds to the slot's return
    grandPerSpin: coinCount * grandPerCoin, // chance of a Grand coin on a normal spin
    buyValue: value(HW_TRIGGER), // average prize of a bought bonus
    buyRtp: value(HW_TRIGGER) / HW_BUY_COST,
    fullPerBonus: finalCounts(HW_TRIGGER)[HW_CELLS],
  };
}
