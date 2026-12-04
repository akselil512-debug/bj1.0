// Pure rules for the quick casino games: slots, dice, mines, plinko and crash.
// Every payout here is checked by tests in tests/casino.test.ts (exact expected return, not guesses).

export type Rng = () => number;

/** Rounds down to two decimals; payouts never round in the player's favour. */
export const floor2 = (x: number) => Math.floor(x * 100 + 1e-7) / 100;

// ---- Slots: 5 reels x 3 rows, 9 fixed paylines, symbol 0 is wild ----

export const SLOT_REELS = 5;
export const SLOT_ROWS = 3;
/** Relative chance of each symbol in every cell. Index 0 is the wild. */
export const SLOT_WEIGHTS = [2, 5, 7, 9, 12, 15, 18, 22];
/** Pay for 3, 4 and 5 in a row from the left, as multiples of the line bet. */
export const SLOT_PAYS: [number, number, number][] = [
  [150, 750, 4000],
  [90, 380, 1800],
  [55, 185, 750],
  [36, 110, 370],
  [22, 75, 220],
  [15, 45, 150],
  [11, 30, 90],
  [7, 18, 55],
];
/** Row index on each reel for every payline. */
export const PAYLINES: number[][] = [
  [1, 1, 1, 1, 1],
  [0, 0, 0, 0, 0],
  [2, 2, 2, 2, 2],
  [0, 1, 2, 1, 0],
  [2, 1, 0, 1, 2],
  [0, 0, 1, 2, 2],
  [2, 2, 1, 0, 0],
  [1, 0, 0, 0, 1],
  [1, 2, 2, 2, 1],
];

const WEIGHT_TOTAL = SLOT_WEIGHTS.reduce((a, b) => a + b, 0);

function drawSymbol(rng: Rng): number {
  let x = rng() * WEIGHT_TOTAL;
  for (let s = 0; s < SLOT_WEIGHTS.length; s++) {
    x -= SLOT_WEIGHTS[s];
    if (x < 0) return s;
  }
  return SLOT_WEIGHTS.length - 1;
}

/** grid[reel][row] */
export function spinReels(rng: Rng): number[][] {
  return Array.from({ length: SLOT_REELS }, () => Array.from({ length: SLOT_ROWS }, () => drawSymbol(rng)));
}

/** Win on one line: the first non-wild symbol from the left sets the symbol, wilds count as it. */
export function lineWin(symbols: number[]): { symbol: number; count: number; pay: number } | null {
  const symbol = symbols.find((s) => s !== 0) ?? 0;
  let count = 0;
  for (const s of symbols) {
    if (s !== symbol && s !== 0) break;
    count++;
  }
  return count >= 3 ? { symbol, count, pay: SLOT_PAYS[symbol][count - 3] } : null;
}

export interface SlotWin {
  line: number;
  symbol: number;
  count: number;
  amount: number;
}

export function evaluateSlots(grid: number[][], lineBet: number): { wins: SlotWin[]; total: number } {
  const wins: SlotWin[] = [];
  PAYLINES.forEach((rows, line) => {
    const win = lineWin(rows.map((row, reel) => grid[reel][row]));
    if (win) wins.push({ line, symbol: win.symbol, count: win.count, amount: Math.floor(win.pay * lineBet) });
  });
  return { wins, total: wins.reduce((sum, w) => sum + w.amount, 0) };
}

/** Exact long-run return of the slot machine (every payline has the same distribution). */
export function slotRtp(): number {
  const n = SLOT_WEIGHTS.length;
  let expected = 0;
  const line = [0, 0, 0, 0, 0];
  const walk = (reel: number, p: number) => {
    if (reel === SLOT_REELS) {
      const win = lineWin(line);
      if (win) expected += p * win.pay;
      return;
    }
    for (let s = 0; s < n; s++) {
      line[reel] = s;
      walk(reel + 1, (p * SLOT_WEIGHTS[s]) / WEIGHT_TOTAL);
    }
  };
  walk(0, 1);
  return expected;
}

// ---- Dice: roll 0.00–99.99, win when the roll is under the target ----

export const DICE_MIN = 2;
export const DICE_MAX = 95;
export const diceMultiplier = (target: number) => floor2(99 / target);
export const rollDice = (rng: Rng) => Math.floor(rng() * 10000) / 100;
export const diceWins = (roll: number, target: number) => roll < target;

// ---- Mines: 25 squares, pick safe ones, cash out any time ----

export const MINE_SQUARES = 25;

export function placeMines(rng: Rng, mines: number): Set<number> {
  const set = new Set<number>();
  while (set.size < mines) set.add(Math.floor(rng() * MINE_SQUARES));
  return set;
}

/** Multiplier after `picks` safe squares: fair odds times 0.99. */
export function minesMultiplier(mines: number, picks: number): number {
  let fair = 1;
  for (let i = 0; i < picks; i++) fair *= (MINE_SQUARES - i) / (MINE_SQUARES - mines - i);
  return floor2(0.99 * fair);
}

// ---- Plinko: 12 rows of pegs, 13 slots ----

export const PLINKO_ROWS = 12;
export type PlinkoRisk = 'low' | 'medium' | 'high';
export const PLINKO: Record<PlinkoRisk, number[]> = {
  low: [10, 3, 1.6, 1.4, 1.1, 1, 0.5, 1, 1.1, 1.4, 1.6, 3, 10],
  medium: [33, 11, 4, 2, 1.1, 0.6, 0.3, 0.6, 1.1, 2, 4, 11, 33],
  high: [170, 24, 8.1, 2, 0.7, 0.2, 0.2, 0.2, 0.7, 2, 8.1, 24, 170],
};

/** One ball: true means it bounced right at that row. The slot is the number of right bounces. */
export function dropBall(rng: Rng): { path: boolean[]; slot: number } {
  const path = Array.from({ length: PLINKO_ROWS }, () => rng() < 0.5);
  return { path, slot: path.filter(Boolean).length };
}

const choose = (n: number, k: number) => {
  let c = 1;
  for (let i = 1; i <= k; i++) c = (c * (n - k + i)) / i;
  return c;
};

export function plinkoRtp(risk: PlinkoRisk): number {
  return PLINKO[risk].reduce((sum, m, slot) => sum + (choose(PLINKO_ROWS, slot) / 2 ** PLINKO_ROWS) * m, 0);
}

// ---- Crash: the multiplier climbs until it crashes; cash out before that ----

/** P(crash point >= x) = 0.99 / x for x >= 1, so every cash-out target returns 99 % in the long run. */
export function crashPoint(rng: Rng): number {
  return Math.max(1, floor2(0.99 / (1 - rng())));
}

/** Multiplier shown `ms` milliseconds into the round. */
export const crashAt = (ms: number) => floor2(Math.exp(ms / 9000));
