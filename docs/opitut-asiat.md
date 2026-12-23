# Opitut asiat

Viiden osa-alueen verkkotutkimuksen yhteenveto (joulukuu 2026). **[L]** = luettu lähteestä, **[P]** = päätelmä. Mitään ei ole vielä kokeiltu oikeilla puhelimilla.

## 1. Puhesynteesi
- [L] Androidin Chrome voi luetella kieliä, joiden äänidataa ei ole asennettu, ja puhua silloin englannin äänellä. Siksi asetuksissa on "Kokeile ääntä".
- [L] Tietokoneen Chromen Google-äänet ja Edgen "Online (Natural)" -äänet vaativat netin. Sivu suosii laitteen paikallisia ääniä ja merkitsee muut.
- [L] Osa Chromen äänistä vaikenee noin 15 sekunnin kohdalla, joten pitkä teksti pilkotaan.
- [L] Kielitunnukset vaihtelevat (`fi_FI`, `fi-FI`, kolmikirjaimiset). Ne yhtenäistetään.
- [L] Safari ei näytä kaikkia laitteeseen ladattuja ääniä.
- [L] Suomenkielisiä ääniä: Windows Heidi, Apple Satu, Android ja ChromeOS Googlen suomi.
- [P] Windowsissa suomen ääni pitää lisätä itse, jos Windows ei ole suomenkielinen.
- Jos kielelle ei ole ääntä, sivu ei puhu väärällä kielellä vaan näyttää tekstin suurena ja neuvoo äänen asennuksen.

Lähteet: [Readium: Web Speech](https://readium.org/speech/docs/WebSpeech.html), [Chromiumin Android-puhe](https://chromium.googlesource.com/chromium/src/+/lkgr/content/browser/speech/tts_android.cc), [Microsoftin äänet](https://support.microsoft.com/en-us/Accessibility/windows/narrator/appendix-a-supported-languages-and-voices), [Android-ohje](https://support.google.com/accessibility/android/answer/6006983?hl=en), [Apple-ohje](https://support.apple.com/guide/mac-help/mchlp2290)

## 2. Käyttöliittymä ja lauseet
- [L] Tekstipohjaisissa puheapusovelluksissa on lauseryhmät, historia, koko näytön teksti ja sen kääntäminen vastapäiselle.
- [L] Kosketusalueen vähimmäiskoko on 24 × 24 px (AA) ja suositeltava 44 × 44 px (AAA). Motorisesti rajoittuneiden käyttäjien ohilyönnit vähenivät 84 %, kun painike kasvoi 10 millimetristä 30 millimetriin.
- [L] Raahaamiselle pitää olla vaihtoehto, joten järjestystä muutetaan ylös- ja alas-painikkeilla.
- [L] Heikko sananennustus nopeutti kirjoittamista vain vähän (5,15 → 5,62 sanaa minuutissa), hyvä selvästi (8,17). Siksi ennustus jätettiin myöhemmäksi.
- [P] Toiston ohitus on oletuksena pois, koska suomen kaksoiskirjaimet tarvitsevat nopeita painalluksia.
- Valmiit lauseet ovat luonnoksia. Puheterapeutin tai käyttäjän kannattaa tarkistaa ne.

Lähteet: [WCAG 2.2](https://www.w3.org/TR/WCAG22/), [painikekoon tutkimus](https://pmc.ncbi.nlm.nih.gov/articles/PMC3572909), [sananennustustutkimus](https://www.eecis.udel.edu/~mccoy/publications/2008/trnka08at.pdf), [Proloquo4Text](https://apps.apple.com/us/app/proloquo4text-aac/id751646884), [Speech Assistant AAC](https://apps.apple.com/us/app/speech-assistant-aac/id1139762358), [Tikoteekin opas](https://www.kehitysvammaliitto.fi/tikoteekki/wp-content/uploads/sites/2/2018/08/opas_kommunikoinnin_mahdollisuuksiin_2008.pdf)

## 3. Teemat
- [L] Heikkonäköisten tarpeet vaihtelevat: yksi tarvitsee suuren kontrastin, toista kirkas valo sattuu. Siksi teema, tekstin koko ja näppäinten koko valitaan erikseen.
- Laskettu: tekstin kontrasti on kaikissa teemoissa vähintään 6,5:1 ja reunojen ja kohdistuksen vähintään 3:1.
- [P] Vaara-painikkeessa on aina myös kuvake ja sana tai nimi, koska pelkkä väri ei erotu kaikille.

Lähteet: [W3C: heikkonäköisten tarpeet](https://www.w3.org/TR/low-vision-needs), [W3C: kontrasti](https://w3.org/WAI/WCAG22/Understanding/non-text-contrast)

## 4. Kielet
- Suomi, ruotsi, englanti, venäjä, ukraina ja arabia valittiin Suomen puhujamäärien ja laitteiden äänten perusteella.
- [L] Ukrainalle ei ole ääntä Microsoftin luettelossa. Virolle ei ole Microsoftin eikä Applen ääntä, somalille ei Microsoftin eikä Googlen. Applen arabian ääntä ei saatu varmistettua.
- [P] Omat lauseet säilyvät sellaisinaan, kun kieli vaihtuu, ja ne puhutaan sillä kielellä, jolla ne tallennettiin.
- **Ruotsin, venäjän, ukrainan ja arabian käännökset pitää tarkistuttaa äidinkielisellä.**

Lähteet: [Googlen puhekielet](https://support.google.com/accessibility/android/answer/11101402?hl=en), [W3C: tekstin suunta](https://w3.org/International/questions/qa-html-dir)

## 5. Offline ja GitHub Pages
- [L] Safari poistaa sivun tallentamat tiedot, jos sivua ei käytetä seitsemään selaimen käyttöpäivään. Koti-valikkoon asennettua sivua tämä ei koske. Siksi asennusta suositellaan ja lauseet voi viedä tiedostoon.
- [L] Uusi versio otetaan käyttöön vain käyttäjän painalluksesta. Jos lataus epäonnistuu, vanha versio jää toimimaan.
- [L] Ilmaisella tilillä Pages vaatii julkisen arkiston.

Lähteet: [Service workerin elinkaari](https://web.dev/articles/service-worker-lifecycle?hl=en), [WebKitin tallennusrajat](https://webkit.org/tracking-prevention/), [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## Kokeiltava oikeilla laitteilla
- iPhone, Android ja Windows: kuuluuko suomi, myös lentotilassa ja asennettuna?
- Ukraina Windowsissa ja arabia iPhonessa
- Lauseiden vienti ja tuonti iPhonessa
