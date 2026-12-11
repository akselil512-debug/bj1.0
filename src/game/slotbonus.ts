// Bonus games of the slot machines. Pure rules. Every slot has its own bonus; the Kultakuume slot's
// Hold & Win lives in holdwin.ts and the nineteen others are here.
//
// Every bonus has an exact average prize, computed by `bonusAverage` and asserted in tests/bonuses.test.ts.
// The figures are recorded in docs/casino-math.md. All prizes are multiples of the bet.

import { lineWin, PAYLINES, Rng, SLOT_PAYS, SLOT_REELS, SLOT_ROWS, SLOT_WEIGHTS } from './casino';

// ---- Trigger: bonus tokens on the reels ----

export const TOKEN_CELLS = SLOT_REELS * SLOT_ROWS;
/** Chance that one position carries the slot's bonus token on a normal spin. */
export const TOKEN_CHANCE = 0.0308;
/** Tokens needed on one spin to start the bonus. */
export const TOKEN_TRIGGER = 3;
/** Buying a bonus costs its average prize times this, rounded up to a whole bet. */
export const BUY_MARKUP = 1.07;

export function drawTokens(rng: Rng): boolean[] {
  return Array.from({ length: TOKEN_CELLS }, () => rng() < TOKEN_CHANCE);
}

const choose = (n: number, k: number) => {
  let c = 1;
  for (let i = 0; i < k; i++) c = (c * (n - i)) / (i + 1);
  return c;
};
const binomial = (n: number, k: number, p: number) => choose(n, k) * p ** k * (1 - p) ** (n - k);

/** Chance that a normal spin starts the bonus. */
export function triggerChance(): number {
  let p = 0;
  for (let k = TOKEN_TRIGGER; k <= TOKEN_CELLS; k++) p += binomial(TOKEN_CELLS, k, TOKEN_CHANCE);
  return p;
}

function shuffle<T>(rng: Rng, items: T[]): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ---- Free spins ----

export interface FreeSpinRules {
  spins: number;
  /** Every win is multiplied by this. */
  mult?: number;
  /** The multiplier is the number of the spin: x1, x2, x3 ... */
  growing?: boolean;
  /** This reel is all wild on every free spin. */
  wildReel?: number;
  /** Lines also pay from right to left. */
  bothWays?: boolean;
  /** A win that uses a wild is doubled. */
  wildDouble?: boolean;
  /** Only the first `keep` symbols are on the reels. */
  keep?: number;
  /** One symbol is chosen for the bonus; when it lands on three or more reels it expands and pays extra. */
  expand?: [number, number, number];
  /** Every position can carry a token that pays this many bets at once. */
  cash?: { chance: number; pay: number };
  /** A wild that lands stays in its place for the rest of the bonus. */
  sticky?: boolean;
  /** A wild anywhere on a reel grows to cover the whole reel. */
  expandWilds?: boolean;
  /** A full wild reel starts on the last reel and walks one reel to the left on every spin. */
  walking?: boolean;
  /** Bonus tokens also land during the free spins: `need` or more on one spin add `add` spins. */
  retrigger?: { need: number; add: number };
}

/** A bonus never runs longer than this many free spins, however often it retriggers. */
export const SPIN_CAP = 40;

export interface FreeSpin {
  grid: number[][];
  /** Positions that are part of a win, as "reel-row". */
  winning: string[];
  mult: number;
  /** Reels the special symbol expanded on. */
  expanded: number[];
  /** Positions with a cash token, as reel * 3 + row. */
  cash: number[];
  /** Reels that are all wild on this spin (fixed, walking or expanded wild reels). */
  wildReels: number[];
  /** Positions with a wild that stays from an earlier spin, as reel * 3 + row. */
  sticky: number[];
  /** Positions with a bonus token, as reel * 3 + row, when the bonus can retrigger. */
  tokens: number[];
  /** Free spins this spin added. */
  added: number;
  /** Number of free spins in the bonus as known after this spin. */
  planned: number;
  /** Prize of this spin in bets. */
  pay: number;
}

/** What is different on one free spin: a wild reel, and the chance that a position is wild. */
interface SpinState { wildReel?: number; wildProb?: number }

const WILD_SHARE = SLOT_WEIGHTS[0] / SLOT_WEIGHTS.reduce((a, b) => a + b, 0);

