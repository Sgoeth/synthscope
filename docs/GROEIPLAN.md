# Groeiplan Timbrescope

Laatst bijgewerkt: 18 december 2026. Dit is een levend plan: we vullen het aan als iets werkt of juist niet.

**Volgorde in het kort**

| Fase | Wat | Wanneer | Jouw tijd |
|---|---|---|---|
| A | Fundament: bezoekersteller, Google en Bing | Week 1 | ± 1 uur, eenmalig |
| B | Affiliate: aanmelden bij winkels, links invullen | Week 1 t/m 4 | ± 3 uur verspreid, plus wachten op goedkeuring |
| C | Gidsen per apparaat, zodat Google je vindt | Doorlopend, 1 per 2 weken | Ik schrijf, jij keurt (15 min per gids) |
| D | Video's maken (nog niet posten) | Wanneer jij tijd hebt | Jouw tempo |
| E | Social accounts openen en posten | Pas als je 5 video's hebt die je goed vindt | Later |
| F | Advertenties op de gidsen | Pas bij 10.000+ weergaven per maand | Later |
| - | Maandelijkse check | Elke 1e van de maand | 30 min |

Eerste stap: fase A, stap 1 (Cloudflare-token).

---

## Fase A: fundament (week 1)

Doel: zien hoeveel mensen komen en zorgen dat Google en Bing de site kennen. Daarna loopt dit vanzelf.

1. **Bezoekersteller (Cloudflare Web Analytics).** De code staat al klaar.
   1. Log in op dash.cloudflare.com (gratis account).
   2. Zoek "Web Analytics", klik **Add a site**, vul in: `sgoeth.github.io`.
   3. Kopieer de token (de lange code na `"token":`) en geef hem aan Claude. Die token is niet geheim.
2. **Google Search Console.** Hiermee zie je waarop mensen zoeken en meld je de site aan bij Google.
   1. Ga naar search.google.com/search-console en log in met je Google-account.
   2. Kies **URL-voorvoegsel** en vul in: `https://sgoeth.github.io/timbrescope/`
   3. Kies als controle **HTML-tag**. Je krijgt een regel als `<meta name="google-site-verification" content="...">`.
   4. Geef die regel aan Claude; die zet hem op de homepage. Daarna klik jij op **Verifiëren**.
   5. Ga in Search Console naar **Sitemaps** en vul in: `sitemap.xml`. Klik **Indienen**.
3. **Bing Webmaster Tools** (ook voor DuckDuckGo en ChatGPT-zoeken). Ga naar bing.com/webmasters, kies **Importeren uit Google Search Console**. Geen extra code nodig.
4. **Beslis over een eigen domein** (bijvoorbeeld timbrescope.app of .com, ± €10–15 per jaar).
   - Nodig voor advertenties later en het oogt betrouwbaarder.
   - Hoe eerder hoe beter: Google bouwt vertrouwen op per adres. Een domein dat je later koppelt is te doen, maar elke verhuizing kost tijdelijk wat zichtbaarheid.
   - Geen haast: binnen 1 à 2 maanden beslissen is prima. Claude regelt de koppeling met GitHub Pages; jij koopt het domein.

---

## Fase B: affiliate, voor beginners

### Hoe het werkt

1. Je meldt je aan bij een winkel of bij een netwerk dat namens winkels werkt (Awin, TradeTracker).
2. Na goedkeuring krijg je eigen links. In die link zit jouw code.
3. Klikt een bezoeker op zo'n link en koopt hij binnen een bepaalde tijd (de "cookieduur", bijvoorbeeld 14 of 30 dagen) iets, dan krijg jij een percentage.
4. Uitbetaling gaat naar je bankrekening zodra je boven een minimum zit (vaak €25–50).

De bezoeker betaalt niets extra. De site meldt al overal dat het affiliate-links zijn.

### Welke winkels, in welke volgorde

