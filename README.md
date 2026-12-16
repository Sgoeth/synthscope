# Timbrescope

(Werknaam was SynthScope; de repo en de link heten nog zo.)

Live: https://sgoeth.github.io/synthscope/

Zie wat je Roland S-1 en T-8 doen: live golfvorm, spectrum, vormherkenning, beat en opnemen, op je iPhone.
Webapp zonder build-stap (HTML, CSS en JavaScript). Werkend prototype voor de latere iPhone-app.

## Inhoud

- `app/`: de app. Golf met historie, vorm herkennen (incl. pulsbreedte), toonhoogte over tijd, spectrogram, spectrum, A/B vergelijken, beat-view, opnemen, instellingen.
- `test/`: USB-test. Checkt of de iPhone het geluid van de S-1 / T-8 via USB-C binnenkrijgt.
- `fonts/`: Bricolage Grotesque en Figtree (gedeeld door app en test).
- `index.html`: stuurt door naar `app/`.

## Lokaal bekijken

    python3 -m http.server 8000

Open daarna http://localhost:8000/app/. Microfoontoegang werkt alleen via https of localhost.
Na een wijziging in `app.css` of `app.js`: het nummer achter `?v=` in `app/index.html` ophogen, anders toont Safari de oude versie.

## Meetwaarden niet verslechteren

De meet-analyser (`anM`, 8192, smoothing 0,6) en het toonhoogte-venster (oudste 2048 samples) zijn getest.
Na elke wijziging met de demo controleren: zaag 96–99%, blok 93–95%, sinus ~100%, beat 124 BPM, kick 48 Hz.

## Ontwerp

Varianten: A (scope), B (knop-coach) en C (T-8 beat-view). Gekozen: A als basis, met B en C erbij.

## Voor publicatie (niet vergeten)

1. ~~App verhuizen naar deze repo.~~ Gedaan. In `Weerapp/synthscope-test/` staan alleen nog doorverwijzingen.
2. ~~Hosting.~~ Gedaan: repo openbaar, GitHub Pages vanaf branch `claude/magical-carson-9wbcxw`.
3. ~~Naam checken.~~ Gekozen: Timbrescope (geen app of product met die naam gevonden in App Store en web, dec 2026). Nog zelf checken: merkregister (TMview) en domein. Repo hernoemen kan later; dan verandert de Pages-link.
4. Kleur: gekozen is grafiet + amber, donker/licht volgt de iPhone met een schakelaar. Zit al in de testversie.
5. Testen op iPhone met de S-1 en T-8 via USB-C.
6. Beslissen: webapp houden of een echte iPhone-app (App Store) maken.
