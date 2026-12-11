import { ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { changeCurrency, levelFor, Profile, titleFor, Update, vipFor } from '../game/progress';
import { BusyContext } from './busy';
import { loadProfiles, safeStore, saveProfiles } from '../game/storage';
import { Gate } from './Gate';
import { Table } from './Table';
import { Home } from './Home';
import { Slots } from './Slots';
import { Crash, Dice, Mines, Plinko } from './Quick';
import { WalletScreen } from './Wallet';
import { SLOT_THEMES } from './catalog';
import { Roulette } from './Roulette';
import { Wheel } from './Wheel';
import { ProfileScreen, RulesScreen, SettingsScreen } from './Screens';
import { currencyName, isLang, LANGS, money, setLocale, t } from './i18n';

export type Screen = 'lobby' | 'table' | 'roulette' | 'wheel' | 'profile' | 'wallet' | 'rules' | 'settings' | 'slots' | 'dice' | 'mines' | 'plinko' | 'crash';

const icon = (paths: ReactNode) => (
  <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    {paths}
  </svg>
);

/** The four currencies offered straight from the Net worth plate. The wallet has the full list. */
const QUICK_CURRENCIES = [
  { code: 'EUR', sign: '€' },
  { code: 'USD', sign: '$' },
  { code: 'SEK', sign: 'kr' },
  { code: 'NOK', sign: 'kr' },
];

/** Net worth plate. Tapping it opens a small menu for the money sign. */
function NetWorth({ balance, currency, locked, onPick }: { balance: number; currency: string; locked: boolean; onPick: (code: string) => void }) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', esc);
    };
  }, [open]);
  return (
    <div className="balance-wrap" ref={wrap}>
      <button className="balance" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <span className="balance-label">Net worth</span>
        <span className="balance-value">{money(balance)}</span>
        <span className="sr-only">. {t('Vaihda valuutta')}</span>
      </button>
      {open && (
        <div className="currency-menu" role="group" aria-label={t('Valuutta')}>
          {QUICK_CURRENCIES.map((c) => (
            <button
              key={c.code}
              className={currency === c.code ? 'currency-option active' : 'currency-option'}
              aria-pressed={currency === c.code}
              disabled={locked}
              onClick={() => {
                onPick(c.code);
                setOpen(false);
              }}
            >
              <span className="currency-sign" aria-hidden="true">{c.sign}</span>
              <span className="currency-name">{currencyName(c.code)}</span>
              <span className="currency-code">{c.code}</span>
            </button>
          ))}
          {locked && <p className="note currency-locked">{t('Valuuttaa ei voi vaihtaa kesken kierroksen.')}</p>}
        </div>
      )}
    </div>
  );
}

const NAV: { id: Screen; label: string; icon: ReactNode }[] = [
  { id: 'lobby', label: 'Aula', icon: icon(<path d="M3 11 L12 3 L21 11 M5 10 V20 H19 V10" />) },
  { id: 'table', label: 'Blackjack', icon: icon(<path d="M4 8 H13 V20 H4 Z M9 8 V4 H20 V16 H13" />) },
  { id: 'roulette', label: 'Ruletti', icon: icon(<><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="3.5" /><circle cx="12" cy="5.6" r="0.9" /></>) },
  { id: 'wheel', label: 'Pyörä', icon: icon(<><circle cx="12" cy="12" r="9" /><path d="M12 3 V21 M3 12 H21 M5.6 5.6 L18.4 18.4 M18.4 5.6 L5.6 18.4" /></>) },
  { id: 'profile', label: 'Profiili', icon: icon(<><circle cx="12" cy="8" r="4" /><path d="M4 21 C4 16 8 14 12 14 C16 14 20 16 20 21" /></>) },
];
const SUBTABS: [Screen, string][] = [
  ['profile', 'Tiedot'],
  ['wallet', 'Lompakko'],
  ['rules', 'Säännöt'],
  ['settings', 'Asetukset'],
];
const isProfileArea = (s: Screen) => s === 'profile' || s === 'wallet' || s === 'rules' || s === 'settings';
const GAME_SCREENS: Record<string, Screen> = { blackjack: 'table', roulette: 'roulette', wheel: 'wheel', dice: 'dice', mines: 'mines', plinko: 'plinko', crash: 'crash' };

