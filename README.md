# Timbrescope

(Werknaam was SynthScope.)

Live: https://sgoeth.github.io/timbrescope/

Zie wat je synth of drumcomputer doet: live golfvorm, spectrum, vormherkenning, beat en opnemen, op je telefoon, tablet of laptop.
Webapp zonder build-stap (HTML, CSS en JavaScript). Werkend prototype voor de latere iPhone-app.

## Inhoud

- `app/`: de app. Golf met historie, vorm herkennen (incl. pulsbreedte), toonhoogte over tijd, spectrogram, spectrum, knop-coach (envelope, filter, LFO), A/B vergelijken, beat-view met swing en kick-stemming, opnemen, laatste 30 sec bewaren, opname analyseren, bestand openen (WAV, M4A, MP3, AIFF), slimme bestandsnamen, klankdagboek (notitie, labels, vergelijk met live), terugkijken na Stilzetten (30 sec), beeld bewaren (PNG), tikken om te lezen, knijpen om te zoomen, opnames blijven bewaard op het toestel, intro en rondleiding, instellingen.
- `apparaten-en-app-store.md`: welke apparaten werken (met bronnen) en voorstel voor App Store-tekst en zoekwoorden.
- `test/`: USB-test. Checkt of de iPhone het geluid van de S-1 / T-8 via USB-C binnenkrijgt.
- `index.html`: landingspagina (Engels) met één knop naar `app/`.
- `roland-s1/`, `roland-t8/`, `usb-c-setup/`: gidsen voor zoekmachines, elk met link naar de app.
- `site.css`: stijl van de landingspagina en gidsen.
- `assets/`: screenshots, `og.png` (deelplaatje 1200×630) en `affiliates.js`. `assets/img/`: kabels, interface-schema en studiofoto (gemaakt met Gemini, app-screenshot erin geplakt).
- `sitemap.xml`, `robots.txt`.
- `docs/SHORTS_SCRIPTS.md`: vijf scripts voor korte video's.

## Lokaal bekijken

    python3 -m http.server 8000

Open daarna http://localhost:8000/app/. Microfoontoegang werkt alleen via https of localhost.
Na een wijziging in `app.css` of een `.js`: het nummer achter `?v=` ophogen in `app/index.html` en `app/i18n.js`, en `V` in `app/sw.js` op hetzelfde nummer zetten. Anders toont Safari of de offline-cache de oude versie.

## Meetwaarden niet verslechteren

De meet-analyser (`anM`, 8192, smoothing 0,6) en het toonhoogte-venster (oudste 2048 samples) zijn getest.
Na elke wijziging met de demo controleren: zaag 96–99%, blok 93–95%, sinus ~100%, beat 124 BPM, kick 48 Hz, swing 58%.
Nieuwe metingen (swing, envelope, LFO, laatste 30 sec) hebben elk een eigen meter, zodat de geteste niet veranderen.
Testhaakje: `window.DEMO_TEST` (vaste cutoff, LFO, ADSR, golfvorm) en `window.DEMO_SWING` sturen de demo voor tests.

## Opname analyseren (`app/analyse.js`)

Na een opname: Opnames → Analyseer. Bovenaan een samenvatting met 3 tips, daaronder een tijdlijn om door te scrubben (noot, vorm, filter, niveau per moment), en inzichten.

Getest met een gemaakte track (intro, opbouw met filter, drop, break, drop 2): tempo 118/124/132 BPM goed, swing 50/58/67% goed, stukken precies op de maat, filter-opbouw gevonden, toonsoort F♯-mineur goed, clipping gevonden.

Grenzen (eerlijk):
- Stuknamen (intro, opbouw, drop, break) zijn een gok op basis van niveau en kick.
- Kick-toon alleen als de losse kicks het eens zijn. Speelt de bas er hard doorheen, dan zegt de app "niet zeker".
- Nog niet getest met echte opnames van de S-1 en T-8.

## Demo

