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
/** Hair curls: a white ring with a smaller ring inside, like the engraved curls on printed cards. */
function curls(points: number[][], r = 3) {
  return points.flatMap(([x, y], i) => [
    <circle key={`o${i}`} className="white" cx={x} cy={y} r={r} />,
    <circle key={`i${i}`} className="line thin" cx={x} cy={y} r={r * 0.45} />,
  ]);
}
const TUNIC = [[35, 51], [31.5, 55.5], [38.5, 55.5], [26, 44], [44, 44], [23.5, 50], [46.5, 50]];
const BAND_DOTS = [[25.5, 39], [30, 43.2], [34.5, 47.4], [39, 51.6], [43.5, 55.8]];
const HARLEQUIN = [[9, 52], [15, 48], [15, 56], [21, 52], [27, 48], [27, 56], [32, 52], [21, 44]];

/**
 * Upper half of a picture card figure, drawn in a 70 x 57.5 box in the traditional
 * printed-card style (black line work, red, blue and yellow). Original artwork, see ASSETS-LICENSES.md.
 */
function CourtHalf({ rank }: { rank: number }) {
  if (rank === 13)
    return (
      <>
        <path className="blue" d="M2 57.5 4 47Q10 39 24 36H46Q60 39 66 47L68 57.5Z" />
        <path className="line thin" d="M8 44 6 57.5M12 41.5 11 57.5M62 44 64 57.5M58 41.5 59 57.5" />
        <path className="red" d="M17 57.5 22 37 35 44 48 37 53 57.5Z" />
        {diamonds(TUNIC, 'yellow thin')}
        <path className="yellow" d="M21.5 37.5 26 35.5 50.5 57.5H43.5Z" />
        <path className="yellow" d="M48.5 37.5 44 35.5 19.5 57.5H26.5Z" />
        {BAND_DOTS.flatMap(([x, y], i) => [<circle key={`a${i}`} className="dot" cx={x} cy={y} r="0.8" />, <circle key={`b${i}`} className="dot" cx={70 - x} cy={y} r="0.8" />])}
        <path className="yellow" d="M23.5 35Q35 43 46.5 35L47 38.5Q35 47 23 38.5Z" />
        <circle className="red thin" cx="29" cy="39.8" r="1" />
        <circle className="red thin" cx="35" cy="42.3" r="1" />
        <circle className="red thin" cx="41" cy="39.8" r="1" />
        <path className="steel" d="M59.5 42V13L62 7.5 64.5 13V42Z" />
        <path className="line thin" d="M62 10V42" />
        <path className="yellow" d="M55 40.5H69V43.5H55Z" />
        <path className="yellow" d="M53 44 57 43.5V52L52.5 53Z" />
        <path className="line thin" d="M54.2 44V52.6M55.6 43.8V52.3" />
        <path className="white" d="M57 43.5H65Q67.5 43.5 67.5 46V49.5Q67.5 52 65 52H57Z" />
        <path className="line thin" d="M59.5 45.6H67.5M59.5 47.7H67.5M59.5 49.8H67.5" />
        <circle className="yellow" cx="62" cy="55" r="2.2" />
        <path className="yellow" d="M6.5 47 12 46V55.5L5.5 56Z" />
        <path className="line thin" d="M8 46.8V55.8M10 46.4V55.6" />
        <path className="white" d="M12 46.5Q20 43.5 31 45.5 33 46 33 47.8 33 49 31 49.3L33 50.5Q33 52.5 30.5 52.5L21 54Q15 55.5 12 55Z" />
        <path className="line thin" d="M22 48.2H32.5M22 50.6H32.8" />
        {curls([[24.8, 18.5], [23.3, 24], [24.3, 29.8], [45.2, 18.5], [46.7, 24], [45.7, 29.8]])}
        <ellipse className="white" cx="35" cy="24" rx="9" ry="10.5" />
        <path className="white" d="M26 26Q24.5 42 35 46.5 45.5 42 44 26 41 32.5 35 31.5 29 32.5 26 26Z" />
        <path className="line thin" d="M29 34.5q1.6 1.6 0 3.4M32 36q1.6 1.8 0 3.8M38 36q-1.6 1.8 0 3.8M41 34.5q-1.6 1.6 0 3.4M35 37.5V44M30.5 40.5q1.4 1.4.4 3M39.5 40.5q-1.4 1.4-.4 3" />
        <path className="white" d="M28.5 31Q32 27 35 30 38 27 41.5 31 38 31.2 35 32.2 32 31.2 28.5 31Z" />
        <path className="line thin" d="M35 21.5V27H33.6M29.3 20.5Q31.5 19 33.6 20.6M36.4 20.6Q38.5 19 40.7 20.5M30 23.2Q31.6 22 33.2 23.2M36.8 23.2Q38.4 22 40 23.2" />
        <circle className="dot" cx="31.6" cy="23.5" r="0.9" />
        <circle className="dot" cx="38.4" cy="23.5" r="0.9" />
        <path className="red" d="M24 15V8H46V15Z" />
        <path className="yellow" d="M23.5 15.5 21.5 3.5 28 9.5 35 1.5 42 9.5 48.5 3.5 46.5 15.5Z" />
        <path className="yellow" d="M22.5 14.5H47.5V18.5H22.5Z" />
        <circle className="red thin" cx="27" cy="16.5" r="1.1" />
        <circle className="blue thin" cx="31" cy="16.5" r="1.1" />
        <circle className="red thin" cx="35" cy="16.5" r="1.1" />
        <circle className="blue thin" cx="39" cy="16.5" r="1.1" />
        <circle className="red thin" cx="43" cy="16.5" r="1.1" />
        <circle className="red" cx="21.8" cy="3.6" r="1.7" />
        <circle className="red" cx="35" cy="2.4" r="1.7" />
        <circle className="red" cx="48.2" cy="3.6" r="1.7" />
      </>
    );
  if (rank === 12)
    return (
      <>
        <path className="black" d="M24 39Q7 31 11 9 22 16 29.5 31Z" />
        <path className="black" d="M46 39Q63 31 59 9 48 16 40.5 31Z" />
        <path className="goldline" d="M13.5 13Q11 28 23 36.5M56.5 13Q59 28 47 36.5M16.5 17 26 33M53.5 17 44 33" />
        <path className="black" d="M3 57.5Q6 42 20 38L35 46 50 38Q64 42 67 57.5Z" />
        <path className="goldline" d="M6.5 57.5Q9 44.5 20.5 41M63.5 57.5Q61 44.5 49.5 41M12 57.5Q14 48 22 44.5M58 57.5Q56 48 48 44.5" />
        <path className="red" d="M24 57.5 27 40Q35 48 43 40L46 57.5Z" />
        <path className="goldline" d="M27.5 44.5 26 57.5M42.5 44.5 44 57.5M31 50q2-2.6 4 0 2 2.6 4 0M31 55q2-2.6 4 0 2 2.6 4 0" />
        {diamonds([[30, 47.2], [40, 47.2], [35, 52.6], [29.5, 53.5], [40.5, 53.5]], 'yellow thin')}
        <path className="black" d="M25.5 24Q24 8.5 35 8.5 46 8.5 44.5 24L48 45Q41.5 41 40.5 31H29.5Q28.5 41 22 45Z" />
        <path className="goldline" d="M26 26Q25.5 36 24 42M44 26Q44.5 36 46 42M27.5 30Q27.5 36 26.5 40M42.5 30Q42.5 36 43.5 40" />
        <path className="white" d="M31.6 30.5H38.4V36.5Q43 38.5 43 40.5 35 48 27 40.5 27 38.5 31.6 36.5Z" />
        <path className="goldline" d="M29 39.6Q35 45.2 41 39.6" />
        <path className="red thin" d="M35 42.4 36.6 45 35 47.6 33.4 45Z" />
        <path className="white" d="M27.2 21Q27 31 35 33.6 43 31 42.8 21 42.5 12.5 35 12.5 27.5 12.5 27.2 21Z" />
        <path className="black" d="M27 21.5Q27.6 11.5 35 11.5 42.4 11.5 43 21.5 40.2 15.6 35 16.8 29.8 15.6 27 21.5Z" />
        <path className="white thin" d="M29.5 22.5Q31.6 20.5 33.8 22.5 31.6 23.6 29.5 22.5ZM36.2 22.5Q38.4 20.5 40.5 22.5 38.4 23.6 36.2 22.5Z" />
        <circle className="dot" cx="31.8" cy="22.3" r="0.95" />
        <circle className="dot" cx="38.2" cy="22.3" r="0.95" />
        <path className="line brow" d="M28.8 20.2 33.8 19.4M41.2 20.2 36.2 19.4M29.5 22.5 28.1 21.5M40.5 22.5 41.9 21.5" />
        <path className="line thin" d="M35 22.8V26.4H34" />
        <path className="red thin" d="M32.2 28.7Q33.8 27.5 35 28.3 36.2 27.5 37.8 28.7 35 31.6 32.2 28.7Z" />
        <circle className="dot" cx="38.9" cy="26.7" r="0.5" />
        <circle className="red thin" cx="26.4" cy="27.6" r="1.1" />
        <circle className="red thin" cx="43.6" cy="27.6" r="1.1" />
        <path className="yellow" d="M27 12.5 25 1.6 30 7.2 32.5 0.9 35 6.2 37.5 0.9 40 7.2 45 1.6 43 12.5Z" />
        <path className="yellow" d="M26.4 11.4H43.6V14.4H26.4Z" />
        <path className="red thin" d="M35 7.4 36.3 9.6 35 11.6 33.7 9.6Z" />
        <circle className="red thin" cx="29.8" cy="12.9" r="0.9" />
        <circle className="red thin" cx="35" cy="12.9" r="0.9" />
        <circle className="red thin" cx="40.2" cy="12.9" r="0.9" />
        <path className="line" d="M60 57.5V39.5" />
        <path className="black thin" d="M60 45Q65.5 42 67 46.5 62.5 49 60 45ZM60 49.5Q55 47 53.6 51 57.6 53 60 49.5Z" />
        <circle className="red" cx="60" cy="34.8" r="4.8" />
        <path className="line thin" d="M57 33.8Q60 30.4 63 33.8 62.2 37.6 60 37.6 57.8 37.6 57 33.8ZM60 33.4V35.8M57.6 36.6Q60 39.4 62.4 36.6" />
        <path className="black thin" d="M56 38.4 60 41 64 38.4 62.2 42H57.8Z" />
        <path className="white" d="M55.5 49H63Q65.5 49 65.5 51.5V54Q65.5 56.5 63 56.5H55.5Z" />
        <path className="line thin" d="M58 51H65.5M58 53H65.5M58 55H65" />
        <path className="yellow" d="M51.5 49.5 55.5 49V56.5L51 57.5Z" />
      </>
    );
  return (
    <>
      <path className="black" d="M3 57.5 6 47Q12 39 35 37V57.5Z" />
      <path className="red" d="M35 37Q58 39 64 47L67 57.5H35Z" />
      {diamonds(HARLEQUIN, 'yellow thin')}
      {diamonds(HARLEQUIN, 'yellow thin', true)}
      <path className="goldline" d="M35 44V57.5" />
      <path className="yellow thin" d="M35 46 36.6 48.6 35 51.2 33.4 48.6ZM35 52 36.6 54.6 35 57.2 33.4 54.6Z" />
      <path className="white" d="M59 28.5 67.6 32 63.6 46 55 42.5Z" />
      <path className="white" d="M54.5 29.5 63 30.5 61.8 45 53.2 44Z" />
      <path className="red thin" d="M58.2 34 60.2 37.2 58 40.6 56 37.2Z" />
      <path className="line thin" d="M55.6 31.2 56.6 31.3M60 43.2 61 43.3" />
      <path className="yellow" d="M51.5 45.5 55.5 45V52.5L51 53.5Z" />
      <path className="white" d="M55.5 45H63Q65.5 45 65.5 47.5V50Q65.5 52.5 63 52.5H55.5Z" />
      <path className="line thin" d="M58 47H65.5M58 49H65.5M58 51H65" />
      <path className="white" d="M10 38 15.5 30.5 21 38 25.7 30.5 30.3 38 35 30.5 39.7 38 44.3 30.5 49 38 54.5 30.5 60 38 54.5 45.5 49 39.5 44.3 45.5 39.7 39.5 35 45.5 30.3 39.5 25.7 45.5 21 39.5 15.5 45.5Z" />
      <path className="black thin" d="M15.5 45.5 13.6 42.9H17.4ZM25.7 45.5 23.8 42.9H27.6ZM35 45.5 33.1 42.9H36.9ZM44.3 45.5 42.4 42.9H46.2ZM54.5 45.5 52.6 42.9H56.4Z" />
      <path className="line thin" d="M15.5 30.5V42.9M25.7 30.5V42.9M35 30.5V42.9M44.3 30.5V42.9M54.5 30.5V42.9" />
      <path className="black" d="M26 15.5Q10 15 4.5 2.5 18 3 31 9Z" />
      <path className="red" d="M44 15.5Q60 15 65.5 2.5 52 3 39 9Z" />
      <path className="goldline" d="M9 4.8Q16 12 25 14.4M61 4.8Q54 12 45 14.4M13 4Q19 9 28 11.5M57 4Q51 9 42 11.5" />
      <path className="yellow" d="M27.5 12.5Q32 7 35 1.8 38 7 42.5 12.5Z" />
      <path className="line thin" d="M31 10.8 35 6.4 39 10.8" />
      <path className="white" d="M25.8 21Q25.5 31.5 35 34.2 44.5 31.5 44.2 21 44 12.5 35 12.5 26 12.5 25.8 21Z" />
      <path className="yellow" d="M24.5 17.5Q35 9.5 45.5 17.5L44.8 13Q35 6.5 25.2 13Z" />
      <path className="red thin" d="M35 9.4 36.2 11.2 35 13 33.8 11.2Z" />
      <path className="black thin" d="M31.3 16.6 33.2 21.6 31.3 27.2 29.4 21.6ZM38.7 16.6 40.6 21.6 38.7 27.2 36.8 21.6Z" />
      <path className="white thin" d="M29.9 21.7Q31.3 20.3 32.7 21.7 31.3 22.8 29.9 21.7ZM37.3 21.7Q38.7 20.3 40.1 21.7 38.7 22.8 37.3 21.7Z" />
      <circle className="dot" cx="31.5" cy="21.6" r="0.75" />
      <circle className="dot" cx="38.9" cy="21.6" r="0.75" />
      <path className="line brow" d="M28.4 16.4 33.6 17.4M36.4 16.6Q39.2 13.6 42 15.6" />
      <path className="line thin" d="M35 22V25.6H34.1" />
      <path className="red thin" d="M29.4 27.4Q34 30.2 39 28.4 41.6 27.2 42.4 24.8 41.4 31.6 34.6 31.8 31.2 31.6 29.4 27.4Z" />
      <path className="line thin" d="M42.4 24.8q.9-.7 1.3.3M30.6 28.4Q34.5 30.4 40.4 28.6" />
      <circle className="yellow" cx="5.2" cy="3.4" r="2.6" />
      <circle className="yellow" cx="64.8" cy="3.4" r="2.6" />
      <circle className="yellow" cx="35" cy="2.8" r="2.3" />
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
      <path className="line thin" d="M0 57.5H70" />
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
