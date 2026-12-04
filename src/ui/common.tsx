import { ReactNode, useEffect, useRef } from 'react';
import { Card, cardLabel, isBlack, rankShort, SUIT_SYMBOLS } from '../game/cards';

export const money = (n: number) => `${Math.round(n).toLocaleString('fi-FI')} $`;
export const percent = (x: number, digits = 0) => `${(x * 100).toFixed(digits).replace('.', ',')} %`;

/** Pip positions as [x %, y %, upside down] for the number cards, laid out like a real deck. */
const PIPS: Record<number, [number, number, boolean?][]> = {
  1: [[50, 50]],
  2: [[50, 22], [50, 78, true]],
  3: [[50, 22], [50, 50], [50, 78, true]],
  4: [[34, 22], [66, 22], [34, 78, true], [66, 78, true]],
  5: [[34, 22], [66, 22], [50, 50], [34, 78, true], [66, 78, true]],
  6: [[34, 22], [66, 22], [34, 50], [66, 50], [34, 78, true], [66, 78, true]],
  7: [[34, 22], [66, 22], [50, 36], [34, 50], [66, 50], [34, 78, true], [66, 78, true]],
  8: [[34, 22], [66, 22], [50, 36], [34, 50], [66, 50], [50, 64, true], [34, 78, true], [66, 78, true]],
  9: [[34, 22], [66, 22], [34, 41], [66, 41], [50, 50], [34, 59, true], [66, 59, true], [34, 78, true], [66, 78, true]],
  10: [[34, 22], [66, 22], [50, 31], [34, 41], [66, 41], [34, 59, true], [66, 59, true], [50, 69, true], [34, 78, true], [66, 78, true]],
};

/** Drawn figure for a picture card: jester on the jack, queen and king. Original artwork, see ASSETS-LICENSES.md. */
function CourtFigure({ rank, suit }: { rank: number; suit: string }) {
  return (
    <svg className="court-figure" viewBox="0 0 62 106" preserveAspectRatio="xMidYMid meet">
      {rank === 13 && (
        <>
          <path className="robe" d="M3 106 5 78Q8 66 22 62L31 70 40 62Q54 66 57 78L59 106Z" />
          <path className="white" d="M13 66 31 86 49 66 44 61 31 74 18 61Z" />
          <path className="gold" d="M49 104V58" fill="none" strokeWidth="2.4" />
          <circle className="gold" cx="49" cy="55" r="3.6" />
          <ellipse className="skin" cx="31" cy="40" rx="11" ry="12" />
          <path className="white" d="M20 40Q19 60 31 65 43 60 42 40 38 48 31 47 24 48 20 40Z" />
          <path className="line" d="M24 47Q28 43 31 46 34 43 38 47" />
          <path className="gold" d="M15 29 13 10 22 18 31 6 40 18 49 10 47 29Z" />
          <circle className="robe" cx="13" cy="10" r="2.4" />
          <circle className="robe" cx="31" cy="6" r="2.4" />
          <circle className="robe" cx="49" cy="10" r="2.4" />
          <circle className="dot" cx="27" cy="37" r="1.4" />
          <circle className="dot" cx="35" cy="37" r="1.4" />
        </>
      )}
      {rank === 12 && (
        <>
          <path className="hair" d="M17 44Q13 17 31 17 49 17 45 44L49 72H13Z" />
          <path className="robe" d="M3 106 6 80Q10 66 24 62 31 72 38 62 52 66 56 80L59 106Z" />
          <path className="white" d="M20 64Q31 80 42 64L38 62Q31 72 24 62Z" />
          <path className="skin" d="M27 49H35V62L31 67 27 62Z" />
          <ellipse className="skin" cx="31" cy="39" rx="9.5" ry="11.5" />
          <path className="lips" d="M28 46Q31 49 34 46" />
          <path className="gold" d="M20 24 19 10 25 17 31 8 37 17 43 10 42 24Z" />
          <circle className="white" cx="19" cy="10" r="2.2" />
          <circle className="white" cx="31" cy="8" r="2.2" />
          <circle className="white" cx="43" cy="10" r="2.2" />
          <circle className="dot" cx="27.5" cy="38" r="1.3" />
          <circle className="dot" cx="34.5" cy="38" r="1.3" />
          <path className="line" d="M11 104V78" />
          <circle className="robe" cx="11" cy="75" r="4.4" />
          <circle className="gold" cx="11" cy="75" r="1.6" />
        </>
      )}
      {rank === 11 && (
        <>
          <path className="robe" d="M4 106 7 78Q12 68 31 66V106Z" />
          <path className="gold" d="M31 66Q50 68 55 78L58 106H31Z" />
          <path className="white" d="M9 63 14.5 54 20 63 25.5 54 31 63 36.5 54 42 63 47.5 54 53 63 47.5 72 42 65 36.5 72 31 65 25.5 72 20 65 14.5 72Z" />
          <path className="robe" d="M21 31Q7 27 4 9 17 12 27 23Z" />
          <path className="gold" d="M41 31Q55 27 58 9 45 12 35 23Z" />
          <path className="white" d="M23 27Q27 12 31 5 35 12 39 27Z" />
          <ellipse className="skin" cx="31" cy="41" rx="10" ry="11" />
          <path className="gold" d="M19 33Q31 25 43 33L42 29Q31 21 20 29Z" />
          <path className="smile" d="M24 44Q31 54 38 44Z" />
          <circle className="gold" cx="4" cy="9" r="3.2" />
          <circle className="gold" cx="58" cy="9" r="3.2" />
          <circle className="gold" cx="31" cy="5" r="3.2" />
          <circle className="dot" cx="27" cy="38" r="1.4" />
          <circle className="dot" cx="35" cy="38" r="1.4" />
        </>
      )}
      <text className="court-suit" x="31" y="101" textAnchor="middle">{suit}</text>
    </svg>
  );
}

