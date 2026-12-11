import { useEffect, useRef, useState } from 'react';
import {
  crashAt, crashPoint, DICE_MAX, DICE_MIN, diceMultiplier, diceWins, dropBall, MINE_SQUARES, minesMultiplier, placeMines, PLINKO,
  PLINKO_ROWS, PlinkoRisk, rollDice,
} from '../game/casino';
import { applyCasino, Profile, Update } from '../game/progress';
import { money, t } from './i18n';
import { useBusy } from './busy';

interface GameProps {
  profile: Profile;
  onUpdate: (u: Update) => void;
}

const STAKES = [100, 500, 1000, 5000, 10000];
const times = (m: number) => `${m.toFixed(2).replace('.', ',')}×`;

export function Stake(props: { label: string; options: number[]; value: number; onChange: (n: number) => void; disabled?: boolean; balance: number }) {
  return (
    <div className="stake" role="group" aria-label={props.label}>
      <span className="stake-label">{props.label}</span>
      <div className="stake-options">
        {props.options.map((n) => (
          <button
            key={n}
            className={n === props.value ? 'stake-btn active' : 'stake-btn'}
            aria-pressed={n === props.value}
            disabled={props.disabled || n > props.balance}
            onClick={() => props.onChange(n)}
          >
            {n.toLocaleString('fi-FI')}
          </button>
        ))}
      </div>
    </div>
  );
}

// ---- Dice ----

export function Dice({ profile, onUpdate }: GameProps) {
  const [stake, setStake] = useState(STAKES[0]);
  const [target, setTarget] = useState(50);
  const [last, setLast] = useState<{ roll: number; win: boolean; payout: number } | null>(null);
  const multiplier = diceMultiplier(target);

  const roll = () => {
    if (stake > profile.balance) return;
    const value = rollDice(Math.random);
    const win = diceWins(value, target);
    const payout = win ? Math.floor(stake * multiplier) : 0;
    setLast({ roll: value, win, payout });
    onUpdate(applyCasino(profile, 'dice', stake, payout, Date.now()));
  };

  return (
    <div className="page game">
      <h1>{t('Noppa')}</h1>
      <div className="panel dice-board">
        <div className="dice-track" aria-hidden="true">
          <span className="dice-zone" style={{ width: `${target}%` }} />
          {last && <span className={last.win ? 'dice-mark win' : 'dice-mark'} style={{ left: `${last.roll}%` }} />}
        </div>
        <p className={`result-line ${last ? (last.win ? 'won' : 'lost') : ''}`} aria-live="polite">
          {last ? (last.win ? t('Heitto {0} · voitit {1}', last.roll.toFixed(2).replace('.', ','), money(last.payout)) : t('Heitto {0} · ei voittoa', last.roll.toFixed(2).replace('.', ','))) : t('Voitat, kun heitto jää rajan alle')}
        </p>
        <label htmlFor="dice-target">{t('Voittoraja: alle {0}', target)}</label>
        <input id="dice-target" type="range" min={DICE_MIN} max={DICE_MAX} value={target} onChange={(e) => setTarget(Number(e.target.value))} />
        <dl className="stats">
          <div><dt>{t('Voiton todennäköisyys')}</dt><dd>{target} %</dd></div>
          <div><dt>{t('Kerroin')}</dt><dd>{times(multiplier)}</dd></div>
          <div><dt>{t('Voitto tällä panoksella')}</dt><dd>{money(Math.floor(stake * multiplier))}</dd></div>
        </dl>
      </div>
      <Stake label={t('Panos')} options={STAKES} value={stake} onChange={setStake} balance={profile.balance} />
      <button className="btn primary big wide" onClick={roll} disabled={stake > profile.balance}>{t('Heitä noppaa')}</button>
    </div>
  );
}

// ---- Mines ----

interface MineGame {
  mines: Set<number>;
  open: number[];
  over: 'boom' | 'cashed' | null;
  payout: number;
}

