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
