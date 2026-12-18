# Apparaten en App Store-zoekwoorden

Stand: december 2026. Alleen wat in bronnen staat; zekerheid per regel aangegeven.

Let op: de actuele lijst die de app en de site gebruiken staat in `assets/devices.js` (december 2026 uitgebreid met SP-404MKII, MC-101/707, SH-4d, Digitakt II, OP-XY/OP-Z en meer). Dit bestand is de onderzoeksnotitie met bronnen.
Timbrescope werkt met **elk** geluid dat de iPhone binnenkrijgt. De vraag is alleen hóe het binnenkomt.

## 1. Direct via USB-C (het apparaat is zelf een audio-interface)

| Apparaat | Zekerheid | Bron / let op |
|---|---|---|
| Roland S-1, T-8, J-6, E-4, P-6 (AIRA Compact) | Hoog: Roland zegt "class compliant, geen driver nodig" | Roland AIRA Compact-artikel, S-1-handleiding (USB Audio Device Class 2.0). Geen USB-hub gebruiken. |
| Teenage Engineering OP-1 field | Hoog: "built-in 10-channel usb-c audio interface", "usb audio class 1.0" | Productpagina teenage.engineering |
| Teenage Engineering EP-133 K.O. II, EP-40, EP-1320 | Middel: USB-audio vanaf OS 2.5 (EP-1320: 1.5); instelling SMP > USB > MON | TE-gids "what's new", OP Forums |
| Elektron Digitakt, Digitone (eerste generatie) | Hoog: class compliant USB-audio sinds 2020 (OS 1.20 / 1.30) | Synthtopia, forums |
| Elektron Digitakt II, Digitone II, Syntakt | Laag: niet officieel bevestigd voor iPhone | Forums spreken elkaar tegen |
| Roland TR-6S | Laag-middel: volgens gebruikers en een winkel class compliant | Loopy Pro-forum |
| Akai MPC One | Laag: USB class audio sinds firmware 2.10, wisselende ervaringen met iOS | Audiobus-forum |
| Polyend Play+, Tracker Mini | Laag: werkt bij sommigen, officieel niet ondersteund op mobiel | Polyend Backstage, Sound On Sound |

## 2. Via een audio-interface (USB-C-kastje met jack-ingang)

Werkt met alles wat een koptelefoon- of line-uitgang heeft. Voorbeelden van apparaten **zonder** USB-audio
(USB alleen voor MIDI of niet bevestigd): Korg volca-serie, Behringer TD-3 (USB = MIDI), RD-6, RD-9,
Arturia MicroFreak en MiniFreak (USB = MIDI/updates), Novation Circuit Tracks en Rhythm (class compliant MIDI; audio niet bevestigd).
Interfaces die volgens de maker met iPhone werken: Universal Audio Volt 2 (iOS 14+), MOTU M2, Korg microAUDIO 22.

## 3. Via de microfoon van de iPhone
Alles: synths, drumcomputers, gitaar, stem. Minder precies door ruimte en achtergrondgeluid.

## 4. App Store-tekst (voorstel)

Regels: titel max. 30 tekens, ondertitel max. 30, zoekwoordveld max. 100 (komma's zonder spaties, geen woorden herhalen die al in titel of ondertitel staan).
**Let op:** merknamen van anderen (Roland, Elektron, Korg …) niet in het zoekwoordveld zetten; Apple kan de app daarom afkeuren.
In de beschrijving mag je wel feitelijk noemen waarmee het werkt.

**Engels (belangrijkste markt)**
- Titel: `Timbrescope: Synth Visualizer` (29)
- Ondertitel: `Waveform, filter & beat scope` (29)
- Zoekwoorden (99): `oscilloscope,spectrum,analyzer,drum,machine,swing,tuner,lfo,adsr,envelope,techno,garage,sound,audio`

**Nederlands**
- Titel: `Timbrescope: Synth Visualizer` (zelfde merk)
- Ondertitel: `Zie wat je synth doet` (21)
- Zoekwoorden (99): `oscilloscoop,golfvorm,spectrum,drumcomputer,swing,stemmer,filter,lfo,envelope,techno,geluid,analyse`

Beschrijving, eerste zin (die zie je zonder op "meer" te tikken):
"Draai aan een knop en zie wat er gebeurt: Timbrescope herkent je golfvorm, meet filter, envelope, LFO en swing, en legt het uit in gewone taal."

## Bronnen
- https://articles.roland.com/?p=63853 (AIRA Compact: class compliant)
- https://static.roland.com/manuals/s-1_manual_v102/eng/87294953.html (S-1: USB Audio Class 2.0, iOS)
- https://www.roland.com/global/support/support_news/25090811ios1/ (Roland iOS-compatibiliteit)
- https://teenage.engineering/products/op-1 (OP-1 field)
- https://teenage.engineering/guides/ep-133/whats-new en https://op-forums.com/t/usb-in-and-out-on-the-ep-2026-2-5-and-1-5-updates/31717 (EP-133)
- https://www.synthtopia.com/content/2020/06/10/elektron-updates-digitone-digitakt-with-class-compliant-usb-audio-trig-probability-more/ (Digitakt/Digitone)
- https://www.elektronauts.com/t/digitakt-ii-multiple-class-compliant-audio-channels/215600 (Digitakt II, onduidelijk)
- https://forum.loopypro.com/discussion/51850/roland-tr-06-and-ios-15 (TR-6S)
- https://backstage.polyend.com/t/usb-audio-out-support-for-mobile-devices/15247 (Polyend)
- https://www.adorama.com/BETD3SR.html (TD-3: USB MIDI)
- https://www.arturia.com/products/hardware-synths/minifreak/overview (MiniFreak)
- https://novationmusic.com/products/circuit-tracks (Circuit Tracks)
- https://www.uaudio.com/products/volt-2-usb-audio-interface (Volt 2)
- https://www.bhphotovideo.com/c/product/1514482-REG/motu_3120_m2_2x2_usb_c_audio.html (MOTU M2)
- https://www.apptweak.com/en/aso-blog/how-to-optimize-your-ios-keyword-field (zoekwoordveld)
- https://dev.to/asoplaybook/how-to-use-the-app-store-keyword-field-without-wasting-100-characters-488h
