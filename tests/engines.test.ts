import { describe, expect, it } from 'vitest';
import { SLOT_THEMES } from '../src/ui/catalog';
import {
  CLASSIC_LINES, CLASSIC_PAYS, classicRtp, CLUSTER_CHARGE, CLUSTER_PAYS, CLUSTER_SIZES, engineOf, engineRtp, GRID, playClassic, playCluster,
  playScatter, playWays, SCATTER_COUNTS, SCATTER_PAYS, SIMULATED_RTP, WAYS_PAYS, waysRtp,
} from '../src/game/engines';
import { slotRtp } from '../src/game/casino';

/** mulberry32, the same generator tools/slot-sim.c uses. */
function mulberry(a: number) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Sizes of the groups of touching equal symbols on a grid. */
function groups(grid: number[][]): { symbol: number; cells: string[] }[] {
  const seen = new Set<string>();
  const found: { symbol: number; cells: string[] }[] = [];
  grid.forEach((col, c) => col.forEach((symbol, r) => {
    if (seen.has(`${c}-${r}`)) return;
    const cells = [`${c}-${r}`];
    seen.add(cells[0]);
    for (let i = 0; i < cells.length; i++) {
      const [x, y] = cells[i].split('-').map(Number);
      for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
        const key = `${nx}-${ny}`;
        if (grid[nx]?.[ny] !== symbol || seen.has(key)) continue;
        seen.add(key);
        cells.push(key);
      }
    }
    found.push({ symbol, cells });
  }));
  return found;
}

const payStep = (sizes: number[], n: number) => sizes.filter((size) => n >= size).length - 1;

