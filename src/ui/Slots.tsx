import { ReactNode, useEffect, useRef, useState } from 'react';
import { evaluateSlots, PAYLINES, SLOT_PAYS, slotRtp, SlotWin, spinReels } from '../game/casino';
import {
  Bonus, bonusPay, buyStart, coinPay, coinsAfter, drawCoins, holdWinMath, HW_BUY_COST, HW_CELLS, HW_RESPINS, HW_TRIGGER, HW_VALUES,
  jackpotOf, playBonus,
} from '../game/holdwin';
import { applyCasino, Profile, Update } from '../game/progress';
import {
  Board, bonusAverage, BonusDef, bonusFor, bonusMax, buyCost, drawGamblePrize, drawTokens, FreeSpinRules, playBoard, playFreeSpins,
  TOKEN_TRIGGER, triggerChance,
} from '../game/slotbonus';
import { SlotTheme } from './catalog';
import { money, shortNumber, t } from './i18n';
import { Stake } from './Quick';
import { useBusy } from './busy';
import { playSlot, playSound, SlotEvent, SlotSound } from './sound';

const BETS = [90, 450, 900, 4500, 9000];
const SPIN_MS = 1300;
const STEP_MS = 1150;
const CHASE_TICKS = 18;
const NO_MARKS: boolean[] = new Array(HW_CELLS).fill(false);
const JACKPOTS = HW_VALUES.filter((v) => v.jackpot);

type FreeSpins = ReturnType<typeof playFreeSpins>;
/** The bonus game on the screen. `shown` counts the steps revealed so far; for free spins 0 is the intro. */
type Live = { bet: number; done: boolean } & (
  | { type: 'holdwin'; data: Bonus; shown: number }
  | { type: 'spins'; data: FreeSpins; shown: number }
  | { type: 'board'; data: Board; shown: number; where: number[]; ticks: number }
  | { type: 'gamble'; prize: number; left: number; note: '' | 'won' | 'lost' }
);

const pct = (x: number) => (x * 100).toFixed(2).replace('.', ',');
const bets = (n: number) => String(Number(n.toFixed(1))).replace('.', ',');

/** Numbers that fill the placeholders of a bonus's rule text. */
function ruleArgs(def: BonusDef): (string | number)[] {
  if (def.type === 'spins') return [def.spins.spins, ...(def.spins.expand ?? []), ...(def.spins.cash ? [bets(def.spins.cash.pay)] : []), ...(def.spins.retrigger ? [def.spins.retrigger.add] : [])];
  if (def.type === 'gamble') return [def.gamble.doubles];
  if (def.type === 'board' && def.board.kind === 'match') return def.board.tiles.map((tile) => tile.pay);
  return [];
}

