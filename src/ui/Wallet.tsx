import { Profile, VIP_TIERS, vipFor } from '../game/progress';
import { gameName } from './catalog';
import { money } from './common';

const when = (t: number) => new Date(t).toLocaleString('fi-FI', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' });

export function WalletScreen({ profile }: { profile: Profile }) {
  const tier = vipFor(profile.xp);
  const next = VIP_TIERS[VIP_TIERS.indexOf(tier) + 1];
  const history = profile.casino.history;
  const bonuses = history.filter((h) => h.game.startsWith('bonus'));

  return (
    <div className="page">
      <section className="panel">
        <h2>Lompakko</h2>
        <dl className="stats">
          <div><dt>Saldo</dt><dd>{money(profile.balance)}</dd></div>
          <div><dt>Suurin saldo</dt><dd>{money(profile.stats.peakBalance)}</dd></div>
          <div><dt>Suurin yksittäinen voitto</dt><dd>{money(profile.stats.biggestWin)}</dd></div>
        </dl>
        <p className="note">Saldo on pelirahaa. Sitä ei voi tallettaa, nostaa eikä vaihtaa rahaksi.</p>
      </section>

      <section className="panel">
        <h2>VIP-taso: {tier.name}</h2>
        <ol className="vip">
          {VIP_TIERS.map((t) => (
            <li key={t.name} className={t === tier ? 'current' : profile.xp >= t.xp ? 'reached' : undefined}>
              <span>{t.name}</span>
              <span>{t.xp.toLocaleString('fi-FI')} kokemusta</span>
            </li>
          ))}
        </ol>
        <p className="note">
          {next ? `Seuraavaan tasoon (${next.name}) puuttuu ${(next.xp - profile.xp).toLocaleString('fi-FI')} kokemusta.` : 'Olet ylimmällä tasolla.'} Kokemusta kertyy
          jokaisesta pelatusta kierroksesta.
        </p>
      </section>

      <section className="panel">
        <h2>Pelihistoria ja tapahtumat</h2>
        {history.length === 0 ? (
          <p className="note">Ei vielä tapahtumia. Pelaa kierros, niin se näkyy tässä.</p>
        ) : (
          <table className="history">
            <thead>
              <tr>
                <th scope="col">Aika</th>
                <th scope="col">Peli</th>
                <th scope="col">Muutos</th>
              </tr>
            </thead>
            <tbody>
              {history.map((h, i) => (
                <tr key={`${h.t}-${i}`}>
                  <td>{when(h.t)}</td>
                  <td>{gameName(h.game)}</td>
                  <td className={h.net > 0 ? 'plus' : h.net < 0 ? 'minus' : undefined}>{h.net > 0 ? '+' : ''}{money(h.net)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <p className="note">Näkyvissä {history.length} viimeisintä tapahtumaa, joista bonuksia {bonuses.length}.</p>
      </section>
    </div>
  );
}
