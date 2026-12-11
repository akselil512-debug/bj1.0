// Language and currency for the interface. Finnish is the source language: the Finnish text is the key.
// A missing translation falls back to English and then to Finnish.

import { RU } from './i18n-ru';

export const LANGS = [
  { id: 'fi', flag: '🇫🇮', name: 'Suomi' },
  { id: 'en', flag: '🇬🇧', name: 'English' },
  { id: 'sv', flag: '🇸🇪', name: 'Svenska' },
  { id: 'et', flag: '🇪🇪', name: 'Eesti' },
  { id: 'no', flag: '🇳🇴', name: 'Norsk' },
  { id: 'ru', flag: '🇷🇺', name: 'Русский' },
] as const;
export type Lang = (typeof LANGS)[number]['id'];
export const isLang = (x: unknown): x is Lang => LANGS.some((l) => l.id === x);

let lang: Lang = 'fi';
let currency = 'USD';

/** Called by the app shell before it renders, so every screen uses the player's choices. */
export function setLocale(nextLang: Lang, nextCurrency: string) {
  lang = nextLang;
  currency = nextCurrency;
}

export function currencyName(code: string): string {
  try {
    return new Intl.DisplayNames([lang === 'no' ? 'nb' : lang], { type: 'currency' }).of(code) ?? code;
  } catch {
    return code;
  }
}

/** Formats play money with the sign of the chosen currency. Conversion between currencies happens in game/progress.ts. */
export function money(n: number): string {
  const amount = Math.round(n);
  if (currency === 'USD') return `${amount.toLocaleString('fi-FI')} $`;
  try {
    return new Intl.NumberFormat('fi-FI', { style: 'currency', currency, currencyDisplay: 'narrowSymbol', maximumFractionDigits: 0, minimumFractionDigits: 0 }).format(amount);
  } catch {
    return `${amount.toLocaleString('fi-FI')} ${currency}`;
  }
}

/** A short number for tight places such as a coin: 4 500 becomes 4,5 t. in Finnish and 4.5K in English. */
export function shortNumber(n: number): string {
  try {
    return new Intl.NumberFormat(lang === 'no' ? 'nb' : lang, { notation: 'compact', maximumFractionDigits: 1 }).format(n);
  } catch {
    return String(n);
  }
}