/** State of free spin number `i` (1 = first). */
function spinState(rules: FreeSpinRules, i: number): SpinState {
  return {
    wildReel: rules.walking ? SLOT_REELS - i : rules.wildReel,
    // A sticky wild is there if any of the spins so far drew one; an expanding wild covers a reel if any of its rows drew one.
    wildProb: rules.sticky ? 1 - (1 - WILD_SHARE) ** i : rules.expandWilds ? 1 - (1 - WILD_SHARE) ** SLOT_ROWS : undefined,
  };
}

/** Chance that one free spin adds spins. */
export function retriggerChance(rules: FreeSpinRules): number {
  if (!rules.retrigger) return 0;
  let p = 0;
  for (let k = rules.retrigger.need; k <= TOKEN_CELLS; k++) p += binomial(TOKEN_CELLS, k, TOKEN_CHANCE);
  return p;
}

/** Exact expected number of free spins played, with retriggers and the cap. */
export function expectedSpins(rules: FreeSpinRules): number {
  if (!rules.retrigger) return rules.spins;
  const p = retriggerChance(rules);
  const add = rules.retrigger.add;
  const memo = new Map<number, number>();
  const from = (played: number, left: number): number => {
    if (left === 0 || played === SPIN_CAP) return 0;
    const key = played * 1000 + left;
    const known = memo.get(key);
    if (known !== undefined) return known;
    const value = 1 + (1 - p) * from(played + 1, left - 1) + p * from(played + 1, left - 1 + add);
    memo.set(key, value);
    return value;
  };
  return from(0, rules.spins);
}

const weightsOf = (rules: FreeSpinRules) => SLOT_WEIGHTS.slice(0, rules.keep ?? SLOT_WEIGHTS.length);

/** Pay of one line in line bets, with the free-spin modifiers. */
export function linePay(symbols: number[], rules: FreeSpinRules): { pay: number; count: number; reverse: number } {
  const win = lineWin(symbols);
  let pay = win ? win.pay : 0;
  if (win && rules.wildDouble && symbols.slice(0, win.count).includes(0)) pay *= 2;
  let reverse = 0;
  if (rules.bothWays && !(win && win.count === SLOT_REELS)) {
    const back = lineWin([...symbols].reverse());
    if (back) {
      pay += back.pay;
      reverse = back.count;
    }
  }
  return { pay, count: win ? win.count : 0, reverse };
}

/** Exact expected pay of one line in line bets, which is also the return of one free spin in bets. */
export function lineReturn(rules: FreeSpinRules, state: SpinState = { wildReel: rules.wildReel }): number {
  let weights = weightsOf(rules);
  if (state.wildProb !== undefined) {
    // The position is wild with the given chance; otherwise the other symbols keep their proportions.
    const others = weights.reduce((a, b) => a + b, 0) - weights[0];
    weights = weights.map((w, s) => (s === 0 ? state.wildProb! : ((1 - state.wildProb!) * w) / others));
  }
  const total = weights.reduce((a, b) => a + b, 0);
  let expected = 0;
  const line = [0, 0, 0, 0, 0];
  const walk = (reel: number, p: number) => {
    if (reel === SLOT_REELS) {
      expected += p * linePay(line, rules).pay;
      return;
    }
    if (reel === state.wildReel) {
      line[reel] = 0;
      walk(reel + 1, p);
      return;
    }
    for (let s = 0; s < weights.length; s++) {
      line[reel] = s;
      walk(reel + 1, (p * weights[s]) / total);
    }
  };
  walk(0, 1);
  return expected;
}

/** Exact expected extra pay of the expanding symbol on one spin, in bets. The symbol is one of 1..7, equally likely. */
function expandReturn(pays: [number, number, number]): number {
  const total = SLOT_WEIGHTS.reduce((a, b) => a + b, 0);
  let expected = 0;
  for (let s = 1; s < SLOT_WEIGHTS.length; s++) {
    const onReel = 1 - (1 - SLOT_WEIGHTS[s] / total) ** SLOT_ROWS;
    for (let k = 3; k <= SLOT_REELS; k++) expected += (binomial(SLOT_REELS, k, onReel) * pays[k - 3]) / (SLOT_WEIGHTS.length - 1);
  }
  return expected;
}

