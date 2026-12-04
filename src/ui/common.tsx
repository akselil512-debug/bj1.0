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

/** Small diamonds used as the woven pattern on the robes. */
function diamonds(points: number[][], cls: string, mirror = false) {
  return points.map(([px, y], i) => {
    const x = mirror ? 70 - px : px;
    return <path key={`${cls}${mirror}${i}`} className={cls} d={`M${x} ${y - 1.7}l1.2 1.7-1.2 1.7-1.2-1.7z`} />;
  });
}
const SIDE_PATTERN = [[9, 47], [15, 44], [8, 54], [14, 52], [20, 49], [20, 56], [26, 55]];
const DRESS_PATTERN = [[8, 51], [14, 47], [14, 55], [20, 44], [20, 52], [26, 48], [26, 56], [32, 53]];
const HARLEQUIN = [[9, 51], [15, 47], [15, 55], [21, 51], [27, 47], [27, 55], [32, 51]];
const ERMINE = [[19, 39.5], [23.5, 43.5], [28, 47.5], [32, 51.5]];

/** Upper half of a picture card figure, drawn in a 70 x 57.5 box. Original artwork, see ASSETS-LICENSES.md. */
function CourtHalf({ rank }: { rank: number }) {
  if (rank === 13)
    return (
      <>
        <path className="robe" d="M2 57.5 4 47Q10 39 24 36L35 45 46 36Q60 39 66 47L68 57.5Z" />
        {diamonds(SIDE_PATTERN, 'gold thin')}
        {diamonds(SIDE_PATTERN, 'gold thin', true)}
        <path className="white" d="M13 39 35 59 57 39 51 34.5 35 49 19 34.5Z" />
        {ERMINE.flatMap(([x, y], i) => [<circle key={`l${i}`} className="dot" cx={x} cy={y} r="0.9" />, <circle key={`r${i}`} className="dot" cx={70 - x} cy={y} r="0.9" />])}
        <path className="steel" d="M60.5 57.5V14L62 10 63.5 14V57.5Z" />
        <path className="gold" d="M56.5 43H67.5V45.5H56.5ZM60.5 45.5H63.5V57.5H60.5Z" />
        <circle className="white" cx="24.5" cy="22" r="2.6" />
        <circle className="white" cx="24" cy="26.5" r="2.6" />
        <circle className="white" cx="45.5" cy="22" r="2.6" />
        <circle className="white" cx="46" cy="26.5" r="2.6" />
        <ellipse className="skin" cx="35" cy="25" rx="9.5" ry="10.5" />
        <path className="white" d="M25.5 27Q24 43 35 47 46 43 44.5 27 41 33 35 32 29 33 25.5 27Z" />
        <path className="line thin" d="M30 37Q31.5 40 30.5 43M35 37V45M40 37Q38.5 40 39.5 43M35 24V28M29.5 21 33.5 20.5M40.5 21 36.5 20.5" />
        <path className="white" d="M28.5 31.5Q32 27.5 35 30.5 38 27.5 41.5 31.5 38 31.5 35 32.5 32 31.5 28.5 31.5Z" />
        <circle className="dot" cx="31.5" cy="23.5" r="1.1" />
        <circle className="dot" cx="38.5" cy="23.5" r="1.1" />
        <path className="gold" d="M23 16 20.5 3 28 9.5 35 1.2 42 9.5 49.5 3 47 16Z" />
        <path className="gold" d="M22.5 15H47.5V19H22.5Z" />
        <circle className="robe thin" cx="28" cy="17" r="1.2" />
        <circle className="robe thin" cx="35" cy="17" r="1.2" />
        <circle className="robe thin" cx="42" cy="17" r="1.2" />
        <circle className="gold" cx="20.5" cy="3.4" r="1.8" />
        <circle className="gold" cx="35" cy="2.4" r="1.8" />
        <circle className="gold" cx="49.5" cy="3.4" r="1.8" />
      </>
    );
  if (rank === 12)
    return (
      <>
        <path className="hair" d="M21 26Q18 6 35 6 52 6 49 26L52 48H18Z" />
        <path className="line thin" d="M22 30Q20 40 21 48M48 30Q50 40 49 48M25 12Q22 20 23 28M45 12Q48 20 47 28" />
        <path className="robe" d="M2 57.5 5 48Q11 40 26 37 35 46 44 37 59 40 65 48L68 57.5Z" />
        {diamonds(DRESS_PATTERN, 'gold thin')}
        {diamonds(DRESS_PATTERN, 'gold thin', true)}
        <path className="skin" d="M31.5 32H38.5V39L35 43 31.5 39Z" />
        <path className="white" d="M23 39Q35 55 47 39L44 36.5Q35 49 26 36.5Z" />
        <circle className="gold" cx="35" cy="46" r="1.9" />
        <circle className="robe thin" cx="35" cy="46" r="0.8" />
        <ellipse className="skin" cx="35" cy="23" rx="8.5" ry="10.5" />
        <circle className="blush" cx="29.5" cy="26" r="2" />
        <circle className="blush" cx="40.5" cy="26" r="2" />
        <path className="line thin" d="M29.5 19.5Q31.5 18 33.5 19.5M36.5 19.5Q38.5 18 40.5 19.5M35 23V26" />
        <circle className="dot" cx="31.5" cy="22" r="1.1" />
        <circle className="dot" cx="38.5" cy="22" r="1.1" />
        <path className="red thin" d="M32.5 28Q35 31 37.5 28 35 29 32.5 28Z" />
        <path className="gold" d="M25 12 23 1.5 29 7 35 0.8 41 7 47 1.5 45 12Z" />
        <circle className="robe thin" cx="30" cy="10" r="1" />
        <circle className="robe thin" cx="35" cy="10" r="1" />
        <circle className="robe thin" cx="40" cy="10" r="1" />
        <circle className="white" cx="23.5" cy="2.4" r="1.7" />
        <circle className="white" cx="35" cy="2" r="1.7" />
        <circle className="white" cx="46.5" cy="2.4" r="1.7" />
        <path className="line" d="M10 57.5V44" />
        {[[0, -3], [2.9, -0.9], [1.8, 2.4], [-1.8, 2.4], [-2.9, -0.9]].map(([dx, dy], i) => (
          <circle key={i} className="red thin" cx={10 + dx} cy={41 + dy} r="2.2" />
        ))}
        <circle className="gold" cx="10" cy="41" r="1.6" />
      </>
    );
  return (
    <>
      <path className="robe" d="M3 57.5 6 46Q12 38 35 36V57.5Z" />
      <path className="gold" d="M35 36Q58 38 64 46L67 57.5H35Z" />
      {diamonds(HARLEQUIN, 'gold thin')}
      {diamonds(HARLEQUIN, 'robe thin', true)}
      <path className="line" d="M62 57.5V30" />
      <path className="line thin" d="M62 30 58 34M62 30 66 34" />
      <circle className="gold" cx="62" cy="27.5" r="3" />
      <path className="white" d="M11 37 16 30 21 37 25.7 30 30.3 37 35 30 39.7 37 44.3 30 49 37 54 30 59 37 54 44 49 38.5 44.3 44 39.7 38.5 35 44 30.3 38.5 25.7 44 21 38.5 16 44Z" />
      <path className="robe" d="M25 15Q10 13 5 2 18 3 30 9Z" />
      <path className="gold" d="M45 15Q60 13 65 2 52 3 40 9Z" />
      <path className="line thin" d="M11 5.5 16 11.5M17 4.5 22 12.5M59 5.5 54 11.5M53 4.5 48 12.5" />
      <path className="white" d="M27 12Q32 7 35 2 38 7 43 12Z" />
      <ellipse className="skin" cx="35" cy="22" rx="9.5" ry="10.5" />
      <path className="gold" d="M24 17Q35 9 46 17L45 12.5Q35 6 25 12.5Z" />
      <circle className="blush" cx="28.5" cy="25" r="2.2" />
      <circle className="blush" cx="41.5" cy="25" r="2.2" />
      <path className="line thin" d="M29.5 20.5Q31.5 18 33.5 20.5M36.5 20.5Q38.5 18 40.5 20.5" />
      <path className="smile" d="M29 25Q35 33 41 25Z" />
      <circle className="gold" cx="5.8" cy="3.6" r="2.6" />
      <circle className="gold" cx="64.2" cy="3.6" r="2.6" />
      <circle className="gold" cx="35" cy="3" r="2.4" />
    </>
  );
}

/** Picture card artwork: the same figure twice, mirrored around the middle like a real playing card. */
function CourtFigure({ rank }: { rank: number }) {
  return (
    <svg className="court-figure" viewBox="0 0 70 115" preserveAspectRatio="none">
      <svg width="70" height="57.5" viewBox="0 0 70 57.5">
        <CourtHalf rank={rank} />
      </svg>
      <g transform="rotate(180 35 57.5)">
        <svg width="70" height="57.5" viewBox="0 0 70 57.5">
          <CourtHalf rank={rank} />
        </svg>
      </g>
      <path className="gold" d="M0 56.3H70V58.7H0Z" />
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
          <CourtFigure rank={card.r} />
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
