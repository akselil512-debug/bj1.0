// Slot game types other than the classic 5x3 line game in casino.ts. Pure rules.
//
// - cluster: 7x7 grid. Five or more touching symbols of one kind win, vanish, and new symbols fall in.
// - scatter: 6x5 grid. Nine or more of one symbol anywhere win and vanish; every tumble raises the multiplier.
// - ways: 5x3 grid. A symbol on neighbouring reels from the left wins in every possible way (243 ways).
// - classic: 3x3 grid, five lines, and a fourth reel that multiplies the win.
//
// All pays are in hundredths of the total bet, so sums stay exact. Returns are in docs/casino-math.md:
// ways and classic are computed exactly here; cluster and scatter come from a large simulation (tools/slot-sim.c),
// which replays this file's rules draw for draw.

import { Rng, SLOT_WEIGHTS, slotRtp } from './casino';

export type EngineKind = 'lines' | 'cluster' | 'scatter' | 'ways' | 'classic';

/** Which slot plays which game type. Slots that are not listed play the 5x3 line game. */
const ENGINE_OF: Record<string, EngineKind> = {
  avaruus: 'cluster', karkki: 'cluster', dino: 'cluster',
  noita: 'scatter', merirosvot: 'scatter', rock: 'scatter',
  viikingit: 'ways', ritarit: 'ways', safari: 'ways',
  neon: 'classic', sirkus: 'classic',
};
export const engineOf = (slot: string): EngineKind => ENGINE_OF[slot] ?? 'lines';

export const GRID: Record<EngineKind, { cols: number; rows: number }> = {
  lines: { cols: 5, rows: 3 },
  cluster: { cols: 7, rows: 7 },
  scatter: { cols: 6, rows: 5 },
  ways: { cols: 5, rows: 3 },
  classic: { cols: 3, rows: 3 },
};

/** One picture of the grid. A spin with tumbles has several. */
export interface Frame {
  /** grid[col][row], row 0 at the top. */
  grid: number[][];
  /** Positions that win (or burst) in this frame, as "col-row". */
  win: string[];
  /** Prize of this frame in hundredths of the bet, multiplier included. */
  pay: number;
  mult: number;
  /** Cluster game: the charge burst removed these symbols without a prize. */
  burst?: boolean;
}
export interface Spin {
  frames: Frame[];
  /** Total prize in hundredths of the bet. */
  total: number;
  /** Classic game: what the multiplier reel shows. */
  reelMult?: number;
}

/** Draws a symbol from weights that add up to 100. Index 0 is the wild, which the tumbling games do not use. */
function drawDrop(rng: Rng, weights: number[]): number {
  const x = Math.floor(rng() * 100);
  let sum = 0;
  for (let s = 1; s < weights.length; s++) {
    sum += weights[s];
    if (x < sum) return s;
  }
  return weights.length - 1;
}

const fill = (rng: Rng, cols: number, rows: number, draw: (rng: Rng, col: number) => number) =>
  Array.from({ length: cols }, (_, col) => Array.from({ length: rows }, () => draw(rng, col)));
const copy = (grid: number[][]) => grid.map((col) => [...col]);

/** Removes the marked positions; the rest of each column falls down and new symbols come in from the top. */
function tumble(rng: Rng, grid: number[][], gone: boolean[][], weights: number[]): void {
  for (let col = 0; col < grid.length; col++) {
    const rows = grid[col].length;
    const kept = grid[col].filter((_, row) => !gone[col][row]);
    const fresh = Array.from({ length: rows - kept.length }, () => drawDrop(rng, weights));
    grid[col] = [...fresh, ...kept];
  }
}

// ---- Cluster game ----