export function freeSpinsAverage(rules: FreeSpinRules): number {
  let extra = 0;
  if (rules.expand) extra += expandReturn(rules.expand);
  if (rules.cash) extra += TOKEN_CELLS * rules.cash.chance * rules.cash.pay;
  const spinValue = (i: number) => lineReturn(rules, spinState(rules, i)) * (rules.growing ? i : (rules.mult ?? 1)) + extra;
  if (rules.retrigger) {
    // With retriggers every spin must be worth the same, so the average is the value of one spin times the expected number of spins.
    if (rules.sticky || rules.growing || rules.walking) throw new Error('retrigger needs spins of equal value');
    return spinValue(1) * expectedSpins(rules);
  }
  let sum = 0;
  for (let i = 1; i <= rules.spins; i++) sum += spinValue(i);
  return sum;
}

export function playFreeSpins(rng: Rng, rules: FreeSpinRules): { special: number; spins: FreeSpin[]; total: number } {
  const weights = weightsOf(rules);
  const weightTotal = weights.reduce((a, b) => a + b, 0);
  const draw = () => {
    let x = rng() * weightTotal;
    for (let s = 0; s < weights.length; s++) {
      x -= weights[s];
      if (x < 0) return s;
    }
    return weights.length - 1;
  };
  if (rules.walking && rules.spins > SLOT_REELS) throw new Error('a walking wild reel has at most one spin per reel');
  const special = rules.expand ? 1 + Math.floor(rng() * (SLOT_WEIGHTS.length - 1)) : -1;
  const spins: FreeSpin[] = [];
  const stuck = new Set<number>();
  let total = 0;
  let left = rules.spins;
  let planned = rules.spins;
  for (let i = 1; left > 0 && i <= SPIN_CAP; i++) {
    left--;
    const wildReel = spinState(rules, i).wildReel;
    const sticky = [...stuck];
    const grid = Array.from({ length: SLOT_REELS }, (_, reel) =>
      Array.from({ length: SLOT_ROWS }, (_, row) => (reel === wildReel || stuck.has(reel * SLOT_ROWS + row) ? 0 : draw())),
    );
    const wildReels = wildReel !== undefined && wildReel >= 0 ? [wildReel] : [];
    if (rules.expandWilds) {
      grid.forEach((reel, r) => {
        if (!reel.includes(0)) return;
        reel.fill(0);
        wildReels.push(r);
      });
    }
    if (rules.sticky) grid.forEach((reel, r) => reel.forEach((symbol, row) => symbol === 0 && stuck.add(r * SLOT_ROWS + row)));
    const mult = rules.growing ? i : (rules.mult ?? 1);
    const winning = new Set<string>();
    let linePays = 0;
    PAYLINES.forEach((rows) => {
      const result = linePay(rows.map((row, reel) => grid[reel][row]), rules);
      linePays += result.pay;
      for (let reel = 0; reel < result.count; reel++) winning.add(`${reel}-${rows[reel]}`);
      for (let n = 0; n < result.reverse; n++) winning.add(`${SLOT_REELS - 1 - n}-${rows[SLOT_REELS - 1 - n]}`);
    });
    let pay = (linePays * mult) / PAYLINES.length;
    const expanded = rules.expand ? grid.flatMap((reel, r) => (reel.includes(special) ? [r] : [])) : [];
    if (rules.expand && expanded.length >= 3) pay += rules.expand[expanded.length - 3];
    const cash: number[] = [];
    if (rules.cash) {
      for (let cell = 0; cell < TOKEN_CELLS; cell++) if (rng() < rules.cash.chance) cash.push(cell);
      pay += cash.length * rules.cash.pay;
    }
    const tokens: number[] = [];
    let added = 0;
    if (rules.retrigger) {
      for (let cell = 0; cell < TOKEN_CELLS; cell++) if (rng() < TOKEN_CHANCE) tokens.push(cell);
      if (tokens.length >= rules.retrigger.need) {
        left += rules.retrigger.add;
        added = Math.min(rules.retrigger.add, SPIN_CAP - planned);
        planned += added;
      }
    }
    spins.push({ grid, winning: [...winning], mult, expanded: expanded.length >= 3 ? expanded : [], cash, wildReels, sticky, tokens, added, planned, pay });
    total += pay;
  }
  return { special, spins, total };
}

// ---- Board bonuses: tiles that are revealed one step at a time ----