- De synth-demo speelt twee octaven hoger (A3–A4), zodat je hem ook via de iPhone-speaker hoort. Testhaakjes (`DEMO_TEST`) spelen op de oude hoogte, zodat de metingen vergelijkbaar blijven. Herkenning gemeten: gelijk of iets beter.
- In de demo staat onder Bewaard een voorbeeld-opname (46 sec, F♯-mineur, 124 BPM, swing 58%) om de analyse te laten zien. Analyse vindt: 124 BPM, F♯-mineur, swing 58%, kick F♯1 past, intro/opbouw/drop/break/drop 2 op de maat.
- Stilteschakelaar iPhone: de demo zet het geluid op het mediakanaal ('playback'), anders hoor je niets.

## Bewaren op het toestel (`app/library.js`)

Opnames staan in IndexedDB, klanken in localStorage. Ze blijven staan na sluiten.
Let op: Safari kan opgeslagen gegevens van websites opruimen als je de site 7 dagen niet gebruikt. Zet de app op je beginscherm, dan geldt dat niet. Belangrijke opnames: altijd ook Bewaar/deel.

## Tipregel en Jam-stand (`app/tools.js`)
- Tipregel: één korte tip onderin het grote beeld (stemming, kick-toon, swing, te hard). Alleen als de meting stabiel is; wisselt hooguit elke 2,5 sec.
- Jam-stand (knop Jam bovenin; uitleg in de demo-tour en een eenmalige hint na 1 minuut spelen met een echte ingang): groot getal + het grote beeld, de rest verdwijnt. Synth: noot + cent. Beat: kick-toon + swing. Bedoeld om op armlengte af te lezen tijdens het spelen. Mockup: `docs/groot-mockup.png` (variant B gekozen).
- Volgorde daarna: digitale clipping als tip → nazoeken of kick + bas samen via USB binnenkomen → pas dan kick/bas-check. Geparkeerd: drive-herkenning, S-1-hints, auto-hold.

## Talen (`app/i18n.js`, `app/lang/`)
- Engels is de standaard. Ook: Nederlands, Duits, Frans, Spaans, Japans, Portugees. De app kiest de taal van de telefoon; anders Engels. Wisselen kan in Instellingen.
- Alle teksten staan in `app/lang/strings.txt` (één regel per tekst, kolommen gescheiden door ‖). De Nederlandse tekst is de sleutel. Na aanpassen: `python3 app/lang/build.py`.
- De vertalingen zijn gemaakt door Claude, niet door moedertaalsprekers. Laat ze nakijken voor publicatie.
- Interne namen (secties, tags) blijven Nederlands in de code en worden pas bij het tonen vertaald. Meetwaarden zijn in elke taal gelijk.

## Kick en bas via USB (T-8)
- De T-8 stuurt via USB één stereomix (USB Audio Class 2.0, zelfde als MIX OUT; geen losse kanalen in de handleiding). Kick en de eigen bas van de T-8 komen dus samen binnen.
- Wisselt de kick-toon langer dan 4 sec, dan zegt de tipregel: zet de bas even stil ([SHIFT] + [BASS]).
- S-1 + T-8 tegelijk kan alleen via een mixer of interface met twee ingangen (staat in de apparatenlijst).
- Nog te doen na de echte test: live kick/bas-botsing.

## Weggehaald (focus)
Video 9:16 voor social media, knippen en exporteren (loops, splitsen, stilte weg), foto + deelplaatje bij klanken. Oude foto's worden nog opgeruimd bij verwijderen.

## Ontwerp

Varianten: A (scope), B (knop-coach) en C (T-8 beat-view). Gekozen: A als basis, met B en C erbij.

Stijl "meetinstrument" (zodat het niet als een standaard AI-app oogt):
- Systeemletter van de iPhone; naam en grote cijfers in Jam in vaste breedte (SF Mono). Geen eigen lettertypes meer.
- Vlakke panelen met een dunne rand, kleine afronding (4–10 px), geen glas, schaduw, verloop of gloed.
- Geen pilvormen en gekleurde labels; de samenvatting staat in een tabelletje. Inzichten hebben een gekleurd streepje in plaats van een icoon.
- Geen ✓ ⟲ ＋ ▶ en geen · als scheiding (wel → waar het een verandering aangeeft).
- Uitleg onder de beelden gaat uit na de rondleiding; weer aan te zetten in Instellingen.