interface Toast {
  id: number;
  title: string;
  text: string;
}

const store = safeStore();
const SESSION_KEY = 'saloon21.session';
let toastId = 0;

export function App() {
  const [profiles, setProfiles] = useState<Profile[]>(() => loadProfiles(store));
  // "Remember me" keeps the signed-in profile's id on the device.
  const [activeId, setActiveIdState] = useState<string | null>(() => store.getItem(SESSION_KEY) || null);
  const setActiveId = (id: string | null, remember = false) => {
    if (id && remember) store.setItem(SESSION_KEY, id);
    else store.setItem(SESSION_KEY, '');
    setActiveIdState(id);
  };
  const [screen, setScreen] = useState<Screen>('lobby');
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [liveBalance, setLiveBalance] = useState<number | null>(null);
  const [slotId, setSlotId] = useState(SLOT_THEMES[0].id);

  const profile = useMemo(() => profiles.find((p) => p.id === activeId) ?? null, [profiles, activeId]);

  useEffect(() => saveProfiles(store, profiles), [profiles]);

  const toast = useCallback((title: string, text: string) => {
    setToasts((t) => [...t, { id: ++toastId, title, text }]);
  }, []);

  // Notices are shown one at a time so they never pile up over the table.
  const currentToast = toasts[0];
  useEffect(() => {
    if (!currentToast) return;
    const timer = setTimeout(() => setToasts((t) => t.slice(1)), 2600);
    return () => clearTimeout(timer);
  }, [currentToast]);

  // Games report here while a round is running. The currency is locked until every round is over.
  const [busy, setBusy] = useState(0);
  const reportBusy = useCallback((delta: number) => setBusy((n) => n + delta), []);

  const saveProfile = useCallback((next: Profile) => {
    setProfiles((list) => (list.some((p) => p.id === next.id) ? list.map((p) => (p.id === next.id ? next : p)) : [...list, next]));
  }, []);

  const applyUpdate = useCallback(
    (update: Update) => {
      saveProfile(update.profile);
      if (update.leveledUp) {
        const level = levelFor(update.profile.xp);
        toast(`Nousit tasolle ${level}`, `Arvonimesi: ${titleFor(level)}.`);
      }
      for (const a of update.unlocked) toast(`Saavutus: ${a.name}`, a.desc);
    },
    [saveProfile, toast],
  );

  // Language and currency are read by every screen while it renders.
  setLocale(profile && isLang(profile.settings.lang) ? profile.settings.lang : 'fi', profile?.settings.currency ?? 'USD');

  if (!profile) {
    return (
      <div className="app">
        <Gate
          profiles={profiles}
          onEnter={(p, remember) => {
            saveProfile(p);
            setActiveId(p.id, remember);
            setScreen('lobby');
          }}
        />
      </div>
    );
  }

  const level = levelFor(profile.xp);
  const balance = liveBalance ?? profile.balance;
  const openGame = (id: string) => {
    if (id.startsWith('slots:')) {
      setSlotId(id.slice(6));
      setScreen('slots');
    } else if (GAME_SCREENS[id]) setScreen(GAME_SCREENS[id]);
  };

  return (
    <div className={`app with-nav ${profile.settings.calm ? 'calm' : ''} ${screen === 'table' ? 'on-table' : ''}`}>
      <header className="topbar">
        <div className="brand">
          <span className="brand-name">Saloon 21</span>
          <span className="brand-sub">
            <span className="vip-chip">{t(vipFor(profile.xp).name)}</span>
            <span className="brand-who">
              {profile.name}
              <span className="brand-more"> · {t('taso')} {level} · {titleFor(level)}</span>
            </span>
          </span>
        </div>
        <select
          className="lang"
          aria-label={t('Kieli')}
          value={profile.settings.lang}
          onChange={(e) => saveProfile({ ...profile, settings: { ...profile.settings, lang: e.target.value } })}
        >
          {LANGS.map((l) => (
            <option key={l.id} value={l.id}>
              {l.flag} {l.name}
            </option>
          ))}
        </select>
        <NetWorth balance={balance} currency={profile.settings.currency} locked={busy > 0} onPick={(currency) => saveProfile(changeCurrency(profile, currency))} />
        <button className="avatar" aria-label={t('Oma profiili')} onClick={() => setScreen('profile')}>
          <span aria-hidden="true">{profile.name.trim().charAt(0).toUpperCase()}</span>
        </button>
      </header>

      <BusyContext.Provider value={reportBusy}>
      <main className="main">
        {screen === 'lobby' && <Home profile={profile} profiles={profiles} open={openGame} onSave={saveProfile} />}
        {screen === 'slots' && <Slots key={slotId} profile={profile} theme={SLOT_THEMES.find((t) => t.id === slotId) ?? SLOT_THEMES[0]} onUpdate={applyUpdate} />}
        {screen === 'dice' && <Dice profile={profile} onUpdate={applyUpdate} />}
        {screen === 'mines' && <Mines profile={profile} onUpdate={applyUpdate} />}
        {screen === 'plinko' && <Plinko profile={profile} onUpdate={applyUpdate} />}
        {screen === 'crash' && <Crash profile={profile} onUpdate={applyUpdate} />}
        {/* Both tables stay mounted so that leaving one mid-round does not cancel the round. */}
        <div className="table-wrap" hidden={screen !== 'table'}>
          <Table key={profile.id} profile={profile} onUpdate={applyUpdate} onSave={saveProfile} onBalance={setLiveBalance} notify={toast} />
        </div>
        <div className="table-wrap" hidden={screen !== 'roulette'}>
          <Roulette key={profile.id} profile={profile} onUpdate={applyUpdate} />
        </div>
        {screen === 'wheel' && <Wheel profile={profile} onUpdate={applyUpdate} />}
        {isProfileArea(screen) && (
          <nav className="tabs" aria-label="Profiilin osiot">
            {SUBTABS.map(([id, label]) => (
              <button key={id} className={screen === id ? 'tab active' : 'tab'} aria-current={screen === id ? 'page' : undefined} onClick={() => setScreen(id)}>
                {t(label)}
              </button>
            ))}
          </nav>
        )}
        {screen === 'profile' && <ProfileScreen profile={profile} />}
        {screen === 'wallet' && <WalletScreen profile={profile} onSave={saveProfile} locked={busy > 0} />}
        {screen === 'rules' && <RulesScreen />}
        {screen === 'settings' && (
          <SettingsScreen
            profile={profile}
            onSave={saveProfile}
            onLock={() => setActiveId(null)}
            onDelete={() => {
              setProfiles((list) => list.filter((p) => p.id !== profile.id));
              setActiveId(null);
            }}
            notify={toast}
          />
        )}
      </main>
      </BusyContext.Provider>

      <nav className="bottom-nav" aria-label="Päävalikko">
        {NAV.map((item) => {
          const active = item.id === screen || (item.id === 'profile' && isProfileArea(screen));
          return (
            <button key={item.id} className={active ? 'nav-item active' : 'nav-item'} aria-current={active ? 'page' : undefined} onClick={() => setScreen(item.id)}>
              {item.icon}
              {t(item.label)}
            </button>
          );
        })}
      </nav>

      <div className="toasts" aria-live="polite">
        {currentToast && (
          <div key={currentToast.id} className="toast">
            <strong>{currentToast.title}</strong>
            <span>{currentToast.text}</span>
            {toasts.length > 1 && <span className="toast-more">+{toasts.length - 1}</span>}
          </div>
        )}
      </div>
    </div>
  );
}
