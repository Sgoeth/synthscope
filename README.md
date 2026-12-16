# SynthScope

Zie wat je Roland S-1 en T-8 doen: live golfvorm, spectrum en opnemen, op je iPhone.
Webapp zonder build-stap (HTML, CSS en JavaScript), in dezelfde stijl als de Weerapp.

## Nu

- `test/`: USB-test. Checkt of de iPhone het geluid van de S-1 / T-8 via USB-C binnenkrijgt, laat de golf zien en maakt een opname van 5 seconden.

## Lokaal bekijken

    python3 -m http.server 8000

Open daarna http://localhost:8000/test/. Microfoontoegang werkt alleen via https of localhost.

## Ontwerp

Varianten: A (scope), B (knop-coach) en C (T-8 beat-view). Gekozen: A als basis, met B en C erbij.

## Voor publicatie (niet vergeten)

1. App verhuizen van `Weerapp/synthscope-test/` naar deze repo, en de map daarna uit de Weerapp halen.
2. Hosting kiezen voor deze repo (GitHub Pages vraagt een openbare repo of een betaald account; alternatief Cloudflare Pages).
3. Naam checken: er bestaat al een iPad-app "SynthScaper". "SynthScope" lijkt daar sterk op.
4. Kleur: gekozen is grafiet + amber, donker/licht volgt de iPhone met een schakelaar. Zit al in de testversie.
5. Testen op iPhone met de S-1 en T-8 via USB-C.
6. Beslissen: webapp houden of een echte iPhone-app (App Store) maken.