/** The five symbols of the cluster game, out of 100. Symbol 1 is the rarest and pays the most. */
export const CLUSTER_WEIGHTS = [0, 14, 17, 20, 23, 26];
/** Smallest cluster size of each pay step. */
export const CLUSTER_SIZES = [5, 6, 7, 8, 9, 10, 12, 15];
/** CLUSTER_PAYS[symbol][step], hundredths of the bet. */
export const CLUSTER_PAYS: number[][] = [
  [],
  [120, 180, 250, 350, 500, 750, 1500, 4000],
  [60, 90, 120, 180, 240, 360, 750, 1800],
  [35, 55, 75, 110, 150, 220, 450, 1100],
  [25, 35, 50, 70, 100, 150, 300, 750],
  [20, 30, 40, 50, 70, 100, 200, 500],
];
/** Symbols a spin must clear before the charge bursts. */
export const CLUSTER_CHARGE = 20;
/** No spin tumbles more often than this. */
const TUMBLE_CAP = 60;

const stepOf = (sizes: number[], n: number) => {
  let step = -1;
  for (let i = 0; i < sizes.length; i++) if (n >= sizes[i]) step = i;
  return step;
};

export function playCluster(rng: Rng): Spin {
  const { cols, rows } = GRID.cluster;
  const grid = fill(rng, cols, rows, (r) => drawDrop(r, CLUSTER_WEIGHTS));
  const frames: Frame[] = [];
  let total = 0;
  let charge = 0;
  let burst = false;
  for (let round = 0; round < TUMBLE_CAP; round++) {
    const gone = grid.map((col) => col.map(() => false));
    const seen = grid.map((col) => col.map(() => false));
    const win: string[] = [];
    let pay = 0;
    for (let col = 0; col < cols; col++) {
      for (let row = 0; row < rows; row++) {
        if (seen[col][row]) continue;
        // Collect the group of touching symbols this position belongs to.
        const symbol = grid[col][row];
        const group: [number, number][] = [[col, row]];
        seen[col][row] = true;
        for (let i = 0; i < group.length; i++) {
          const [c, r] = group[i];
          for (const [nc, nr] of [[c + 1, r], [c - 1, r], [c, r + 1], [c, r - 1]]) {
            if (nc < 0 || nc >= cols || nr < 0 || nr >= rows || seen[nc][nr] || grid[nc][nr] !== symbol) continue;
            seen[nc][nr] = true;
            group.push([nc, nr]);
          }
        }
        const step = stepOf(CLUSTER_SIZES, group.length);
        if (step < 0) continue;
        pay += CLUSTER_PAYS[symbol][step];
        for (const [c, r] of group) {
          gone[c][r] = true;
          win.push(`${c}-${r}`);
        }
      }
    }
    if (pay > 0) {
      frames.push({ grid: copy(grid), win, pay, mult: 1 });
      total += pay;
      charge += win.length;
      tumble(rng, grid, gone, CLUSTER_WEIGHTS);
      continue;
    }
    if (!burst && charge >= CLUSTER_CHARGE) {
      // The charge bursts once: every symbol of one kind on the grid is cleared, and the tumbling goes on.
      const kinds = [...new Set(grid.flat())].sort((a, b) => a - b);
      const kind = kinds[Math.floor(rng() * kinds.length)];
      grid.forEach((col, c) => col.forEach((symbol, r) => {
        if (symbol !== kind) return;
        gone[c][r] = true;
        win.push(`${c}-${r}`);
      }));
      frames.push({ grid: copy(grid), win, pay: 0, mult: 1, burst: true });
      burst = true;
      tumble(rng, grid, gone, CLUSTER_WEIGHTS);
      continue;
    }
    break;
  }
  frames.push({ grid: copy(grid), win: [], pay: 0, mult: 1 });
  return { frames, total };
}

// ---- Scatter game: pays anywhere ----

/** Symbols of the scatter game, out of 100. */
export const SCATTER_WEIGHTS = [0, 8, 10, 12, 14, 17, 19, 20];
/** Smallest count of each pay step. */
export const SCATTER_COUNTS = [9, 11, 13];
/** SCATTER_PAYS[symbol][step], hundredths of the bet. */
export const SCATTER_PAYS: number[][] = [
  [],
  [1200, 3000, 6000],
  [300, 1200, 3000],
  [230, 600, 1700],
  [170, 250, 1400],
  [120, 170, 1150],
  [90, 140, 900],
  [30, 85, 230],
];

