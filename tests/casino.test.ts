import { describe, expect, it } from 'vitest';
import {
  crashAt, crashPoint, diceMultiplier, diceWins, dropBall, evaluateSlots, lineWin, minesMultiplier, PAYLINES, placeMines,
  PLINKO, plinkoRtp, rollDice, slotRtp, SLOT_PAYS, spinReels, DICE_MAX, DICE_MIN,
} from '../src/game/casino';
import { mulberry32 } from '../src/game/cards';
import { applyCasino, newProfile, vipFor, VIP_TIERS } from '../src/game/progress';

describe('slots', () => {
  it('returns between 94 % and 97 % in the long run (exact enumeration)', () => {
    const rtp = slotRtp();
    expect(rtp).toBeGreaterThan(0.94);
    expect(rtp).toBeLessThan(0.97);
  });
  it('pays a line from the left and lets wilds stand in', () => {
    expect(lineWin([3, 3, 3, 5, 6])).toEqual({ symbol: 3, count: 3, pay: SLOT_PAYS[3][0] });
    expect(lineWin([0, 3, 0, 3, 7])).toEqual({ symbol: 3, count: 4, pay: SLOT_PAYS[3][1] });
    expect(lineWin([0, 0, 0, 0, 0])).toEqual({ symbol: 0, count: 5, pay: SLOT_PAYS[0][2] });
    expect(lineWin([3, 3, 5, 3, 3])).toBeNull();
    expect(lineWin([5, 3, 3, 3, 3])).toBeNull();
  });
  it('adds up every winning payline', () => {
    const grid = Array.from({ length: 5 }, () => [7, 7, 7]);
    const result = evaluateSlots(grid, 10);
    expect(result.wins).toHaveLength(PAYLINES.length);
    expect(result.total).toBe(PAYLINES.length * SLOT_PAYS[7][2] * 10);
  });
  it('deals a 5 x 3 grid of known symbols', () => {
    const grid = spinReels(mulberry32(1));
    expect(grid).toHaveLength(5);
    for (const reel of grid) {
      expect(reel).toHaveLength(3);
      for (const s of reel) expect(s).toBeGreaterThanOrEqual(0), expect(s).toBeLessThan(SLOT_PAYS.length);
    }
  });
});

describe('dice', () => {
  it('returns at most 99 % and at least 97 % for every target', () => {
    for (let target = DICE_MIN; target <= DICE_MAX; target++) {
      const rtp = (target / 100) * diceMultiplier(target);
      expect(rtp, String(target)).toBeLessThanOrEqual(0.99 + 1e-9);
      expect(rtp, String(target)).toBeGreaterThan(0.97);
    }
  });
  it('wins only when the roll is under the target', () => {
    expect(diceWins(49.99, 50)).toBe(true);
    expect(diceWins(50, 50)).toBe(false);
    expect(rollDice(() => 0.123456)).toBe(12.34);
    expect(rollDice(() => 0.999999)).toBe(99.99);
  });
});

describe('mines', () => {
  it('places the requested number of mines on the 25 squares', () => {
    const mines = placeMines(mulberry32(7), 5);
    expect(mines.size).toBe(5);
    for (const m of mines) expect(m).toBeGreaterThanOrEqual(0), expect(m).toBeLessThan(25);
  });
  it('pays fair odds times 0.99, rounded down', () => {
    expect(minesMultiplier(3, 0)).toBe(0.99);
    expect(minesMultiplier(3, 1)).toBe(1.12); // 0.99 * 25/22 = 1.125
    expect(minesMultiplier(1, 24)).toBe(24.75); // 0.99 * 25
    for (const mines of [1, 3, 5, 10])
      for (let picks = 1; picks <= 25 - mines; picks++) {
        let chance = 1;
        for (let i = 0; i < picks; i++) chance *= (25 - mines - i) / (25 - i);
        expect(chance * minesMultiplier(mines, picks)).toBeLessThanOrEqual(0.99 + 1e-9);
      }
  });
});

describe('plinko', () => {
  it('returns about 99 % on every risk level', () => {
    for (const risk of ['low', 'medium', 'high'] as const) {
      expect(PLINKO[risk]).toHaveLength(13);
      expect(plinkoRtp(risk), risk).toBeGreaterThan(0.985);
      expect(plinkoRtp(risk), risk).toBeLessThan(0.995);
    }
  });
  it('lands in the slot that matches the number of right bounces', () => {
    const ball = dropBall(mulberry32(3));
    expect(ball.path).toHaveLength(12);
    expect(ball.slot).toBe(ball.path.filter(Boolean).length);
    expect(dropBall(() => 0).slot).toBe(12);
    expect(dropBall(() => 0.9).slot).toBe(0);
  });
});