export function Mines({ profile, onUpdate }: GameProps) {
  const [stake, setStake] = useState(STAKES[0]);
  const [count, setCount] = useState(3);
  const [game, setGame] = useState<MineGame | null>(null);
  const playing = game !== null && game.over === null;
  useBusy(playing);
  const multiplier = game ? minesMultiplier(game.mines.size, game.open.length) : 0;

  const start = () => {
    if (stake > profile.balance) return;
    setGame({ mines: placeMines(Math.random, count), open: [], over: null, payout: 0 });
  };
  const finish = (g: MineGame, over: 'boom' | 'cashed') => {
    const payout = over === 'cashed' ? Math.floor(stake * minesMultiplier(g.mines.size, g.open.length)) : 0;
    setGame({ ...g, over, payout });
    onUpdate(applyCasino(profile, 'mines', stake, payout, Date.now()));
  };
  const pick = (i: number) => {
    if (!game || !playing || game.open.includes(i)) return;
    const next = { ...game, open: [...game.open, i] };
    if (game.mines.has(i)) finish(next, 'boom');
    else if (next.open.length === MINE_SQUARES - game.mines.size) finish(next, 'cashed');
    else setGame(next);
  };

  return (
    <div className="page game">
      <h1>{t('Miinat')}</h1>
      <div className="mine-grid">
        {Array.from({ length: MINE_SQUARES }, (_, i) => {
          const opened = game?.open.includes(i) ?? false;
          const mine = game?.mines.has(i) ?? false;
          const shown = opened || (game !== null && game.over !== null);
          const state = t(!shown ? t('suljettu') : mine ? t('miina') : 'turvallinen');
          return (
            <button
              key={i}
              className={`mine-cell ${shown ? (mine ? 'boom' : 'safe') : ''} ${shown && !opened ? 'dim' : ''}`}
              aria-label={t('Ruutu {0}, {1}', i + 1, state)}
              disabled={!playing || opened}
              onClick={() => pick(i)}
            >
              {shown ? (mine ? '💣' : '💎') : ''}
            </button>
          );
        })}
      </div>
      <p className={`result-line ${game?.over === 'cashed' ? 'won' : game?.over === 'boom' ? 'lost' : ''}`} aria-live="polite">
        {!game
          ? t('Avaa ruutuja ja nosta voitto ennen miinaa')
          : game.over === 'boom'
            ? t('Osuit miinaan')
            : game.over === 'cashed'
              ? t('Nostit {0}', money(game.payout))
              : t('Kerroin {0} · seuraava {1}', times(multiplier), times(minesMultiplier(game.mines.size, game.open.length + 1)))}
      </p>
      {playing ? (
        <button className="btn primary big wide" onClick={() => game && finish(game, 'cashed')} disabled={game.open.length === 0}>
          {t('Nosta {0}', money(Math.floor(stake * multiplier)))}
        </button>
      ) : (
        <>
          <Stake label={t('Panos')} options={STAKES} value={stake} onChange={setStake} balance={profile.balance} />
          <Stake label={t('Miinojen määrä')} options={[1, 3, 5, 10]} value={count} onChange={setCount} balance={Infinity} />
          <button className="btn primary big wide" onClick={start} disabled={stake > profile.balance}>{t('Aloita kierros')}</button>
        </>
      )}
    </div>
  );
}

// ---- Plinko ----

const RISKS: [PlinkoRisk, string][] = [
  ['low', 'Matala'],
  ['medium', 'Keski'],
  ['high', 'Korkea'],
];
const SLOT_W = 18;
const BOARD_W = SLOT_W * (PLINKO_ROWS + 1);
const ROW_H = 15;

export function Plinko({ profile, onUpdate }: GameProps) {
  const [stake, setStake] = useState(STAKES[0]);
  const [risk, setRisk] = useState<PlinkoRisk>('medium');
  const [ball, setBall] = useState<{ path: boolean[]; slot: number; step: number } | null>(null);
  const [payout, setPayout] = useState<number | null>(null);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearInterval(timer.current), []);
  const falling = ball !== null && ball.step < PLINKO_ROWS;
  useBusy(falling);

  const drop = () => {
    if (falling || stake > profile.balance) return;
    const next = dropBall(Math.random);
    const win = Math.floor(stake * PLINKO[risk][next.slot]);
    let step = 0;
    setPayout(null);
    setBall({ ...next, step });
    timer.current = window.setInterval(() => {
      step++;
      setBall({ ...next, step });
      if (step === PLINKO_ROWS) {
        window.clearInterval(timer.current);
        setPayout(win);
        onUpdate(applyCasino(profile, 'plinko', stake, win, Date.now()));
      }
    }, 110);
  };

  const rights = ball ? ball.path.slice(0, ball.step).filter(Boolean).length : 0;
  const ballX = BOARD_W / 2 + (rights - (ball?.step ?? 0) / 2) * SLOT_W;
  const ballY = 8 + (ball?.step ?? 0) * ROW_H;

  return (
    <div className="page game">
      <h1>Plinko</h1>
      <div className="panel plinko">
        <svg viewBox={`-4 0 ${BOARD_W + 8} ${PLINKO_ROWS * ROW_H + 16}`} role="img" aria-label={t('Plinko-lauta')}>
          {Array.from({ length: PLINKO_ROWS }, (_, r) =>
            Array.from({ length: r + 3 }, (_, j) => (
              <circle key={`${r}-${j}`} className="peg" cx={BOARD_W / 2 + (j - (r + 2) / 2) * SLOT_W} cy={16 + r * ROW_H} r="2" />
            )),
          )}
          {ball && <circle className="p-ball" cx={ballX} cy={ballY} r="5" />}
        </svg>
        <div className="plinko-slots" aria-hidden="true">
          {PLINKO[risk].map((m, s) => (
            <span key={s} className={ball && !falling && ball.slot === s ? 'p-slot hit' : 'p-slot'}>
              {m}
            </span>
          ))}
        </div>
      </div>
      <p className={`result-line ${payout === null ? '' : payout >= stake ? 'won' : 'lost'}`} aria-live="polite">
        {falling ? t('Kuula putoaa…') : payout === null ? t('Pudota kuula ja katso mihin se osuu') : t('Kerroin {0} · sait {1}', times(PLINKO[risk][ball!.slot]), money(payout))}
      </p>
      <Stake label={t('Panos')} options={STAKES} value={stake} onChange={setStake} disabled={falling} balance={profile.balance} />
      <div className="stake" role="group" aria-label={t('Riskitaso')}>
        <span className="stake-label">{t('Riskitaso')}</span>
        <div className="stake-options">
          {RISKS.map(([id, label]) => (
            <button key={id} className={risk === id ? 'stake-btn active' : 'stake-btn'} aria-pressed={risk === id} disabled={falling} onClick={() => setRisk(id)}>
              {t(label)}
            </button>
          ))}
        </div>
      </div>
      <button className="btn primary big wide" onClick={drop} disabled={falling || stake > profile.balance}>{t('Pudota kuula')}</button>
    </div>
  );
}

