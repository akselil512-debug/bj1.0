// The casino's game catalogue: what the home page lists and what the history shows.

import { EngineKind, engineOf } from '../game/engines';

export type Category = 'slots' | 'table' | 'instant' | 'bonus';
export const CATEGORIES: [Category | 'all', string][] = [
  ['all', 'Kaikki'],
  ['slots', 'Slotit'],
  ['table', 'Pöytäpelit'],
  ['instant', 'Pikapelit'],
  ['bonus', 'Bonukset'],
];

export interface GameInfo {
  id: string;
  name: string;
  note: string;
  category: Category;
  icon: string;
  hue: number;
  tag?: 'hot' | 'new';
  soon?: boolean;
}

export interface SlotTheme {
  id: string;
  name: string;
  hue: number;
  /** Eight symbols from most to least valuable; the first one is the wild. */
  symbols: string[];
}

export const SLOT_THEMES: SlotTheme[] = [
  { id: 'kultakuume', name: 'Kultakuume', hue: 85, symbols: ['🌟', '💰', '👑', '💎', '🪙', '⛏️', '🧨', '🐴'] },
  { id: 'faarao', name: 'Faaraon aarre', hue: 70, symbols: ['🌟', '👁️', '🐫', '🏺', '🐍', '🪲', '🌴', '☀️'] },
  { id: 'viikingit', name: 'Viikinkien saalis', hue: 240, symbols: ['🌟', '🛡️', '⚔️', '🪓', '🍺', '🐺', '⛵', '❄️'] },
  { id: 'viidakko', name: 'Viidakon kuningas', hue: 150, symbols: ['🌟', '🦁', '🐯', '🐘', '🦜', '🐒', '🌺', '🍌'] },
  { id: 'avaruus', name: 'Tähtien takana', hue: 275, symbols: ['🌟', '🚀', '🪐', '👽', '🛸', '🌙', '☄️', '🛰️'] },
  { id: 'hedelmat', name: 'Hedelmäkori', hue: 25, symbols: ['🌟', '7️⃣', '🔔', '🍉', '🍇', '🍋', '🍊', '🍒'] },
  { id: 'merirosvot', name: 'Merirosvojen lahti', hue: 215, symbols: ['🌟', '🏴‍☠️', '🦜', '⚓', '🗺️', '🍾', '🦀', '🐚'] },
  { id: 'lohikaarme', name: 'Lohikäärmeen luola', hue: 20, symbols: ['🌟', '🐉', '🔥', '🏯', '🏮', '🧧', '🎋', '🥢'] },
  { id: 'karkki', name: 'Karkkimaa', hue: 350, symbols: ['🌟', '🍭', '🍬', '🧁', '🍩', '🍫', '🍪', '🍓'] },
  { id: 'noita', name: 'Noidan yö', hue: 305, symbols: ['🌟', '🧙', '🦇', '🕷️', '🎃', '🕯️', '🐈‍⬛', '🍄'] },
  { id: 'safari', name: 'Savannin ilta', hue: 55, symbols: ['🌟', '🦒', '🦓', '🦏', '🐆', '🦛', '🌅', '🌵'] },
  { id: 'pohjola', name: 'Jäinen pohjola', hue: 225, symbols: ['🌟', '🐻‍❄️', '🦌', '🐧', '🦭', '⛄', '🏔️', '❄️'] },
  { id: 'atlantis', name: 'Atlantis', hue: 200, symbols: ['🌟', '🔱', '🧜', '🐬', '🐙', '🦈', '🐠', '🐚'] },
  { id: 'rock', name: 'Rock-ilta', hue: 330, symbols: ['🌟', '🎸', '🥁', '🎤', '🎹', '🎺', '🎧', '🎵'] },
  { id: 'ritarit', name: 'Ritarien turnajaiset', hue: 260, symbols: ['🌟', '👑', '🏰', '🛡️', '🗡️', '🐎', '📜', '🏹'] },
  { id: 'neon', name: 'Neonyö', hue: 320, symbols: ['🌟', '🎰', '🍸', '🎲', '🃏', '💋', '🌃', '💵'] },
  { id: 'puutarha', name: 'Onnen puutarha', hue: 140, symbols: ['🌟', '🍀', '🐞', '🌈', '🦋', '🌻', '🌷', '🐝'] },
  { id: 'dino', name: 'Dinojen laakso', hue: 120, symbols: ['🌟', '🦖', '🦕', '🌋', '🥚', '🦴', '🌿', '🪨'] },
  { id: 'samurai', name: 'Samurain tie', hue: 10, symbols: ['🌟', '🗾', '⛩️', '🍣', '🌸', '🍵', '🎎', '🏮'] },
  { id: 'sirkus', name: 'Suuri sirkus', hue: 40, symbols: ['🌟', '🎪', '🤹', '🎠', '🎡', '🍿', '🎈', '🎟️'] },
];

