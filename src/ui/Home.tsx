import { useMemo, useState } from 'react';
import { canSpin, dayKey } from '../game/daily';
import { Profile, toggleFavourite, vipFor } from '../game/progress';
import { CATEGORIES, Category, GameInfo, GAMES } from './catalog';
import { money } from './common';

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
    return GAMES.filter((g) => (category === 'all' || g.category === category) && (!q || g.name.toLowerCase().includes(q)));
  }, [query, category]);
  const browsing = query.trim() !== '' || category !== 'all';
  const ranking = [...profiles].sort((a, b) => b.balance - a.balance).slice(0, 5);

  const tile = (g: GameInfo) => {
    const fav = favourites.includes(g.id);
    return (
      <div key={g.id} className={g.soon ? 'g-tile soon' : 'g-tile'} style={{ ['--hue' as string]: g.hue }}>
        <button className="g-open" disabled={g.soon} onClick={() => open(g.id)}>
          <span className="g-art" aria-hidden="true">
            {g.icon}
          </span>
          {g.tag && <span className={`g-tag ${g.tag}`}>{g.tag === 'hot' ? 'Suosittu' : 'Uusi'}</span>}
          <span className="g-name">{g.name}</span>
          <span className="g-note">{g.note}</span>
        </button>
        {!g.soon && (
          <button
            className={fav ? 'g-fav on' : 'g-fav'}
            aria-pressed={fav}
            aria-label={fav ? `Poista suosikeista: ${g.name}` : `Lisää suosikkeihin: ${g.name}`}
            onClick={() => onSave(toggleFavourite(profile, g.id))}
          >
            {fav ? '★' : '☆'}
          </button>
        )}
      </div>
    );
  };
  const section = (title: string, games: GameInfo[]) =>
    games.length > 0 && (
      <section className="g-section">
        <h2>{title}</h2>
        <div className="g-grid">{games.map(tile)}</div>
      </section>
    );

  return (
    <div className="page home">
      <section className="banner">
        <span className="eyebrow">Demokasino · vain pelirahaa</span>
        <h1>WELCOME TO SALOON 21</h1>
        <p className="note">Slotit, pöytäpelit ja pikapelit yhdessä paikassa. Saldosi on {money(profile.balance)}.</p>
        <div className="banner-actions">
          <button className="btn primary" onClick={() => open('blackjack')}>Istu pöytään</button>
          <button className="btn" onClick={() => open('wheel')}>{wheelReady ? 'Hae päivän bonus' : 'Pyöräytetty tänään'}</button>
        </div>
      </section>

      <div className="g-search">
        <label htmlFor="game-search">Hae peliä</label>
        <input id="game-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Esimerkiksi Plinko" />
      </div>
      <div className="g-cats" role="group" aria-label="Pelikategoriat">
        {CATEGORIES.map(([id, label]) => (
          <button key={id} className={category === id ? 'g-cat active' : 'g-cat'} aria-pressed={category === id} onClick={() => setCategory(id)}>
            {label}
          </button>
        ))}
      </div>

      {browsing ? (
        <section className="g-section">
          <h2>{filtered.length > 0 ? `Löytyi ${filtered.length} peliä` : 'Ei osumia'}</h2>
          <div className="g-grid">{filtered.map(tile)}</div>
        </section>
      ) : (
        <>
          {section('Suosikkisi', GAMES.filter((g) => favourites.includes(g.id)))}
          {section('Suosituimmat pelit', GAMES.filter((g) => g.tag === 'hot'))}
          {section('Uudet pelit', GAMES.filter((g) => g.tag === 'new'))}
          <section className="panel bonus-panel">
            <h2>Bonukset</h2>
            <p className="note">
              Päivän pyörä antaa ilmaisen pyöräytyksen kerran päivässä, ja seitsemän päivän putki tuplaa palkinnon. VIP-tasosi on{' '}
              <strong>{vipFor(profile.xp).name}</strong>.
            </p>
            <button className="btn wide" onClick={() => open('wheel')}>{wheelReady ? 'Pyöräytä päivän pyörää' : 'Katso päiväputki'}</button>
          </section>
          {section('Kaikki pelit', GAMES)}
          <section className="panel">
            <h2>Tulostaulu</h2>
            <p className="note">Tämän laitteen pelaajat saldon mukaan. Yhteinen tulostaulu vaatii palvelimen, jota pelissä ei vielä ole.</p>
            <ol className="ranking">
              {ranking.map((p) => (
                <li key={p.id} className={p.id === profile.id ? 'me' : undefined}>
                  <span>{p.name}</span>
                  <span>{money(p.balance)}</span>
                </li>
              ))}
            </ol>
          </section>
        </>
      )}

      <footer className="footer">
        <h2>Saloon 21</h2>
        <p><strong>Ehdot.</strong> Tämä on demopeli. Pelissä käytetään vain pelirahaa, jolla ei ole rahallista arvoa eikä sitä voi vaihtaa rahaksi tai palkinnoiksi.</p>
        <p><strong>Vastuullinen pelaaminen.</strong> Pelaa huvin vuoksi ja pidä taukoja.</p>
        <p><strong>Yhteystiedot.</strong> Yhteystietoja ei ole vielä lisätty.</p>
      </footer>
    </div>
  );
}