describe('slot game types', () => {
  it('spreads five game types over the twenty slots', () => {
    const kinds = SLOT_THEMES.map((theme) => engineOf(theme.id));
    expect(new Set(kinds)).toEqual(new Set(['lines', 'cluster', 'scatter', 'ways', 'classic']));
    expect(kinds.filter((k) => k === 'lines')).toHaveLength(9);
    expect(kinds.filter((k) => k === 'cluster')).toHaveLength(3);
    expect(kinds.filter((k) => k === 'scatter')).toHaveLength(3);
    expect(kinds.filter((k) => k === 'ways')).toHaveLength(3);
    expect(kinds.filter((k) => k === 'classic')).toHaveLength(2);
    expect(engineRtp('lines')).toBe(slotRtp());
  });

  it('cluster game: groups of five or more win, vanish and tumble; the charge bursts once', () => {
    const rng = mulberry(3);
    let bursts = 0;
    for (let i = 0; i < 3000; i++) {
      const spin = playCluster(rng);
      let total = 0;
      let cleared = 0;
      spin.frames.forEach((frame, at) => {
        expect(frame.grid).toHaveLength(GRID.cluster.cols);
        for (const col of frame.grid) expect(col).toHaveLength(GRID.cluster.rows);
        const winners = groups(frame.grid).filter((g) => g.cells.length >= CLUSTER_SIZES[0]);
        if (frame.burst) {
          // A burst comes only when nothing wins and the spin has cleared enough symbols; it removes one whole kind.
          expect(winners).toHaveLength(0);
          expect(cleared).toBeGreaterThanOrEqual(CLUSTER_CHARGE);
          const kind = frame.grid[Number(frame.win[0].split('-')[0])][Number(frame.win[0].split('-')[1])];
          expect(frame.win).toHaveLength(frame.grid.flat().filter((s) => s === kind).length);
          expect(frame.pay).toBe(0);
          bursts++;
        } else {
          expect(new Set(frame.win)).toEqual(new Set(winners.flatMap((g) => g.cells)));
          expect(frame.pay).toBe(winners.reduce((sum, g) => sum + CLUSTER_PAYS[g.symbol][payStep(CLUSTER_SIZES, g.cells.length)], 0));
          cleared += frame.win.length;
        }
        // Only the last picture is without wins.
        expect(frame.win.length === 0).toBe(at === spin.frames.length - 1);
        total += frame.pay;
      });
      expect(spin.frames.filter((f) => f.burst).length).toBeLessThanOrEqual(1);
      expect(spin.total).toBe(total);
    }
    expect(bursts).toBeGreaterThan(200);
  });

  it('scatter game: nine or more of a symbol anywhere win, and every tumble raises the multiplier', () => {
    const rng = mulberry(4);
    let tumbles = 0;
    for (let i = 0; i < 5000; i++) {
      const spin = playScatter(rng);
      let total = 0;
      spin.frames.forEach((frame, at) => {
        const counts = new Map<number, number>();
        for (const s of frame.grid.flat()) counts.set(s, (counts.get(s) ?? 0) + 1);
        const winners = [...counts].filter(([, n]) => n >= SCATTER_COUNTS[0]);
        const last = at === spin.frames.length - 1;
        expect(winners.length === 0).toBe(last);
        if (!last) {
          expect(frame.mult).toBe(at + 1);
          expect(frame.pay).toBe(frame.mult * winners.reduce((sum, [s, n]) => sum + SCATTER_PAYS[s][payStep(SCATTER_COUNTS, n)], 0));
          expect(frame.win).toHaveLength(winners.reduce((sum, [, n]) => sum + n, 0));
          if (at > 0) tumbles++;
        }
        total += frame.pay;
      });
      expect(spin.total).toBe(total);
    }
    expect(tumbles).toBeGreaterThan(100);
  });

  it('ways game: pays every way from the left, and the return is exact', () => {
    const rng = mulberry(5);
    let sum = 0;
    const spins = 400_000;
    for (let i = 0; i < spins; i++) {
      const spin = playWays(rng);
      sum += spin.total;
      if (i >= 2000) continue;
      const grid = spin.frames[0].grid;
      expect(grid[0]).not.toContain(0); // no wild on the first reel
      // Count the ways by walking through every combination of rows.
      let expected = 0;
      for (let s = 1; s <= 7; s++) {
        for (let reels = 5; reels >= 3; reels--) {
          let ways = 0;
          const walk = (reel: number) => {
            if (reel === reels) return void ways++;
            for (const x of grid[reel]) if (x === s || x === 0) walk(reel + 1);
          };
          walk(0);
          const stops = reels === 5 || !grid[reels].some((x) => x === s || x === 0);
          if (ways > 0 && stops) {
            expected += WAYS_PAYS[s][reels - 3] * ways;
            break;
          }
          if (ways > 0) continue;
        }
      }
      expect(spin.total).toBe(expected);
    }
    expect(waysRtp()).toBeCloseTo(0.94183, 4);
    expect(sum / spins / 100 / waysRtp()).toBeGreaterThan(0.98);
    expect(sum / spins / 100 / waysRtp()).toBeLessThan(1.02);
  });

  it('classic game: five lines times the multiplier reel, and the return is exact', () => {
    const rng = mulberry(6);
    let sum = 0;
    const spins = 600_000;
    const seen = new Set<number>();
    for (let i = 0; i < spins; i++) {
      const spin = playClassic(rng);
      sum += spin.total;
      seen.add(spin.reelMult!);
      if (i >= 2000) continue;
      const grid = spin.frames[0].grid;
      let pay = 0;
      for (const line of CLASSIC_LINES) {
        const symbols = line.map((row, col) => grid[col][row]);
        const real = symbols.filter((s) => s !== 0);
        if (new Set(real).size <= 1) pay += CLASSIC_PAYS[real[0] ?? 0];
      }
      expect(spin.total).toBe(pay * spin.reelMult!);
    }
    expect([...seen].sort((a, b) => a - b)).toEqual([1, 2, 3, 5]);
    expect(classicRtp()).toBeCloseTo(0.94618, 4);
    expect(sum / spins / 100 / classicRtp()).toBeGreaterThan(0.97);
    expect(sum / spins / 100 / classicRtp()).toBeLessThan(1.03);
  });

  it('tumbling games give the same totals as the large simulation they were measured with', () => {
    // tools/slot-sim.c with seed 12345 and 200 000 spins prints exactly these totals (hundredths of the bet).
    // If a table or the order of draws changes, this fails and the simulation has to be run again.
    for (const [play, total, kind] of [[playCluster, 19302515, 'cluster'], [playScatter, 19179925, 'scatter']] as const) {
      const rng = mulberry(12345);
      let sum = 0;
      for (let i = 0; i < 200_000; i++) sum += play(rng).total;
      expect(sum, kind).toBe(total);
      // The recorded long-run return is within sampling noise of this short run.
      expect(Math.abs(sum / 200_000 / 100 - SIMULATED_RTP[kind]), kind).toBeLessThan(0.03);
    }
  }, 60_000);
});