## Voor publicatie (niet vergeten)

1. ~~App verhuizen naar deze repo.~~ Gedaan. In `Weerapp/synthscope-test/` staan alleen nog doorverwijzingen.
2. ~~Hosting.~~ Gedaan: repo openbaar, GitHub Pages vanaf branch `claude/magical-carson-9wbcxw`.
3. ~~Naam checken.~~ Gekozen: Timbrescope (geen app of product met die naam gevonden in App Store en web, dec 2026). Nog zelf checken: merkregister (TMview) en domein. Repo hernoemd naar timbrescope.
4. Kleur: gekozen is grafiet + amber, donker/licht volgt de iPhone met een schakelaar. Zit al in de testversie.
5. Testen op iPhone met de S-1 en T-8 via USB-C.
6. Beslissen: webapp houden of een echte iPhone-app (App Store) maken.

## Geparkeerd: widgets (alleen in een App Store-app)

Een webapp kan geen widgets maken. Ontwerp ligt klaar in `docs/widgets-mockup.png`:

- A · Snelstart (klein): opent direct Synth of Beat.
- B · Knop in bedieningspaneel + toegangsscherm: "Bewaar laatste 30 sec" of opname starten.
- C · Laatste sound (middel): golf van de laatste opname, met "Vergelijk live" en "Video".

## Brede indeling (tablet, laptop)

Vanaf 760 px breed en 600 px hoog: één groot beeld en vier kleine tegelijk (Synth: golf, vorm, spectrogram, knop-coach, spectrum). Liggend staat het grote beeld links. Op de telefoon blijft het één groot en twee klein. In Jam verdwijnen de tabs, zodat een staande schermopname schoon 9:16 is.

## Offline en beginscherm (PWA)

`app/manifest.webmanifest` en `app/sw.js`. De service worker bewaart de app na het eerste bezoek, zodat hij ook zonder internet opent (studio zonder wifi). HTML haalt hij eerst van het netwerk, bestanden met `?v=` uit de cache.

## Voor iedereen

De app en site zijn voor elke synth en drumcomputer. S-1 en T-8 hebben een eigen gids, net als elk ander apparaat er een kan krijgen, maar teksten in de app, op de homepage en in de USB-C-gids blijven algemeen.

## Affiliate-links

Alles staat in `assets/affiliates.js`, per link een url per regio: `nl` (NL + BE), `de` (DE, AT, CH), `fr`, `es`, `it`, `pt`, `br`, `jp`, `uk` (VK + IE), `us` (VS + CA) en `all` (de rest).
De regio komt uit de land- en taalinstelling van de browser (bijv. `nl-BE`, `pt-BR`), niet uit de taal die iemand in de app kiest. Lege regio valt terug op `all`; is die ook leeg, dan ziet die bezoeker de link niet. Alles leeg = geen blok.
Waar ze verschijnen:
- App, vaste plek: de + rechtsboven (altijd zichtbaar) opent "Hulp en spullen": hulp bij geen geluid, apparaat kiezen, rondleiding, Handige spullen, de apparatenlijst met winkel-links en Ko-fi.
- App, op het juiste moment: "Interface bekijken" in de stappen bij een apparaat zonder USB-geluid, en "Datakabel nodig?" in de melding bij geen geluid.
- Site: "Get a data cable" bij stap 1 op de landingspagina, `roland-s1/`, `roland-t8/` en `usb-c-setup/`, plus het spullenblok op de landingspagina, `usb-c-setup/` en `devices/`.
- App, na de demo: wie de demo verlaat (tik op "Demo" rechtsboven) en nog nooit een USB-apparaat aansloot, ziet één keer ooit "Nog geen eigen synth? Bekijk welke apparaten werken", met een link naar `devices/` (geen directe winkel-link).
- Is een link leeg, dan verdwijnt hij overal vanzelf.

 Altijd met `rel="noopener sponsored"` en een korte uitleg dat het affiliate-links zijn.