export type Tone = 'good' | 'bad' | 'big' | 'plain';
export interface Step {
  /** Tile the step lands on. -1 means the tile the player taps. */
  tile: number;
  text: string;
  tone: Tone;
  /** Prize collected so far after this step, in bets. */
  total: number;
  /** For wheels: the light runs over these tiles before it lands. */
  chase?: [number, number];
}
export interface Board {
  /** What every tile shows before the bonus starts. An empty text is a face-down tile. */
  labels: string[];
  steps: Step[];
  total: number;
}

const x = (n: number) => `${n}×`;

export interface DuelRules { kind: 'duel'; win: number; lives: number; rounds: number; prize: number }
export interface LadderRules { kind: 'ladder'; mults: number[]; go: number[] }
export interface PickStopRules { kind: 'pickStop'; prizes: number[]; stops: number; consolation: number }
export interface PickSomeRules { kind: 'pickSome'; prizes: number[]; doubler: number; picks: number }
export interface MatchRules { kind: 'match'; tiles: { name: string; pay: number; count: number }[]; need: number }
export interface TrailRules { kind: 'trail'; tiles: number[]; finish: number }
export interface DropRules { kind: 'drop'; rows: number; jars: number[]; balls: number }
export interface WheelRules { kind: 'wheel'; outer: number[]; inner?: number[] }
export type BoardRules = DuelRules | LadderRules | PickStopRules | PickSomeRules | MatchRules | TrailRules | DropRules | WheelRules;

export function playBoard(rng: Rng, r: BoardRules): Board {
  const steps: Step[] = [];
  let total = 0;
  switch (r.kind) {
    case 'duel': {
      // Fight until the lives run out. Every win pays more than the one before.
      let wins = 0;
      let losses = 0;
      for (let round = 0; round < r.rounds && losses < r.lives; round++) {
        if (rng() < r.win) {
          wins++;
          total += wins * r.prize;
          steps.push({ tile: round, text: `+${x(wins * r.prize)}`, tone: 'good', total });
        } else {
          losses++;
          steps.push({ tile: round, text: '✖', tone: 'bad', total });
        }
      }
      return { labels: new Array(r.rounds).fill(''), steps, total };
    }
    case 'ladder': {
      // Climb one rung at a time. The prize is the highest rung reached.
      let rung = 0;
      total = r.mults[0];
      steps.push({ tile: 0, text: x(total), tone: 'good', total });
      while (rung < r.mults.length - 1) {
        if (rng() < r.go[rung]) {
          rung++;
          total = r.mults[rung];
          steps.push({ tile: rung, text: x(total), tone: rung === r.mults.length - 1 ? 'big' : 'good', total });
        } else {
          steps.push({ tile: rung + 1, text: '✖', tone: 'bad', total });
          break;
        }
      }
      return { labels: r.mults.map(x), steps, total };
    }
    case 'pickStop': {
      // Open tiles until a stop tile turns up. Opening a stop first still pays the consolation.
      const order = shuffle(rng, [...r.prizes, ...new Array<number>(r.stops).fill(-1)]);
      for (const item of order) {
        if (item < 0) {
          if (steps.length === 0) total = r.consolation;
          steps.push({ tile: -1, text: '✖', tone: 'bad', total });
          break;
        }
        total += item;
        steps.push({ tile: -1, text: x(item), tone: item >= 10 ? 'big' : 'good', total });
      }
      return { labels: new Array(r.prizes.length + r.stops).fill(''), steps, total };
    }
    case 'pickSome': {
      // Open a fixed number of tiles. One tile doubles everything.
      const order = shuffle(rng, [...r.prizes, -1]).slice(0, r.picks);
      let sum = 0;
      let mult = 1;
      for (const item of order) {
        if (item < 0) mult = r.doubler;
        else sum += item;
        total = sum * mult;
        steps.push({ tile: -1, text: item < 0 ? `×${r.doubler}` : x(item), tone: item < 0 || item >= 10 ? 'big' : 'good', total });
      }
      return { labels: new Array(r.prizes.length + 1).fill(''), steps, total };
    }
    case 'match': {
      // Open tiles until one kind has been found `need` times. That kind's prize is paid.
      const order = shuffle(rng, r.tiles.flatMap((tile, i) => new Array<number>(tile.count).fill(i)));
      const found = r.tiles.map(() => 0);
      for (const i of order) {
        found[i]++;
        const done = found[i] === r.need;
        if (done) total = r.tiles[i].pay;
        steps.push({ tile: -1, text: r.tiles[i].name, tone: done ? 'big' : 'plain', total });
        if (done) break;
      }
      return { labels: new Array(order.length).fill(''), steps, total };
    }
    case 'trail': {
      // Roll a die and move along the path, collecting every tile landed on, until the end is passed.
      let at = -1;
      for (;;) {
        at += 1 + Math.floor(rng() * 6);
        if (at >= r.tiles.length) {
          total += r.finish;
          steps.push({ tile: r.tiles.length, text: `+${x(r.finish)}`, tone: 'big', total });
          break;
        }
        total += r.tiles[at];
        steps.push({ tile: at, text: `+${x(r.tiles[at])}`, tone: r.tiles[at] >= 5 ? 'big' : 'good', total });
      }
      return { labels: [...r.tiles.map(x), '🏁'], steps, total };
    }
    case 'drop': {
      // Every ball bounces left or right on each row and lands in a jar.
      for (let ball = 0; ball < r.balls; ball++) {
        let jar = 0;
        for (let row = 0; row < r.rows; row++) if (rng() < 0.5) jar++;
        total += r.jars[jar];
        steps.push({ tile: jar, text: `+${x(r.jars[jar])}`, tone: r.jars[jar] >= 5 ? 'big' : 'good', total });
      }
      return { labels: r.jars.map(x), steps, total };
    }
    case 'wheel': {
      // One spin of the wheel. A star on a two-ring wheel moves on to the inner ring.
      const n = r.outer.length;
      const first = Math.floor(rng() * n);
      const labels = [...r.outer.map((m) => (m < 0 ? '★' : x(m))), ...(r.inner ?? []).map(x)];
      if (r.outer[first] >= 0) {
        total = r.outer[first];
        steps.push({ tile: first, text: x(total), tone: total >= 20 ? 'big' : 'good', total, chase: [0, n - 1] });
      } else {
        const inner = r.inner!;
        const second = Math.floor(rng() * inner.length);
        steps.push({ tile: first, text: '★', tone: 'big', total: 0, chase: [0, n - 1] });
        total = inner[second];
        steps.push({ tile: n + second, text: x(total), tone: 'big', total, chase: [n, n + inner.length - 1] });
      }
      return { labels, steps, total };
    }
  }
}

