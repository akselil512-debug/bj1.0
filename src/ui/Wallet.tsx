import { Profile, VIP_TIERS, vipFor } from '../game/progress';
import { gameName } from './catalog';
import { currencyCodes, currencyName, money, t } from './i18n';

const when = (t: number) => new Date(t).toLocaleString('fi-FI', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' });

export function WalletScreen({ profile, onSave }: { profile: Profile; onSave: (p: Profile) => void }) {
  const tier = vipFor(profile.xp);
  const next = VIP_TIERS[VIP_TIERS.indexOf(tier) + 1];
  const history = profile.casino.history;
  const bonuses = history.filter((h) => h.game.startsWith('bonus'));

  return (
    <div className="page">
      <section className="panel">
        <h2>{t('Lompakko')}</h2>
        <dl className="stats">
          <div><dt>{t('Saldo')}</dt><dd>{money(profile.balance)}</dd></div>
          <div><dt>{t('Suurin saldo')}</dt><dd>{money(profile.stats.peakBalance)}</dd></div>
          <div><dt>{t('Suurin yksittäinen voitto')}</dt><dd>{money(profile.stats.biggestWin)}</dd></div>
        </dl>
        <p className="note">{t('Saldo on pelirahaa. Sitä ei voi tallettaa, nostaa eikä vaihtaa rahaksi.')}</p>
        <label htmlFor="currency">{t('Valuutta')}</label>
        <select id="currency" value={profile.settings.currency} onChange={(e) => onSave({ ...profile, settings: { ...profile.settings, currency: e.target.value } })}>
          {currencyCodes().map((code) => (
            <option key={code} value={code}>
              {code} · {currencyName(code)}
            </option>
          ))}
        </select>
        <p className="note">{t('Valuutta vaihtaa vain rahan merkin. Summia ei muunneta, koska kyse on pelirahasta.')}</p>
      </section>

      <section className="panel">
        <h2>{t('VIP-taso: {0}', t(tier.name))}</h2>
        <ol className="vip">
          {VIP_TIERS.map((v) => (
            <li key={v.name} className={v === tier ? 'current' : profile.xp >= v.xp ? 'reached' : undefined}>
              <span>{t(v.name)}</span>
              <span>{t('{0} kokemusta', v.xp.toLocaleString('fi-FI'))}</span>
            </li>
          ))}
        </ol>
        <p className="note">
          {next ? t('Seuraavaan tasoon ({0}) puuttuu {1} kokemusta.', t(next.name), (next.xp - profile.xp).toLocaleString('fi-FI')) : t('Olet ylimmällä tasolla.')}{' '}
          {t('Kokemusta kertyy jokaisesta pelatusta kierroksesta.')}
        </p>
      </section>

      <section className="panel">
        <h2>{t('Pelihistoria ja tapahtumat')}</h2>
        {history.length === 0 ? (
          <p className="note">{t('Ei vielä tapahtumia. Pelaa kierros, niin se näkyy tässä.')}</p>
        ) : (
          <table className="history">
            <thead>
              <tr>
                <th scope="col">{t('Aika')}</th>
                <th scope="col">{t('Peli')}</th>
                <th scope="col">{t('Muutos')}</th>
              </tr>
            </thead>
            <tbody>
              {history.map((h, i) => (
                <tr key={`${h.t}-${i}`}>
                  <td>{when(h.t)}</td>
                  <td>{t(gameName(h.game))}</td>
                  <td className={h.net > 0 ? 'plus' : h.net < 0 ? 'minus' : undefined}>{h.net > 0 ? '+' : ''}{money(h.net)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <p className="note">{t('Näkyvissä {0} viimeisintä tapahtumaa, joista bonuksia {1}.', history.length, bonuses.length)}</p>
      </section>
    </div>
  );
}