Let op: een link naar bol of Amazon.nl werkt niet voor een bezoeker uit Japan. Vul dus per regio een winkel in die daar levert.

## Apparaten (`assets/devices.js`)

Eén lijst voor app en site: naam, soort (synth/drum), route (USB of via interface), zekerheid, stappen en een patroon om de USB-naam te herkennen.
- App: op het startscherm "Wat sluit je aan?" (5 knoppen + Ander apparaat met zoeken). De app herkent het apparaat bij Start en opent Synth of Beat. Bij geen geluid toont hij de stappen van dat apparaat. Onder de + staat dezelfde lijst, met winkel-link als die in `assets/affiliates.js` is ingevuld.
- Site: `/devices/` wordt gemaakt met `python3 tools/make_devices_page.py`. Draai dat opnieuw na een wijziging in de lijst. Het script zet ook "Devices" in de menu's en de merk-disclaimer onder elke pagina.
- Een apparaat toevoegen: regel in `assets/devices.js`, zelfde id in `assets/affiliates.js`, script draaien. Nieuwe stap-soort? Tekst toevoegen in `app/devices-ui.js` (en `app/lang/strings.txt`) en in het script.

## Ko-fi (staat uit)

Vul in `assets/support.js` je Ko-fi-naam in (`kofi: 'jouwnaam'`). Dan verschijnt een link onder de + in de app (7 talen) en in de voet van alle site-pagina's. Leeg = nergens zichtbaar. Er wordt geen script van Ko-fi geladen, alleen een gewone link.

## Advertentieblok (staat uit)

Alleen in de drie gidsen, tussen de uitleg en de vragen. Nooit in `app/` of op de startpagina.
Aanzetten in `assets/ads.js`: `enabled: true` en `client` + `slot` uit AdSense. Staat het uit, dan laadt er niets van Google en neemt het blok geen ruimte in.
Voor AdSense nodig: een eigen domein (AdSense wil `ads.txt` in de root, dat kan niet op `sgoeth.github.io/timbrescope/`) en een cookiemelding met toestemming (verplicht in de EU).

## Zoekmachines

- Elke pagina heeft een eigen title, description, canonical, Open Graph en Twitter-kaart. Landingspagina: JSON-LD SoftwareApplication + FAQPage; gidsen: FAQPage.
- `robots.txt` telt alleen in de root van een domein. Op `sgoeth.github.io/timbrescope/` doet hij dus niets. Stuur `sitemap.xml` in via Google Search Console.
- Onder elke pagina staat dat Timbrescope niet bij Roland hoort. Laat dat staan.
- De gidsen worden met een script gemaakt dat niet in de repo staat. Kleine tekstwijzigingen kun je gewoon in de HTML doen.

## Geparkeerd: akkoordnamen

Mockup in `docs/akkoorden-mockup.png` (A tegel, B verloop per maat, C met toonsoort en tip). Voorkeur als het terugkomt: alleen de tegel, die vanzelf verschijnt bij 3+ noten tegelijk. Eerst testen met echte S-1 en T-8.

## Groeiplan

Zie `docs/GROEIPLAN.md`: bezoekersteller, Google, affiliate voor beginners, gidsen, video's, social en advertenties, met een maandelijkse check.

## Bezoekersteller

`assets/analytics.js`: Cloudflare Web Analytics, gratis en zonder cookies (dus geen cookiebanner). Zet je token in `cfToken`. Leeg = er wordt niets geladen. Staat op alle site-pagina's en in de app. Lokaal (localhost) telt hij niet mee.

## Snelheid

- Beelden worden getekend op maximaal 2x scherpte (ook op 3x-schermen). Haalt een toestel geen vloeiend beeld, dan tekent de app vanzelf lichter (1,5x en om de spoorlijn). Meten blijft altijd gelijk.
- Zelf testen: open `app/?perf`. Linksboven staan beelden per seconde, de traagste frame, of de lichte stand aan staat, en de vertraging van de ingang.