/** Exact average prize of a board bonus, in bets. */
export function boardAverage(r: BoardRules): number {
  switch (r.kind) {
    case 'duel': {
      const memo = new Map<string, number>();
      const from = (round: number, wins: number, losses: number): number => {
        if (round === r.rounds || losses === r.lives) return 0;
        const key = `${round}-${wins}-${losses}`;
        const known = memo.get(key);
        if (known !== undefined) return known;
        const value = r.win * ((wins + 1) * r.prize + from(round + 1, wins + 1, losses)) + (1 - r.win) * from(round + 1, wins, losses + 1);
        memo.set(key, value);
        return value;
      };
      return from(0, 0, 0);
    }
    case 'ladder': {
      let expected = 0;
      let reach = 1;
      r.mults.forEach((mult, rung) => {
        const stop = rung === r.mults.length - 1 ? 1 : 1 - r.go[rung];
        expected += reach * stop * mult;
        reach *= 1 - stop;
      });
      return expected;
    }
    case 'pickStop': {
      // A prize is opened only if it comes before every stop tile: one chance in (stops + 1).
      const n = r.prizes.length + r.stops;
      return r.prizes.reduce((a, b) => a + b, 0) / (r.stops + 1) + (r.stops / n) * r.consolation;
    }
    case 'pickSome': {
      const items = [...r.prizes, -1];
      let sum = 0;
      let count = 0;
      const walk = (start: number, left: number, prize: number, mult: number) => {
        if (left === 0) {
          sum += prize * mult;
          count++;
          return;
        }
        for (let i = start; i <= items.length - left; i++) walk(i + 1, left - 1, items[i] < 0 ? prize : prize + items[i], items[i] < 0 ? r.doubler : mult);
      };
      walk(0, r.picks, 0, 1);
      return sum / count;
    }
    case 'match': {
      const memo = new Map<string, number>();
      const from = (found: number[]): number => {
        const key = found.join(',');
        const known = memo.get(key);
        if (known !== undefined) return known;
        const left = r.tiles.map((tile, i) => tile.count - found[i]);
        const all = left.reduce((a, b) => a + b, 0);
        let value = 0;
        r.tiles.forEach((tile, i) => {
          if (left[i] === 0) return;
          const p = left[i] / all;
          value += p * (found[i] + 1 === r.need ? tile.pay : from(found.map((f, j) => (j === i ? f + 1 : f))));
        });
        memo.set(key, value);
        return value;
      };
      return from(r.tiles.map(() => 0));
    }
    case 'trail': {
      const value = new Array<number>(r.tiles.length + 6).fill(r.finish);
      // value[i] = expected prize still to come when a roll lands on tile i
      for (let i = r.tiles.length - 1; i >= 0; i--) {
        let next = 0;
        for (let roll = 1; roll <= 6; roll++) next += value[i + roll] / 6;
        value[i] = r.tiles[i] + next;
      }
      let start = 0;
      for (let roll = 1; roll <= 6; roll++) start += value[roll - 1] / 6;
      return start;
    }
    case 'drop':
      return r.balls * r.jars.reduce((sum, jar, k) => sum + binomial(r.rows, k, 0.5) * jar, 0);
    case 'wheel': {
      const inner = r.inner ? r.inner.reduce((a, b) => a + b, 0) / r.inner.length : 0;
      return r.outer.reduce((sum, m) => sum + (m < 0 ? inner : m), 0) / r.outer.length;
    }
  }
}

