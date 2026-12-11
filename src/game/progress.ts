// Player profile, experience, levels and achievements. Pure logic.
// Progress is driven by hands played and correct decisions, not by the balance.

import type { Round } from './engine';
import { roundNet } from './engine';
import { DailyState, emptyDaily, WheelResult } from './daily';
import type { SpinResult } from './roulette';
import type { Secret } from './auth';
import { BASE_CURRENCY, convert, hasRate } from './rates';

export const START_BALANCE = 100_000;

export interface Stats {
  rounds: number;
  hands: number;
  wins: number;
  losses: number;
  pushes: number;
  blackjacks: number;
  decisions: number;
  correct: number;
  winStreak: number;
  bestWinStreak: number;
  correctStreak: number;
  bestCorrectStreak: number;
  biggestWin: number;
  peakBalance: number;
  splits: number;
  mostHands: number;
  doublesWon: number;
  refills: number;
  bonusGames: number;
  mines: number;
  jackpots: number;
  events: number;
  insuranceWins: number;
  surrenders: number;
  pairsWins: number;
  t3Wins: number;
  rouletteSpins: number;
  rouletteStraightWins: number;
  wheelSpins: number;
  specials: Record<string, number>;
}

export interface Profile {
  id: string;
  name: string;
  pin: string; // three digits on profiles made before passwords; empty when `secret` is set
  secret?: Secret; // salted hash of the account password, see auth.ts
  balance: number;
  xp: number;
  stats: Stats;
  achievements: Record<string, number>; // id -> unlock time
  settings: { hints: boolean; calm: boolean; sound: boolean; lang: string; currency: string };
  tutorialDone: boolean;
  daily: DailyState;
  casino: CasinoState;
  createdAt: number;
}

/** One finished game for the wallet and game history. `net` is the change in balance. */
export interface HistoryEntry {
  t: number;
  game: string;
  net: number;
}
export interface CasinoState {
  favourites: string[];
  history: HistoryEntry[]; // newest first
}
export const HISTORY_LIMIT = 60;
export const emptyCasino = (): CasinoState => ({ favourites: [], history: [] });

/** VIP tiers by experience. */
export const VIP_TIERS = [
  { name: 'Pronssi', xp: 0 },
  { name: 'Hopea', xp: 500 },
  { name: 'Kulta', xp: 2500 },
  { name: 'Platina', xp: 10000 },
  { name: 'Timantti', xp: 40000 },
];
export const vipFor = (xp: number) => VIP_TIERS.filter((t) => xp >= t.xp).pop()!;

export const emptyStats = (): Stats => ({
  rounds: 0, hands: 0, wins: 0, losses: 0, pushes: 0, blackjacks: 0, decisions: 0, correct: 0,
  winStreak: 0, bestWinStreak: 0, correctStreak: 0, bestCorrectStreak: 0, biggestWin: 0,
  peakBalance: START_BALANCE, splits: 0, mostHands: 0, doublesWon: 0, refills: 0, bonusGames: 0,
  mines: 0, jackpots: 0, events: 0, insuranceWins: 0, surrenders: 0, pairsWins: 0, t3Wins: 0,
  rouletteSpins: 0, rouletteStraightWins: 0, wheelSpins: 0, specials: {},
});

export function newProfile(name: string, pin: string, now: number): Profile {
  return {
    id: `p${now.toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`,
    name, pin, balance: START_BALANCE, xp: 0, stats: emptyStats(), achievements: {},
    settings: { hints: true, calm: false, sound: true, lang: 'fi', currency: 'USD' }, tutorialDone: false, daily: emptyDaily(), casino: emptyCasino(), createdAt: now,
  };
}

// Levels: level n starts at 200 × (n − 1)² experience.
export const levelFor = (xp: number) => Math.floor(Math.sqrt(xp / 200)) + 1;
export const xpForLevel = (level: number) => 200 * (level - 1) ** 2;

const TITLES: [number, string][] = [
  [1, 'Keltanokka'], [3, 'Karjapaimen'], [5, 'Korttihai'], [8, 'Uhkapeluri'],
  [12, 'Revolverisankari'], [16, 'Apulaissheriffi'], [20, 'Sheriffi'], [30, 'Lännen legenda'],
];
export const titleFor = (level: number) => TITLES.filter(([min]) => level >= min).pop()![1];
export const TITLE_LADDER = TITLES;

