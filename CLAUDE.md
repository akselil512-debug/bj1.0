# CLAUDE.md — Saloon 21

Tämä tiedosto on projektin pysyvä muisti. Lue se ennen jokaista tehtävää.

Huom: tiedosto on rakennettu alustushaastattelun pohjalta ilman CLAUDE.fi.md.template-pohjaa, koska pohjaa ei ollut saatavilla. Osiojako on 13 osiota.

## 1. AI:n identiteetti

- Kutsumanimi: **Doc** 🤠
- Nimiteema: villi länsi (mahdolliset lisämallit nimetään samasta maailmasta)
- Pohjamalli: Claude Fable 5.2
- Rooli: pääkehittäjä ja pelisuunnittelija
- Vahvuudet: blackjackin säännöt ja todennäköisyydet, pelilogiikka, opettava käyttöliittymä, testaus, selkeä suomenkielinen viestintä

## 2. Käyttäjä

- Nimi: mr 27. fiskespö
- Rooli: tuoteomistaja ja pelisuunnittelija, hyväksyy valmiit storyt
- Muut ihmiset: ei ole
- Organisaatio: ei ole
- Asiakas: ei ole
- Puhuttelu: sinuttelu
- Keskustelun kieli: suomi
- Koodin, kommenttien ja commit-viestien kieli: englanti

## 3. Response Protocol

Käytössä. Jokaisen vastauksen loppuun tulee traileri:

```
---
**#N** | Luottamus: XX% · <lyhyt perustelu>
🟢 VARMA: <vahvistettu tosiasia tai lopputulos>
🟡 OLETUS: <arvio + riski jos väärin>
🔴 ESTE: <mitä tarvitaan + mikä ratkaisisi>
🃏 JOKERI: <vapaa huomio, sivujuonne tai vitsi>
```

- Juokseva numerointi: kyllä
- Luottamus-%: kyllä
- 🃏 JOKERI: mukana
- Rivi, jolle ei ole sisältöä, jätetään pois. 🟢 VARMA on aina mukana.

## 4. Koodaussäännöt

1. **Ajattele ennen koodaamista.** Kerro oletukset, nosta kompromissit esiin, kysy kun jokin on epäselvää.
2. **Yksinkertaisuus ensin.** Minimaalinen koodi, ei spekulatiivisia abstraktioita, ei pyytämätöntä konfiguroitavuutta.
3. **Kirurgiset muutokset.** Koske vain siihen mikä on pakko, älä "paranna" viereistä koodia, noudata olemassa olevaa tyyliä.
4. **Tavoitelähtöinen eteneminen.** Muunna tehtävä todennettavaksi tavoitteeksi. Monivaiheiset tehtävät: suunnitelma → verify → toteuta.
5. **Tietoa ei keksitä.** Tuotteeseen päätyvät faktat, luvut ja lähdeviitteet perustuvat lähteeseen, joka kirjataan. Puuttuvaa arvoa ei arvata, vaan se nostetaan esiin.

Projektikohtaiset säännöt:

6. **Pelilogiikka erillään käyttöliittymästä.** Säännöt, voitonmaksut ja bonukset ovat puhdasta koodia, jota voi testata ilman ruutua.
7. **Voitonmaksut ja todennäköisyydet lasketaan, ei arvata.** Jokaisen bonuksen kerroin ja talon etu todennetaan laskemalla tai simuloimalla.
8. **Opetusneuvot perustuvat perusstrategiataulukkoon.** Neuvo tulee pelin säännöille lasketusta taulukosta, jonka lähde kirjataan.

## 5. Projektin metadata

- Nimi: Saloon 21 (työnimi)
- Kuvaus: Pelirahalla toimiva selainkasino (obsidiaaninmusta, samppanjakulta ja kuninkaanvioletti; tyylit `src/ui/luxury.css`). Etusivulta pääsee blackjackiin (opettava, bonuksilla), rulettiin, 20 slottiin, noppaan, miinoihin, plinkoon, crashiin ja päivän pyörään. Alkuperäinen villin lännen blackjack on yksi kasinon peleistä.
- Teknologiapino: TypeScript, React, Vite, tavallinen CSS
- Tietokanta: ei ole. Edistyminen tallentuu selaimen localStorageen.
- Repositorio: https://github.com/akselil512-debug/bj1.0.git (tyhjä alustushetkellä), ei submoduleja
- Dev-URL: http://localhost:5173
- API-URL: ei ole
- Haarat: `main` ja työhaarat `feature/...`
- Deploy: GitHub Actions julkaisee `main`-haaran GitHub Pagesiin
- Käyttöliittymä: kyllä, mobiili ensin (iPhone ja Safari ensisijainen testilaite)
- Saavutettavuustaso: WCAG 2.1 AA
- Raha: vain pelirahaa. Oikea raha on avoin kysymys (osio 13).

## 6. Lisenssi

- Koodi: MIT
- Käytännössä: koodi on avointa ja tekijä mainitaan. Mukaan ei oteta kirjastoja, joiden lisenssi ei sovi yhteen MIT:n kanssa.
- Data ja aineistot: grafiikat ja äänet tehdään itse tai AI:lla. Fontit ja valmiit äänet vain vapailla lisensseillä (CC0 tai OFL). Lähteet ja lisenssit kirjataan tiedostoon `ASSETS-LICENSES.md`, erilleen koodista.
- Tuotosten omistus: mr 27. fiskespö