describe('crash', () => {
  it('follows P(crash >= x) = 0.99 / x', () => {
    expect(crashPoint(() => 0)).toBe(1);
    expect(crashPoint(() => 0.5)).toBe(1.98);
    expect(crashPoint(() => 0.99)).toBe(99);
    const rng = mulberry32(11);
    let over2 = 0;
    const n = 200000;
    for (let i = 0; i < n; i++) if (crashPoint(rng) >= 2) over2++;
    expect(over2 / n).toBeGreaterThan(0.485);
    expect(over2 / n).toBeLessThan(0.505);
  });
  it('starts the climb at 1.00', () => {
    expect(crashAt(0)).toBe(1);
    expect(crashAt(9000)).toBe(2.71);
  });
});

describe('profile updates for casino games', () => {
  it('moves the balance by payout minus stake and records the game', () => {
    const p = newProfile('Testaaja', '123', 1);
    const u = applyCasino(p, 'dice', 1000, 1980, 2);
    expect(u.profile.balance).toBe(p.balance + 980);
    expect(u.profile.casino.history[0]).toEqual({ t: 2, game: 'dice', net: 980 });
    expect(p.casino.history).toHaveLength(0);
  });
  it('keeps only the latest 60 history rows', () => {
    let p = newProfile('Testaaja', '123', 1);
    for (let i = 0; i < 70; i++) p = applyCasino(p, 'dice', 100, 0, i).profile;
    expect(p.casino.history).toHaveLength(60);
    expect(p.casino.history[0].t).toBe(69);
  });
  it('maps experience to VIP tiers', () => {
    expect(vipFor(0).name).toBe(VIP_TIERS[0].name);
    expect(vipFor(VIP_TIERS[2].xp).name).toBe(VIP_TIERS[2].name);
    expect(vipFor(10 ** 9).name).toBe(VIP_TIERS[VIP_TIERS.length - 1].name);
  });
});

import { LANGS, money, setLocale, t } from '../src/ui/i18n';

describe('language and currency', () => {
  it('keeps Finnish as the default and falls back to it for unknown text', () => {
    setLocale('fi', 'USD');
    expect(t('Lompakko')).toBe('Lompakko');
    expect(t('Tuntematon teksti')).toBe('Tuntematon teksti');
  });
  it('translates into every offered language and fills in values', () => {
    expect(LANGS.map((l) => l.id)).toEqual(['fi', 'en', 'sv', 'et', 'no', 'ru']);
    const wallet = { en: 'Wallet', sv: 'Plånbok', et: 'Rahakott', no: 'Lommebok' } as const;
    for (const [lang, word] of Object.entries(wallet)) {
      setLocale(lang as keyof typeof wallet, 'USD');
      expect(t('Lompakko')).toBe(word);
    }
    setLocale('ru', 'USD');
    expect(t('Lompakko')).toBe('Кошелёк');
    expect(t('Löytyi {0} peliä', 3)).toBe('Найдено игр: 3');
    expect(t('Tuntematon teksti')).toBe('Tuntematon teksti');
    setLocale('en', 'USD');
    expect(t('Löytyi {0} peliä', 3)).toBe('3 games found');
    setLocale('sv', 'USD');
    expect(t('Kultakuume')).toBe('Gold Rush'); // falls back to English
    setLocale('fi', 'USD');
  });
  it('changes only the money sign, never the amount', () => {
    setLocale('fi', 'USD');
    expect(money(100000).replace(/\s/g, ' ')).toBe('100 000 $');
    setLocale('fi', 'EUR');
    expect(money(100000).replace(/\s/g, ' ')).toBe('100 000 €');
    setLocale('fi', 'SEK');
    expect(money(2500)).not.toContain('$'); // the exact sign (kr or SEK) depends on the browser's locale data
    expect(money(2500).replace(/\D/g, '')).toBe('2500');
    setLocale('fi', 'USD');
  });
});

import { changeCurrency, newProfile as freshProfile, refillIfBroke } from '../src/game/progress';
import { convert, EUR_RATES, hasRate, rateCodes } from '../src/game/rates';