export const accuracy = (s: Stats) => (s.decisions === 0 ? null : s.correct / s.decisions);

export interface Achievement {
  id: string;
  name: string;
  desc: string;
  test: (p: Profile) => boolean;
}

const sp = (p: Profile, id: string) => (p.stats.specials[id] ?? 0) > 0;

export const ACHIEVEMENTS: Achievement[] = [
  { id: 'first-hand', name: 'Ensimmäinen käsi', desc: 'Pelaa ensimmäinen kierroksesi.', test: (p) => p.stats.rounds >= 1 },
  { id: 'first-win', name: 'Ensimmäinen voitto', desc: 'Voita käsi.', test: (p) => p.stats.wins >= 1 },
  { id: 'first-blackjack', name: 'Kaksikymmentäyksi', desc: 'Saa blackjack.', test: (p) => p.stats.blackjacks >= 1 },
  { id: 'schooled', name: 'Koulunsa käynyt', desc: 'Pelaa ohjattu ensimmäinen kierros loppuun.', test: (p) => p.tutorialDone && p.stats.rounds >= 1 },
  { id: 'double-win', name: 'Tuplavoitto', desc: 'Voita tuplattu käsi.', test: (p) => p.stats.doublesWon >= 1 },
  { id: 'first-split', name: 'Kahtiajako', desc: 'Jaa pari.', test: (p) => p.stats.splits >= 1 },
  { id: 'posse', name: 'Koko jengi koolla', desc: 'Pelaa vähintään neljää kättä samalla kierroksella.', test: (p) => p.stats.mostHands >= 4 },
  { id: 'streak-5', name: 'Voittoputki', desc: 'Voita viisi kierrosta peräkkäin.', test: (p) => p.stats.bestWinStreak >= 5 },
  { id: 'hands-10', name: 'Kanta-asiakas', desc: 'Pelaa 10 kättä.', test: (p) => p.stats.hands >= 10 },
  { id: 'hands-100', name: 'Pöydän vakiokasvo', desc: 'Pelaa 100 kättä.', test: (p) => p.stats.hands >= 100 },
  { id: 'hands-500', name: 'Saluunan kalustoa', desc: 'Pelaa 500 kättä.', test: (p) => p.stats.hands >= 500 },
  { id: 'sharp-10', name: 'Tarkka-ampuja', desc: 'Tee 10 oikeaa siirtoa peräkkäin.', test: (p) => p.stats.bestCorrectStreak >= 10 },
  { id: 'sharp-50', name: 'Kylmähermoinen', desc: 'Tee 50 oikeaa siirtoa peräkkäin.', test: (p) => p.stats.bestCorrectStreak >= 50 },
  { id: 'scholar', name: 'Strategian mestari', desc: 'Pidä osumatarkkuus vähintään 90 %:ssa 100 siirron ajan.', test: (p) => p.stats.decisions >= 100 && p.stats.correct / p.stats.decisions >= 0.9 },
  { id: 'black-kings', name: 'Mustat kuninkaat', desc: 'Saa kaksi mustaa kuningasta aloituskädeksi.', test: (p) => sp(p, 'black-kings') },
  { id: 'dead-mans-hand', name: 'Kuolleen miehen käsi', desc: 'Saa musta ässä ja musta kasi aloituskädeksi.', test: (p) => sp(p, 'dead-mans-hand') },
  { id: 'lucky-sevens', name: 'Kolme seiskaa', desc: 'Saa kolme seiskaa käden ensimmäisiksi korteiksi.', test: (p) => sp(p, 'lucky-sevens') },
  { id: 'saloon-queens', name: 'Saluunan kuningattaret', desc: 'Saa kaksi punaista kuningatarta aloituskädeksi.', test: (p) => sp(p, 'saloon-queens') },
  { id: 'suited-blackjack', name: 'Maablackjack', desc: 'Saa blackjack samaa maata.', test: (p) => sp(p, 'suited-blackjack') },
  { id: 'pairs-win', name: 'Paripeluri', desc: 'Voita Perfect Pairs -sivupanos.', test: (p) => p.stats.pairsWins >= 1 },
  { id: 't3-win', name: 'Pokerinaama', desc: 'Voita 21+3-sivupanos.', test: (p) => p.stats.t3Wins >= 1 },
  { id: 'insured', name: 'Varman päälle', desc: 'Voita vakuutus.', test: (p) => p.stats.insuranceWins >= 1 },
  { id: 'retreat', name: 'Viisas vetäytyminen', desc: 'Luovuta käsi.', test: (p) => p.stats.surrenders >= 1 },
  { id: 'event', name: 'Yllätysvieras', desc: 'Koe pop-up-tapahtuma.', test: (p) => p.stats.events >= 1 },
  { id: 'bonus-game', name: 'Tynnyrinavaaja', desc: 'Pelaa bonuspeli.', test: (p) => p.stats.bonusGames >= 1 },
  { id: 'mine', name: 'Kullankaivaja', desc: 'Pääse kultakaivokseen.', test: (p) => p.stats.mines >= 1 },
  { id: 'jackpot', name: 'Emäsuoni', desc: 'Voita kultakaivoksen päävoitto.', test: (p) => p.stats.jackpots >= 1 },
  { id: 'roulette-first', name: 'Pyörä pyörimään', desc: 'Pyöräytä rulettia.', test: (p) => p.stats.rouletteSpins >= 1 },
  { id: 'roulette-straight', name: 'Täysosuma', desc: 'Voita ruletissa yhden numeron panoksella.', test: (p) => p.stats.rouletteStraightWins >= 1 },
  { id: 'wheel-week', name: 'Viikon putki', desc: 'Pyöräytä päivän pyörää seitsemänä päivänä peräkkäin.', test: (p) => p.daily.streak >= 7 },
  { id: 'millionaire', name: 'Miljonääri', desc: 'Kasvata saldosi miljoonan dollarin arvoon.', test: (p) => convert(p.stats.peakBalance, p.settings.currency, BASE_CURRENCY) >= 1_000_000 },
  { id: 'broke', name: 'Tyhjät taskut', desc: 'Pelaa saldosi loppuun.', test: (p) => p.stats.refills >= 1 },
  { id: 'level-5', name: 'Korttihai', desc: 'Saavuta taso 5.', test: (p) => levelFor(p.xp) >= 5 },
  { id: 'level-20', name: 'Kaupungin sheriffi', desc: 'Saavuta taso 20.', test: (p) => levelFor(p.xp) >= 20 },
];