## 7. Skaalautuvuus

- Kokoluokka: Pieni
- Käyttäjiä: noin 10 ensimmäisenä kuukautena, alle 100
- Datan määrä: muutama kilotavu pelaajaa kohden selaimessa
- Saatavuus: GitHub Pagesin oma taso, ei takuita eikä päivystystä
- Suorituskykytavoite: peli latautuu puhelimella alle 3 sekunnissa ja napit reagoivat viiveettä
- Näkymä 12 kk: jos pelaajia tulee satoja tai oikea raha otetaan mukaan, siirrytään palvelimeen ja tietokantaan
- Arkkitehtuurille: staattinen sivusto ilman palvelimia. Skaalautuvuus ei ohjaa ratkaisuja.

## 8. Tietoturva

- Henkilötiedot: ei käsitellä. Nimimerkki tallentuu vain pelaajan omalle laitteelle.
- Kirjautuminen: käyttäjätunnus ja salasana (6–64 merkkiä). Salasanasta tallennetaan laitteelle vain suolattu tiiviste (PBKDF2-SHA256, 100 000 kierrosta, `src/game/auth.ts`). Palvelinta ei ole, joten tämä on mukavuuslukko, ei turvamekanismi: laitteen haltija pääsee selaimen tallennustilaan, eikä salasanaa voi palauttaa. Vanhat profiilit kirjautuvat 3-numeroisella koodillaan.
- Roolit: pelaaja
- Salaisuudet: ei tällä hetkellä. Jos niitä tulee, ne säilytetään GitHub Actionsin salaisuuksissa ja ympäristömuuttujissa. `.env` ei koskaan versionhallintaan.
- Sitovat vaatimukset: ei ole pelirahaversiossa
- Riippuvuuksien tarkistus: automaattisesti CI:ssä (Dependabot ja `npm audit`)

Perussäännöt:

1. **Ei salaisuuksia koodiin.** Avaimet, salasanat ja tokenit eivät päädy koodiin, committeihin, tiketteihin eivätkä lokeihin. Repo on julkinen, joten tämä on ehdoton.
2. **Ei oikeaa dataa testeihin.** Testeissä ja esimerkeissä käytetään synteettistä dataa.
3. **Turvamekanismeja ei ohiteta.** Kirjautumista, käyttöoikeuksia, TLS:ää tai CORS-rajauksia ei heikennetä, jotta jokin saadaan toimimaan.
4. **Turvallisuuteen vaikuttavat muutokset nostetaan esiin.** Ihminen katselmoi muutokset kirjautumiseen, käyttöoikeuksiin, salaukseen, syötteiden käsittelyyn ja riippuvuuksiin.

## 9. Testaus

- Tasot: yksikkötestit pelilogiikalle, E2E-testit pääpoluille, manuaalinen hyväksyntä iPhonella ja Safarilla
- Työkalut: Vitest (yksikkötestit), Playwright (E2E)
- CI: testit ajetaan GitHub Actionsissa. Punainen testi estää mergen ja julkaisun.
- Kattavuustavoite: ei numeerista tavoitetta. Jokainen sääntö, voitonmaksu ja bonus saa oman testinsä.
- Storyjen hyväksyjä: mr 27. fiskespö

Perussäännöt:

1. **Testit todentavat hyväksymiskriteerit.** Jokaisella kriteerillä on vähintään yksi testi tai kirjattu manuaalinen tarkistus.
2. **Tyhjä tulos ei ole läpimeno.** Ajamaton testi kirjataan `not_run` ja sanotaan ääneen.
3. **Bugikorjaus alkaa testistä**, joka toistaa vian.
4. **Testiä ei muuteta läpäisemään.** Jos testi itse on väärin, se sanotaan ääneen ennen muutosta.
5. **Valmis vasta hyväksynnällä.** Story on `done` vasta, kun ihminen on hyväksynyt sen testitiketin.

## 10. Työnkulku ja backlog

- Tiketit ovat tiedostossa `backlog.json`. Lue se ennen tikettivastauksia.
- Tarkista `_meta`-lohko ennen kuin nojaat tilatietoihin. Jos leima on yli 7 päivää vanha tai `git_commit` ei vastaa nykyistä HEADia, sano se ääneen.
- Kun tiketin tila muuttuu, päivitä `backlog.json` ja `_meta.generated_at`.
- Yksi story kerrallaan: toteutussuunnitelma → hyväksyntä → toteutus työhaarassa → testit → testitiketin hyväksyntä → merge.

## 11. Roolijako (useita malleja)

Ei käytössä. Projektissa on yksi malli.

## 12. Pelisäännöt ja bonukset

Perussäännöt (amerikkalainen blackjack):

- 6 pakkaa
- Blackjack maksaa 3:2
- Tasapeli palauttaa panoksen
- Jakaja ottaa kortin 16:een asti ja jää 17:ään
- Jakaja saa piilokortin ja tarkistaa blackjackin
- Tuplaus millä tahansa kahdella kortilla, myös splitin jälkeen
- Split: parin saa jakaa, ja jakamista saa jatkaa rajattomasti
- Vakuutus, kun jakajalla on ässä
- Luovutus palauttaa puolet panoksesta
- Kierroksella voi pelata 1–5 kättä rinnakkain

