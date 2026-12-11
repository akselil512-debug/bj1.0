import { useEffect, useRef, useState } from 'react';
import { evaluateSlots, PAYLINES, SLOT_PAYS, SlotWin, spinReels } from '../game/casino';
import { applyCasino, Profile, Update } from '../game/progress';
import { SlotTheme } from './catalog';
import { money, t } from './i18n';
import { Stake } from './Quick';
import { useBusy } from './busy';

const BETS = [90, 450, 900, 4500, 9000];
const SPIN_MS = 1300;

export function Slots({ profile, theme, onUpdate }: { profile: Profile; theme: SlotTheme; onUpdate: (u: Update) => void }) {
  const [bet, setBet] = useState(BETS[0]);
  const [grid, setGrid] = useState(() => spinReels(Math.random));
  const [spins, setSpins] = useState(0);
  const [spinning, setSpinning] = useState(false);
  useBusy(spinning);
  const [result, setResult] = useState<{ wins: SlotWin[]; total: number } | null>(null);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const spin = () => {
    if (spinning || bet > profile.balance) return;
    const next = spinReels(Math.random);
    const outcome = evaluateSlots(next, bet / PAYLINES.length);
    setGrid(next);
    setSpins((n) => n + 1);
    setSpinning(true);
    setResult(null);
    timer.current = window.setTimeout(() => {
      setSpinning(false);
      setResult(outcome);
      onUpdate(applyCasino(profile, `slots:${theme.id}`, bet, outcome.total, Date.now()));
    }, SPIN_MS);
  };

  const winning = new Set<string>();
  for (const w of result?.wins ?? []) for (let reel = 0; reel < w.count; reel++) winning.add(`${reel}-${PAYLINES[w.line][reel]}`);

  return (
    <div className="page game slots" style={{ ['--hue' as string]: theme.hue }}>
      <div className="cabinet">
        <div className="cabinet-inner">
          <h1>{t(theme.name)}</h1>
          <p className="cabinet-orn" aria-hidden="true">◆ SALOON 21 ◆</p>
          <div className={spinning ? 'reels spinning' : 'reels'} role="img" aria-label={t(spinning ? t('Kelat pyörivät') : 'Kelat')}>
            {grid.map((reel, r) => (
              <div key={`${spins}-${r}`} className="reel" style={{ ['--i' as string]: r }}>
                {reel.map((symbol, row) => (
                  <span key={row} className={winning.has(`${r}-${row}`) ? 'cell win' : 'cell'}>
                    {theme.symbols[symbol]}
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
      <p className={`result-line ${result ? (result.total > 0 ? 'won' : 'lost') : ''}`} aria-live="polite">
        {spinning ? t('Pyörii…') : result ? (result.total > 0 ? t('Voitit {0} ({1} linjaa)', money(result.total), result.wins.length) : t('Ei voittoa tällä kertaa')) : t('Valitse panos ja pyöräytä')}
      </p>
      <Stake label={t('Panos per pyöräytys')} options={BETS} value={bet} onChange={setBet} disabled={spinning} balance={profile.balance} />
      <button className="btn primary big wide" onClick={spin} disabled={spinning || bet > profile.balance}>
        {t('Pyöräytä kelat')}
      </button>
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