export function playScatter(rng: Rng): Spin {
  const { cols, rows } = GRID.scatter;
  const grid = fill(rng, cols, rows, (r) => drawDrop(r, SCATTER_WEIGHTS));
  const frames: Frame[] = [];
  let total = 0;
  for (let mult = 1; mult <= TUMBLE_CAP; mult++) {
    const counts = new Array<number>(SCATTER_WEIGHTS.length).fill(0);
    for (const col of grid) for (const symbol of col) counts[symbol]++;
    let pay = 0;
    for (let s = 1; s < counts.length; s++) {
      const step = stepOf(SCATTER_COUNTS, counts[s]);
      if (step >= 0) pay += SCATTER_PAYS[s][step];
    }
    if (pay === 0) break;
    const gone = grid.map((col) => col.map((symbol) => counts[symbol] >= SCATTER_COUNTS[0]));
    const win = grid.flatMap((col, c) => col.flatMap((_, r) => (gone[c][r] ? [`${c}-${r}`] : [])));
    // The first win of a spin pays x1, the next tumble x2, then x3 and so on.
    frames.push({ grid: copy(grid), win, pay: pay * mult, mult });
    total += pay * mult;
    tumble(rng, grid, gone, SCATTER_WEIGHTS);
  }
  frames.push({ grid: copy(grid), win: [], pay: 0, mult: 1 });
  return { frames, total };
}

// ---- Ways game: 243 ways ----

const WEIGHT_TOTAL = SLOT_WEIGHTS.reduce((a, b) => a + b, 0);
/** WAYS_PAYS[symbol] for 3, 4 and 5 reels, hundredths of the bet for one way. The wild (0) never starts a win. */
export const WAYS_PAYS: number[][] = [
  [],
  [160, 650, 3250],
  [100, 325, 1300],
  [65, 160, 650],
  [40, 100, 325],
  [25, 65, 195],
  [16, 40, 130],
  [8, 24, 80],
];

/** The first reel has no wild, so every win starts with a real symbol. */
function drawWays(rng: Rng, col: number): number {
  const first = col === 0 ? 1 : 0;
  let x = rng() * (WEIGHT_TOTAL - (col === 0 ? SLOT_WEIGHTS[0] : 0));
  for (let s = first; s < SLOT_WEIGHTS.length; s++) {
    x -= SLOT_WEIGHTS[s];
    if (x < 0) return s;
  }
  return SLOT_WEIGHTS.length - 1;
}

export function playWays(rng: Rng): Spin {
  const { cols, rows } = GRID.ways;
  const grid = fill(rng, cols, rows, drawWays);
  const win = new Set<string>();
  let total = 0;
  for (let s = 1; s < SLOT_WEIGHTS.length; s++) {
    let ways = 1;
    let reels = 0;
    for (; reels < cols; reels++) {
      const count = grid[reels].filter((x) => x === s || x === 0).length;
      if (count === 0) break;
      ways *= count;
    }
    if (reels < 3) continue;
    total += WAYS_PAYS[s][reels - 3] * ways;
    for (let c = 0; c < reels; c++) grid[c].forEach((x, r) => (x === s || x === 0) && win.add(`${c}-${r}`));
  }
  return { frames: [{ grid, win: [...win], pay: total, mult: 1 }], total };
}

/** Exact return of the ways game, as a share of the bet. Reels are independent, so expectations multiply. */
export function waysRtp(): number {
  const rows = GRID.ways.rows;
  const wild = SLOT_WEIGHTS[0] / WEIGHT_TOTAL;
  let expected = 0;
  for (let s = 1; s < SLOT_WEIGHTS.length; s++) {
    const first = (rows * SLOT_WEIGHTS[s]) / (WEIGHT_TOTAL - SLOT_WEIGHTS[0]); // average count on reel 1
    const share = SLOT_WEIGHTS[s] / WEIGHT_TOTAL + wild;
    const more = rows * share; // average count of the symbol or a wild on a later reel
    const none = (1 - share) ** rows; // chance that a later reel has neither
    expected += first * (more ** 2 * none * WAYS_PAYS[s][0] + more ** 3 * none * WAYS_PAYS[s][1] + more ** 4 * WAYS_PAYS[s][2]);
  }
  return expected / 100;
}