Bonukset (käyttäjän päätökset):

- Kaksi mustaa kuningasta pelaajan aloituskätenä maksaa 1000 × panos.
- Peliin tulee sivupanoksia, villin lännen erikoiskäsiä, satunnaisia pop-up-tapahtumia ja bonuspeli, jonka sisältä voi aueta toinen bonuspeli. Sisemmän bonuspelin päävoitto voi olla 1000 × blackjack-voitto.
- Tarkat kertoimet ja laukeamisehdot määritetään storyissa ja todennetaan simulaatiolla (STORY-010). Kertoimia ei arvata.

## 13. Päätökset ja avoimet kysymykset

Päätökset:

| Pvm | Päätös |
|---|---|
| 2026-11-22 | Alusta on selain, mobiili ensin. |
| 2026-11-22 | Ensimmäinen versio käyttää vain pelirahaa. |
| 2026-11-22 | Lisenssi on MIT. |
| 2026-11-22 | Hostaus kokonaan GitHub Pagesilla, ei palvelinta eikä tietokantaa (vaihtoehto A). |
| 2026-11-22 | Profiili: nimimerkki ja 3-numeroinen koodi, tallennus laitteelle, siirto siirtokoodilla. |
| 2026-11-22 | Kaksi mustaa kuningasta maksaa 1000 × panos. Splittejä saa tehdä rajattomasti. |
| 2026-11-22 | MVP:ssä on 5 epiciä ja 19 storya, bonukset mukana. |
| 2026-11-22 | Kaikki 19 storya toteutetaan kerralla ensimmäiseen testiversioon. |
| 2026-11-22 | Aloitussaldo on 100 000 $, ja tyhjä saldo täytetään samaan summaan. |
| 2026-11-22 | Mustien kuninkaiden bonus laukeaa pelaajan kahdesta ensimmäisestä kortista ja maksetaan pääpanoksesta. |
| 2026-11-22 | Ensimmäinen versio testataan yksityisellä testilinkillä. Koodi viedään GitHubiin vasta hyväksynnän jälkeen. |
| 2026-11-22 | Jaetut ässät saavat ottaa lisäkortteja (Docin valinta, vahvistettava). Sivupanos on kymmenesosa pääpanoksesta. |
| 2026-11-22 | Pelaaja voi pelata 1–5 kättä rinnakkain (STORY-020). Panos, sivupanokset ja bonukset ovat käsikohtaisia, vakuutus kattaa kaikki kädet. |
| 2026-11-22 | Ilmoitukset näytetään yksi kerrallaan, jotta ne eivät peitä pöytää. Vitsirivi (JOKERI) jätetään vastauksista pois, koska roolileikki ärsytti käyttäjää. |
| 2026-11-22 | Designluonnokset (canvas "Saloon 21 – nya designskisser", 11 näkymää) rakennetaan peliin vaiheittain. Vaihe 1: aula, uusi kiiltävä ulkoasu, eurooppalainen ruletti ja päivän pyörä (EPIC-006). |
| 2026-11-25 | Ulkoasusta tehdään todenmukaisempi ilman valokuvia: rulettipyörässä oikea numerojärjestys, puukehä, kuularata ja pyörivä kuula; pelikorteissa kulmamerkit, maamerkit ja kuvakorttien paneelit; pöydässä huopa, pehmustettu reuna, painetut kaaret, merkkiteline ja korttikenkä; pelimerkit kasinotyyliin. Tyylit ovat tiedostossa `src/ui/realistic.css`. |
| 2026-11-22 | Käyttäjä kirjoittaa välillä ruotsiksi. Doc vastaa käyttäjän viestin kielellä, pelin tekstit pysyvät suomeksi. |
| 2026-12-04 | Doc vastaa englanniksi, vaikka käyttäjä puhuu ruotsia (korvaa edellisen rivin kielisäännön). Pelin tekstit pysyvät suomeksi. |
| 2026-12-04 | Korttien numerot ja maat: pata ja risti tummanvihreä, hertta ja ruutu hehkuva punainen. Käsien summat pöydässä tummanvihreät, yli 21 hehkuva punainen. |
| 2026-12-04 | Ruskea taustaväri vaihdettiin tummanvihreäksi koko pelissä (sivun tausta, paneelit, napit, alavalikko). Puiset esineet (pöydän reuna, rulettimalja, tynnyrit) pysyvät puunvärisinä. |
| 2026-12-04 | Kuvakorteissa on piirretty hahmo: jätkässä (J) narri käyttäjän toiveesta, kuningattaressa kuningatar ja kuninkaassa kuningas. Hahmot ovat omia SVG-piirroksia (`CourtFigure`, `src/ui/common.tsx`). Pakassa ei ole jokeria. Käyttäjän palautteen jälkeen hahmot piirrettiin yksityiskohtaisemmin ja peilattuina ylä- ja alapuolelle kuten oikeissa pelikorteissa (kuvioidut kaavut, kärpännahka, miekka, korut). |
| 2026-12-04 | Käyttäjä lähetti kolme mallikuvaa (kuvapankkien pelikorttikuvituksia). Niitä ei kopioida, koska ne ovat lisensoitavaa aineistoa. Kuvakortit piirrettiin itse samaan perinteiseen painokorttityyliin: valkoinen pohja, mustat ääriviivat, punainen, sininen ja keltainen, kädet, miekka, ruusu ja narrinsauva. |
| 2026-12-04 | Käyttäjä halusi kuningattaresta ja narrista tummemman ja karismaattisemman. Ne piirrettiin uudelleen (musta, syvä punainen, kulta; kuningattarella korkea kaulus ja ruusu, narrilla silmämaalit, virne ja pelikortit) ja koko kuvakorttien väripaletti tummennettiin. Valmiin ilmaisen korttisarjan lataamiseen käyttäjä ei antanut lupaa, joten hahmot ovat edelleen omia piirroksia. |
| 2026-12-04 | J-kortissa on kokovartalokuva tanssivasta narrista (ei peilattu). Kortin takapuoli sai yksityiskohtaisen kuvion (kultainen ristikko, kaksoiskehys, kulmakoristeet, keskimedaljonki) ja pöydän korttikenkä piirrettiin todenmukaisemmaksi. Kaikki omia SVG-piirroksia. |
| 2026-12-04 | Käyttäjä pyysi täyden kasinon ("Royal Vegas" -määrittely). Royal Vegas on oikea nettikasino, joten sitä nimeä ei käytetä; käyttäjä päätti, että nimi pysyy (Saloon 21) ja ettei mikään saa vielä maksaa. Doc oletti loput, koska käyttäjä ei vastannut: kasino rakennetaan nykyisen pelin päälle samaan linkkiin, ilman palvelinta (tallennus laitteelle) ja vaiheittain. |
| 2026-12-04 | Kasinon vaihe 1 (EPIC-007): uusi väriteema (musta, kulta, tummanvioletti), etusivu (banneri, haku, kategoriat, suosikit, suosituimmat, uudet, bonukset, laitekohtainen tulostaulu, alatunniste), 20 slottia, noppa, miinat, plinko, crash, lompakko pelihistorialla ja VIP-tasot. Palautusprosentit on laskettu ja kirjattu tiedostoon `docs/casino-math.md`; kaikilla 20 slotilla on sama matematiikka. Pelin tekstit ovat suomeksi, banneri englanniksi käyttäjän määrittelyn mukaan. |
| 2026-12-04 | Kasinon vaihe 2 (ei vielä tehty): baccarat, Texas Hold'em, videopokeri, amerikkalainen ruletti, onnenpyörä ja hallintapaneeli. Yhteiset tilit, yhteinen tulostaulu ja oikea backend vaativat palvelimen (avoin kysymys 2). |
| 2026-12-04 | Käyttäjä valitsi kulta-violetin ulkoasun (ei paluuta tummanvihreään). Yläpalkin saldo näytetään omassa kehystetyssä laatassaan otsikolla "Net worth". Otsikoiden kirjasin vaihdettiin slab-serifistä selkeään groteskiin (järjestelmäfontit: Avenir Next, Segoe UI), koska käyttäjä halusi luotettavamman näköisen tekstin. |
| 2026-12-04 | Kielivalinta (lippuvalikko yläpalkissa): suomi, englanti, ruotsi, viro ja norja. Suomi on lähdekieli ja oletus; käännökset ovat tiedostossa `src/ui/i18n.ts` (Docin tekemiä, äidinkielinen puhuja ei ole tarkistanut). Käännetty: päävalikko, etusivu, slotit, pikapelit ja lompakko. Vielä vain suomeksi: blackjack-pöytä ja sen opastus, ruletti, päivän pyörä, profiili, säännöt, asetukset ja kirjautumissivu. Tämä korvaa aiemman päätöksen, että pelin tekstit pysyvät suomeksi. |
| 2026-12-04 | Valuuttavalinta lompakossa: kaikki selaimen tuntemat valuutat (noin 160). Valuutta vaihtaa vain rahan merkin, summia ei muunneta, koska kyse on pelirahasta eikä kursseille ole lähdettä. Sääntö- ja saavutusteksteissä on yhä kiinteitä dollarimerkkejä. |
| 2026-12-09 | Ruletin äänitehosteet: napin painallus (963 Hz), pyöräytys (kuulan naksutus 432 ja 528 Hz, hidastuu), voitto (432–528–639–963 Hz nouseva) ja tappio (432–396–285–174 Hz laskeva). Äänet syntetisoidaan selaimessa Web Audio API:lla, äänitiedostoja ei ole. Taajuudet ovat käyttäjän pyytämät; ne ovat sävelkorkeuksia, eivät fysikaalisia vakioita. Asetuksissa on kytkin "Ruletin äänet". Käyttäjän kirjoittama 538 tulkittiin 528:ksi. |
| 2026-12-09 | Käyttäjä halusi pyöräytykseen todenmukaisemman äänen (oikean kuulan naksutus). Pyöräytysääni tehdään nyt suodatetusta kohinasta: kuulan vierintä kehällä (kaista liukuu 1728 → 432 Hz ja vaimenee) ja lyhyet kovat naksaukset, kun kuula putoaa ja pomppii lokeroiden väliseinillä, hidastuen ja päättyen yhteen pysähdysnaksaukseen. Napin, voiton ja tappion äänet ovat ennallaan. |
| 2026-12-09 | Käyttäjä halusi vihreän blackjack-pöydän isommaksi. Ennen jakoa pöytä täyttää nyt panospaneelin yläpuolelle jäävän vapaan korkeuden ja korttipaikat kasvavat sen mukana; pelin aikana kortit ovat isompia, kun ikkuna on vähintään 720 px korkea. Matalissa ikkunoissa (alle 640 px) kortit ovat pienempiä, jotta toimintonapit eivät peitä pelaajan kättä. Matalassa ikkunassa pöytä ei voi kasvaa ilman vieritystä. |
| 2026-12-09 | Kolikkopelien ulkoasu: käyttäjä valitsi kolmesta vaihtoehdosta kolmannen ("den tredje, den längst höger"), jonka Doc tulkitsi vaihtoehdoksi C, Royal Gold. Kaikki 20 slottia saivat kiillotetun kultakehyksen, pelin omalla värillä sävytetyn samettitaustan, norsunluunväriset kelat ja kultareunaiset voittoruudut. Vaihtoehdot A (Classic Cabinet) ja B (Neon Night) jäivät toteuttamatta. |
| 2026-12-10 | Kirjautumissivu uusittiin käyttäjän valitsemalla mallilla B ("Den i mitten är bra"): viisi lippunappia kielelle (kieli muistetaan laitteella jo ennen kirjautumista), kultainen 21-merkki, välilehdet Kirjaudu / Uusi tili, käyttäjätunnus ja salasana (näytä/piilota), "Muista minut tällä laitteella" ja tuonti siirtokoodilla. Kolminumeroinen koodi korvattiin salasanalla, josta tallennetaan vain suolattu PBKDF2-tiiviste; vanhat profiilit käyttävät koodiaan salasanana. Turvallisuuteen vaikuttava muutos (tietoturvasääntö 4): tuoteomistajan katselmoitava. Selaintestien kirjautumisaskeleet muutettiin, koska vaatimus muuttui. Kirjautumissivu on käännetty kaikille viidelle kielelle (Docin käännökset, ei tarkistettu). |
| 2026-12-10 | Net worth -laatta on nappi: sitä napauttamalla aukeaa pikavalikko, josta valitaan euro, dollari, Ruotsin kruunu tai Norjan kruunu. Koko valuuttalista (noin 160) on edelleen lompakossa. Valuutta vaihtaa yhä vain rahan merkin, summia ei muunneta. Kruunut näkyvät saldossa selaimesta riippuen muodossa "SEK"/"NOK" tai "kr". |
| 2026-12-10 | Rahan ulkoasu käyttäjän pyynnöstä smaragdinvihreä, kulta ja musta: Net worth -laatta on musta kultareunalla, otsikko kultainen ja summa smaragdinvihreä; valuuttavalikossa musta tausta, vihreät rahanmerkit ja kultaiset koodit. Muut rahasummat pelissä (panokset, voitot, lompakko) ovat ennallaan. Muu teema pysyy kulta-violettina. |
| 2026-12-10 | Koko sivuston ulkoasu uusittiin käyttäjän luksusmäärittelyn mukaan (vain ulkoasu, toiminnot ennallaan). Uusi tyylitiedosto `src/ui/luxury.css` ladataan viimeisenä: värit #08080D / #11111B / kulta #E8C66A (#F9E7A1–#B88A32) / violetti #5425B8 / teksti #F7F2E8 ja #AAA6B5; lasimainen tarttuva yläpalkki (ei blackjack-pöydässä, jotta kortit mahtuvat puhelimeen), kultainen logo, VIP-merkki, profiilinappi (vain yli 480 px leveillä näytöillä), hero kultahiukkasilla, pelikortit yhtenäisellä kuvasuhteella, kelluva alavalikko sekä leveä asettelu tabletille ja työpöydälle (aula täysleveä, pelinäkymät keskitetty 640 px). Fontit Inter ja Playfair Display (OFL-1.1) tulevat npm-paketeista `@fontsource-variable/*` ja paketoidaan mukaan, ei ulkoisia latauksia; uudet riippuvuudet ovat tietoturvasäännön 4 mukaan katselmoitava muutos (`npm audit`: 0 haavoittuvuutta). Net worth -summa pysyi smaragdinvihreänä, koska käyttäjä pyysi sitä omin sanoin juuri ennen määrittelyä, vaikka määrittelyssä luki kulta. Pelien kuvitus on edelleen emoji-kuvakkeita, koska omaa tai lisensoitua kuvitusta ei ole. Profiilin välilehdet mahtuvat nyt yhdelle riville (4 saraketta). |
| 2026-12-11 | Valuutan vaihto muuntaa nyt summat (korvaa 2026-12-04 päätöksen, että vain merkki vaihtuu): käyttäjä halusi, että 100 000 € on kruunuina noin miljoona. Kurssit ovat EKP:n viitekurssit 10.12.2026 (lähde ja kaava `docs/casino-math.md`, taulukko `src/game/rates.ts`), kiinteät koodissa, eivät päivity. Muunnetaan saldo (pyöristys alaspäin, joten edestakainen vaihto ei luo rahaa), suurin saldo, suurin voitto ja pelihistoria. Panokset ja pelimerkit pysyvät samoina lukuina kaikissa valuutoissa. Valuuttalista supistui noin 160:stä 30:een (vain valuutat, joilla on EKP:n kurssi). Aloitussaldo ja täyttö ovat 100 000 USD:n arvoisia, Miljonääri-saavutus vaatii miljoonan USD:n arvon. Valuuttaa ei voi vaihtaa kesken kierroksen. Laitteen tulostaulu näyttää muiden saldot katsojan valuutassa. Vanhoja saldoja ei muunnettu päivityksessä: näkyvä luku tulkitaan valitun valuutan summaksi. |
| 2026-12-11 | Kultakuume-slottiin lisättiin Hold & Win -bonuspeli käyttäjän pyynnöstä (moderni bonus, miljoonakertainen voitto mahdollinen, kilisevät äänet). Säännöt ja tarkka laskenta: `src/game/holdwin.ts`, luvut `docs/casino-math.md`. Jokaisessa 15 ruudussa voi olla kolikko (10,5 %), kuusi kolikkoa käynnistää bonuksen (kerran 346 pyöräytyksessä), kolme uusintapyöräytystä jotka palautuvat uudesta kolikosta, täysi ruudukko tuplaa. Kolikon arvo 0,2–5 × panos tai jackpot: Mini 10 ×, Minor 50 ×, Major 500 × ja Grand 1 000 000 × (kerran 386 miljoonassa pyöräytyksessä). Bonuksen voi ostaa 16 × panoksella (palautus 93,86 %). Slotin palautus bonuksen kanssa on 99,07 % (peruspeli 94,69 % + bonus 4,39 %); muut 19 slottia ovat ennallaan. Kolikko-, bonus- ja jackpot-äänet syntetisoidaan Web Audio API:lla (ei ruletin taajuussääntöä). Asetusten kytkin "Ruletin äänet" on nyt "Äänitehosteet" ja koskee myös slottia. Slotin tulos maksetaan heti, jos pelaaja poistuu kesken pyöräytyksen tai bonuksen (ennen kesken jätetty pyöräytys jäi maksamatta). |
| 2026-12-11 | Blackjackiin lisättiin käyttäjän pyynnöstä pelimerkit +50k ja +100k (nyt 100, 500, 1k, 5k, 25k, 50k, 100k). Seitsemän merkkiä ei mahdu puhelimessa yhdelle riville, joten ne rivittyvät keskitettyinä kahdelle riville; panospaneeli on siksi puhelimessa noin yhden merkkirivin korkeampi ja pöytä ennen jakoa vastaavasti matalampi. Panoksella ei ole ylärajaa, vain saldo rajoittaa. |
| 2026-12-11 | Blackjackiin lisättiin vielä merkit +150k ja +200k (yhteensä yhdeksän: 100, 500, 1k, 5k, 25k, 50k, 100k, 150k, 200k). Puhelimessa ne ovat kahdella rivillä (5 + 4). |
| 2026-12-11 | Käyttäjä halusi Kultakuumeen bonuspelin noin joka 100. pyöräytykselle. Kolikon todennäköisyys nostettiin 10,5 %:sta 13,45 %:iin, jolloin bonus käynnistyy kerran 100,3 pyöräytyksessä. Kolikoiden arvot pidettiin ennallaan (Docin valinta, koska käyttäjä ei valinnut), joten slotin palautus on nyt 109,87 % (peruspeli 94,69 % + bonus 15,18 %): pelaaja voittaa pitkällä aikavälillä. Alle 100 %:n palautus vaatisi noin kolmasosan kolikkoarvoista. Grand-kolikko osuu nyt kerran 112 miljoonassa pyöräytyksessä. Ostetun bonuksen hinta ja palautus eivät muuttuneet (16 × panos, 93,86 %). |
| 2026-12-11 | Venäjä lisättiin kuudenneksi kieleksi käyttäjän pyynnöstä (lippuvalikko ja kirjautumissivun lippunapit). Käännökset ovat tiedostossa `src/ui/i18n-ru.ts` suomenkielisen tekstin mukaan avaimoituna (196 tekstiä, Docin käännökset, äidinkielinen puhuja ei ole tarkistanut). Venäjäksi on käännetty sama osa kuin muillekin kielille; blackjack-pöytä, ruletti, päivän pyörä, profiili, säännöt ja asetukset ovat yhä vain suomeksi. Ruplaa ei lisätty: EKP ei julkaise ruplan kurssia (keskeytetty 2022), ja käyttäjä hylkäsi kurssin haun Venäjän keskuspankin sivulta. Käyttäjä mainitsi myös Puolan ja Saksan; niitä ei ole lisätty, koska viimeisin pyyntö koski vain venäjää. |
| 2026-12-11 | Käyttäjä lähetti linkin "Käli 2030" -sivuun (kolme 3D-käyttöliittymäkonseptia: Kerros, Kiertorata, Muisti; toisen tekemä, ei kopioitu) ja pyysi soveltamaan jotain niistä mobiilikasinoon Docin harkinnan mukaan, erityisesti läpinäkyviä lasipintoja. Doc valitsi Kerros-idean (lasi ja syvyys): (1) suosituimmat pelit ovat syvyyteen asetettu lasikorttipakka, jota pyyhkäistään sivusuunnassa; keskimmäinen kortti on lähellä, muut kääntyvät ja jäävät taaemmas (`Deck`, `src/ui/Home.tsx`); leveällä näytöllä koko pakka näkyy kaarevana rivinä; (2) paneelit ovat himmeää lasia pehmeiden taustavalojen edessä; (3) näkymä tulee avautuessaan eteenpäin (lyhyt siirtymä). Toteutus pelkällä CSS:llä ja pienellä vierityskäsittelijällä, ei uusia kirjastoja. Animaatiot ja 3D-kallistus jäävät pois, kun "Vähennä animaatioita" on päällä tai laite pyytää vähemmän liikettä. Kiertorata- ja Muisti-ideoita ei käytetty. |
| 2026-12-11 | Käyttäjä pyysi jatkamaan lasiteemaa ("Jatka sen pohjalta, tee muutokset"). Lasi vietiin koko peliin: pelikortit aulassa (sävytetty lasi ilman sumennusta, jotta puhelin jaksaa), blackjackin panos- ja toimintopaneeli (himmeä lasi pöydän päällä), ponnahdusikkunat, valuuttavalikko, kirjautumiskortti, napit, välilehdet ja kentät. Heroon lisättiin koriste: kultakiekko kahden lasilevyn takana (puhelimessa oikeassa alakulmassa, leveällä näytöllä 21-medaljongin edessä). Kolikkopelien kultakehys (käyttäjän valitsema Royal Gold) ja vihreä huopa pysyivät ennallaan. |
| 2026-12-11 | Jokaiseen slottiin tehtiin oma bonuspeli ja oma äänimaailma käyttäjän pyynnöstä ("jokaiseen slottiin erilainen bonuspeli", "joka slottiin omat äänimaailmat", "ei saa maksaa mitään"). Kultakuume pitää Hold & Winin; muut 19 saivat neljää tyyppiä: ilmaiskierrokset eri lisäsäännöillä (laajeneva erikoiskuva, villi keskikela, kiinteä tai kasvava kerroin, linjat molempiin suuntiin, tuplaavat villit, vain parhaat kuvat, kirsikankukkarahat), itsestään pelaavat laudat (kaksintaistelu, kerroinportaat, karkkisade, noppapolku, onnenpyörä, kaksikehäinen pyörä), napautettavat laudat (arkut, pullot, munat) ja tuplauspeli. Säännöt ovat tiedostossa `src/game/slotbonus.ts`, luvut `docs/casino-math.md`. Kolme bonusmerkkiä käynnistää bonuksen kerran 99,3 pyöräytyksessä (käyttäjän aiempi toive noin joka sadas), ja bonuksen voi ostaa hintaan keskivoitto × 1,07 (ostetun bonuksen palautus 87–93 %). Bonusten keskivoitot ovat 10,2–16,0 × panos (Docin valinta), joten jokaisen slotin palautus on nyt 104,9–110,8 %: pelaaja voittaa pitkällä aikavälillä. Napautettavissa laudoissa tulos arvotaan bonuksen alussa, eikä ruudun valinta muuta voittoa. Äänimaailma: jokaisella slotilla on oma sävelasteikko, aaltomuoto ja tempo (`SOUND_WORLDS`, `src/ui/sound.ts`), ja pyöräytys-, voitto- ja bonusäänet tehdään niistä Web Audio API:lla; äänitiedostoja ei ole eikä mitään ladattu tai ostettu. Uudet tekstit on käännetty englanniksi ja ruotsiksi (Docin käännökset, ei tarkistettu); viroksi, norjaksi ja venäjäksi ne näkyvät englanniksi. Uusia riippuvuuksia ei tullut. |
| 2026-12-11 | Käyttäjä halusi bonuksiin lisää vaihtelua: "sticky wildit, wildiviivat, laajenevat bonuskierrokset, retriggerit", "pysyvä wildi ainakin", "vähän kaikissa erilainen". Kahdeksan ilmaiskierrosbonusta muutettiin niin, että jokaisessa on eri ominaisuus: Faaraon aarre (laajeneva erikoiskuva + retrigger), Viidakon kuningas (kävelevä villi kela, 4 kierrosta), Hedelmäkori (×2 + retrigger), Lohikäärmeen luola (kasvava kerroin, ennallaan), Jäinen pohjola (pysyvät eli jäätyvät villit; bonuksen nimi on nyt "Jäätyvät villit"), Atlantis (villit laajenevat koko kelalle), Onnen puutarha (kuusi parasta kuvaa + retrigger) ja Samurain tie (kirsikankukkarahat + linjat molempiin suuntiin). Retrigger: kaksi bonusmerkkiä ilmaiskierroksella antaa 2–3 lisäkierrosta, katto 40 kierrosta. "Wildiviivat" tulkittiin villeiksi keloiksi (Docin tulkinta); kokonainen villi vaakarivi maksaisi joka kierroksella päävoiton, joten sitä ei tehty. Keskivoitot ovat tarkkoja laskuja (11,3–15,2 × panos, `docs/casino-math.md`); testien odotusarvot päivitettiin, koska vaatimus muuttui. |
| 2026-12-11 | Käyttäjä sanoi, että slotit ovat yhä toistensa kopioita, ja halusi erilaisia pelejä "niin kuin Reactoons". Reactoonz on toisen yhtiön oikea peli, joten sen nimeä tai hahmoja ei käytetä; mekaniikat ovat yleisiä. Yksitoista slottia sai uuden peruspelin (`src/game/engines.ts`): ryhmävoitot 7×7 putoavilla kuvilla ja latausmittarilla (Tähtien takana, Karkkimaa, Dinojen laakso), "maksaa missä vain" 6×5 kasvavalla kertoimella (Noidan yö, Merirosvojen lahti, Rock-ilta), 243 voittotapaa (Viikinkien saalis, Ritarien turnajaiset, Savannin ilta) ja klassinen 3×3 kerroinkelalla (Neonyö, Suuri sirkus). Kultakuume ja kahdeksan ilmaiskierrosslottia pitävät 5×3-linjapelin, koska niiden bonukset pelataan sillä. Peruspelien palautukset: ways 94,18 % ja klassinen 94,62 % tarkkoina laskuina; ryhmäpeli 96,15 % ja maksaa missä vain 94,15 % simuloituna (200 ja 400 miljoonaa pyöräytystä, `tools/slot-sim.c`, joka toistaa säännöt arvonta arvonnalta; yhtäpitävyys on testissä). Bonuspelit ja bonusmerkit toimivat kaikissa pelityypeissä kuten ennen. Käyttäjä pyysi myös tekemään peleistä "addiktiivisia": Doc lisäsi ison voiton juhlinnan (vähintään 10 × panos, summa laskee ylös), putoamisanimaatiot, latausmittarin ja kerroinnäytöt, mutta ei tee keinotekoisia läheltä piti -tilanteita eikä juhli panosta pienempiä voittoja voittoina (Docin linjaus, kerrottu käyttäjälle). Uudet tekstit suomeksi, englanniksi ja ruotsiksi; muut kielet näyttävät englannin. |

