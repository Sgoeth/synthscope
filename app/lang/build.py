#!/usr/bin/env python3
"""Bouwt lang/xx.js uit strings.txt. Draai: python3 lang/build.py"""
import json, os
here = os.path.dirname(os.path.abspath(__file__))
codes = ['en', 'de', 'fr', 'es', 'ja', 'pt']
out = {c: {} for c in codes}
for n, line in enumerate(open(os.path.join(here, 'strings.txt'), encoding='utf-8'), 1):
    line = line.rstrip('\n')
    if not line.strip() or line.startswith('#'):
        continue
    parts = line.split('‖')
    if len(parts) != 7:
        raise SystemExit(f'regel {n}: {len(parts)} kolommen in plaats van 7')
    en = parts[1]
    for c, v in zip(codes, parts[1:]):
        # tx() valt terug: taal -> Engels -> Nederlandse sleutel
        fallback = parts[0] if c == 'en' else en
        if v != fallback:
            out[c][parts[0]] = v
for c in codes:
    with open(os.path.join(here, c + '.js'), 'w', encoding='utf-8') as f:
        f.write('// Gegenereerd door build.py uit strings.txt. Niet met de hand aanpassen.\n')
        f.write(f'I18N.{c} = ' + json.dumps(out[c], ensure_ascii=False, indent=0) + ';\n')
    print(c, len(out[c]), 'teksten')
