# Puheapuri

Avaa sivu: https://mthtiko.github.io/puheapuri/

Verkkosivu henkilöille, jotka eivät pysty puhumaan. Käyttäjä kirjoittaa tai valitsee valmiin lauseen, ja laitteen oma puhesynteesi sanoo sen ääneen.

- Näppäimistö ja valmiit lauseet, joita voi lisätä, muokata, järjestää ja poistaa
- Kielet: suomi, ruotsi, englanti, venäjä, ukraina ja arabia. Puheen kieleksi voi valita myös muun kielen, jolle laitteessa on ääni.
- Kuusi teemaa, säädettävä näppäinten ja tekstin koko, vapina-apu
- Toimii ilman nettiä ensimmäisen avauksen jälkeen, jos laitteessa on kielelle paikallinen ääni
- Ei kirjautumista, seurantaa eikä ulkoisia palveluja. Lauseet tallentuvat vain laitteelle.

## Tiedostot

| Tiedosto | Sisältö |
|---|---|
| `index.html`, `style.css` | Rakenne, ulkoasu ja teemat |
| `app.js` | Lauseet, näppäimistö, asetukset, tallennus |
| `speech.js` | Puhesynteesi |
| `lang.js` | Käännökset, valmiit lauseet, näppäinrivit |
| `theme.js` | Teeman valinta ennen sivun piirtämistä |
| `sw.js`, `manifest.webmanifest` | Offline-käyttö ja asennus |
| `docs/opitut-asiat.md` | Taustatutkimuksen tulokset ja lähteet |

Sivulla ei ole käännösvaihetta. Kokeile paikallisesti: `python3 -m http.server` ja avaa `http://localhost:8000`.

## Julkaisu GitHub Pagesissa

1. Settings > Pages > Source: *Deploy from a branch*, haara `main`, kansio `/ (root)`, Save.
2. Ilmaisella GitHub-tilillä arkiston pitää olla julkinen.

**Kun muutat mitä tahansa tiedostoa, nosta `CACHE`-versionumeroa tiedostossa `sw.js`.** Muuten käyttäjät eivät saa uutta versiota.