export function CardView({ card, hidden, index = 0 }: { card: Card; hidden?: boolean; index?: number }) {
  const style = { animationDelay: `${index * 90}ms` };
  if (hidden)
    return (
      <div className="card card-back" role="img" aria-label="Piilotettu kortti" style={style}>
        <span className="back-inner" aria-hidden="true" />
      </div>
    );
  const suit = SUIT_SYMBOLS[card.s];
  const rank = rankShort(card);
  const corner = (side: string) => (
    <span className={`card-corner ${side}`} aria-hidden="true">
      {rank}
      <small>{suit}</small>
    </span>
  );
  return (
    <div className={`card ${isBlack(card) ? 'black' : 'red'} ${card.r === 1 ? 'ace' : ''}`} role="img" aria-label={cardLabel(card)} style={style}>
      {corner('tl')}
      {corner('br')}
      {card.r > 10 ? (
        <span className="card-court" aria-hidden="true">
          <CourtFigure rank={card.r} suit={suit} />
        </span>
      ) : (
        <span className="card-pips" aria-hidden="true">
          {PIPS[card.r].map(([x, y, flip], i) => (
            <span key={i} className={flip ? 'pip flip' : 'pip'} style={{ left: `${x}%`, top: `${y}%` }}>
              {suit}
            </span>
          ))}
        </span>
      )}
    </div>
  );
}

/** Modal dialog that keeps keyboard focus inside itself. */
export function Modal({ title, children, className = '' }: { title: string; children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const focusables = () =>
      Array.from(ref.current?.querySelectorAll<HTMLElement>('button:not(:disabled), input, textarea, [href]') ?? []);
    (ref.current?.querySelector<HTMLElement>('[data-autofocus]') ?? focusables()[0])?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Tab') return;
      const items = focusables();
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      previous?.focus?.();
    };
  }, []);

  return (
    <div className="overlay">
      <div ref={ref} className={`modal ${className}`} role="dialog" aria-modal="true" aria-label={title}>
        <h2>{title}</h2>
        {children}
      </div>
    </div>
  );
}