describe('currency conversion', () => {
  const inCurrency = (currency: string, balance: number) => {
    const p = freshProfile('Testaaja', '123', 1);
    return { ...p, balance, settings: { ...p.settings, currency } };
  };
  it('offers the common currencies first and only currencies that have a rate', () => {
    const codes = rateCodes();
    expect(codes.slice(0, 4)).toEqual(['USD', 'EUR', 'SEK', 'NOK']);
    expect(codes.length).toBe(30);
    expect(new Set(codes).size).toBe(codes.length);
    expect(codes.every(hasRate)).toBe(true);
    expect(Object.values(EUR_RATES).every((r) => r > 0)).toBe(true);
  });
  it('turns 100 000 euros into about 1.1 million Swedish kronor and back', () => {
    const sek = changeCurrency(inCurrency('EUR', 100_000), 'SEK');
    expect(sek.settings.currency).toBe('SEK');
    expect(sek.balance).toBe(1_127_450); // 100 000 x 11.2745
    expect(changeCurrency(sek, 'EUR').balance).toBe(100_000);
    expect(changeCurrency(inCurrency('EUR', 100_000), 'NOK').balance).toBe(1_064_800);
    expect(changeCurrency(inCurrency('USD', 100_000), 'EUR').balance).toBe(92_123); // 100 000 / 1.0855, rounded down
  });
  it('never creates money when switching back and forth', () => {
    for (const start of [1, 6, 99, 12_345, 100_000]) {
      for (const [a, b] of [['SEK', 'EUR'], ['USD', 'JPY'], ['GBP', 'IDR'], ['NOK', 'CHF']]) {
        let p = inCurrency(a, start);
        for (let i = 0; i < 20; i++) p = changeCurrency(changeCurrency(p, b), a);
        expect(p.balance).toBeLessThanOrEqual(start);
      }
    }
  });
  it('converts the wallet figures and the history with the balance', () => {
    const p = inCurrency('EUR', 5_000);
    p.stats.peakBalance = 100_000;
    p.stats.biggestWin = 2_000;
    p.casino.history = [{ t: 1, game: 'dice', net: -1_001 }];
    const next = changeCurrency(p, 'SEK');
    expect(next.stats.peakBalance).toBe(1_127_450);
    expect(next.stats.biggestWin).toBe(22_549);
    expect(next.casino.history[0].net).toBe(-11_286); // -1 001 x 11.2745 = -11 285.8
    expect(p.casino.history[0].net).toBe(-1_001); // the old profile is untouched
  });
  it('leaves the amount alone for a currency without a rate', () => {
    expect(convert(500, 'AED', 'EUR')).toBe(500);
    const next = changeCurrency(inCurrency('AED', 500), 'EUR');
    expect(next.balance).toBe(500);
    expect(next.settings.currency).toBe('EUR');
  });
  it('refills a broke player with the same value in every currency', () => {
    expect(refillIfBroke(inCurrency('USD', 0), 100, 2)!.profile.balance).toBe(100_000);
    expect(refillIfBroke(inCurrency('SEK', 0), 100, 2)!.profile.balance).toBe(1_038_646); // 100 000 / 1.0855 x 11.2745
  });
});

import { spinTicks, tones } from '../src/ui/sound';

describe('roulette sounds', () => {
  it('uses only the requested pitches for tones, and multiples of 432 Hz for the ball noise', () => {
    const allowed = [174, 285, 396, 432, 528, 639, 963];
    for (const name of ['click', 'spin', 'win', 'lose'] as const)
      for (const tone of tones(name)) {
        if (tone.noise) expect(tone.hz % 432, name).toBe(0);
        else expect(allowed, name).toContain(tone.hz);
        expect(tone.gain).toBeLessThanOrEqual(0.5);
      }
  });
  it('gives each event its own sound', () => {
    expect(tones('click')).toHaveLength(1);
    expect(tones('win').map((t) => t.hz)).toEqual([432, 528, 639, 963]);
    expect(tones('lose').map((t) => t.hz)).toEqual([432, 396, 285, 174]);
    expect(tones('spin').length).toBeGreaterThan(15);
  });
  it('makes the spin from noise: a long roll that drops in pitch, then short clicks', () => {
    const [roll, ...clicks] = tones('spin', 4600);
    expect(roll.noise).toBe(true);
    expect(roll.dur).toBeGreaterThan(4);
    expect(roll.hzEnd).toBeLessThan(roll.hz);
    for (const c of clicks) expect(c.noise).toBe(true), expect(c.dur).toBeLessThan(0.05);
  });
  it('starts the clicks when the ball drops, slows them down and ends with the ball settling', () => {
    const ticks = spinTicks(4600);
    expect(ticks[0]).toBeGreaterThan(2);
    for (let i = 2; i < ticks.length - 1; i++) expect(ticks[i] - ticks[i - 1]).toBeGreaterThan(ticks[i - 1] - ticks[i - 2] - 0.002);
    expect(ticks[ticks.length - 1]).toBeCloseTo(4.52, 2);
    expect(Math.max(...tones('spin', 4600).map((t) => t.at + t.dur))).toBeLessThanOrEqual(4.6 + 1e-9);
  });
});