// ---- Classic game: three reels, five lines and a multiplier reel ----

/** Rows on the three reels for each of the five lines. */
export const CLASSIC_LINES = [[1, 1, 1], [0, 0, 0], [2, 2, 2], [0, 1, 2], [2, 1, 0]];
/** Pay for three in a line, hundredths of the bet. Index 0 is three wilds. */
export const CLASSIC_PAYS = [10000, 2800, 1350, 670, 450, 280, 170, 110];
/** What the multiplier reel shows, with weights out of 100. */
export const CLASSIC_MULTS: [number, number][] = [[1, 60], [2, 25], [3, 10], [5, 5]];

function drawClassic(rng: Rng): number {
  let x = rng() * WEIGHT_TOTAL;
  for (let s = 0; s < SLOT_WEIGHTS.length; s++) {
    x -= SLOT_WEIGHTS[s];
    if (x < 0) return s;
  }
  return SLOT_WEIGHTS.length - 1;
}

export function playClassic(rng: Rng): Spin {
  const { cols, rows } = GRID.classic;
  const grid = fill(rng, cols, rows, drawClassic);
  const win = new Set<string>();
  let pay = 0;
  for (const line of CLASSIC_LINES) {
    const symbols = line.map((row, col) => grid[col][row]);
    const symbol = symbols.find((s) => s !== 0) ?? 0;
    if (!symbols.every((s) => s === symbol || s === 0)) continue;
    pay += CLASSIC_PAYS[symbol];
    line.forEach((row, col) => win.add(`${col}-${row}`));
  }
  let x = Math.floor(rng() * 100);
  let reelMult = 1;
  for (const [mult, weight] of CLASSIC_MULTS) {
    if (x < weight) {
      reelMult = mult;
      break;
    }
    x -= weight;
  }
  return { frames: [{ grid, win: [...win], pay: pay * reelMult, mult: reelMult }], total: pay * reelMult, reelMult };
}

/** Exact return of the classic game. Every line has the same distribution and the multiplier is independent. */
export function classicRtp(): number {
  const wild = SLOT_WEIGHTS[0] / WEIGHT_TOTAL;
  let line = wild ** 3 * CLASSIC_PAYS[0];
  for (let s = 1; s < SLOT_WEIGHTS.length; s++) line += ((SLOT_WEIGHTS[s] / WEIGHT_TOTAL + wild) ** 3 - wild ** 3) * CLASSIC_PAYS[s];
  const mult = CLASSIC_MULTS.reduce((sum, [m, weight]) => sum + m * weight, 0) / 100;
  return (CLASSIC_LINES.length * line * mult) / 100;
}

/**
 * Returns of the two tumbling games, from tools/slot-sim.c with seed 2026:
 * cluster 200 million spins (standard error 0.011 %), scatter 400 million spins (standard error 0.019 %).
 */
export const SIMULATED_RTP = { cluster: 0.961513, scatter: 0.941504 };

/** Long-run return of the base game of each game type, as a share of the bet. */
export function engineRtp(kind: EngineKind): number {
  if (kind === 'ways') return waysRtp();
  if (kind === 'classic') return classicRtp();
  if (kind === 'lines') return slotRtp();
  return SIMULATED_RTP[kind];
}

export function playEngine(kind: EngineKind, rng: Rng): Spin {
  if (kind === 'cluster') return playCluster(rng);
  if (kind === 'scatter') return playScatter(rng);
  if (kind === 'ways') return playWays(rng);
  if (kind === 'classic') return playClassic(rng);
  throw new Error('the line game is played by casino.ts');
}