// Rows are [Finnish, English, Swedish, Estonian, Norwegian].
const ROWS: string[][] = [
  ['Aula', 'Lobby', 'Lobby', 'Fuajee', 'Lobby'],
  ['Ruletti', 'Roulette', 'Roulette', 'Rulett', 'Rulett'],
  ['Pyörä', 'Wheel', 'Hjul', 'Ratas', 'Hjul'],
  ['Profiili', 'Profile', 'Profil', 'Profiil', 'Profil'],
  ['Tiedot', 'Details', 'Uppgifter', 'Andmed', 'Detaljer'],
  ['Lompakko', 'Wallet', 'Plånbok', 'Rahakott', 'Lommebok'],
  ['Säännöt', 'Rules', 'Regler', 'Reeglid', 'Regler'],
  ['Asetukset', 'Settings', 'Inställningar', 'Seaded', 'Innstillinger'],
  ['taso', 'level', 'nivå', 'tase', 'nivå'],
  ['Kieli', 'Language', 'Språk', 'Keel', 'Språk'],
  ['Valuutta', 'Currency', 'Valuta', 'Valuuta', 'Valuta'],
  ['Oma profiili', 'My profile', 'Min profil', 'Minu profiil', 'Min profil'],
  ['Vaihda valuutta', 'Change currency', 'Byt valuta', 'Vaheta valuutat', 'Bytt valuta'],
  ['Valuutan vaihto muuntaa saldon Euroopan keskuspankin viitekurssilla ({0}). Kyse on pelirahasta, ja panokset pysyvät samoina lukuina kaikissa valuutoissa.', 'Changing currency converts your balance at the European Central Bank reference rate ({0}). It is play money, and stakes stay the same numbers in every currency.', 'När du byter valuta räknas saldot om med Europeiska centralbankens referenskurs ({0}). Det är låtsaspengar, och insatserna är samma tal i alla valutor.', 'Valuuta vahetamisel arvutatakse saldo ümber Euroopa Keskpanga viitekursiga ({0}). See on mänguraha ja panused on kõigis valuutades samad arvud.', 'Når du bytter valuta, regnes saldoen om med Den europeiske sentralbankens referansekurs ({0}). Det er lekepenger, og innsatsene er de samme tallene i alle valutaer.'],
  ['Valuuttaa ei voi vaihtaa kesken kierroksen.', 'You cannot change currency in the middle of a round.', 'Du kan inte byta valuta mitt i en runda.', 'Valuutat ei saa vahetada keset mänguringi.', 'Du kan ikke bytte valuta midt i en runde.'],
  // Sign-in page
  ['Käyttäjätunnus', 'Username', 'Användarnamn', 'Kasutajanimi', 'Brukernavn'],
  ['Salasana', 'Password', 'Lösenord', 'Parool', 'Passord'],
  ['Näytä', 'Show', 'Visa', 'Näita', 'Vis'],
  ['Piilota', 'Hide', 'Dölj', 'Peida', 'Skjul'],
  ['Muista minut tällä laitteella', 'Remember me on this device', 'Kom ihåg mig på den här enheten', 'Mäleta mind selles seadmes', 'Husk meg på denne enheten'],
  ['Kirjaudu', 'Log in', 'Logga in', 'Logi sisse', 'Logg inn'],
  ['Uusi tili', 'Create account', 'Skapa konto', 'Loo konto', 'Opprett konto'],
  ['Kirjaudu sisään', 'Sign in', 'Logga in nu', 'Sisene', 'Logg inn nå'],
  ['Luo tili', 'Create my account', 'Skapa mitt konto', 'Loo minu konto', 'Opprett kontoen min'],
  ['Vanha profiili? Salasanasi on kolminumeroinen koodisi.', 'Older profile? Your password is your three-digit code.', 'Äldre profil? Ditt lösenord är din tresiffriga kod.', 'Vanem profiil? Sinu parool on sinu kolmekohaline kood.', 'Eldre profil? Passordet ditt er den tresifrede koden din.'],
  ['Luo tili ja saat {0} pelirahaa.', 'Create an account and get {0} in play money.', 'Skapa ett konto och få {0} i låtsaspengar.', 'Loo konto ja saad {0} mänguraha.', 'Opprett en konto og få {0} i lekepenger.'],
  ['Käytä nimimerkkiä, älä omaa nimeäsi. Älä käytä salasanaa, jota käytät muualla.', 'Use a nickname, not your real name. Do not use a password you use anywhere else.', 'Använd ett smeknamn, inte ditt riktiga namn. Använd inte ett lösenord som du använder någon annanstans.', 'Kasuta hüüdnime, mitte oma pärisnime. Ära kasuta parooli, mida kasutad mujal.', 'Bruk et kallenavn, ikke ditt ekte navn. Ikke bruk et passord du bruker andre steder.'],
  ['Tuo siirtokoodilla', 'Import with a code', 'Importera med kod', 'Impordi koodiga', 'Importer med kode'],
  ['Tuo tili siirtokoodilla', 'Import an account with a transfer code', 'Importera ett konto med överföringskod', 'Impordi konto ülekandekoodiga', 'Importer en konto med overføringskode'],
  ['Siirtokoodi', 'Transfer code', 'Överföringskod', 'Ülekandekood', 'Overføringskode'],
  ['Koodin saat toisen laitteen Asetukset-sivulta.', 'You get the code from the Settings page on your other device.', 'Du får koden på sidan Inställningar på din andra enhet.', 'Koodi saad teise seadme lehelt Seaded.', 'Du får koden på Innstillinger-siden på den andre enheten din.'],
  ['Tuo profiili', 'Import', 'Importera', 'Impordi', 'Importer'],
  ['Takaisin', 'Back', 'Tillbaka', 'Tagasi', 'Tilbake'],
  ['Väärä käyttäjätunnus tai salasana.', 'Wrong username or password.', 'Fel användarnamn eller lösenord.', 'Vale kasutajanimi või parool.', 'Feil brukernavn eller passord.'],
  ['Anna käyttäjätunnus, jossa on 1–20 merkkiä.', 'Enter a username of 1–20 characters.', 'Ange ett användarnamn med 1–20 tecken.', 'Sisesta 1–20 märgi pikkune kasutajanimi.', 'Skriv et brukernavn på 1–20 tegn.'],
  ['Salasanassa pitää olla vähintään {0} merkkiä.', 'The password must be at least {0} characters.', 'Lösenordet måste ha minst {0} tecken.', 'Paroolis peab olema vähemalt {0} märki.', 'Passordet må ha minst {0} tegn.'],
  ['Tällä laitteella on jo samanniminen tili.', 'This device already has an account with that name.', 'Den här enheten har redan ett konto med det namnet.', 'Selles seadmes on juba sama nimega konto.', 'Denne enheten har allerede en konto med det navnet.'],
  ['Tili tallentuu vain tälle laitteelle. Pelissä ei ole palvelinta, joten salasanaa ei voi palauttaa.', 'The account is saved on this device only. The game has no server, so a password cannot be recovered.', 'Kontot sparas bara på den här enheten. Spelet har ingen server, så lösenordet kan inte återställas.', 'Konto salvestatakse ainult sellesse seadmesse. Mängul pole serverit, seega parooli ei saa taastada.', 'Kontoen lagres bare på denne enheten. Spillet har ingen server, så passordet kan ikke gjenopprettes.'],
  // Home
  ['Demokasino · vain pelirahaa', 'Demo casino · play money only', 'Democasino · bara låtsaspengar', 'Demokasiino · ainult mänguraha', 'Demokasino · bare lekepenger'],
  ['Slotit, pöytäpelit ja pikapelit yhdessä paikassa.', 'Slots, table games and quick games in one place.', 'Slots, bordsspel och snabbspel på ett ställe.', 'Slotid, lauamängud ja kiirmängud ühes kohas.', 'Spilleautomater, bordspill og hurtigspill på ett sted.'],
  ['Istu pöytään', 'Take a seat', 'Sätt dig vid bordet', 'Istu lauda', 'Sett deg ved bordet'],
  ['Hae päivän bonus', 'Get the daily bonus', 'Hämta dagens bonus', 'Võta päevaboonus', 'Hent dagens bonus'],
  ['Pyöräytetty tänään', 'Spun today', 'Snurrat i dag', 'Täna keerutatud', 'Spunnet i dag'],
  ['Hae peliä', 'Search games', 'Sök spel', 'Otsi mängu', 'Søk etter spill'],
  ['Esimerkiksi Plinko', 'For example Plinko', 'Till exempel Plinko', 'Näiteks Plinko', 'For eksempel Plinko'],
  ['Pelikategoriat', 'Game categories', 'Spelkategorier', 'Mängukategooriad', 'Spillkategorier'],
  ['Kaikki', 'All', 'Alla', 'Kõik', 'Alle'],
  ['Slotit', 'Slots', 'Slots', 'Slotid', 'Automater'],
  ['Pöytäpelit', 'Table games', 'Bordsspel', 'Lauamängud', 'Bordspill'],
  ['Pikapelit', 'Quick games', 'Snabbspel', 'Kiirmängud', 'Hurtigspill'],
  ['Bonukset', 'Bonuses', 'Bonusar', 'Boonused', 'Bonuser'],
  ['Suosittu', 'Popular', 'Populär', 'Populaarne', 'Populær'],
  ['Uusi', 'New', 'Ny', 'Uus', 'Ny'],
  ['Löytyi {0} peliä', '{0} games found', '{0} spel hittades', 'Leiti {0} mängu', 'Fant {0} spill'],
  ['Ei osumia', 'No matches', 'Inga träffar', 'Tulemusi pole', 'Ingen treff'],
  ['Suosikkisi', 'Your favourites', 'Dina favoriter', 'Sinu lemmikud', 'Dine favoritter'],
  ['Suosituimmat pelit', 'Most popular games', 'Populäraste spelen', 'Populaarseimad mängud', 'Mest populære spill'],
  ['Uudet pelit', 'New games', 'Nya spel', 'Uued mängud', 'Nye spill'],
  ['Kaikki pelit', 'All games', 'Alla spel', 'Kõik mängud', 'Alle spill'],
  ['Tulostaulu', 'Leaderboard', 'Topplista', 'Edetabel', 'Toppliste'],
  ['Päivän pyörä antaa ilmaisen pyöräytyksen kerran päivässä, ja seitsemän päivän putki tuplaa palkinnon. VIP-tasosi on', 'The daily wheel gives one free spin a day, and a seven-day streak doubles the prize. Your VIP level is', 'Dagens hjul ger ett gratissnurr om dagen, och sju dagar i rad dubblar vinsten. Din VIP-nivå är', 'Päevaratas annab ühe tasuta keerutuse päevas ja seitsmepäevane seeria kahekordistab auhinna. Sinu VIP-tase on', 'Dagens hjul gir ett gratisspinn om dagen, og sju dager på rad dobler premien. VIP-nivået ditt er'],
  ['Pyöräytä päivän pyörää', 'Spin the daily wheel', 'Snurra dagens hjul', 'Keeruta päevaratast', 'Spinn dagens hjul'],
  ['Katso päiväputki', 'See your streak', 'Se din svit', 'Vaata oma seeriat', 'Se rekken din'],
  ['Tämän laitteen pelaajat saldon mukaan. Yhteinen tulostaulu vaatii palvelimen, jota pelissä ei vielä ole.', 'Players on this device by balance. A shared leaderboard needs a server, which the game does not have yet.', 'Spelare på den här enheten efter saldo. En gemensam topplista kräver en server, som spelet inte har ännu.', 'Selle seadme mängijad saldo järgi. Ühine edetabel vajab serverit, mida mängul veel pole.', 'Spillere på denne enheten etter saldo. En felles toppliste krever en server, som spillet ikke har ennå.'],
  ['Poista suosikeista: {0}', 'Remove from favourites: {0}', 'Ta bort från favoriter: {0}', 'Eemalda lemmikutest: {0}', 'Fjern fra favoritter: {0}'],
  ['Lisää suosikkeihin: {0}', 'Add to favourites: {0}', 'Lägg till i favoriter: {0}', 'Lisa lemmikutesse: {0}', 'Legg til i favoritter: {0}'],
  ['Ehdot.', 'Terms.', 'Villkor.', 'Tingimused.', 'Vilkår.'],
  ['Tämä on demopeli. Pelissä käytetään vain pelirahaa, jolla ei ole rahallista arvoa eikä sitä voi vaihtaa rahaksi tai palkinnoiksi.', 'This is a demo game. It uses play money only, which has no monetary value and cannot be exchanged for money or prizes.', 'Det här är ett demospel. Det använder bara låtsaspengar, som saknar värde och inte kan bytas mot pengar eller priser.', 'See on demomäng. Kasutatakse ainult mänguraha, millel pole rahalist väärtust ja mida ei saa vahetada raha ega auhindade vastu.', 'Dette er et demospill. Det bruker bare lekepenger, som ikke har noen verdi og ikke kan byttes mot penger eller premier.'],
  ['Vastuullinen pelaaminen.', 'Responsible gaming.', 'Ansvarsfullt spelande.', 'Vastutustundlik mängimine.', 'Ansvarlig spilling.'],
  ['Pelaa huvin vuoksi ja pidä taukoja.', 'Play for fun and take breaks.', 'Spela för nöjes skull och ta pauser.', 'Mängi lõbu pärast ja tee pause.', 'Spill for moro skyld og ta pauser.'],
  ['Yhteystiedot.', 'Contact.', 'Kontakt.', 'Kontakt.', 'Kontakt.'],
  ['Yhteystietoja ei ole vielä lisätty.', 'Contact details have not been added yet.', 'Kontaktuppgifter har inte lagts till ännu.', 'Kontaktandmeid pole veel lisatud.', 'Kontaktopplysninger er ikke lagt til ennå.'],
  // Catalogue
  ['Miinat', 'Mines', 'Minor', 'Miinid', 'Miner'],
  ['Noppa', 'Dice', 'Tärning', 'Täring', 'Terning'],
  ['Päivän pyörä', 'Daily wheel', 'Dagens hjul', 'Päevaratas', 'Dagens hjul'],
  ['Amerikkalainen ruletti', 'American roulette', 'Amerikansk roulette', 'Ameerika rulett', 'Amerikansk rulett'],
  ['Videopokeri', 'Video poker', 'Videopoker', 'Videopokker', 'Videopoker'],
  ['Onnenpyörä', 'Wheel of fortune', 'Lyckohjul', 'Õnneratas', 'Lykkehjul'],
  ['1–5 kättä, opastus', '1–5 hands, with coaching', '1–5 händer, med guide', '1–5 kätt, juhendiga', '1–5 hender, med veiledning'],
  ['Eurooppalainen, 0–36', 'European, 0–36', 'Europeisk, 0–36', 'Euroopa, 0–36', 'Europeisk, 0–36'],
  ['Nosta ennen romahdusta', 'Cash out before the crash', 'Ta ut före kraschen', 'Võta välja enne krahhi', 'Ta ut før krasjet'],
  ['Kuula ja kertoimet', 'A ball and multipliers', 'En kula och multiplikatorer', 'Kuul ja kordajad', 'En kule og multiplikatorer'],
  ['Vältä miinat, nosta voitto', 'Avoid the mines, cash out', 'Undvik minorna, ta ut vinsten', 'Väldi miine, võta võit', 'Unngå minene, ta ut gevinsten'],
  ['Valitse oma voittoraja', 'Pick your own win line', 'Välj din egen vinstgräns', 'Vali oma võidupiir', 'Velg din egen vinnergrense'],
  ['Ilmainen päiväbonus', 'Free daily bonus', 'Gratis dagsbonus', 'Tasuta päevaboonus', 'Gratis dagsbonus'],
  ['Slotti, 9 voittolinjaa', 'Slot, 9 paylines', 'Slot, 9 vinstlinjer', 'Slot, 9 võiduliini', 'Automat, 9 vinnerlinjer'],
  ['Tulossa', 'Coming soon', 'Kommer snart', 'Tulekul', 'Kommer snart'],
  ['Saldon täyttö', 'Balance refill', 'Påfyllning av saldo', 'Saldo täitmine', 'Påfyll av saldo'],
  ['Tapahtumabonus', 'Event bonus', 'Händelsebonus', 'Sündmuseboonus', 'Hendelsesbonus'],
  ['Bonuspeli', 'Bonus game', 'Bonusspel', 'Boonusmäng', 'Bonusspill'],
  ['Kultakuume', 'Gold Rush'], ['Faaraon aarre', "Pharaoh's Treasure"], ['Viikinkien saalis', 'Viking Loot'], ['Viidakon kuningas', 'Jungle King'],
  ['Tähtien takana', 'Beyond the Stars'], ['Hedelmäkori', 'Fruit Basket'], ['Merirosvojen lahti', "Pirates' Cove"], ['Lohikäärmeen luola', "Dragon's Lair"],
  ['Karkkimaa', 'Candy Land'], ['Noidan yö', "Witch's Night"], ['Savannin ilta', 'Savannah Sunset'], ['Jäinen pohjola', 'Frozen North'],
  ['Rock-ilta', 'Rock Night'], ['Ritarien turnajaiset', "Knights' Tournament"], ['Neonyö', 'Neon Night'], ['Onnen puutarha', 'Lucky Garden'],
  ['Dinojen laakso', 'Dino Valley'], ['Samurain tie', 'Way of the Samurai'], ['Suuri sirkus', 'Grand Circus'],
  // Slots
  ['Kelat pyörivät', 'The reels are spinning', 'Hjulen snurrar', 'Rullid keerlevad', 'Hjulene spinner'],
  ['Kelat', 'Reels', 'Hjul', 'Rullid', 'Hjul'],
  ['Pyörii…', 'Spinning…', 'Snurrar…', 'Keerleb…', 'Spinner…'],
  ['Voitit {0} ({1} linjaa)', 'You won {0} ({1} lines)', 'Du vann {0} ({1} linjer)', 'Võitsid {0} ({1} liini)', 'Du vant {0} ({1} linjer)'],
  ['Ei voittoa tällä kertaa', 'No win this time', 'Ingen vinst den här gången', 'Seekord võitu ei tulnud', 'Ingen gevinst denne gangen'],
  ['Valitse panos ja pyöräytä', 'Pick a bet and spin', 'Välj insats och snurra', 'Vali panus ja keeruta', 'Velg innsats og spinn'],
  ['Panos per pyöräytys', 'Bet per spin', 'Insats per snurr', 'Panus keerutuse kohta', 'Innsats per spinn'],
  ['Pyöräytä kelat', 'Spin the reels', 'Snurra hjulen', 'Keeruta rulle', 'Spinn hjulene'],
  ['Voittotaulukko', 'Paytable', 'Vinsttabell', 'Võidutabel', 'Gevinsttabell'],
  // Hold & Win bonus
  ['Slotti, 9 linjaa ja Hold & Win -bonus', 'Slot, 9 lines and Hold & Win bonus', 'Slot, 9 linjer och Hold & Win-bonus', 'Slot, 9 liini ja Hold & Win boonus', 'Slot, 9 linjer og Hold & Win-bonus'],
  ['Kelat ja {0} kultakolikkoa', 'Reels and {0} gold coins', 'Hjul och {0} guldmynt', 'Rullid ja {0} kuldmünti', 'Hjul og {0} gullmynter'],
  ['Bonuspelin ruudukko, {0} kolikkoa', 'Bonus grid, {0} coins', 'Bonusrutnät, {0} mynt', 'Boonusruudustik, {0} münti', 'Bonusrutenett, {0} mynter'],
  ['Pyöräytyksiä jäljellä', 'Respins left', 'Snurr kvar', 'Keerutusi jäänud', 'Spinn igjen'],
  ['Koossa', 'Collected', 'Samlat', 'Kogutud', 'Samlet'],
  ['{0} kolikkoa. Kuusi käynnistää bonuspelin.', '{0} coins. Six start the bonus game.', '{0} mynt. Sex startar bonusspelet.', '{0} münti. Kuus käivitab boonusmängu.', '{0} mynter. Seks starter bonusspillet.'],
  ['Bonuspeli! {0} kolikkoa lukittu.', 'Bonus game! {0} coins locked.', 'Bonusspel! {0} mynt låsta.', 'Boonusmäng! {0} münti lukustatud.', 'Bonusspill! {0} mynter låst.'],
  ['Uusi kolikko! Pyöräytykset palasivat kolmeen.', 'New coin! Respins are back to three.', 'Nytt mynt! Du har tre snurr igen.', 'Uus münt! Keerutusi on jälle kolm.', 'Ny mynt! Du har tre spinn igjen.'],
  ['Ei kolikkoa. Pyöräytyksiä jäljellä {0}.', 'No coin. {0} respins left.', 'Inget mynt. {0} snurr kvar.', 'Münti ei tulnud. Keerutusi jäänud {0}.', 'Ingen mynt. {0} spinn igjen.'],
  ['Bonuspeli maksoi {0}', 'The bonus game paid {0}', 'Bonusspelet gav {0}', 'Boonusmäng maksis {0}', 'Bonusspillet ga {0}'],
  ['Täysi ruudukko! Kaikki kolikot tuplattiin.', 'Full grid! Every coin was doubled.', 'Fullt rutnät! Alla mynt dubblades.', 'Täis ruudustik! Kõik mündid kahekordistati.', 'Fullt rutenett! Alle mynter ble doblet.'],
  ['Ohita', 'Skip', 'Hoppa över', 'Jäta vahele', 'Hopp over'],
  ['Jatka peliä', 'Continue', 'Fortsätt spela', 'Jätka mängu', 'Fortsett å spille'],
  ['Osta bonuspeli · {0}', 'Buy the bonus · {0}', 'Köp bonusspelet · {0}', 'Osta boonusmäng · {0}', 'Kjøp bonusspillet · {0}'],
  ['Hold & Win -bonus', 'Hold & Win bonus', 'Hold & Win-bonus', 'Hold & Win boonus', 'Hold & Win-bonus'],
  ['Jokaisessa ruudussa voi olla kultakolikko. Kuusi tai useampi kolikkoa samalla pyöräytyksellä käynnistää bonuspelin, keskimäärin kerran {0} pyöräytyksessä. Kolikot lukittuvat ja saat kolme uusintapyöräytystä. Jokainen uusi kolikko palauttaa pyöräytykset kolmeen. Täysi ruudukko tuplaa kaikki kolikot.', 'Every position can carry a gold coin. Six or more coins on one spin start the bonus game, on average once in {0} spins. The coins lock and you get three respins. Every new coin sets the respins back to three. A full grid doubles every coin.', 'Varje ruta kan ha ett guldmynt. Sex eller fler mynt på samma snurr startar bonusspelet, i snitt en gång på {0} snurr. Mynten låses och du får tre nya snurr. Varje nytt mynt ger tre snurr igen. Ett fullt rutnät dubblar alla mynt.', 'Igas ruudus võib olla kuldmünt. Kuus või enam münti ühel keerutusel käivitab boonusmängu, keskmiselt kord {0} keerutuse kohta. Mündid lukustuvad ja saad kolm lisakeerutust. Iga uus münt annab jälle kolm keerutust. Täis ruudustik kahekordistab kõik mündid.', 'Hver rute kan ha en gullmynt. Seks eller flere mynter på samme spinn starter bonusspillet, i snitt én gang per {0} spinn. Myntene låses og du får tre nye spinn. Hver ny mynt gir tre spinn igjen. Et fullt rutenett dobler alle mynter.'],
  ['Kolikon arvo on 0,2–5 × panos tai jackpot. Grand-kolikko maksaa 1 000 000 × panoksen, ja sellainen osuu keskimäärin kerran {0} miljoonassa pyöräytyksessä. Bonuspelin voi myös ostaa hintaan {1} × panos; ostettu peli alkaa kuudella kolikolla.', 'A coin is worth 0.2–5 × the bet or a jackpot. The Grand coin pays 1,000,000 × the bet and lands on average once in {0} million spins. You can also buy the bonus game for {1} × the bet; a bought game starts with six coins.', 'Ett mynt är värt 0,2–5 × insatsen eller en jackpott. Grand-myntet ger 1 000 000 × insatsen och kommer i snitt en gång på {0} miljoner snurr. Du kan också köpa bonusspelet för {1} × insatsen; ett köpt spel börjar med sex mynt.', 'Mündi väärtus on 0,2–5 × panus või jackpot. Grand-münt maksab 1 000 000 × panuse ja tuleb keskmiselt kord {0} miljoni keerutuse kohta. Boonusmängu saab ka osta hinnaga {1} × panus; ostetud mäng algab kuue mündiga.', 'En mynt er verdt 0,2–5 × innsatsen eller en jackpot. Grand-mynten gir 1 000 000 × innsatsen og kommer i snitt én gang per {0} millioner spinn. Du kan også kjøpe bonusspillet for {1} × innsatsen; et kjøpt spill starter med seks mynter.'],
  ['Palautus: peruspeli {0} %, bonus {1} %, yhteensä {2} %. Ostetun bonuksen palautus on {3} %.', 'Return: base game {0}%, bonus {1}%, total {2}%. A bought bonus returns {3}%.', 'Återbetalning: grundspel {0} %, bonus {1} %, totalt {2} %. Ett köpt bonusspel ger {3} %.', 'Tagasimakse: põhimäng {0} %, boonus {1} %, kokku {2} %. Ostetud boonuse tagasimakse on {3} %.', 'Tilbakebetaling: grunnspill {0} %, bonus {1} %, totalt {2} %. Et kjøpt bonusspill gir {3} %.'],
  // Slot bonus games (Finnish, English and Swedish; the other languages fall back to English)
  ["Slotti, 9 linjaa ja bonuspeli", "Slot, 9 lines and a bonus game", "Slot, 9 linjer och bonusspel", "", ""],
  ["Yksi bonusmerkki. Kolme käynnistää bonuspelin.", "One bonus token. Three start the bonus game.", "Ett bonusmärke. Tre startar bonusspelet.", "", ""],
  ["{0} bonusmerkkiä. Kolme käynnistää bonuspelin.", "{0} bonus tokens. Three start the bonus game.", "{0} bonusmärken. Tre startar bonusspelet.", "", ""],
  ["Bonuspeli alkaa: {0}", "Bonus game: {0}", "Bonusspelet börjar: {0}", "", ""],
  ["+{0} lisäkierrosta!", "+{0} extra spins!", "+{0} extra snurr!", "", ""],
  ["Ilmaiskierros {0}/{1}", "Free spin {0}/{1}", "Gratissnurr {0}/{1}", "", ""],
  ["Napauta ruutua", "Tap a tile", "Tryck på en ruta", "", ""],
  ["Tuplaa ({0} jäljellä)", "Double ({0} left)", "Dubbla ({0} kvar)", "", ""],
  ["Kuittaa {0}", "Collect {0}", "Ta ut {0}", "", ""],
  ["Tuplaus onnistui!", "Doubled!", "Dubblingen lyckades!", "", ""],
  ["Tuplaus epäonnistui. Palkinto meni.", "The double failed. The prize is gone.", "Dubblingen misslyckades. Vinsten försvann.", "", ""],
  ["Bonuspeli: {0}", "Bonus game: {0}", "Bonusspel: {0}", "", ""],
  ["Erikoiskuva", "Special symbol", "Specialsymbol", "", ""],
  ["Kolme {0}-merkkiä samalla pyöräytyksellä käynnistää bonuspelin, keskimäärin kerran {1} pyöräytyksessä. Bonuksen keskivoitto on {2} × panos, ja voitto on enintään {3} × panos. Bonuksen voi myös ostaa hintaan {4} × panos.", "Three {0} tokens on one spin start the bonus game, on average once in {1} spins. The bonus pays {2} × the bet on average and at most {3} × the bet. You can also buy it for {4} × the bet.", "Tre {0}-märken på samma snurr startar bonusspelet, i snitt en gång på {1} snurr. Bonusen ger i snitt {2} × insatsen och som mest {3} × insatsen. Du kan också köpa den för {4} × insatsen.", "", ""],
  ["Palautus: peruspeli {0} %, bonus {1} %, yhteensä {2} %.", "Return: base game {0}%, bonus {1}%, total {2}%.", "Återbetalning: grundspel {0} %, bonus {1} %, totalt {2} %.", "", ""],
  ["Kirjan kierrokset", "Book Spins", "Bokens snurr", "", ""],
  ["Ryöstöretki", "The Raid", "Plundringståget", "", ""],
  ["Leijonan kierrokset", "Lion Spins", "Lejonets snurr", "", ""],
  ["Raketin nousu", "Rocket Climb", "Raketens uppstigning", "", ""],
  ["Hedelmäkierrokset", "Fruit Spins", "Fruktsnurr", "", ""],
  ["Aarrearkut", "Treasure Chests", "Skattkistorna", "", ""],
  ["Lohikäärmeen tuli", "Dragon Fire", "Drakens eld", "", ""],
  ["Karkkisade", "Candy Rain", "Godisregn", "", ""],
  ["Noidan pata", "Witch's Cauldron", "Häxans kittel", "", ""],
  ["Savannin polku", "Savannah Trail", "Savannens stig", "", ""],
  ["Jäätyvät villit", "Frozen Wilds", "Frusna wilds", "", ""],
  ["Kolmikärjen kierrokset", "Trident Spins", "Treuddens snurr", "", ""],
  ["Levylautanen", "The Turntable", "Skivtallriken", "", ""],
  ["Turnajaiset", "The Tournament", "Tornerspelet", "", ""],
  ["Tuplaa tai kuittaa", "Double or Collect", "Dubbla eller ta ut", "", ""],
  ["Kukkaloisto", "Full Bloom", "Blomsterprakt", "", ""],
  ["Dinon munat", "Dino Eggs", "Dinoäggen", "", ""],
  ["Kirsikankukat", "Cherry Blossoms", "Körsbärsblommor", "", ""],
  ["{0} ilmaiskierrosta. Yksi kuva valitaan erikoiskuvaksi. Kun se osuu kolmelle, neljälle tai viidelle kelalle, se laajenee ja maksaa {1}, {2} tai {3} × panos. Kaksi bonusmerkkiä samalla kierroksella antaa {4} lisäkierrosta.", "{0} free spins. One symbol is chosen as the special symbol. When it lands on three, four or five reels it expands and pays {1}, {2} or {3} × the bet. Two bonus tokens on one spin give {4} extra spins.", "{0} gratissnurr. En symbol väljs till specialsymbol. När den landar på tre, fyra eller fem hjul expanderar den och ger {1}, {2} eller {3} × insatsen. Två bonusmärken på samma snurr ger {4} extra snurr.", "", ""],
  ["Viikingit hyökkäävät, kunnes kolme hyökkäystä epäonnistuu. Jokainen voitto maksaa enemmän kuin edellinen.", "The Vikings attack until three attacks fail. Every win pays more than the one before.", "Vikingarna anfaller tills tre anfall misslyckas. Varje seger ger mer än den förra.", "", ""],
  ["{0} ilmaiskierrosta. Kokonaan villi kela aloittaa viimeiseltä kelalta ja kävelee joka kierroksella yhden kelan vasemmalle.", "{0} free spins. A fully wild reel starts on the last reel and walks one reel to the left on every spin.", "{0} gratissnurr. Ett helt wild-hjul börjar på sista hjulet och vandrar ett hjul åt vänster för varje snurr.", "", ""],
  ["Raketti nousee kerroin kerrallaan, kunnes moottori sammuu. Saat korkeimman saavutetun kertoimen.", "The rocket climbs one multiplier at a time until the engine cuts out. You get the highest multiplier it reached.", "Raketen stiger en multiplikator i taget tills motorn slocknar. Du får den högsta multiplikatorn den nådde.", "", ""],
  ["{0} ilmaiskierrosta. Kaikki voitot kerrotaan kahdella. Kaksi bonusmerkkiä samalla kierroksella antaa {1} lisäkierrosta.", "{0} free spins. Every win is doubled. Two bonus tokens on one spin give {1} extra spins.", "{0} gratissnurr. Alla vinster dubblas. Två bonusmärken på samma snurr ger {1} extra snurr.", "", ""],
  ["Avaa arkkuja, kunnes vastaan tulee pääkallo. Saat kaikki sitä ennen avatut aarteet.", "Open chests until you hit a skull. You keep every treasure opened before it.", "Öppna kistor tills du hittar en dödskalle. Du behåller alla skatter du öppnat innan dess.", "", ""],
  ["{0} ilmaiskierrosta. Kerroin kasvaa joka kierroksella: ×1, ×2, ×3 ja niin edelleen.", "{0} free spins. The multiplier grows every spin: ×1, ×2, ×3 and so on.", "{0} gratissnurr. Multiplikatorn växer för varje snurr: ×1, ×2, ×3 och så vidare.", "", ""],
  ["Viisi karkkia putoaa purkkeihin. Jokainen purkki maksaa oman kertoimensa, reunimmaiset eniten.", "Five candies fall into jars. Every jar pays its own multiplier, the outer ones the most.", "Fem godisar faller ner i burkar. Varje burk ger sin egen multiplikator, de yttersta mest.", "", ""],
  ["Avaa pulloja, kunnes löydät kolme samaa. Mini maksaa {0}, Minor {1}, Major {2} ja Grand {3} × panos.", "Open bottles until you find three of a kind. Mini pays {0}, Minor {1}, Major {2} and Grand {3} × the bet.", "Öppna flaskor tills du hittar tre lika. Mini ger {0}, Minor {1}, Major {2} och Grand {3} × insatsen.", "", ""],
  ["Noppa vie sinua polkua pitkin. Saat jokaisen ruudun, jolle pysähdyt, ja maalissa odottaa loppupalkinto.", "A die moves you along the trail. You collect every tile you stop on, and a final prize waits at the finish.", "En tärning flyttar dig längs stigen. Du får varje ruta du stannar på, och i mål väntar ett slutpris.", "", ""],
  ["{0} ilmaiskierrosta. Jokainen keloille osuva villi kuva jäätyy paikalleen ja pysyy siinä bonuksen loppuun asti.", "{0} free spins. Every wild that lands freezes in place and stays there until the bonus ends.", "{0} gratissnurr. Varje wild som landar fryser fast och stannar kvar tills bonusen är slut.", "", ""],
  ["{0} ilmaiskierrosta. Jokainen villi kuva laajenee koko kelan korkuiseksi.", "{0} free spins. Every wild grows to cover its whole reel.", "{0} gratissnurr. Varje wild växer och täcker hela sitt hjul.", "", ""],
  ["Ulkokehä pyörähtää kerran. Tähti vie sisäkehälle, jossa palkinnot ovat paljon suurempia.", "The outer ring spins once. A star takes you to the inner ring, where the prizes are much bigger.", "Den yttre ringen snurrar en gång. En stjärna tar dig till den inre ringen, där vinsterna är mycket större.", "", ""],
  ["Ritarisi ratsastaa turnauksessa kierros kerrallaan. Mitä pidemmälle hän pääsee, sitä suurempi palkinto, ja mestari saa pääpalkinnon.", "Your knight rides through the tournament one round at a time. The further he gets, the bigger the prize, and the champion takes the top prize.", "Din riddare rider genom turneringen en omgång i taget. Ju längre han kommer, desto större pris, och mästaren får högsta vinsten.", "", ""],
  ["Saat palkinnon ja voit tuplata sen enintään {0} kertaa. Tuplaus onnistuu joka toisella kerralla; jos se epäonnistuu, palkinto menee.", "You get a prize and may double it up to {0} times. A double works every other time; if it fails, the prize is gone.", "Du får en vinst och kan dubbla den upp till {0} gånger. En dubbling lyckas varannan gång; misslyckas den försvinner vinsten.", "", ""],
  ["{0} ilmaiskierrosta, joilla keloilla on vain kuusi arvokkainta kuvaa. Kaksi bonusmerkkiä samalla kierroksella antaa {1} lisäkierrosta.", "{0} free spins with only the six most valuable symbols on the reels. Two bonus tokens on one spin give {1} extra spins.", "{0} gratissnurr med bara de sex mest värdefulla symbolerna på hjulen. Två bonusmärken på samma snurr ger {1} extra snurr.", "", ""],
  ["Valitse kolme munaa yhdeksästä. Saat niiden palkinnot, ja kultainen muna tuplaa kaiken.", "Pick three eggs out of nine. You get their prizes, and the golden egg doubles everything.", "Välj tre ägg av nio. Du får deras vinster, och guldägget dubblar allt.", "", ""],
  ["{0} ilmaiskierrosta. Jokainen keloille osuva kirsikankukka maksaa heti {1} × panos, ja voittolinjat maksavat molempiin suuntiin.", "{0} free spins. Every cherry blossom that lands pays {1} × the bet at once, and lines pay both ways.", "{0} gratissnurr. Varje körsbärsblomma som landar ger direkt {1} × insatsen, och linjerna betalar åt båda håll.", "", ""],
  ["Pyörä pyörähtää kerran ja maksaa sen kertoimen, johon valo pysähtyy.", "The wheel spins once and pays the multiplier the light stops on.", "Hjulet snurrar en gång och ger den multiplikator där ljuset stannar.", "", ""],
  // Newer slot game types (Finnish, English and Swedish; the other languages fall back to English)
  ["Ryhmävoitot 7×7, kuvat putoavat", "Cluster wins 7×7, symbols fall", "Klustervinster 7×7, symboler faller", "", ""],
  ["Maksaa missä vain, kasvava kerroin", "Pays anywhere, growing multiplier", "Betalar var som helst, växande multiplikator", "", ""],
  ["243 voittotapaa ja bonuspeli", "243 ways to win and a bonus game", "243 sätt att vinna och bonusspel", "", ""],
  ["3 kelaa, 5 linjaa ja kerroinkela", "3 reels, 5 lines and a multiplier reel", "3 hjul, 5 linjer och multiplikatorhjul", "", ""],
  ["Lataus", "Charge", "Laddning", "", ""],
  ["Kerroinkela", "Multiplier reel", "Multiplikatorhjul", "", ""],
  ["243 voittotapaa", "243 ways to win", "243 sätt att vinna", "", ""],
  ["Voitit {0}", "You won {0}", "Du vann {0}", "", ""],
  ["Iso voitto", "Big win", "Storvinst", "", ""],
  ["Megavoitto", "Mega win", "Megavinst", "", ""],
  ["Jättivoitto", "Giant win", "Jättevinst", "", ""],
  ["panos", "the bet", "insatsen", "", ""],
  ["Peruspelin palautus on {0} %.", "The base game returns {0}%.", "Grundspelets återbetalning är {0} %.", "", ""],
  ["Viisi tai useampi sama kuva vierekkäin on ryhmä, joka voittaa. Voittaneet kuvat katoavat ja uusia putoaa tilalle, joten samalla pyöräytyksellä voi voittaa monta kertaa. Kun yksi pyöräytys on poistanut {0} kuvaa, lataus purkautuu kerran: yksi kuvalaji poistetaan ruudukosta ja putoaminen jatkuu. Taulukko näyttää voiton ryhmän koon mukaan.", "Five or more of the same symbol touching each other form a cluster that wins. Winning symbols vanish and new ones fall in, so one spin can win many times. When one spin has cleared {0} symbols, the charge bursts once: one kind of symbol is removed from the grid and the falling goes on. The table shows the win by cluster size.", "Fem eller fler likadana symboler intill varandra bildar ett kluster som vinner. Vinnande symboler försvinner och nya faller ner, så ett snurr kan vinna många gånger. När ett snurr har rensat {0} symboler urladdas laddningen en gång: en symbolsort tas bort från rutnätet och fallandet fortsätter. Tabellen visar vinsten efter klustrets storlek.", "", ""],
  ["Kuvan paikalla ei ole väliä: {0} tai useampi samaa kuvaa missä tahansa voittaa. Voittaneet kuvat katoavat ja uusia putoaa tilalle. Kerroin nousee yhdellä jokaisesta putoamisesta: ensimmäinen voitto ×1, seuraava ×2, sitten ×3 ja niin edelleen.", "It does not matter where a symbol lands: {0} or more of the same symbol anywhere win. Winning symbols vanish and new ones fall in. The multiplier goes up by one with every tumble: the first win ×1, the next ×2, then ×3 and so on.", "Det spelar ingen roll var en symbol landar: {0} eller fler av samma symbol var som helst vinner. Vinnande symboler försvinner och nya faller ner. Multiplikatorn ökar med ett för varje fall: första vinsten ×1, nästa ×2, sedan ×3 och så vidare.", "", ""],
  ["Voittolinjoja ei ole. Sama kuva kolmella, neljällä tai viidellä vierekkäisellä kelalla vasemmalta alkaen voittaa, olipa se millä rivillä tahansa, ja jokainen eri tapa maksetaan erikseen. Tähti korvaa minkä tahansa kuvan keloilla 2–5. Taulukko näyttää yhden tavan voiton.", "There are no paylines. The same symbol on three, four or five neighbouring reels from the left wins on any row, and every different way is paid separately. The star replaces any symbol on reels 2–5. The table shows the win for one way.", "Det finns inga vinstlinjer. Samma symbol på tre, fyra eller fem hjul intill varandra från vänster vinner oavsett rad, och varje sätt betalas separat. Stjärnan ersätter vilken symbol som helst på hjul 2–5. Tabellen visar vinsten för ett sätt.", "", ""],
  ["Kolme kelaa ja viisi linjaa: kolme vaakariviä ja kaksi lävistäjää. Kolme samaa kuvaa linjalla voittaa, ja tähti korvaa minkä tahansa kuvan. Neljäs kela näyttää kertoimen ×1, ×2, ×3 tai ×5, jolla pyöräytyksen voitot kerrotaan.", "Three reels and five lines: three rows and two diagonals. Three of the same symbol on a line win, and the star replaces any symbol. A fourth reel shows a multiplier of ×1, ×2, ×3 or ×5 that the wins of the spin are multiplied by.", "Tre hjul och fem linjer: tre rader och två diagonaler. Tre likadana symboler på en linje vinner, och stjärnan ersätter vilken symbol som helst. Ett fjärde hjul visar en multiplikator på ×1, ×2, ×3 eller ×5 som snurrets vinster multipliceras med.", "", ""],
  ['Äänitehosteet', 'Sound effects', 'Ljudeffekter', 'Heliefektid', 'Lydeffekter'],
  ['Yhdeksän voittolinjaa, linjapanos {0}. Voitto maksetaan vasemmalta alkaen kolmesta, neljästä tai viidestä samasta kuvasta. {1} korvaa minkä tahansa kuvan.', 'Nine paylines, line bet {0}. A win pays from the left for three, four or five of the same symbol. {1} stands in for any symbol.', 'Nio vinstlinjer, linjeinsats {0}. Vinst betalas från vänster för tre, fyra eller fem likadana symboler. {1} ersätter vilken symbol som helst.', 'Üheksa võiduliini, liinipanus {0}. Võit makstakse vasakult kolme, nelja või viie sama sümboli eest. {1} asendab mis tahes sümbolit.', 'Ni vinnerlinjer, linjeinnsats {0}. Gevinst betales fra venstre for tre, fire eller fem like symboler. {1} erstatter hvilket som helst symbol.'],
  ['Kuva', 'Symbol', 'Symbol', 'Sümbol', 'Symbol'],
  // Quick games
  ['Panos', 'Bet', 'Insats', 'Panus', 'Innsats'],
  ['Heitä noppaa', 'Roll the dice', 'Kasta tärningen', 'Veereta täringut', 'Kast terningen'],
  ['Voitat, kun heitto jää rajan alle', 'You win when the roll lands under the line', 'Du vinner när kastet hamnar under gränsen', 'Võidad, kui vise jääb piirist alla', 'Du vinner når kastet havner under grensen'],
  ['Heitto {0} · voitit {1}', 'Roll {0} · you won {1}', 'Kast {0} · du vann {1}', 'Vise {0} · võitsid {1}', 'Kast {0} · du vant {1}'],
  ['Heitto {0} · ei voittoa', 'Roll {0} · no win', 'Kast {0} · ingen vinst', 'Vise {0} · võitu pole', 'Kast {0} · ingen gevinst'],
  ['Voittoraja: alle {0}', 'Win line: under {0}', 'Vinstgräns: under {0}', 'Võidupiir: alla {0}', 'Vinnergrense: under {0}'],
  ['Voiton todennäköisyys', 'Chance to win', 'Vinstchans', 'Võidu tõenäosus', 'Vinnersjanse'],
  ['Kerroin', 'Multiplier', 'Multiplikator', 'Kordaja', 'Multiplikator'],
  ['Voitto tällä panoksella', 'Win with this bet', 'Vinst med den här insatsen', 'Võit selle panusega', 'Gevinst med denne innsatsen'],
  ['Avaa ruutuja ja nosta voitto ennen miinaa', 'Open squares and cash out before a mine', 'Öppna rutor och ta ut vinsten före en mina', 'Ava ruute ja võta võit välja enne miini', 'Åpne ruter og ta ut gevinsten før en mine'],
  ['Osuit miinaan', 'You hit a mine', 'Du träffade en mina', 'Tabasid miini', 'Du traff en mine'],
  ['Nostit {0}', 'You cashed out {0}', 'Du tog ut {0}', 'Võtsid välja {0}', 'Du tok ut {0}'],
  ['Kerroin {0} · seuraava {1}', 'Multiplier {0} · next {1}', 'Multiplikator {0} · nästa {1}', 'Kordaja {0} · järgmine {1}', 'Multiplikator {0} · neste {1}'],
  ['Nosta {0}', 'Cash out {0}', 'Ta ut {0}', 'Võta välja {0}', 'Ta ut {0}'],
  ['Miinojen määrä', 'Number of mines', 'Antal minor', 'Miinide arv', 'Antall miner'],
  ['Aloita kierros', 'Start the round', 'Starta rundan', 'Alusta vooru', 'Start runden'],
  ['Ruutu {0}, {1}', 'Square {0}, {1}', 'Ruta {0}, {1}', 'Ruut {0}, {1}', 'Rute {0}, {1}'],
  ['suljettu', 'closed', 'stängd', 'suletud', 'lukket'],
  ['miina', 'mine', 'mina', 'miin', 'mine'],
  ['turvallinen', 'safe', 'säker', 'ohutu', 'trygg'],
  ['Kuula putoaa…', 'The ball is falling…', 'Kulan faller…', 'Kuul kukub…', 'Kula faller…'],
  ['Pudota kuula ja katso mihin se osuu', 'Drop the ball and see where it lands', 'Släpp kulan och se var den landar', 'Lase kuul alla ja vaata, kuhu see maandub', 'Slipp kula og se hvor den lander'],
  ['Kerroin {0} · sait {1}', 'Multiplier {0} · you got {1}', 'Multiplikator {0} · du fick {1}', 'Kordaja {0} · said {1}', 'Multiplikator {0} · du fikk {1}'],
  ['Riskitaso', 'Risk level', 'Risknivå', 'Riskitase', 'Risikonivå'],
  ['Matala', 'Low', 'Låg', 'Madal', 'Lav'],
  ['Keski', 'Medium', 'Medel', 'Keskmine', 'Middels'],
  ['Korkea', 'High', 'Hög', 'Kõrge', 'Høy'],
  ['Pudota kuula', 'Drop the ball', 'Släpp kulan', 'Lase kuul alla', 'Slipp kula'],
  ['Plinko-lauta', 'Plinko board', 'Plinkobräde', 'Plinko laud', 'Plinkobrett'],
  ['Kerroin nousee, kunnes se romahtaa', 'The multiplier climbs until it crashes', 'Multiplikatorn stiger tills den kraschar', 'Kordaja tõuseb, kuni see kukub', 'Multiplikatoren stiger til den krasjer'],
  ['Nyt nostettavissa {0}', 'Cash out now for {0}', 'Ta ut nu: {0}', 'Praegu saad välja võtta {0}', 'Ta ut nå: {0}'],
  ['Nostit kertoimella {0} ja sait {1}', 'You cashed out at {0} and got {1}', 'Du tog ut vid {0} och fick {1}', 'Võtsid välja kordajaga {0} ja said {1}', 'Du tok ut på {0} og fikk {1}'],
  ['Romahti kertoimella {0}', 'Crashed at {0}', 'Kraschade vid {0}', 'Kukkus kordajal {0}', 'Krasjet på {0}'],
  ['Nosta voitto', 'Cash out', 'Ta ut vinsten', 'Võta võit välja', 'Ta ut gevinsten'],
  ['Automaattinen nosto', 'Auto cash-out', 'Automatiskt uttag', 'Automaatne väljavõtt', 'Automatisk uttak'],
  ['Ei', 'Off', 'Av', 'Väljas', 'Av'],
  ['Aloita nousu', 'Start the climb', 'Starta stigningen', 'Alusta tõusu', 'Start stigningen'],
  // Wallet
  ['Saldo', 'Balance', 'Saldo', 'Saldo', 'Saldo'],
  ['Suurin saldo', 'Highest balance', 'Högsta saldo', 'Suurim saldo', 'Høyeste saldo'],
  ['Suurin yksittäinen voitto', 'Biggest single win', 'Största enskilda vinst', 'Suurim üksikvõit', 'Største enkeltgevinst'],
  ['Saldo on pelirahaa. Sitä ei voi tallettaa, nostaa eikä vaihtaa rahaksi.', 'The balance is play money. It cannot be deposited, withdrawn or exchanged for money.', 'Saldot är låtsaspengar. Det går inte att sätta in, ta ut eller växla till pengar.', 'Saldo on mänguraha. Seda ei saa sisse maksta, välja võtta ega raha vastu vahetada.', 'Saldoen er lekepenger. Den kan ikke settes inn, tas ut eller veksles til penger.'],
  ['VIP-taso: {0}', 'VIP level: {0}', 'VIP-nivå: {0}', 'VIP-tase: {0}', 'VIP-nivå: {0}'],
  ['Pronssi', 'Bronze', 'Brons', 'Pronks', 'Bronse'],
  ['Hopea', 'Silver', 'Silver', 'Hõbe', 'Sølv'],
  ['Kulta', 'Gold', 'Guld', 'Kuld', 'Gull'],
  ['Platina', 'Platinum', 'Platina', 'Plaatina', 'Platina'],
  ['Timantti', 'Diamond', 'Diamant', 'Teemant', 'Diamant'],
  ['{0} kokemusta', '{0} experience', '{0} erfarenhet', '{0} kogemust', '{0} erfaring'],
  ['Seuraavaan tasoon ({0}) puuttuu {1} kokemusta.', 'You need {1} more experience for the next level ({0}).', 'Du behöver {1} erfarenhet till för nästa nivå ({0}).', 'Järgmise taseme ({0}) jaoks on puudu {1} kogemust.', 'Du trenger {1} erfaring til for neste nivå ({0}).'],
  ['Olet ylimmällä tasolla.', 'You are on the top level.', 'Du är på högsta nivån.', 'Oled kõrgeimal tasemel.', 'Du er på øverste nivå.'],
  ['Kokemusta kertyy jokaisesta pelatusta kierroksesta.', 'You earn experience from every round you play.', 'Du får erfarenhet för varje runda du spelar.', 'Kogemust saad iga mängitud vooru eest.', 'Du får erfaring for hver runde du spiller.'],
  ['Pelihistoria ja tapahtumat', 'Game history and transactions', 'Spelhistorik och transaktioner', 'Mänguajalugu ja tehingud', 'Spillhistorikk og transaksjoner'],
  ['Ei vielä tapahtumia. Pelaa kierros, niin se näkyy tässä.', 'No transactions yet. Play a round and it will show here.', 'Inga transaktioner ännu. Spela en runda så visas den här.', 'Tehinguid veel pole. Mängi voor ja see ilmub siia.', 'Ingen transaksjoner ennå. Spill en runde, så vises den her.'],
  ['Aika', 'Time', 'Tid', 'Aeg', 'Tid'],
  ['Peli', 'Game', 'Spel', 'Mäng', 'Spill'],
  ['Muutos', 'Change', 'Ändring', 'Muutus', 'Endring'],
  ['Näkyvissä {0} viimeisintä tapahtumaa, joista bonuksia {1}.', 'Showing the latest {0} transactions, {1} of them bonuses.', 'Visar de senaste {0} transaktionerna, varav {1} bonusar.', 'Kuvatud on {0} viimast tehingut, neist {1} boonused.', 'Viser de siste {0} transaksjonene, hvorav {1} bonuser.'],
];

// Russian lives in its own file (i18n-ru.ts), keyed by the Finnish text, so it has no column in ROWS.
const INDEX: Record<Lang, number> = { fi: 0, en: 1, sv: 2, et: 3, no: 4, ru: 1 };
const TABLE = new Map(ROWS.map((row) => [row[0], row]));

/** Translates a Finnish interface text. `{0}`, `{1}` are replaced by the extra arguments. */
export function t(fi: string, ...args: (string | number)[]): string {
  const row = TABLE.get(fi);
  const text = (lang === 'ru' && RU[fi]) || (row && (row[INDEX[lang]] || row[1])) || fi;
  return args.length ? text.replace(/\{(\d)\}/g, (_, i) => String(args[Number(i)])) : text;
}
