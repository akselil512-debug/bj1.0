import { FormEvent, useState } from 'react';
import { checkPassword, hashPassword, PASSWORD_MIN, validPassword } from '../game/auth';
import { newProfile, Profile, START_BALANCE } from '../game/progress';
import { importCode, validName } from '../game/storage';
import { isLang, Lang, LANGS, money, setLocale, t } from './i18n';

type Mode = 'login' | 'create' | 'import';

const LANG_KEY = 'saloon21.lang';
/** The sign-in page has no profile yet, so its language is remembered on the device. */
function storedLang(): Lang {
  try {
    const value = window.localStorage.getItem(LANG_KEY);
    return isLang(value) ? value : 'fi';
  } catch {
    return 'fi';
  }
}

export function Gate({ profiles, onEnter }: { profiles: Profile[]; onEnter: (p: Profile, remember: boolean) => void }) {
  const [mode, setMode] = useState<Mode>(profiles.length ? 'login' : 'create');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [remember, setRemember] = useState(true);
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [lang, setLang] = useState<Lang>(storedLang);
  setLocale(lang, 'USD');

  const chooseLang = (next: Lang) => {
    setLang(next);
    try {
      window.localStorage.setItem(LANG_KEY, next);
    } catch {
      // The choice still applies for this visit.
    }
  };

  const go = (m: Mode) => {
    setMode(m);
    setError('');
    setPassword('');
    setShow(false);
  };

  const login = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    const found = profiles.find((p) => p.name.toLowerCase() === name.trim().toLowerCase());
    const ok = found ? await checkPassword(found, password) : false;
    setBusy(false);
    if (found && ok) onEnter(found, remember);
    else setError('Väärä käyttäjätunnus tai salasana.');
  };

  const create = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (!validName(name)) return setError('Anna käyttäjätunnus, jossa on 1–20 merkkiä.');
    if (!validPassword(password)) return setError('Salasanassa pitää olla vähintään {0} merkkiä.');
    if (profiles.some((p) => p.name.toLowerCase() === name.trim().toLowerCase())) return setError('Tällä laitteella on jo samanniminen tili.');
    setBusy(true);
    const secret = await hashPassword(password);
    setBusy(false);
    const profile = newProfile(name.trim(), '', Date.now());
    onEnter({ ...profile, secret, settings: { ...profile.settings, lang } }, remember);
  };

  const restore = (e: FormEvent) => {
    e.preventDefault();
    const result = importCode(code);
    if (!result.ok) return setError(result.error);
    const existing = profiles.find((p) => p.id === result.profile.id);
    onEnter(existing ? { ...result.profile, id: existing.id } : result.profile, remember);
  };

  const alert = error && (
    <p className="error" role="alert">
      {t(error, PASSWORD_MIN)}
    </p>
  );
  const fields = (
    <>
      <label>
        {t('Käyttäjätunnus')}
        <input value={name} onChange={(e) => { setName(e.target.value); setError(''); }} maxLength={20} autoComplete="username" autoCapitalize="none" spellCheck={false} />
      </label>
      <div className="gate-pass">
        <label htmlFor="gate-password">{t('Salasana')}</label>
        <div className="gate-pass-row">
          <input
            id="gate-password"
            type={show ? 'text' : 'password'}
            value={password}
            onChange={(e) => { setPassword(e.target.value); setError(''); }}
            maxLength={64}
            autoComplete={mode === 'create' ? 'new-password' : 'current-password'}
          />
          <button type="button" className="gate-show" aria-pressed={show} onClick={() => setShow((s) => !s)}>
            {t(show ? 'Piilota' : 'Näytä')}
          </button>
        </div>
      </div>
    </>
  );
  const rememberBox = (
    <label className="check">
      <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
      <span>{t('Muista minut tällä laitteella')}</span>
    </label>
  );

  return (
    <div className="gate">
      <div className="gate-flags" role="group" aria-label={t('Kieli')}>
        {LANGS.map((l) => (
          <button key={l.id} className={lang === l.id ? 'gate-flag active' : 'gate-flag'} aria-pressed={lang === l.id} aria-label={l.name} onClick={() => chooseLang(l.id)}>
            <span aria-hidden="true">{l.flag}</span>
          </button>
        ))}
      </div>

      <header className="gate-brand">
        <span className="gate-emblem" aria-hidden="true">21</span>
        <h1>Saloon 21</h1>
        <p className="eyebrow">{t('Demokasino · vain pelirahaa')}</p>
      </header>

      <section className="gate-card">
        {mode !== 'import' && (
          <div className="gate-tabs">
            <button className={mode === 'login' ? 'gate-tab active' : 'gate-tab'} aria-pressed={mode === 'login'} onClick={() => go('login')}>
              {t('Kirjaudu')}
            </button>
            <button className={mode === 'create' ? 'gate-tab active' : 'gate-tab'} aria-pressed={mode === 'create'} onClick={() => go('create')}>
              {t('Uusi tili')}
            </button>
          </div>
        )}

        {mode === 'login' && (
          <form className="gate-body" onSubmit={login}>
            {fields}
            {rememberBox}
            {alert}
            <button className="btn primary big wide" type="submit" disabled={busy}>{t('Kirjaudu sisään')}</button>
            <p className="note">{t('Vanha profiili? Salasanasi on kolminumeroinen koodisi.')}</p>
          </form>
        )}

        {mode === 'create' && (
          <form className="gate-body" onSubmit={create}>
            <p className="note">{t('Luo tili ja saat {0} pelirahaa.', money(START_BALANCE))}</p>
            {fields}
            <p className="note">{t('Käytä nimimerkkiä, älä omaa nimeäsi. Älä käytä salasanaa, jota käytät muualla.')}</p>
            {rememberBox}
            {alert}
            <button className="btn primary big wide" type="submit" disabled={busy}>{t('Luo tili')}</button>
          </form>
        )}

        {mode === 'import' && (
          <form className="gate-body" onSubmit={restore}>
            <h2>{t('Tuo tili siirtokoodilla')}</h2>
            <label>
              {t('Siirtokoodi')}
              <textarea value={code} onChange={(e) => { setCode(e.target.value); setError(''); }} rows={5} autoComplete="off" spellCheck={false} />
            </label>
            <p className="note">{t('Koodin saat toisen laitteen Asetukset-sivulta.')}</p>
            {alert}
            <button className="btn primary big wide" type="submit">{t('Tuo profiili')}</button>
            <button className="btn ghost wide" type="button" onClick={() => go(profiles.length ? 'login' : 'create')}>{t('Takaisin')}</button>
          </form>
        )}
      </section>

      {mode !== 'import' && (
        <button className="btn ghost" onClick={() => go('import')}>{t('Tuo siirtokoodilla')}</button>
      )}
      <p className="gate-foot">{t('Tili tallentuu vain tälle laitteelle. Pelissä ei ole palvelinta, joten salasanaa ei voi palauttaa.')}</p>
    </div>
  );
}
