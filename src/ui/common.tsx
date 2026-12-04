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
const GOWN = [[31, 50], [35, 46.5], [39, 50], [35, 53.5], [28, 55], [42, 55], [31, 43.5], [39, 43.5]];
const HOOD_TRIM = [[18.5, 24], [16.8, 32], [11.5, 42.5], [7, 52]];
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
        <path className="blue" d="M23 13Q15 24 15 34 6 42 3 57.5H67Q64 42 55 34 55 24 47 13Z" />
        <path className="yellow" d="M23 13Q15 24 15 34 6 42 3 57.5H7.5Q10 44 18.5 36 18 25 26 15Z" />
        <path className="yellow" d="M47 13Q55 24 55 34 64 42 67 57.5H62.5Q60 44 51.5 36 52 25 44 15Z" />
        {HOOD_TRIM.flatMap(([x, y], i) => [<circle key={`a${i}`} className="red thin" cx={x} cy={y} r="0.9" />, <circle key={`b${i}`} className="red thin" cx={70 - x} cy={y} r="0.9" />])}
        <path className="line thin" d="M15 43 12.5 57.5M19.5 41 18 57.5M55 43 57.5 57.5M50.5 41 52 57.5" />
        <path className="red" d="M24 57.5 26.5 39Q35 47 43.5 39L46 57.5Z" />
        {diamonds(GOWN, 'white thin')}
        <path className="yellow" d="M24 57.5 26.5 39 29 41 27.5 57.5ZM46 57.5 43.5 39 41 41 42.5 57.5Z" />
        <path className="white" d="M31.5 32H38.5V38L35 41.5 31.5 38Z" />
        <path className="white" d="M24 36.5Q35 49 46 36.5L47 40Q35 53 23 40Z" />
        <path className="dot" d="M26.5 40.2l1.4 2.6 1.2-2.2ZM30.5 43.4l1.4 2.4 1.2-1.8ZM35 45l1.2 2.2 1.2-2.2ZM39.5 43.4l-1.4 2.4-1.2-1.8ZM43.5 40.2l-1.4 2.6-1.2-2.2Z" />
        <path className="line" d="M60 57.5V40" />
        <path className="yellow thin" d="M60 46Q65 43 66.5 47 62.5 49.5 60 46Z" />
        <circle className="red" cx="60" cy="35.5" r="4.6" />
        <path className="line thin" d="M57.2 34.5Q60 31.5 62.8 34.5 62 38 60 38 58 38 57.2 34.5ZM60 34.2V36.5" />
        <path className="yellow thin" d="M56.2 39 60 41.5 63.8 39 62 42.5H58Z" />
        <path className="white" d="M55.5 48H63Q65.5 48 65.5 50.5V53Q65.5 55.5 63 55.5H55.5Z" />
        <path className="line thin" d="M58 50H65.5M58 52H65.5M58 54H65" />
        <path className="yellow" d="M51.5 48.5 55.5 48V55.5L51 56.5Z" />
        {curls([[26.3, 19.5], [25.6, 24.6], [26.6, 29.6], [43.7, 19.5], [44.4, 24.6], [43.4, 29.6]], 2.5)}
        <ellipse className="white" cx="35" cy="23" rx="8.2" ry="10.3" />
        <path className="line thin" d="M26.8 20Q30 12.5 35 14.5 40 12.5 43.2 20M35 20.5V26H33.8M29.6 19.6Q31.6 18.2 33.6 19.6M36.4 19.6Q38.4 18.2 40.4 19.6M30 22.2Q31.6 21 33.2 22.2M36.8 22.2Q38.4 21 40 22.2" />
        <circle className="dot" cx="31.6" cy="22.5" r="0.9" />
        <circle className="dot" cx="38.4" cy="22.5" r="0.9" />
        <path className="red thin" d="M32.3 28.3Q33.8 27.3 35 28 36.2 27.3 37.7 28.3 35 31 32.3 28.3Z" />
        <path className="red" d="M25.5 12V6H44.5V12Z" />
        <path className="yellow" d="M25 12.5 23.5 2.5 29 7.5 35 1.2 41 7.5 46.5 2.5 45 12.5Z" />
        <path className="yellow" d="M24 11.5H46V15H24Z" />
        <circle className="blue thin" cx="28.5" cy="13.2" r="1" />
        <circle className="red thin" cx="35" cy="13.2" r="1" />
        <circle className="blue thin" cx="41.5" cy="13.2" r="1" />
        <circle className="white" cx="23.8" cy="2.8" r="1.6" />
        <circle className="white" cx="35" cy="2.2" r="1.6" />
        <circle className="white" cx="46.2" cy="2.8" r="1.6" />
      </>
    );
  return (
    <>
      <path className="red" d="M3 57.5 6 47Q12 39 35 37V57.5Z" />
      <path className="blue" d="M35 37Q58 39 64 47L67 57.5H35Z" />
      {diamonds(HARLEQUIN, 'yellow thin')}
      {diamonds(HARLEQUIN, 'yellow thin', true)}
      <path className="line thin" d="M35 44V57.5" />
      <circle className="yellow" cx="35" cy="48" r="1.5" />
      <circle className="yellow" cx="35" cy="54" r="1.5" />
      <path className="line" d="M61 57.5V28" />
      <path className="red thin" d="M61 27 55.5 31.5 58.5 26.5ZM61 27 66.5 31.5 63.5 26.5Z" />
      <circle className="white" cx="61" cy="24.5" r="3.2" />
      <path className="line thin" d="M59.6 25.2Q61 26.8 62.4 25.2" />
      <path className="blue thin" d="M57.8 23.5Q58 19 61 18 64 19 64.2 23.5 61 21.5 57.8 23.5Z" />
      <circle className="yellow thin" cx="61" cy="17.6" r="1.1" />
      <path className="yellow" d="M52.5 47.5 56.5 47V54.5L52 55.5Z" />
      <path className="white" d="M56.5 47H63.5Q66 47 66 49.5V52Q66 54.5 63.5 54.5H56.5Z" />
      <path className="line thin" d="M59 49H66M59 51H66M59 53H65.5" />
      <path className="yellow" d="M10 38 15.5 30.5 21 38 25.7 30.5 30.3 38 35 30.5 39.7 38 44.3 30.5 49 38 54.5 30.5 60 38 54.5 45.5 49 39.5 44.3 45.5 39.7 39.5 35 45.5 30.3 39.5 25.7 45.5 21 39.5 15.5 45.5Z" />
      <path className="line thin" d="M15.5 30.5V45.5M25.7 30.5V45.5M35 30.5V45.5M44.3 30.5V45.5M54.5 30.5V45.5" />
      {[15.5, 25.7, 35, 44.3, 54.5].map((x) => (
        <circle key={x} className="red thin" cx={x} cy="45.8" r="1.3" />
      ))}
      <path className="red" d="M26 15Q11 14 5.5 3 18 3.5 30.5 9Z" />
      <path className="blue" d="M44 15Q59 14 64.5 3 52 3.5 39.5 9Z" />
      <path className="yellow thin" d="M10 5.5 14 12 17 12.8 13.5 5ZM19 6 22.5 13.6 25 14 22 7ZM60 5.5 56 12 53 12.8 56.5 5ZM51 6 47.5 13.6 45 14 48 7Z" />
      <path className="yellow" d="M27.5 12.5Q32 7 35 2 38 7 42.5 12.5Z" />
      <path className="line thin" d="M31 10.5 35 6.5 39 10.5" />
      <ellipse className="white" cx="35" cy="22.5" rx="9.3" ry="10.4" />
      <path className="yellow" d="M24.5 17.5Q35 9.5 45.5 17.5L44.8 13Q35 6.5 25.2 13Z" />
      <circle className="red thin" cx="35" cy="11" r="1" />
      <circle className="blush" cx="28.6" cy="25.8" r="2.1" />
      <circle className="blush" cx="41.4" cy="25.8" r="2.1" />
      <path className="blue thin" d="M31.5 17.4 32.8 20 31.5 21.2 30.2 20ZM38.5 17.4 39.8 20 38.5 21.2 37.2 20Z" />
      <path className="line thin" d="M29.6 21.8Q31.5 19.6 33.4 21.8M36.6 21.8Q38.5 19.6 40.4 21.8M35 22.5V25.2" />
      <path className="red thin" d="M27.5 26Q35 37 42.5 26 35 29 27.5 26Z" />
      <path className="white thin" d="M30 27.6Q35 29.4 40 27.6 35 32.5 30 27.6Z" />
      <circle className="yellow" cx="6.2" cy="3.8" r="2.6" />
      <circle className="yellow" cx="63.8" cy="3.8" r="2.6" />
      <circle className="yellow" cx="35" cy="3" r="2.3" />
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