// ---- Crash ----

const AUTO = [0, 1.5, 2, 5, 10];

export function Crash({ profile, onUpdate }: GameProps) {
  const [stake, setStake] = useState(STAKES[0]);
  const [auto, setAuto] = useState(0);
  const [phase, setPhase] = useState<'idle' | 'run' | 'cashed' | 'crashed'>('idle');
  useBusy(phase === 'run');
  const [shown, setShown] = useState(1);
  const [payout, setPayout] = useState(0);
  const run = useRef<{ timer: number; crash: number; start: number; current: number } | null>(null);
  useEffect(() => () => window.clearInterval(run.current?.timer), []);

  const end = (at: number, won: boolean) => {
    if (!run.current) return;
    window.clearInterval(run.current.timer);
    run.current = null;
    const win = won ? Math.floor(stake * at) : 0;
    setShown(at);
    setPayout(win);
    setPhase(won ? 'cashed' : 'crashed');
    onUpdate(applyCasino(profile, 'crash', stake, win, Date.now()));
  };

  const start = () => {
    if (phase === 'run' || stake > profile.balance) return;
    const crash = crashPoint(Math.random);
    const state = { timer: 0, crash, start: performance.now(), current: 1 };
    run.current = state;
    setShown(1);
    setPhase('run');
    state.timer = window.setInterval(() => {
      const m = crashAt(performance.now() - state.start);
      if (auto > 0 && auto <= crash && m >= auto) end(auto, true);
      else if (m >= crash) end(crash, false);
      else {
        state.current = m;
        setShown(m);
      }
    }, 50);
  };

  return (
    <div className="page game">
      <h1>Crash</h1>
      <div className={`panel crash-board ${phase}`}>
        <span className="crash-rocket" aria-hidden="true" style={{ ['--rise' as string]: Math.min(1, Math.log(shown) / Math.log(20)) }}>
          {phase === 'crashed' ? '💥' : '🚀'}
        </span>
        <span className="crash-value" role="status">{times(shown)}</span>
      </div>
      <p className={`result-line ${phase === 'cashed' ? 'won' : phase === 'crashed' ? 'lost' : ''}`} aria-live="polite">
        {phase === 'idle' && t('Kerroin nousee, kunnes se romahtaa')}
        {phase === 'run' && t('Nyt nostettavissa {0}', money(Math.floor(stake * shown)))}
        {phase === 'cashed' && t('Nostit kertoimella {0} ja sait {1}', times(shown), money(payout))}
        {phase === 'crashed' && t('Romahti kertoimella {0}', times(shown))}
      </p>
      {phase === 'run' ? (
        <button className="btn primary big wide" onClick={() => run.current && end(run.current.current, true)}>
          {t('Nosta voitto')}
        </button>
      ) : (
        <>
          <Stake label={t('Panos')} options={STAKES} value={stake} onChange={setStake} balance={profile.balance} />
          <div className="stake" role="group" aria-label={t('Automaattinen nosto')}>
            <span className="stake-label">{t('Automaattinen nosto')}</span>
            <div className="stake-options">
              {AUTO.map((a) => (
                <button key={a} className={auto === a ? 'stake-btn active' : 'stake-btn'} aria-pressed={auto === a} onClick={() => setAuto(a)}>
                  {a === 0 ? t('Ei') : times(a)}
                </button>
              ))}
            </div>
          </div>
          <button className="btn primary big wide" onClick={start} disabled={stake > profile.balance}>{t('Aloita nousu')}</button>
        </>
      )}
    </div>
  );
}