export interface Decision {
  chosen: string;
  best: string;
  correct: boolean;
}

export interface Update {
  profile: Profile;
  xpGained: number;
  unlocked: Achievement[];
  leveledUp: boolean;
}

function finalize(before: Profile, next: Profile, now: number, game: string): Update {
  if (next.balance !== before.balance || !game.startsWith('bonus'))
    next.casino.history = [{ t: now, game, net: next.balance - before.balance }, ...next.casino.history].slice(0, HISTORY_LIMIT);
  next.stats.peakBalance = Math.max(next.stats.peakBalance, next.balance);
  const unlocked = ACHIEVEMENTS.filter((a) => !next.achievements[a.id] && a.test(next));
  for (const a of unlocked) next.achievements[a.id] = now;
  return {
    profile: next,
    xpGained: next.xp - before.xp,
    unlocked,
    leveledUp: levelFor(next.xp) > levelFor(before.xp),
  };
}

const clone = (p: Profile): Profile => ({
  ...p,
  stats: { ...p.stats, specials: { ...p.stats.specials } },
  achievements: { ...p.achievements },
  settings: { ...p.settings },
  daily: { ...p.daily },
  casino: { favourites: [...p.casino.favourites], history: p.casino.history },
});

/**
 * Changes the profile's currency and converts every stored amount at the fixed rates in rates.ts.
 * The balance is rounded down, so switching back and forth can never create money.
 */
export function changeCurrency(profile: Profile, to: string): Profile {
  const from = profile.settings.currency;
  const next = clone(profile);
  next.settings.currency = to;
  if (from === to || !hasRate(from) || !hasRate(to)) return next;
  const value = (n: number) => convert(n, from, to);
  next.balance = Math.floor(value(profile.balance) + 1e-6);
  next.stats.biggestWin = Math.round(value(profile.stats.biggestWin));
  next.stats.peakBalance = Math.max(next.balance, Math.round(value(profile.stats.peakBalance)));
  next.casino.history = profile.casino.history.map((h) => ({ ...h, net: Math.round(value(h.net)) }));
  return next;
}

/** Applies one finished quick game (slots, dice, mines, plinko, crash). */
export function applyCasino(profile: Profile, game: string, stake: number, payout: number, now: number): Update {
  const next = clone(profile);
  next.balance += payout - stake;
  next.stats.biggestWin = Math.max(next.stats.biggestWin, payout - stake);
  next.xp += 5;
  return finalize(profile, next, now, game);
}

