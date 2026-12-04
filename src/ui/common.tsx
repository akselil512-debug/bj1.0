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
  return null;
}

/** Whole-body dancing jester for the jack, drawn in the full 70 x 115 panel. Original artwork, see ASSETS-LICENSES.md. */
function DancingJester() {
  return (
    <>
      {diamonds([[57, 52], [12, 74], [61, 64], [18, 90], [50, 100], [9, 46]], 'yellow thin')}
      <path className="white" d="M61.5 5.5 68.5 8.5 64.5 18 58 15Z" />
      <path className="white" d="M57 6 64 7.5 62.5 17.5 55.5 16Z" />
      <path className="red thin" d="M59.8 9 61.3 11.8 59.6 14.4 58.2 11.6Z" />
      <path className="red" d="M44 36.5 47.5 41 58 37.5 62.5 25 58 23.5 54.5 32.5Z" />
      <path className="goldline" d="M49 38.6 56.6 35.6 60.4 25" />
      <path className="yellow" d="M58 23.5 62.5 25 63.5 21.5 59 20Z" />
      <path className="white" d="M59 20 63.5 21.5Q65 17.5 62 16 59 16.5 59 20Z" />
      <path className="black" d="M27 37 31 41 21 50 14 57 11 53 17 45Z" />
      <path className="goldline" d="M27.6 40.2 18.6 47.6 13 54.6" />
      <path className="yellow" d="M14 57 11 53 8.5 55.5 11.5 59.5Z" />
      <path className="white" d="M11.5 59.5 8.5 55.5Q5 57 6 61 9 63 11.5 59.5Z" />
      <path className="line thin" d="M7 58.4 9.6 60.6M6.6 60.2 8.6 61.8" />
      <path className="black" d="M36.5 63.5 45.5 64.5 54 69.5 51 76 39 70.5Z" />
      <path className="black" d="M48 71 54 73.5 46.5 90 41 87.5Z" />
      <path className="goldline" d="M40.5 67.4 50.6 72.4M50.4 74.4 44.2 88" />
      <path className="red" d="M41 87.5 46.5 90 44.5 94.5 34.5 92.5Q29.5 90.5 30.5 86 33 89.5 37 89Z" />
      <circle className="yellow" cx="30.3" cy="85.4" r="1.8" />
      <path className="red" d="M26.5 63 36 63.5 32.5 81 29.5 99 23.5 98 25.5 80Z" />
      <path className="goldline" d="M31 66 28.6 81 26.6 97.4" />
      {diamonds([[29, 72], [28, 88]], 'yellow thin')}
      <path className="black" d="M23.5 98 29.5 99 29 103.5 18 104.5Q12 104.5 11 99.5 14.5 102 18.5 100.5Z" />
      <circle className="yellow" cx="10.8" cy="99" r="1.8" />
      <path className="black" d="M27 37 37.5 34.5 36 62 26.5 60.5Q25 48 27 37Z" />
      <path className="red" d="M37.5 34.5 46 37Q47 50 45 62H36Z" />
      {diamonds([[31.5, 44], [31.2, 51], [31, 57.4], [41.5, 44], [41.2, 51], [40.8, 57.4]], 'yellow thin')}
      <path className="goldline" d="M37.2 41 36.4 60" />
      <path className="yellow" d="M26 59.5 45.5 61V64.8L26 63.2Z" />
      <path className="red thin" d="M36 60.6 37.4 62.4 36 64.2 34.6 62.4Z" />
      <path className="white" d="M26 33 30 36.5 31 31.5 35 37.5 37 32 40 37.5 43 31.5 45 36.5 49 33.5 46 39.5 41.5 38 37.5 41.5 33.5 38 28.5 39.5Z" />
      <circle className="yellow thin" cx="28.5" cy="39.8" r="1" />
      <circle className="yellow thin" cx="37.5" cy="41.8" r="1" />
      <circle className="yellow thin" cx="46" cy="39.8" r="1" />
      <g transform="translate(8 2.4) scale(0.84) rotate(-7 35 22)">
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
      </g>
    </>
  );
}

/** Picture card artwork: a whole-body jester on the jack; queen and king twice, mirrored around the middle like a real playing card. */
function CourtFigure({ rank }: { rank: number }) {
  if (rank === 11)
    return (
      <svg className="court-figure" viewBox="0 0 70 115" preserveAspectRatio="none">
        <DancingJester />
      </svg>
    );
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
        <svg className="back-art" viewBox="0 0 60 84" preserveAspectRatio="none" aria-hidden="true">
          <svg x="5.5" y="5.5" width="49" height="73" viewBox="5.5 5.5 49 73">
            <path className="lattice" d="M-84 0L0 84M-84 84L0 0M-78 0L6 84M-78 84L6 0M-72 0L12 84M-72 84L12 0M-66 0L18 84M-66 84L18 0M-60 0L24 84M-60 84L24 0M-54 0L30 84M-54 84L30 0M-48 0L36 84M-48 84L36 0M-42 0L42 84M-42 84L42 0M-36 0L48 84M-36 84L48 0M-30 0L54 84M-30 84L54 0M-24 0L60 84M-24 84L60 0M-18 0L66 84M-18 84L66 0M-12 0L72 84M-12 84L72 0M-6 0L78 84M-6 84L78 0M0 0L84 84M0 84L84 0M6 0L90 84M6 84L90 0M12 0L96 84M12 84L96 0M18 0L102 84M18 84L102 0M24 0L108 84M24 84L108 0M30 0L114 84M30 84L114 0M36 0L120 84M36 84L120 0M42 0L126 84M42 84L126 0M48 0L132 84M48 84L132 0M54 0L138 84M54 84L138 0M60 0L144 84M60 84L144 0" />
            <circle className="corner" cx="5.5" cy="5.5" r="7" />
            <circle className="corner" cx="54.5" cy="5.5" r="7" />
            <circle className="corner" cx="5.5" cy="78.5" r="7" />
            <circle className="corner" cx="54.5" cy="78.5" r="7" />
            <circle className="ring" cx="5.5" cy="5.5" r="4" />
            <circle className="ring" cx="54.5" cy="5.5" r="4" />
            <circle className="ring" cx="5.5" cy="78.5" r="4" />
            <circle className="ring" cx="54.5" cy="78.5" r="4" />
          </svg>
          <rect className="ring" x="3" y="3" width="54" height="78" rx="3" />
          <rect className="ring" x="5.5" y="5.5" width="49" height="73" rx="1.5" />
          <ellipse className="corner" cx="30" cy="42" rx="13.5" ry="18" />
          <ellipse className="ring" cx="30" cy="42" rx="11" ry="15.5" />
          <path className="gold" d="M30 29 33.6 42 30 55 26.4 42ZM20.5 42 30 39 39.5 42 30 45Z" />
          <circle className="gem" cx="30" cy="42" r="2.3" />
          <path className="gold" d="M30 11.5 32 15 30 18.5 28 15ZM30 65.5 32 69 30 72.5 28 69ZM12 42 14 39 16 42 14 45ZM44 42 46 39 48 42 46 45Z" />
        </svg>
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