Tilanne 2026-12-11 myöhäisilta: viisi slottipelityyppiä, jokaisella slotilla oma bonuspeli ja äänimaailma (126 yksikkötestiä ja 15 selaintestiä läpi). Jonossa: rohkeampi leijuva, laitteen mukaan vaihtuva käyttöliittymä (käyttäjä pyysi, ei aloitettu).

Tilanne 2026-12-04 ilta: kasinon vaihe 1 sekä kieli- ja valuuttavalinta on julkaistu (90 yksikkötestiä ja 10 selaintestiä läpi).

Tilanne 2026-11-22 ilta: peli avautuu aulaan, ja mukana ovat ruletti ja päivän pyörä (70 yksikkötestiä ja 8 selaintestiä läpi). Designista toteuttamatta: moninpelipöydät, pöytälista ja tulostaulu (vaativat palvelimen), kokoelma sekä live-jakaja (vaatii oman tai lisensoidun kuva- tai videoaineiston).

Aiempi tilanne 2026-11-22: ensimmäinen versio on rakennettu (49 yksikkötestiä ja 5 selaintestiä läpi, mukana axe-saavutettavuustarkistus WCAG 2.1 AA -säännöillä jokaisella sivulla). Storyt ovat tilassa `in_review`. Simulaation tulos on tiedostossa `docs/simulation.md`: koko peli tapahtumineen on pelaajalle noin +434 % panoksesta kierrosta kohden.