export function Slots({ profile, theme, onUpdate }: { profile: Profile; theme: SlotTheme; onUpdate: (u: Update) => void }) {
  const def = bonusFor(theme.id)!;
  const holdWin = def.type === 'holdwin';
  const [bet, setBet] = useState(BETS[0]);
  const [grid, setGrid] = useState(() => spinReels(Math.random));
  const [marks, setMarks] = useState(NO_MARKS);
  const [spins, setSpins] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [result, setResult] = useState<{ wins: SlotWin[]; total: number } | null>(null);
  const [live, setLive] = useState<Live | null>(null);
  useBusy(spinning || (live !== null && !live.done));
  const timer = useRef<number | undefined>(undefined);
  const still = profile.settings.calm;

  // The outcome of a spin or a bonus is decided when it starts. It is paid when the show ends,
  // or at once if the player leaves the game in the middle of it.
  const pending = useRef<{ stake: number; payout: number } | null>(null);
  const latest = useRef({ profile, onUpdate });
  latest.current = { profile, onUpdate };
  const settle = () => {
    const due = pending.current;
    if (!due) return;
    pending.current = null;
    latest.current.onUpdate(applyCasino(latest.current.profile, `slots:${theme.id}`, due.stake, due.payout, Date.now()));
  };
  const settleRef = useRef(settle);
  settleRef.current = settle;
  useEffect(
    () => () => {
      window.clearTimeout(timer.current);
      settleRef.current();
    },
    [],
  );

  const coin = (name: SlotSound) => {
    if (profile.settings.sound) playSound(name);
  };
  const sound = (event: SlotEvent) => {
    if (profile.settings.sound) playSlot(theme.id, event);
  };
  const pays = (mult: number, stake: number) => Math.round(mult * stake);

  /** Starts the slot's bonus game. `lineWin` is what the triggering spin already won. */
  const startBonus = (stake: number, lineWin: number, coins?: number[]) => {
    setMarks(NO_MARKS);
    if (def.type === 'holdwin') {
      const data = playBonus(Math.random, coins ?? buyStart(Math.random));
      pending.current = { stake, payout: lineWin + bonusPay(data, bet) };
      setLive({ type: 'holdwin', data, shown: 0, bet, done: false });
      coin('bonus');
      return;
    }
    sound('bonus');
    if (def.type === 'spins') {
      const data = playFreeSpins(Math.random, def.spins);
      pending.current = { stake, payout: lineWin + pays(data.total, bet) };
      setLive({ type: 'spins', data, shown: 0, bet, done: false });
    } else if (def.type === 'board') {
      const data = playBoard(Math.random, def.board);
      pending.current = { stake, payout: lineWin + pays(data.total, bet) };
      setLive({ type: 'board', data, shown: 0, where: [], ticks: 0, bet, done: false });
    } else {
      const prize = drawGamblePrize(Math.random, def.gamble);
      pending.current = { stake, payout: lineWin + pays(prize, bet) };
      setLive({ type: 'gamble', prize, left: def.gamble.doubles, note: '', bet, done: false });
    }
  };

  const spin = () => {
    if (spinning || live || bet > profile.balance) return;
    const next = spinReels(Math.random);
    const outcome = evaluateSlots(next, bet / PAYLINES.length);
    const nextMarks = holdWin ? drawCoins(Math.random) : drawTokens(Math.random);
    const cells = nextMarks.flatMap((mark, cell) => (mark ? [cell] : []));
    const triggered = cells.length >= (holdWin ? HW_TRIGGER : TOKEN_TRIGGER);
    pending.current = { stake: bet, payout: outcome.total };
    setGrid(next);
    setMarks(nextMarks);
    setSpins((n) => n + 1);
    setSpinning(true);
    setResult(null);
    sound('spin');
    timer.current = window.setTimeout(() => {
      setSpinning(false);
      setResult(outcome);
      if (triggered) return startBonus(bet, outcome.total, cells);
      if (outcome.total > 0) sound(outcome.total >= bet * 10 ? 'bigwin' : 'win');
      else if (cells.length > 0) holdWin ? coin('coin') : sound('token');
      settle();
    }, SPIN_MS);
  };

  const cost = (holdWin ? HW_BUY_COST : buyCost(def)) * bet;
  const buy = () => {
    if (spinning || live || cost > profile.balance) return;
    setResult(null);
    startBonus(cost, 0);
  };

  /** Ends the bonus on the screen and pays it. */
  const finish = (view: Live) => {
    let big = false;
    let next: Live = { ...view, done: true };
    if (view.type === 'holdwin') {
      big = coinsAfter(view.data, view.data.steps.length).some((c) => jackpotOf(c.mult)) || view.data.full;
      next = { ...view, shown: view.data.steps.length, done: true };
      coin(big ? 'jackpot' : 'collect');
    } else {
      if (view.type === 'spins') {
        big = view.data.total >= 30;
        next = { ...view, shown: view.data.spins.length, done: true };
      } else if (view.type === 'board') {
        big = view.data.total >= 30;
        // Tiles the player never tapped are filled in order.
        const where = [...view.where];
        const free = view.data.labels.map((_, i) => i).filter((i) => !where.includes(i));
        view.data.steps.forEach((step, i) => {
          if (where[i] === undefined) where[i] = step.tile >= 0 ? step.tile : free.shift()!;
        });
        next = { ...view, shown: view.data.steps.length, where, ticks: 0, done: true };
      } else {
        big = view.prize >= 30;
        pending.current = pending.current && { ...pending.current, payout: pays(view.prize, view.bet) };
      }
      sound(view.type === 'gamble' && view.prize === 0 ? 'bad' : big ? 'bigwin' : 'collect');
    }
    setLive(next);
    settle();
  };

  // Reveals a bonus one step at a time. Boards the player taps and the gamble wait for the player instead.
  useEffect(() => {
    if (!live || live.done || live.type === 'gamble') return;
    if (live.type === 'board') {
      const step = live.data.steps[live.shown];
      if (!step) return finish(live);
      if (def.type === 'board' && def.taps) return;
      if (step.chase && live.ticks < CHASE_TICKS && !still) {
        const id = window.setTimeout(() => {
          if (live.ticks % 2 === 0) sound('step');
          setLive({ ...live, ticks: live.ticks + 1 });
        }, 70 + live.ticks * 6);
        return () => window.clearTimeout(id);
      }
      const id = window.setTimeout(() => reveal(live, step.tile), still ? 300 : step.chase ? 120 : live.shown === 0 ? 1500 : STEP_MS);
      return () => window.clearTimeout(id);
    }
    const steps = live.type === 'holdwin' ? live.data.steps.length : live.data.spins.length;
    const id = window.setTimeout(
      () => {
        if (live.shown >= steps) return finish(live);
        if (live.type === 'holdwin') coin(live.data.steps[live.shown].added.length > 0 ? 'coin' : 'empty');
        else {
          const freeSpin = live.data.spins[live.shown];
          sound('spin');
          if (freeSpin.pay > 0) window.setTimeout(() => sound(freeSpin.pay >= 10 ? 'big' : 'good'), still ? 0 : 1250);
        }
        setLive({ ...live, shown: live.shown + 1 });
      },
      still ? 350 : live.shown === 0 ? 1700 : live.type === 'spins' ? 2300 : STEP_MS,
    );
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [live]);

  /** Shows the next step of a board bonus on the given tile. */
  const reveal = (view: Extract<Live, { type: 'board' }>, tile: number) => {
    const step = view.data.steps[view.shown];
    // A tile the player taps opens only once. A board that plays by itself may land on the same tile again.
    if (!step || (step.tile < 0 && view.where.includes(tile))) return;
    sound(step.tone === 'plain' ? 'step' : step.tone);
    const next = { ...view, shown: view.shown + 1, where: [...view.where, tile], ticks: 0 };
    if (next.shown >= view.data.steps.length && def.type === 'board' && def.taps) return finish(next);
    setLive(next);
  };

  const double = (view: Extract<Live, { type: 'gamble' }>) => {
    if (Math.random() < 0.5) {
      const prize = view.prize * 2;
      pending.current = pending.current && { ...pending.current, payout: pays(prize, view.bet) };
      sound('good');
      const next: Live = { ...view, prize, left: view.left - 1, note: 'won' };
      if (next.left === 0) return finish(next);
      setLive(next);
    } else finish({ ...view, prize: 0, note: 'lost' });
  };

  const winning = new Set<string>();
  for (const w of result?.wins ?? []) for (let reel = 0; reel < w.count; reel++) winning.add(`${reel}-${PAYLINES[w.line][reel]}`);
  const markCount = marks.filter(Boolean).length;

  // What the bonus has collected so far, in play money.
  let collected = 0;
  let line = '';
  if (live?.type === 'holdwin') {
    const coins = coinsAfter(live.data, live.shown);
    collected = live.done ? bonusPay(live.data, live.bet) : coins.reduce((sum, c) => sum + coinPay(c.mult, live.bet), 0);
    const last = live.shown > 0 ? live.data.steps[live.shown - 1] : null;
    if (!last) line = t('Bonuspeli! {0} kolikkoa lukittu.', coins.length);
    else if (last.added.length > 0) line = t('Uusi kolikko! Pyöräytykset palasivat kolmeen.');
    else line = t('Ei kolikkoa. Pyöräytyksiä jäljellä {0}.', last.respins);
  } else if (live?.type === 'spins') {
    collected = pays(live.data.spins.slice(0, live.shown).reduce((sum, s) => sum + s.pay, 0), live.bet);
    const now = live.shown > 0 ? live.data.spins[live.shown - 1] : null;
    line = !now ? t('Bonuspeli alkaa: {0}', t(def.name)) : t('Ilmaiskierros {0}/{1}', live.shown, now.planned);
    if (now && now.added > 0) line += ` · ${t('+{0} lisäkierrosta!', now.added)}`;
  } else if (live?.type === 'board') {
    collected = pays(live.shown > 0 ? live.data.steps[live.shown - 1].total : 0, live.bet);
    line = live.shown === 0 ? t('Bonuspeli alkaa: {0}', t(def.name)) : t(def.name);
    if (def.type === 'board' && def.taps && !live.done) line = `${t(def.name)} · ${t('Napauta ruutua')}`;
  } else if (live?.type === 'gamble') {
    collected = pays(live.prize, live.bet);
    line = live.note === 'won' ? t('Tuplaus onnistui!') : live.note === 'lost' ? t('Tuplaus epäonnistui. Palkinto meni.') : t('Bonuspeli alkaa: {0}', t(def.name));
  }
  if (live?.done) {
    const note = live.type === 'holdwin' && live.data.full ? t('Täysi ruudukko! Kaikki kolikot tuplattiin.') : live.type === 'gamble' && live.note === 'lost' ? t('Tuplaus epäonnistui. Palkinto meni.') : '';
    line = `${note ? `${note} ` : ''}${t('Bonuspeli maksoi {0}', money(collected))}`;
  }
  if (!live) {
    if (spinning) line = t('Pyörii…');
    else if (result) {
      line = result.total > 0 ? t('Voitit {0} ({1} linjaa)', money(result.total), result.wins.length) : t('Ei voittoa tällä kertaa');
      if (markCount > 0) line += ` · ${holdWin ? t('{0} kolikkoa. Kuusi käynnistää bonuspelin.', markCount) : markCount === 1 ? t('Yksi bonusmerkki. Kolme käynnistää bonuspelin.') : t('{0} bonusmerkkiä. Kolme käynnistää bonuspelin.', markCount)}`;
    } else line = t('Valitse panos ja pyöräytä');
  }

  const cell = (symbol: number, row: number, extra: string) => (
    <span key={row} className={`cell${extra}`} data-token={def.token}>
      {theme.symbols[symbol]}
    </span>
  );

  let stage: ReactNode;
  if (!live) {
    stage = (
      <div className={spinning ? 'reels spinning' : 'reels'} role="img" aria-label={spinning ? t('Kelat pyörivät') : holdWin ? t('Kelat ja {0} kultakolikkoa', markCount) : t('Kelat')}>
        {grid.map((reel, r) => (
          <div key={`${spins}-${r}`} className="reel" style={{ ['--i' as string]: r }}>
            {reel.map((symbol, row) => (
              <span key={row} className={`cell${winning.has(`${r}-${row}`) ? ' win' : ''}${marks[r * 3 + row] ? (holdWin ? ' has-coin' : ' has-token') : ''}`} data-token={holdWin ? undefined : def.token}>
                {theme.symbols[symbol]}
              </span>
            ))}
          </div>
        ))}
      </div>
    );
  } else if (live.type === 'holdwin') {
    const coins = coinsAfter(live.data, live.shown);
    const byCell = new Map(coins.map((c) => [c.cell, c.mult]));
    const last = live.shown > 0 ? live.data.steps[live.shown - 1] : null;
    const fresh = new Set(last?.added.map((c) => c.cell));
    const respins = last ? last.respins : HW_RESPINS;
    const doubled = live.done && live.data.full;
    stage = (
      <>
        <div className="hw-bar">
          <span className="hw-title">HOLD &amp; WIN</span>
          <span className="hw-respins">
            {t('Pyöräytyksiä jäljellä')}
            <span className="hw-pips" aria-hidden="true">
              {Array.from({ length: HW_RESPINS }, (_, i) => (
                <i key={i} className={!live.done && i < respins ? 'on' : undefined} />
              ))}
            </span>
            <span className="sr-only">{live.done ? 0 : respins}</span>
          </span>
        </div>
        <div className="reels hw-grid" role="img" aria-label={t('Bonuspelin ruudukko, {0} kolikkoa', coins.length)}>
          {Array.from({ length: 5 }, (_, reel) => (
            <div key={reel} className="reel">
              {Array.from({ length: 3 }, (_, row) => {
                const at = reel * 3 + row;
                const mult = byCell.get(at);
                if (mult === undefined) return <span key={row} className="cell hw-empty" />;
                const jackpot = jackpotOf(mult);
                return (
                  <span key={row} className={`cell hw-coin${fresh.has(at) ? ' fresh' : ''}${jackpot ? ` ${jackpot.toLowerCase()}` : ''}`}>
                    <span className="hw-disc">
                      {jackpot && <span className="hw-jackpot">{jackpot}</span>}
                      <span className="hw-amount">{shortNumber(coinPay(mult, live.bet) * (doubled ? 2 : 1))}</span>
                    </span>
                  </span>
                );
              })}
            </div>
          ))}
        </div>
      </>
    );
  } else if (live.type === 'spins') {
    const rules: FreeSpinRules = def.type === 'spins' ? def.spins : { spins: 0 };
    const freeSpin = live.shown > 0 ? live.data.spins[live.shown - 1] : null;
    const planned = freeSpin ? freeSpin.planned : rules.spins;
    const wins = new Set(freeSpin?.winning);
    stage = (
      <>
        <div className="hw-bar">
          <span className="hw-title">{t(def.name)}</span>
          <span className="hw-respins">
            {`${live.shown}/${planned}`}
            {freeSpin && freeSpin.mult > 1 && <strong className="fs-mult">×{freeSpin.mult}</strong>}
            {live.data.special >= 0 && <span className="fs-special" aria-label={t('Erikoiskuva')}>{theme.symbols[live.data.special]}</span>}
          </span>
        </div>
        <div className={freeSpin && !live.done ? 'reels spinning' : 'reels'} role="img" aria-label={t('Kelat')}>
          {(freeSpin ? freeSpin.grid : grid).map((reel, r) => (
            <div key={`${live.shown}-${r}`} className="reel" style={{ ['--i' as string]: r }}>
              {reel.map((symbol, row) =>
                freeSpin?.expanded.includes(r)
                  ? cell(live.data.special, row, ' win expanded')
                  : cell(symbol, row, `${wins.has(`${r}-${row}`) ? ' win' : ''}${freeSpin?.wildReels.includes(r) ? ' wild-reel' : ''}${freeSpin?.sticky.includes(r * 3 + row) ? ' sticky' : ''}${freeSpin?.cash.includes(r * 3 + row) || freeSpin?.tokens.includes(r * 3 + row) ? ' has-token' : ''}`),
              )}
            </div>
          ))}
        </div>
      </>
    );
  } else if (live.type === 'board') {
    const shown = new Map<number, (typeof live.data.steps)[number]>();
    live.data.steps.slice(0, live.shown).forEach((step, i) => shown.set(live.where[i], step));
    const lastTile = live.shown > 0 ? live.where[live.shown - 1] : -1;
    const next = live.data.steps[live.shown];
    let chasing = -1;
    if (next?.chase && live.ticks > 0 && !live.done) {
      const [lo, hi] = next.chase;
      const size = hi - lo + 1;
      chasing = lo + ((((next.tile - lo - (CHASE_TICKS - live.ticks)) % size) + size) % size);
    }
    const tapBoard = def.type === 'board' && !!def.taps;
    const taps = tapBoard && !live.done;
    const count = live.data.labels.length;
    const split = def.type === 'board' && def.board.kind === 'wheel' && def.board.inner ? def.board.outer.length : -1;
    stage = (
      <>
        <div className="hw-bar">
          <span className="hw-title">{t(def.name)}</span>
        </div>
        <div className={count === 9 && !tapBoard ? 'b-board tight' : 'b-board'} style={{ ['--cols' as string]: split >= 0 ? 4 : count === 9 ? (tapBoard ? 3 : 9) : count > 12 ? 5 : count > 6 ? Math.ceil(count / 2) : count }}>
          {live.data.labels.map((label, i) => {
            const step = shown.get(i);
            const classes = `b-tile ${step ? step.tone : label ? 'label' : 'closed'}${i === lastTile ? ' active' : ''}${i === chasing ? ' chase' : ''}${split >= 0 && i >= split ? ' inner' : ''}`;
            if (taps && !step)
              return (
                <button key={i} className={classes} aria-label={t('Ruutu {0}, {1}', i + 1, t('suljettu'))} onClick={() => reveal(live, i)}>
                  <span aria-hidden="true">{def.token}</span>
                </button>
              );
            return (
              <span key={i} className={classes}>
                {step ? step.text : label || <span aria-hidden="true">{def.token}</span>}
              </span>
            );
          })}
        </div>
      </>
    );
  } else {
    stage = (
      <>
        <div className="hw-bar">
          <span className="hw-title">{t(def.name)}</span>
        </div>
        <div className={`gamble ${live.note}`}>
          <span className="gamble-token" aria-hidden="true">{def.token}</span>
          <strong className="gamble-prize">{money(collected)}</strong>
        </div>
      </>
    );
  }

  const holdMath = holdWin ? holdWinMath() : null;
  const average = holdWin ? holdMath!.averageBonus : bonusAverage(def);
  const chance = holdWin ? holdMath!.trigger : triggerChance();

  return (
    <div className={`page game slots${live ? ' in-bonus' : ''}`} style={{ ['--hue' as string]: theme.hue }}>
      <div className="cabinet">
        <div className="cabinet-inner">
          <h1>{t(theme.name)}</h1>
          <p className="cabinet-orn" aria-hidden="true">◆ SALOON 21 ◆</p>
          {holdWin && (
            <ul className="jackpots" aria-label="Jackpot">
              {JACKPOTS.map((j) => (
                <li key={j.jackpot} className={`jackpot ${j.jackpot!.toLowerCase()}`}>
                  <span className="jackpot-name">{j.jackpot}</span>
                  <span className="jackpot-value">{shortNumber(coinPay(j.mult, live?.bet ?? bet))}</span>
                </li>
              ))}
            </ul>
          )}
          {stage}
          {live && (
            <p className="hw-total">
              {t('Koossa')} <strong>{money(collected)}</strong>
            </p>
          )}
        </div>
      </div>
      <p className={`result-line ${live ? (live.done && collected > 0 ? 'won' : '') : result ? (result.total > 0 ? 'won' : 'lost') : ''}`} aria-live="polite">
        {line}
      </p>
      {live ? (
        live.done ? (
          <button className="btn primary big wide" onClick={() => setLive(null)}>
            {t('Jatka peliä')}
          </button>
        ) : live.type === 'gamble' ? (
          <div className="gamble-actions">
            <button className="btn primary big" onClick={() => double(live)}>
              {t('Tuplaa ({0} jäljellä)', live.left)}
            </button>
            <button className="btn big" onClick={() => finish(live)}>
              {t('Kuittaa {0}', money(collected))}
            </button>
          </div>
        ) : (
          <button className="btn big wide" onClick={() => finish(live)}>
            {t('Ohita')}
          </button>
        )
      ) : (
        <>
          <Stake label={t('Panos per pyöräytys')} options={BETS} value={bet} onChange={setBet} disabled={spinning} balance={profile.balance} />
          <button className="btn primary big wide" onClick={spin} disabled={spinning || bet > profile.balance}>
            {t('Pyöräytä kelat')}
          </button>
          <button className="btn glass wide" onClick={buy} disabled={spinning || cost > profile.balance}>
            {t('Osta bonuspeli · {0}', money(cost))}
          </button>
        </>
      )}
      <details className="panel paytable">
        <summary>{holdWin ? t('Hold & Win -bonus') : t('Bonuspeli: {0}', t(def.name))}</summary>
        {holdMath ? (
          <>
            <p className="note">
              {t(
                'Jokaisessa ruudussa voi olla kultakolikko. Kuusi tai useampi kolikkoa samalla pyöräytyksellä käynnistää bonuspelin, keskimäärin kerran {0} pyöräytyksessä. Kolikot lukittuvat ja saat kolme uusintapyöräytystä. Jokainen uusi kolikko palauttaa pyöräytykset kolmeen. Täysi ruudukko tuplaa kaikki kolikot.',
                Math.round(1 / holdMath.trigger),
              )}
            </p>
            <p className="note">
              {t(
                'Kolikon arvo on 0,2–5 × panos tai jackpot. Grand-kolikko maksaa 1 000 000 × panoksen, ja sellainen osuu keskimäärin kerran {0} miljoonassa pyöräytyksessä. Bonuspelin voi myös ostaa hintaan {1} × panos; ostettu peli alkaa kuudella kolikolla.',
                Math.round(1 / holdMath.grandPerSpin / 1e6),
                HW_BUY_COST,
              )}
            </p>
            <p className="note">
              {t('Palautus: peruspeli {0} %, bonus {1} %, yhteensä {2} %. Ostetun bonuksen palautus on {3} %.', pct(slotRtp()), pct(holdMath.rtp), pct(slotRtp() + holdMath.rtp), pct(holdMath.buyRtp))}
            </p>
          </>
        ) : (
          <>
            <p className="note">{t(def.rules, ...ruleArgs(def))}</p>
            <p className="note">
              {t(
                'Kolme {0}-merkkiä samalla pyöräytyksellä käynnistää bonuspelin, keskimäärin kerran {1} pyöräytyksessä. Bonuksen keskivoitto on {2} × panos, ja voitto on enintään {3} × panos. Bonuksen voi myös ostaa hintaan {4} × panos.',
                def.token,
                Math.round(1 / chance),
                bets(average),
                Math.round(bonusMax(def)).toLocaleString('fi-FI'),
                buyCost(def),
              )}
            </p>
            <p className="note">{t('Palautus: peruspeli {0} %, bonus {1} %, yhteensä {2} %.', pct(slotRtp()), pct(average * chance), pct(slotRtp() + average * chance))}</p>
          </>
        )}
      </details>
      <details className="panel paytable">
        <summary>{t('Voittotaulukko')}</summary>
        <p className="note">
          {t('Yhdeksän voittolinjaa, linjapanos {0}. Voitto maksetaan vasemmalta alkaen kolmesta, neljästä tai viidestä samasta kuvasta. {1} korvaa minkä tahansa kuvan.', money(bet / PAYLINES.length), theme.symbols[0])}
        </p>
        <table>
          <thead>
            <tr>
              <th scope="col">{t('Kuva')}</th>
              <th scope="col">3</th>
              <th scope="col">4</th>
              <th scope="col">5</th>
            </tr>
          </thead>
          <tbody>
            {SLOT_PAYS.map((symbolPays, s) => (
              <tr key={s}>
                <th scope="row">{theme.symbols[s]}</th>
                {symbolPays.map((p, i) => (
                  <td key={i}>{money(Math.floor((p * bet) / PAYLINES.length))}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}
