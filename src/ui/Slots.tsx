import { useEffect, useRef, useState } from 'react';
import { evaluateSlots, PAYLINES, SLOT_PAYS, slotRtp, SlotWin, spinReels } from '../game/casino';
import {
  Bonus, bonusPay, buyStart, coinPay, coinsAfter, drawCoins, holdWinMath, HW_BUY_COST, HW_CELLS, HW_RESPINS, HW_TRIGGER, HW_VALUES,
  jackpotOf, playBonus,
} from '../game/holdwin';
import { applyCasino, Profile, Update } from '../game/progress';
import { BONUS_SLOT, SlotTheme } from './catalog';
import { money, shortNumber, t } from './i18n';
import { Stake } from './Quick';
import { useBusy } from './busy';
import { playSound, SlotSound } from './sound';

const BETS = [90, 450, 900, 4500, 9000];
const SPIN_MS = 1300;
const STEP_MS = 1150;
const NO_COINS: boolean[] = new Array(HW_CELLS).fill(false);
const JACKPOTS = HW_VALUES.filter((v) => v.jackpot);

/** A bonus game on the screen: `shown` respins have been revealed so far. */
interface BonusView {
  data: Bonus;
  bet: number;
  shown: number;
  done: boolean;
}

export function Slots({ profile, theme, onUpdate }: { profile: Profile; theme: SlotTheme; onUpdate: (u: Update) => void }) {
  const hasBonus = theme.id === BONUS_SLOT;
  const [bet, setBet] = useState(BETS[0]);
  const [grid, setGrid] = useState(() => spinReels(Math.random));
  const [coins, setCoins] = useState(NO_COINS);
  const [spins, setSpins] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [result, setResult] = useState<{ wins: SlotWin[]; total: number } | null>(null);
  const [bonus, setBonus] = useState<BonusView | null>(null);
  useBusy(spinning || (bonus !== null && !bonus.done));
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

  const sfx = (name: SlotSound) => {
    if (profile.settings.sound) playSound(name);
  };

  const spin = () => {
    if (spinning || bonus || bet > profile.balance) return;
    const next = spinReels(Math.random);
    const outcome = evaluateSlots(next, bet / PAYLINES.length);
    const nextCoins = hasBonus ? drawCoins(Math.random) : NO_COINS;
    const cells = nextCoins.flatMap((coin, cell) => (coin ? [cell] : []));
    const data = cells.length >= HW_TRIGGER ? playBonus(Math.random, cells) : null;
    pending.current = { stake: bet, payout: outcome.total + (data ? bonusPay(data, bet) : 0) };
    setGrid(next);
    setCoins(nextCoins);
    setSpins((n) => n + 1);
    setSpinning(true);
    setResult(null);
    timer.current = window.setTimeout(() => {
      setSpinning(false);
      setResult(outcome);
      if (data) {
        sfx('bonus');
        setBonus({ data, bet, shown: 0, done: false });
      } else {
        if (cells.length > 0) sfx('coin');
        settle();
      }
    }, SPIN_MS);
  };

  const buy = () => {
    const cost = bet * HW_BUY_COST;
    if (spinning || bonus || cost > profile.balance) return;
    const data = playBonus(Math.random, buyStart(Math.random));
    pending.current = { stake: cost, payout: bonusPay(data, bet) };
    setResult(null);
    setCoins(NO_COINS);
    sfx('bonus');
    setBonus({ data, bet, shown: 0, done: false });
  };

  const finish = (view: BonusView) => {
    const big = coinsAfter(view.data, view.data.steps.length).some((c) => jackpotOf(c.mult)) || view.data.full;
    sfx(big ? 'jackpot' : 'collect');
    setBonus({ ...view, shown: view.data.steps.length, done: true });
    settle();
  };

  // Reveals the bonus one respin at a time.
  useEffect(() => {
    if (!bonus || bonus.done) return;
    const first = bonus.shown === 0;
    const id = window.setTimeout(
      () => {
        if (bonus.shown >= bonus.data.steps.length) return finish(bonus);
        const step = bonus.data.steps[bonus.shown];
        sfx(step.added.length > 0 ? 'coin' : 'empty');
        setBonus({ ...bonus, shown: bonus.shown + 1 });
      },
      still ? 350 : first ? 1700 : STEP_MS,
    );
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bonus]);

  const winning = new Set<string>();
  for (const w of result?.wins ?? []) for (let reel = 0; reel < w.count; reel++) winning.add(`${reel}-${PAYLINES[w.line][reel]}`);

  const shownCoins = bonus ? coinsAfter(bonus.data, bonus.shown) : [];
  const byCell = new Map(shownCoins.map((c) => [c.cell, c.mult]));
  const lastStep = bonus && bonus.shown > 0 ? bonus.data.steps[bonus.shown - 1] : null;
  const fresh = new Set(lastStep?.added.map((c) => c.cell));
  const respins = lastStep ? lastStep.respins : HW_RESPINS;
  const fullNow = bonus !== null && bonus.done && bonus.data.full;
  const collected = bonus ? (bonus.done ? bonusPay(bonus.data, bonus.bet) : shownCoins.reduce((sum, c) => sum + coinPay(c.mult, bonus.bet), 0)) : 0;
  const coinCount = coins.filter(Boolean).length;

  let line: string;
  if (bonus) {
    if (bonus.done) line = `${fullNow ? `${t('Täysi ruudukko! Kaikki kolikot tuplattiin.')} ` : ''}${t('Bonuspeli maksoi {0}', money(collected))}`;
    else if (!lastStep) line = t('Bonuspeli! {0} kolikkoa lukittu.', shownCoins.length);
    else if (lastStep.added.length > 0) line = t('Uusi kolikko! Pyöräytykset palasivat kolmeen.');
    else line = t('Ei kolikkoa. Pyöräytyksiä jäljellä {0}.', respins);
  } else if (spinning) line = t('Pyörii…');
  else if (result) {
    line = result.total > 0 ? t('Voitit {0} ({1} linjaa)', money(result.total), result.wins.length) : t('Ei voittoa tällä kertaa');
    if (hasBonus && coinCount > 0) line += ` · ${t('{0} kolikkoa. Kuusi käynnistää bonuspelin.', coinCount)}`;
  } else line = t('Valitse panos ja pyöräytä');

  const math = hasBonus ? holdWinMath() : null;
  const pct = (x: number) => (x * 100).toFixed(2).replace('.', ',');

  return (
    <div className={`page game slots${bonus ? ' in-bonus' : ''}`} style={{ ['--hue' as string]: theme.hue }}>
      <div className="cabinet">
        <div className="cabinet-inner">
          <h1>{t(theme.name)}</h1>
          <p className="cabinet-orn" aria-hidden="true">◆ SALOON 21 ◆</p>
          {hasBonus && (
            <ul className="jackpots" aria-label="Jackpot">
              {JACKPOTS.map((j) => (
                <li key={j.jackpot} className={`jackpot ${j.jackpot!.toLowerCase()}`}>
                  <span className="jackpot-name">{j.jackpot}</span>
                  <span className="jackpot-value">{shortNumber(coinPay(j.mult, bonus?.bet ?? bet))}</span>
                </li>
              ))}
            </ul>
          )}
          {bonus ? (
            <>
              <div className="hw-bar">
                <span className="hw-title">HOLD &amp; WIN</span>
                <span className="hw-respins">
                  {t('Pyöräytyksiä jäljellä')}
                  <span className="hw-pips" aria-hidden="true">
                    {Array.from({ length: HW_RESPINS }, (_, i) => (
                      <i key={i} className={!bonus.done && i < respins ? 'on' : undefined} />
                    ))}
                  </span>
                  <span className="sr-only">{bonus.done ? 0 : respins}</span>
                </span>
              </div>
              <div className="reels hw-grid" role="img" aria-label={t('Bonuspelin ruudukko, {0} kolikkoa', shownCoins.length)}>
                {Array.from({ length: 5 }, (_, reel) => (
                  <div key={reel} className="reel">
                    {Array.from({ length: 3 }, (_, row) => {
                      const cell = reel * 3 + row;
                      const mult = byCell.get(cell);
                      if (mult === undefined) return <span key={row} className="cell hw-empty" />;
                      const jackpot = jackpotOf(mult);
                      return (
                        <span key={row} className={`cell hw-coin${fresh.has(cell) ? ' fresh' : ''}${jackpot ? ` ${jackpot.toLowerCase()}` : ''}`}>
                          <span className="hw-disc">
                            {jackpot && <span className="hw-jackpot">{jackpot}</span>}
                            <span className="hw-amount">{shortNumber(coinPay(mult, bonus.bet) * (fullNow ? 2 : 1))}</span>
                          </span>
                        </span>
                      );
                    })}
                  </div>
                ))}
              </div>
              <p className="hw-total">
                {t('Koossa')} <strong>{money(collected)}</strong>
              </p>
            </>
          ) : (
            <div className={spinning ? 'reels spinning' : 'reels'} role="img" aria-label={spinning ? t('Kelat pyörivät') : hasBonus ? t('Kelat ja {0} kultakolikkoa', coinCount) : t('Kelat')}>
              {grid.map((reel, r) => (
                <div key={`${spins}-${r}`} className="reel" style={{ ['--i' as string]: r }}>
                  {reel.map((symbol, row) => (
                    <span key={row} className={`${winning.has(`${r}-${row}`) ? 'cell win' : 'cell'}${coins[r * 3 + row] ? ' has-coin' : ''}`}>
                      {theme.symbols[symbol]}
                    </span>
                  ))}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      <p className={`result-line ${bonus ? (bonus.done ? 'won' : '') : result ? (result.total > 0 ? 'won' : 'lost') : ''}`} aria-live="polite">
        {line}
      </p>
      {bonus ? (
        bonus.done ? (
          <button className="btn primary big wide" onClick={() => setBonus(null)}>
            {t('Jatka peliä')}
          </button>
        ) : (
          <button className="btn big wide" onClick={() => finish(bonus)}>
            {t('Ohita')}
          </button>
        )
      ) : (
        <>
          <Stake label={t('Panos per pyöräytys')} options={BETS} value={bet} onChange={setBet} disabled={spinning} balance={profile.balance} />
          <button className="btn primary big wide" onClick={spin} disabled={spinning || bet > profile.balance}>
            {t('Pyöräytä kelat')}
          </button>
          {hasBonus && (
            <button className="btn glass wide" onClick={buy} disabled={spinning || bet * HW_BUY_COST > profile.balance}>
              {t('Osta bonuspeli · {0}', money(bet * HW_BUY_COST))}
            </button>
          )}
        </>
      )}
      {math && (
        <details className="panel paytable">
          <summary>{t('Hold & Win -bonus')}</summary>
          <p className="note">
            {t(
              'Jokaisessa ruudussa voi olla kultakolikko. Kuusi tai useampi kolikkoa samalla pyöräytyksellä käynnistää bonuspelin, keskimäärin kerran {0} pyöräytyksessä. Kolikot lukittuvat ja saat kolme uusintapyöräytystä. Jokainen uusi kolikko palauttaa pyöräytykset kolmeen. Täysi ruudukko tuplaa kaikki kolikot.',
              Math.round(1 / math.trigger),
            )}
          </p>
          <p className="note">
            {t(
              'Kolikon arvo on 0,2–5 × panos tai jackpot. Grand-kolikko maksaa 1 000 000 × panoksen, ja sellainen osuu keskimäärin kerran {0} miljoonassa pyöräytyksessä. Bonuspelin voi myös ostaa hintaan {1} × panos; ostettu peli alkaa kuudella kolikolla.',
              Math.round(1 / math.grandPerSpin / 1e6),
              HW_BUY_COST,
            )}
          </p>
          <p className="note">
            {t('Palautus: peruspeli {0} %, bonus {1} %, yhteensä {2} %. Ostetun bonuksen palautus on {3} %.', pct(slotRtp()), pct(math.rtp), pct(slotRtp() + math.rtp), pct(math.buyRtp))}
          </p>
        </details>
      )}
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
            {SLOT_PAYS.map((pays, s) => (
              <tr key={s}>
                <th scope="row">{theme.symbols[s]}</th>
                {pays.map((p, i) => (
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