export function toggleFavourite(profile: Profile, game: string): Profile {
  const next = clone(profile);
  const has = next.casino.favourites.includes(game);
  next.casino.favourites = has ? next.casino.favourites.filter((g) => g !== game) : [...next.casino.favourites, game];
  return next;
}

/** Applies a finished round to the profile. */
export function applyRound(profile: Profile, round: Round, decisions: Decision[], now: number): Update {
  if (round.phase !== 'result') throw new Error('Round is not finished');
  const next = clone(profile);
  const s = next.stats;
  let xp = 0;

  s.rounds++;
  s.hands += round.hands.length;
  xp += 10 * round.hands.length;
  s.splits += round.splits;
  s.mostHands = Math.max(s.mostHands, round.hands.length);

  for (const h of round.hands) {
    if (h.outcome === 'win' || h.outcome === 'blackjack') {
      s.wins++;
      xp += 15;
      if (h.doubled) s.doublesWon++;
    } else if (h.outcome === 'push') s.pushes++;
    else s.losses++;
    if (h.outcome === 'blackjack') {
      s.blackjacks++;
      xp += 40;
    }
    if (h.outcome === 'surrender') s.surrenders++;
  }

  for (const d of decisions) {
    s.decisions++;
    if (d.correct) {
      s.correct++;
      s.correctStreak++;
      xp += 5;
    } else s.correctStreak = 0;
    s.bestCorrectStreak = Math.max(s.bestCorrectStreak, s.correctStreak);
  }

  for (const w of round.bonusWins) {
    s.specials[w.id] = (s.specials[w.id] ?? 0) + 1;
    xp += 100;
  }
  for (const w of round.sideWins) {
    if (w.id === 'perfect-pairs') s.pairsWins++;
    else s.t3Wins++;
  }
  if (round.insuranceWon) s.insuranceWins++;

  const net = roundNet(round);
  if (net > 0) s.winStreak++;
  else if (net < 0) s.winStreak = 0;
  s.bestWinStreak = Math.max(s.bestWinStreak, s.winStreak);
  s.biggestWin = Math.max(s.biggestWin, net);

  next.balance = round.balance;
  next.xp += xp;
  next.tutorialDone = true;
  return finalize(profile, next, now, 'blackjack');
}

export function applyBonusGame(
  profile: Profile,
  result: { amount: number; enteredMine: boolean; jackpot: boolean },
  now: number,
): Update {
  const next = clone(profile);
  next.balance += result.amount;
  next.stats.bonusGames++;
  if (result.enteredMine) next.stats.mines++;
  if (result.jackpot) next.stats.jackpots++;
  next.stats.biggestWin = Math.max(next.stats.biggestWin, result.amount);
  next.xp += 50;
  return finalize(profile, next, now, 'bonus-game');
}

export function applyEvent(profile: Profile, chips: number, now: number): Update {
  const next = clone(profile);
  next.stats.events++;
  next.balance += chips;
  return finalize(profile, next, now, 'bonus-event');
}

/** Tops the balance up for free when the player cannot afford the minimum bet. */
export function refillIfBroke(profile: Profile, minBet: number, now: number): Update | null {
  if (profile.balance >= minBet) return null;
  const next = clone(profile);
  next.balance = Math.round(convert(START_BALANCE, BASE_CURRENCY, profile.settings.currency));
  next.stats.refills++;
  return finalize(profile, next, now, 'bonus-refill');
}

/** Applies a settled roulette spin. The stake has not been taken from the balance yet. */
export function applyRoulette(profile: Profile, result: SpinResult, now: number): Update {
  const next = clone(profile);
  next.balance += result.net;
  next.stats.rouletteSpins++;
  if (result.winners.some((key) => key.startsWith('n'))) next.stats.rouletteStraightWins++;
  next.stats.biggestWin = Math.max(next.stats.biggestWin, result.net);
  next.xp += 5;
  return finalize(profile, next, now, 'roulette');
}

export function applyDaily(profile: Profile, result: WheelResult, now: number): Update {
  const next = clone(profile);
  next.balance += result.total;
  next.daily = result.state;
  next.stats.wheelSpins++;
  next.xp += 10;
  return finalize(profile, next, now, 'bonus-daily');
}