// ---- Gamble: a prize that can be doubled at even odds ----

export interface GambleRules { prizes: [number, number][]; doubles: number }
export function drawGamblePrize(rng: Rng, r: GambleRules): number {
  const total = r.prizes.reduce((sum, [, weight]) => sum + weight, 0);
  let pick = rng() * total;
  for (const [prize, weight] of r.prizes) {
    pick -= weight;
    if (pick < 0) return prize;
  }
  return r.prizes[0][0];
}
/** Doubling at even odds is a fair bet, so the average is the average first prize whatever the player does. */
export function gambleAverage(r: GambleRules): number {
  const total = r.prizes.reduce((sum, [, weight]) => sum + weight, 0);
  return r.prizes.reduce((sum, [prize, weight]) => sum + (prize * weight) / total, 0);
}

// ---- The bonus of every slot ----

export type BonusDef = { slot: string; name: string; rules: string; token: string } & (
  | { type: 'holdwin' }
  | { type: 'spins'; spins: FreeSpinRules }
  | { type: 'board'; board: BoardRules; taps?: boolean }
  | { type: 'gamble'; gamble: GambleRules }
);

export const BONUSES: BonusDef[] = [
  { slot: 'kultakuume', name: 'Hold & Win', rules: '', token: '🪙', type: 'holdwin' },
  {
    slot: 'faarao', name: 'Kirjan kierrokset', token: '📜', type: 'spins',
    rules: '{0} ilmaiskierrosta. Yksi kuva valitaan erikoiskuvaksi. Kun se osuu kolmelle, neljälle tai viidelle kelalle, se laajenee ja maksaa {1}, {2} tai {3} × panos. Kaksi bonusmerkkiä samalla kierroksella antaa {4} lisäkierrosta.',
    spins: { spins: 5, expand: [1, 4, 20], retrigger: { need: 2, add: 3 } },
  },
  {
    slot: 'viikingit', name: 'Ryöstöretki', token: '🛡️', type: 'board',
    rules: 'Viikingit hyökkäävät, kunnes kolme hyökkäystä epäonnistuu. Jokainen voitto maksaa enemmän kuin edellinen.',
    board: { kind: 'duel', win: 0.6, lives: 3, rounds: 12, prize: 0.8 },
  },
  {
    slot: 'viidakko', name: 'Leijonan kierrokset', token: '🦁', type: 'spins',
    rules: '{0} ilmaiskierrosta. Kokonaan villi kela aloittaa viimeiseltä kelalta ja kävelee joka kierroksella yhden kelan vasemmalle.',
    spins: { spins: 4, walking: true },
  },
  {
    slot: 'avaruus', name: 'Raketin nousu', token: '🚀', type: 'board',
    rules: 'Raketti nousee kerroin kerrallaan, kunnes moottori sammuu. Saat korkeimman saavutetun kertoimen.',
    board: { kind: 'ladder', mults: [2, 4, 7, 12, 20, 35, 60, 120, 250, 1000], go: [0.55, 0.55, 0.55, 0.55, 0.55, 0.55, 0.55, 0.55, 0.55] },
  },
  {
    slot: 'hedelmat', name: 'Hedelmäkierrokset', token: '🍒', type: 'spins',
    rules: '{0} ilmaiskierrosta. Kaikki voitot kerrotaan kahdella. Kaksi bonusmerkkiä samalla kierroksella antaa {1} lisäkierrosta.',
    spins: { spins: 5, mult: 2, retrigger: { need: 2, add: 3 } },
  },
  {
    slot: 'merirosvot', name: 'Aarrearkut', token: '🗝️', type: 'board', taps: true,
    rules: 'Avaa arkkuja, kunnes vastaan tulee pääkallo. Saat kaikki sitä ennen avatut aarteet.',
    board: { kind: 'pickStop', prizes: [1, 1, 2, 2, 3, 4, 5, 8, 10, 20], stops: 3, consolation: 2 },
  },
  {
    slot: 'lohikaarme', name: 'Lohikäärmeen tuli', token: '🐉', type: 'spins',
    rules: '{0} ilmaiskierrosta. Kerroin kasvaa joka kierroksella: ×1, ×2, ×3 ja niin edelleen.',
    spins: { spins: 5, growing: true },
  },
  {
    slot: 'karkki', name: 'Karkkisade', token: '🍬', type: 'board',
    rules: 'Viisi karkkia putoaa purkkeihin. Jokainen purkki maksaa oman kertoimensa, reunimmaiset eniten.',
    board: { kind: 'drop', rows: 8, jars: [40, 9, 3, 1.5, 0.5, 1.5, 3, 9, 40], balls: 5 },
  },
  {
    slot: 'noita', name: 'Noidan pata', token: '🧪', type: 'board', taps: true,
    rules: 'Avaa pulloja, kunnes löydät kolme samaa. Mini maksaa {0}, Minor {1}, Major {2} ja Grand {3} × panos.',
    board: { kind: 'match', need: 3, tiles: [{ name: 'Mini', pay: 3, count: 7 }, { name: 'Minor', pay: 8, count: 5 }, { name: 'Major', pay: 25, count: 4 }, { name: 'Grand', pay: 200, count: 3 }] },
  },
  {
    slot: 'safari', name: 'Savannin polku', token: '🐾', type: 'board',
    rules: 'Noppa vie sinua polkua pitkin. Saat jokaisen ruudun, jolle pysähdyt, ja maalissa odottaa loppupalkinto.',
    board: { kind: 'trail', tiles: [1, 0.5, 2, 1, 0.5, 4, 1, 2, 0.5, 6, 1, 2, 0.5, 10, 1, 3], finish: 3 },
  },
  {
    slot: 'pohjola', name: 'Jäätyvät villit', token: '❄️', type: 'spins',
    rules: '{0} ilmaiskierrosta. Jokainen keloille osuva villi kuva jäätyy paikalleen ja pysyy siinä bonuksen loppuun asti.',
    spins: { spins: 6, sticky: true },
  },
  {
    slot: 'atlantis', name: 'Kolmikärjen kierrokset', token: '🔱', type: 'spins',
    rules: '{0} ilmaiskierrosta. Jokainen villi kuva laajenee koko kelan korkuiseksi.',
    spins: { spins: 6, expandWilds: true },
  },
  {
    slot: 'rock', name: 'Levylautanen', token: '🎸', type: 'board',
    rules: 'Ulkokehä pyörähtää kerran. Tähti vie sisäkehälle, jossa palkinnot ovat paljon suurempia.',
    board: { kind: 'wheel', outer: [4, 8, 3, 12, 5, 8, 3, -1], inner: [20, 30, 50, 20, 80, 30, 50, 300] },
  },
  {
    slot: 'ritarit', name: 'Turnajaiset', token: '🏆', type: 'board',
    rules: 'Ritarisi ratsastaa turnauksessa kierros kerrallaan. Mitä pidemmälle hän pääsee, sitä suurempi palkinto, ja mestari saa pääpalkinnon.',
    board: { kind: 'ladder', mults: [2, 6, 15, 40, 150], go: [0.6, 0.5, 0.4, 0.3] },
  },
  {
    slot: 'neon', name: 'Tuplaa tai kuittaa', token: '🎲', type: 'gamble',
    rules: 'Saat palkinnon ja voit tuplata sen enintään {0} kertaa. Tuplaus onnistuu joka toisella kerralla; jos se epäonnistuu, palkinto menee.',
    gamble: { prizes: [[4, 30], [8, 30], [12, 20], [20, 12], [40, 6], [100, 2]], doubles: 5 },
  },
  {
    slot: 'puutarha', name: 'Kukkaloisto', token: '🍀', type: 'spins',
    rules: '{0} ilmaiskierrosta, joilla keloilla on vain kuusi arvokkainta kuvaa. Kaksi bonusmerkkiä samalla kierroksella antaa {1} lisäkierrosta.',
    spins: { spins: 3, keep: 6, retrigger: { need: 2, add: 2 } },
  },
  {
    slot: 'dino', name: 'Dinon munat', token: '🥚', type: 'board', taps: true,
    rules: 'Valitse kolme munaa yhdeksästä. Saat niiden palkinnot, ja kultainen muna tuplaa kaiken.',
    board: { kind: 'pickSome', prizes: [1, 1, 2, 2, 3, 4, 6, 12], doubler: 2, picks: 3 },
  },
  {
    slot: 'samurai', name: 'Kirsikankukat', token: '🌸', type: 'spins',
    rules: '{0} ilmaiskierrosta. Jokainen keloille osuva kirsikankukka maksaa heti {1} × panos, ja voittolinjat maksavat molempiin suuntiin.',
    spins: { spins: 5, cash: { chance: 0.12, pay: 0.5 }, bothWays: true },
  },
  {
    slot: 'sirkus', name: 'Onnenpyörä', token: '🎪', type: 'board',
    rules: 'Pyörä pyörähtää kerran ja maksaa sen kertoimen, johon valo pysähtyy.',
    board: { kind: 'wheel', outer: [5, 8, 3, 15, 5, 10, 3, 25, 5, 8, 3, 60] },
  },
];

