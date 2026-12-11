import { ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { canSpin, dayKey } from '../game/daily';
import { Profile, toggleFavourite, vipFor } from '../game/progress';
import { convert } from '../game/rates';
import { CATEGORIES, Category, GameInfo, GAMES } from './catalog';
import { money, t } from './i18n';

/**
 * A row of glass cards in depth: the card in the middle is near, the others turn away and wait further back.
 * Each card gets --x, its distance from the middle in card widths, and the styles do the rest.
 */
function Deck({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let frame = 0;
    const place = () => {
      frame = 0;
      const middle = el.scrollLeft + el.clientWidth / 2;
      for (const card of Array.from(el.children) as HTMLElement[]) {
        const x = (card.offsetLeft + card.offsetWidth / 2 - middle) / card.offsetWidth;
        card.style.setProperty('--x', Math.max(-2.5, Math.min(2.5, x)).toFixed(3));
      }
    };
    const queue = () => {
      if (!frame) frame = requestAnimationFrame(place);
    };
    place();
    el.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener('scroll', queue);
      window.removeEventListener('resize', queue);
    };
  }, []);
  return (
    <div className="g-deck" ref={ref}>
      {children}
    </div>
  );
}

interface Props {
  profile: Profile;
  profiles: Profile[];
  open: (gameId: string) => void;
  onSave: (p: Profile) => void;
}

export function Home({ profile, profiles, open, onSave }: Props) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<Category | 'all'>('all');
  const wheelReady = canSpin(profile.daily, dayKey(new Date()));
  const favourites = profile.casino.favourites;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return GAMES.filter((g) => (category === 'all' || g.category === category) && (!q || t(g.name).toLowerCase().includes(q)));
  }, [query, category]);
  const browsing = query.trim() !== '' || category !== 'all';
  // Other players may use another currency, so every balance is shown in this player's currency.
  const worth = (p: Profile) => Math.round(convert(p.balance, p.settings.currency, profile.settings.currency));
  const ranking = [...profiles].sort((a, b) => worth(b) - worth(a)).slice(0, 5);

  const tile = (g: GameInfo) => {
    const fav = favourites.includes(g.id);
    return (
      <div key={g.id} className={g.soon ? 'g-tile soon' : 'g-tile'} style={{ ['--hue' as string]: g.hue }}>
        <button className="g-open" disabled={g.soon} onClick={() => open(g.id)}>
          <span className="g-art" aria-hidden="true">
            {g.icon}
          </span>
          {g.tag && <span className={`g-tag ${g.tag}`}>{g.tag === 'hot' ? t('Suosittu') : t('Uusi')}</span>}
          <span className="g-name">{t(g.name)}</span>
          <span className="g-note">{t(g.note)}</span>
        </button>
        {!g.soon && (
          <button
            className={fav ? 'g-fav on' : 'g-fav'}
            aria-pressed={fav}
            aria-label={t(fav ? 'Poista suosikeista: {0}' : 'Lisää suosikkeihin: {0}', t(g.name))}
            onClick={() => onSave(toggleFavourite(profile, g.id))}
          >
            {fav ? '★' : '☆'}
          </button>
        )}
      </div>
    );
  };
  const section = (title: string, games: GameInfo[], deck = false) =>
    games.length > 0 && (
      <section className={deck ? 'g-section deck' : 'g-section'}>
        <h2>{t(title)}</h2>
        {deck ? <Deck>{games.map(tile)}</Deck> : <div className="g-grid">{games.map(tile)}</div>}
      </section>
    );

  return (
    <div className="page home">
      <section className="banner">
        <div className="particles" aria-hidden="true">
          <i /><i /><i /><i /><i /><i /><i /><i />
        </div>
        <div className="glassware" aria-hidden="true">
          <span className="sun" />
          <span className="pane a" />
          <span className="pane b" />
        </div>
        <span className="eyebrow">{t('Demokasino · vain pelirahaa')}</span>
        <h1>WELCOME TO SALOON 21</h1>
        <p className="note">{t('Slotit, pöytäpelit ja pikapelit yhdessä paikassa.')}</p>
        <div className="banner-actions">
          <button className="btn primary" onClick={() => open('blackjack')}>{t('Istu pöytään')}</button>
          <button className="btn glass" onClick={() => open('wheel')}>{wheelReady ? t('Hae päivän bonus') : t('Pyöräytetty tänään')}</button>
        </div>
      </section>

      <div className="g-search">
        <label htmlFor="game-search">{t('Hae peliä')}</label>
        <input id="game-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('Esimerkiksi Plinko')} />
      </div>
      <div className="g-cats" role="group" aria-label={t('Pelikategoriat')}>
        {CATEGORIES.map(([id, label]) => (
          <button key={id} className={category === id ? 'g-cat active' : 'g-cat'} aria-pressed={category === id} onClick={() => setCategory(id)}>
            {t(label)}
          </button>
        ))}
      </div>

      {browsing ? (
        <section className="g-section">
          <h2>{filtered.length > 0 ? t('Löytyi {0} peliä', filtered.length) : t('Ei osumia')}</h2>
          <div className="g-grid">{filtered.map(tile)}</div>
        </section>
      ) : (
        <>
          {section('Suosikkisi', GAMES.filter((g) => favourites.includes(g.id)))}
          {section('Suosituimmat pelit', GAMES.filter((g) => g.tag === 'hot'), true)}
          {section('Uudet pelit', GAMES.filter((g) => g.tag === 'new'))}
          <section className="panel bonus-panel">
            <h2>{t('Bonukset')}</h2>
            <p className="note">
              {t('Päivän pyörä antaa ilmaisen pyöräytyksen kerran päivässä, ja seitsemän päivän putki tuplaa palkinnon. VIP-tasosi on')}{' '}
              <strong>{t(vipFor(profile.xp).name)}</strong>.
            </p>
            <button className="btn wide" onClick={() => open('wheel')}>{wheelReady ? t('Pyöräytä päivän pyörää') : t('Katso päiväputki')}</button>
          </section>
          {section('Kaikki pelit', GAMES)}
          <section className="panel">
            <h2>{t('Tulostaulu')}</h2>
            <p className="note">{t('Tämän laitteen pelaajat saldon mukaan. Yhteinen tulostaulu vaatii palvelimen, jota pelissä ei vielä ole.')}</p>
            <ol className="ranking">
              {ranking.map((p) => (
                <li key={p.id} className={p.id === profile.id ? 'me' : undefined}>
                  <span>{p.name}</span>
                  <span>{money(worth(p))}</span>
                </li>
              ))}
            </ol>
          </section>
        </>
      )}

      <footer className="footer">
        <h2>Saloon 21</h2>
        <p><strong>{t('Ehdot.')}</strong> {t('Tämä on demopeli. Pelissä käytetään vain pelirahaa, jolla ei ole rahallista arvoa eikä sitä voi vaihtaa rahaksi tai palkinnoiksi.')}</p>
        <p><strong>{t('Vastuullinen pelaaminen.')}</strong> {t('Pelaa huvin vuoksi ja pidä taukoja.')}</p>
        <p><strong>{t('Yhteystiedot.')}</strong> {t('Yhteystietoja ei ole vielä lisätty.')}</p>
      </footer>
    </div>
  );
}