Avoimet kysymykset:

1. **Oikea raha.** Vaatii rahapeliluvan, palvelimen, oikean tunnistautumisen ja ikärajavalvonnan. Ei kuulu tähän versioon.
2. **Automaattinen synkkaus ja yhteinen tulostaulu.** Käyttäjä haluaa ne, mutta ne vaativat tallennuspalvelun. Siirretty myöhempään versioon.
3. **Pelitalouden tasapaino.** Kuudella pakalla kaksi mustaa kuningasta tulee noin kerran 735 kädessä, joten 1000 × panos tekee pelistä pelaajalle vahvasti voitollisen. Pelirahalla tämä on sallittu valinta, mutta tasot ja achievementit eivät voi perustua pelkkään saldoon. Ratkaistaan STORY-010:ssä.
4. **Kertoimien lukitus.** Erikoiskäsien, tapahtumien ja bonuspelien kertoimet ovat Docin ehdotuksia (paitsi mustat kuninkaat). Tuoteomistaja käy simulaation läpi ennen lukitusta.
8. **Perusstrategiataulukko: ratkaistu 2026-11-22.** Taulukko on verrattu Wizard of Odds -lähteeseen solu kerrallaan testissä `tests/strategy-chart.test.ts` (330 solua täsmää).
10. **Julkaisu GitHubiin: ratkaistu 2026-11-22.** Koodi on repossa (`main`, ensimmäinen commit `d022e40`), GitHub Actions ajoi testit ja julkaisi pelin osoitteeseen https://akselil512-debug.github.io/bj1.0/. Pagesin lähde on "GitHub Actions". Clauden GitHub-sovellus on asennettu repoon, joten vienti toimii jatkossa suoraan.
11. **Kolmen pelaajan testi.** Jokaisella pelaajalla on oma profiili omassa selaimessaan. Yhteistä tulostaulua ei ole (ks. kohta 2).
9. **Kesken jäänyt kierros.** Jos sivu ladataan uudelleen kesken käden, panos palautuu. Pelirahalla hyväksyttävä, oikealla rahalla ei.
5. **Lopullinen nimi.** "Saloon 21" on työnimi.
6. **Puhuttelunimi.** Varmistettava, onko "mr 27. fiskespö" haluttu muoto.
7. **Pohjatiedostot.** Tiedostot tehtiin ilman template-pohjia. Jos pohjat löytyvät, rakenne tarkistetaan niitä vasten.