export const bonusFor = (slot: string): BonusDef | undefined => BONUSES.find((b) => b.slot === slot);

/** Exact average prize of a bonus in bets. Hold & Win has its own module. */
export function bonusAverage(def: BonusDef): number {
  if (def.type === 'spins') return freeSpinsAverage(def.spins);
  if (def.type === 'board') return boardAverage(def.board);
  if (def.type === 'gamble') return gambleAverage(def.gamble);
  return NaN;
}

/** Price of buying a bonus directly, in whole bets. */
export const buyCost = (def: BonusDef): number => Math.ceil(bonusAverage(def) * BUY_MARKUP);

/** Biggest prize a bonus can pay, in bets (free spins: the largest line win on every line of every spin). */
export function bonusMax(def: BonusDef): number {
  if (def.type === 'gamble') return Math.max(...def.gamble.prizes.map(([p]) => p)) * 2 ** def.gamble.doubles;
  if (def.type === 'spins') {
    const s = def.spins;
    const count = s.retrigger ? SPIN_CAP : s.spins;
    let mults = 0;
    for (let i = 1; i <= count; i++) mults += s.growing ? i : (s.mult ?? 1);
    const top = SLOT_PAYS[0][2] * (s.wildDouble ? 2 : 1);
    return top * mults + count * ((s.expand ? s.expand[2] : 0) + (s.cash ? TOKEN_CELLS * s.cash.pay : 0));
  }
  if (def.type !== 'board') return NaN;
  const r = def.board;
  switch (r.kind) {
    case 'duel': return (r.rounds * (r.rounds + 1) * r.prize) / 2;
    case 'ladder': return r.mults[r.mults.length - 1];
    case 'pickStop': return r.prizes.reduce((a, b) => a + b, 0);
    case 'pickSome': return [...r.prizes].sort((a, b) => b - a).slice(0, r.picks - 1).reduce((a, b) => a + b, 0) * r.doubler;
    case 'match': return Math.max(...r.tiles.map((t) => t.pay));
    case 'trail': return [...r.tiles].reduce((a, b) => a + b, 0) + r.finish;
    case 'drop': return r.balls * Math.max(...r.jars);
    case 'wheel': return Math.max(...r.outer, ...(r.inner ?? []));
  }
}