| # | Partij | Voor wie (regio in `affiliates.js`) | Voorwaarde | Commissie | Wanneer |
|---|---|---|---|---|---|
| 1 | **Gear4music via Awin** | Bijna heel Europa: `nl`, `de`, `fr`, `es`, `it`, `uk` (eigen winkel per land) | Aanvraag via Awin, handmatige goedkeuring | Tot 5%, 30 dagen ([Gear4music](https://gear4music.com/information/affiliates-program), [Awin](https://ui.awin.com/merchant-profile/1117)) | Nu |
| 2 | **bol** (Partnerprogramma) | `nl` (Nederland en België) | Account met je website | Per categorie, muziek onbekend: zie het overzicht na inloggen ([bol](https://partnerplatform.bol.com/en/need-help/finance/commission/)) | Nu |
| 3 | **Amazon Associates** | Eerst `de` en `nl`; later `fr`, `es`, `it`, `uk`, `us`, `jp`, `br` | **3 verkopen binnen 180 dagen**, anders gaat het account dicht en werken de links niet meer ([Amazon](https://affiliate-program.amazon.com/help/node/topic/G7MJTPEP9NC3YKMG)) | ± 3% op instrumenten | Pas als er bezoek is (zie hieronder) |
| 4 | **Thomann** (Premium Partner) | Europa | 500 unieke bezoekers per dag, of 5.000 volgers op social ([Thomann FAQ](https://www.thomannmusic.com/faq_question_how_do_i_become_a_thomann_affiliate.html)) | 3,5% websites, 4,5% creators, 14 dagen | Later, als je die aantallen haalt |
| 5 | **Bax-shop via TradeTracker** | `nl` en andere EU-landen | Aanvraag via TradeTracker | Onbekend; cookie volgens een overzichtssite maar 1 dag ([affi.io](https://affi.io/m/bax-shop-nl)) | Optioneel |

Waarom deze volgorde:
- **Gear4music** dekt met één aanmelding de meeste talen van de app.
- **bol** is in Nederland en België de plek waar mensen een kabel kopen.
- **Amazon** pas iets later, vanwege de regel van 3 verkopen in 180 dagen. Meld je pas aan als er wat bezoek is (bijvoorbeeld 50+ bezoekers per dag), anders verlies je het account.
- **Japan en Brazilië** (`jp`, `br`): later via Amazon. Tot die tijd zien bezoekers daar gewoon geen winkellinks.
- **VS** (`us`): Amazon. Sweetwater is een optie, maar de voorwaarden zijn onduidelijk (soms per klik in plaats van per verkoop).

### Aanmelden, stap voor stap (geldt voor elke partij)

1. Zorg dat je bij de hand hebt:
   - de website: `https://sgoeth.github.io/timbrescope/` (of je eigen domein);
   - een korte omschrijving, die je kunt plakken:
     > Timbrescope is a free web app that shows the waveform, filter and groove of synths and drum machines over USB-C. The site has setup guides per device and recommends data cables, audio interfaces and small mixers where users need them. Traffic comes from search and music-maker communities.
   - je IBAN, adres en BSN of KvK-nummer (sommige vragen dat voor uitbetaling of belasting);
   - een zakelijk of apart e-mailadres (handig, niet verplicht).
2. Vul het aanmeldformulier in. Bij "promotiemethode" kies je: website / content / reviews / gidsen.
3. Wacht op goedkeuring. Dat duurt van een paar dagen tot een paar weken. Een afwijzing is normaal bij een nieuwe site: opnieuw proberen na 1 à 2 maanden.
4. Na goedkeuring maak je links aan in hun dashboard (zie hieronder welke).

### Wat je met Claude deelt

Alleen links of je partner-code. **Nooit wachtwoorden of inloggegevens.**

| Partij | Wat je deelt |
|---|---|
| Gear4music / Awin | Per land een link naar de categorieën: USB-C-kabels, audio-interfaces, kleine mixers. Of: je Awin publisher-ID, dan maakt Claude de links. |
| bol | Je site-ID (een getal), of de partnerlinks naar de producten |
| Amazon | Je tracking-ID per land (eindigt op `-21` of `-20`) |
| Elke partij | Voor de apparatenpagina: links naar de apparaten zelf (Digitakt, EP-133 enzovoort), als de winkel ze verkoopt |

Claude zet die in `assets/affiliates.js` op de juiste plek per land. Ze verschijnen dan vanzelf in de app (onder de +, bij de stappen en bij "geen geluid") en op de site.

**Tip:** link naar een categoriepagina in plaats van één product. Een product kan uitverkocht raken, een categorie niet. Een concreet aanbevolen product geeft wel meer kliks; dat kan later.

### Administratie en belasting

- Affiliate-inkomsten en Ko-fi zijn inkomsten. Die geef je op bij je belastingaangifte.
- Of je je bij de KvK moet inschrijven hangt af van hoeveel en hoe vaak. **Check dit bij de Belastingdienst of een boekhouder**; dit plan is geen belastingadvies.
- Amazon en sommige netwerken vragen een belastingformulier in te vullen (een online vragenlijst). Dat hoort erbij en is normaal.
- Houd één simpel overzicht bij (maand, partij, bedrag). Een spreadsheet is genoeg.

### Ko-fi

1. Maak een account op ko-fi.com.
2. Geef Claude je Ko-fi-naam (het stuk na ko-fi.com/).
3. De knop verschijnt dan in de app (onder de +) en onderaan alle pagina's.

---

## Fase C: gidsen per apparaat (doorlopend)

Dit is de motor op lange termijn. Elke gids is een pagina die Google kan tonen bij een zoekvraag als "Digitakt USB audio iPhone" of "EP-133 no sound USB-C".

- **Ritme:** 1 gids per 2 weken. Claude schrijft, jij leest hem kort na (15 minuten).
- **Volgorde:** de apparaten met de meeste zoekvragen eerst. Startlijst: Elektron Digitakt, Teenage Engineering EP-133, Roland SP-404MKII, Korg volca (via interface), Arturia MicroFreak. Na 2 maanden passen we de lijst aan op wat Search Console laat zien.
- **Per gids:** aansluiten, de juiste instelling op het apparaat, wat je in de app ziet, wat te doen bij geen geluid, en de spullen die je nodig hebt (affiliate).
- **Elke gids komt in de sitemap**, en de apparatenpagina linkt ernaar.
- **Eerlijk:** stappen die we niet zeker weten, staan er als "niet bevestigd" bij. Liever minder pagina's die kloppen dan veel pagina's met fouten.

---

## Fase D: video's maken (nog niet posten)

Je maakt eerst video's in je eigen tempo. Posten komt pas als je ze goed genoeg vindt.

1. **Eigen Timbrescope-kanalen** (10 minuten). Gekozen: een los kanaal, geen persoonlijk kanaal (je begint toch bij 0, en zo lopen je muziek en de tool niet door elkaar). Maak op YouTube, TikTok en Instagram een account met dezelfde naam (`timbrescope`), nog zonder te posten. Profielfoto: `youtube/youtube-profielfoto-800.png` in de Weerapp-repo.
   - Praat in de video's wel als maker ("Ik heb dit gemaakt omdat…"). Dat wekt meer vertrouwen dan een merkstem.
2. **Maak 5 video's** voordat je iets post. Ideeën en scripts staan in `docs/SHORTS_SCRIPTS.md`.
3. **Wat goed werkt:**
   - Echt beeld: jouw apparaat, je hand aan een knop, de app die meteen reageert (schermopname).
   - Binnen 2 seconden iets zien bewegen.
   - Staand, 9:16, 15–30 seconden.
   - Geluid aan, want het gaat om klank.
   - Eén ding per video ("zo ziet resonantie eruit", "is je kick in toon?").
4. **Gemini/Veo:** goed voor sfeerbeelden tussendoor, niet voor de app zelf. Kies vooraf 9:16.
5. **Je eigen check vóór posten:** zou jij blijven kijken als je dit tegenkwam? Ja bij 3 van de 5: dan door naar fase E.

## Fase E: social (later)

1. Begin met het Timbrescope-kanaal op YouTube (Shorts is het makkelijkst terug te vinden via Google).
2. Plaats dezelfde video ook op TikTok en Reels; dat kost geen extra werk.
3. Ritme: 1 video per week is genoeg. Liever volhouden dan pieken.
4. Daarna, één keer per community, een post als maker met een video: r/synthesizers, een subreddit per merk, het Elektronauts-forum. Lees eerst de regels voor zelfpromotie. Claude schrijft de teksten.
5. Link in je bio: de homepage van de site, niet de app. Op de homepage staan de gidsen en de spullen.

## Fase F: advertenties (pas later)

Aanzetten als **alle drie** kloppen:
- de gidsen hebben samen 10.000+ weergaven per maand;
- je hebt een eigen domein;
- er is een goedgekeurde cookiebanner (verplicht voor advertenties van Google in Europa).

Dan één blok, alleen op de gidsen, onderaan de tekst. Nooit in de app. Het blok staat al klaar in `assets/ads.js`.

---

## Maandelijkse check (30 minuten, elke 1e van de maand)

1. **Cloudflare:** hoeveel bezoekers, en van welke pagina's en landen?
2. **Search Console:** op welke zoekwoorden word je gevonden? Komt een apparaat vaak voor zonder eigen gids? Dan is dat de volgende gids.
3. **Affiliate-dashboards:** kliks en verkopen per partij.
4. **Beslis één verbetering** voor de komende maand en zet die hieronder in het logboek.
5. Geef de cijfers aan Claude; die zet ze in het logboek en stelt de volgende stap voor.

### Logboek

| Maand | Bezoekers | Top zoekwoord | Kliks winkels | Verkopen | Opbrengst | Verbetering |
|---|---|---|---|---|---|---|
| jan 2027 | | | | | | |

---

## Wat je met Claude deelt (alles op een rij)

| Wat | Waarvoor | Geheim? |
|---|---|---|
| Cloudflare-token | Bezoekersteller | Nee |
| Google-verificatieregel | Search Console | Nee |
| Affiliate-links of partner-ID's | Winkellinks per land | Nee, ze staan in de pagina |
| Ko-fi-naam | Steunknop | Nee |
| Eigen domein (als je dat koopt) | Koppeling met GitHub Pages | Nee |
| Wachtwoorden, IBAN, BSN | **Nooit delen** | Ja |