/** The slot whose bonus game is Hold & Win. Every other slot has its own bonus, see game/slotbonus.ts. */
export const BONUS_SLOT = 'kultakuume';

/** What the game card says about each game type. */
const ENGINE_NOTES: Record<EngineKind, string> = {
  lines: 'Slotti, 9 linjaa ja bonuspeli',
  cluster: 'Ryhmävoitot 7×7, kuvat putoavat',
  scatter: 'Maksaa missä vain, kasvava kerroin',
  ways: '243 voittotapaa ja bonuspeli',
  classic: '3 kelaa, 5 linjaa ja kerroinkela',
};

const HOT_SLOTS = ['kultakuume', 'hedelmat', 'neon'];
const NEW_SLOTS = ['samurai', 'dino', 'sirkus'];

export const GAMES: GameInfo[] = [
  { id: 'blackjack', name: 'Blackjack', note: '1–5 kättä, opastus', category: 'table', icon: '🂡', hue: 155, tag: 'hot' },
  { id: 'roulette', name: 'Ruletti', note: 'Eurooppalainen, 0–36', category: 'table', icon: '🎡', hue: 20, tag: 'hot' },
  { id: 'crash', name: 'Crash', note: 'Nosta ennen romahdusta', category: 'instant', icon: '🚀', hue: 300, tag: 'new' },
  { id: 'plinko', name: 'Plinko', note: 'Kuula ja kertoimet', category: 'instant', icon: '🔻', hue: 285, tag: 'new' },
  { id: 'mines', name: 'Miinat', note: 'Vältä miinat, nosta voitto', category: 'instant', icon: '💣', hue: 265, tag: 'new' },
  { id: 'dice', name: 'Noppa', note: 'Valitse oma voittoraja', category: 'instant', icon: '🎲', hue: 245, tag: 'hot' },
  { id: 'wheel', name: 'Päivän pyörä', note: 'Ilmainen päiväbonus', category: 'bonus', icon: '🎁', hue: 85 },
  ...SLOT_THEMES.map(
    (t): GameInfo => ({
      id: `slots:${t.id}`,
      name: t.name,
      note: t.id === BONUS_SLOT ? 'Slotti, 9 linjaa ja Hold & Win -bonus' : ENGINE_NOTES[engineOf(t.id)],
      category: 'slots',
      icon: t.symbols[1],
      hue: t.hue,
      tag: HOT_SLOTS.includes(t.id) ? 'hot' : NEW_SLOTS.includes(t.id) ? 'new' : undefined,
    }),
  ),
  { id: 'baccarat', name: 'Baccarat', note: 'Tulossa', category: 'table', icon: '🎴', hue: 0, soon: true },
  { id: 'holdem', name: "Texas Hold'em", note: 'Tulossa', category: 'table', icon: '♠️', hue: 0, soon: true },
  { id: 'videopoker', name: 'Videopokeri', note: 'Tulossa', category: 'table', icon: '🃏', hue: 0, soon: true },
  { id: 'roulette-us', name: 'Amerikkalainen ruletti', note: 'Tulossa', category: 'table', icon: '🎯', hue: 0, soon: true },
  { id: 'fortune', name: 'Onnenpyörä', note: 'Tulossa', category: 'bonus', icon: '🎪', hue: 0, soon: true },
];

const EXTRA_NAMES: Record<string, string> = {
  'bonus-daily': 'Päivän pyörä',
  'bonus-refill': 'Saldon täyttö',
  'bonus-event': 'Tapahtumabonus',
  'bonus-game': 'Bonuspeli',
};

/** Display name for a history row. */
export const gameName = (id: string) => EXTRA_NAMES[id] ?? GAMES.find((g) => g.id === id)?.name ?? id;
