// Apparaten die Timbrescope kent. Eén bron voor de app (apparaatkeuze, herkenning, tips) en de site (/devices/).
// Volgorde = volgorde in lijsten. Herkenning gaat van boven naar beneden: zet specifieke namen vóór algemene.
//
// kind:  synth -> app opent Synth, drum -> app opent Beat, both -> app laat de tab zoals hij is
// route: usb = stuurt zelf geluid via USB, interface = alleen via een audio-interface
// sure:  high = fabrikant of degelijke test, mid = deels bevestigd, low = wisselende ervaringen
// steps: codes, de teksten staan in app/devices-ui.js (app) en in de site-generator
// match: patroon voor de USB-naam (zonder slashes, hoofdletters maakt niet uit). Leeg = niet herkennen.
// chip:  true = knop op het startscherm (max. 5, de zesde knop is "Ander apparaat")
window.DEVICES = [
  {"id": "roland-s1", "short": "S-1", "name": "Roland S-1", "kind": "synth", "route": "usb", "sure": "high", "steps": ["cable", "aira"], "match": "\\bS-?1\\b", "chip": true},
  {"id": "roland-t8", "short": "T-8", "name": "Roland T-8", "kind": "drum", "route": "usb", "sure": "high", "steps": ["cable", "aira"], "match": "\\bT-?8\\b", "chip": true},
  {"id": "roland-aira", "short": "J-6, E-4, P-6", "name": "Roland J-6, E-4, P-6", "kind": "both", "route": "usb", "sure": "high", "steps": ["cable", "aira"], "match": "\\b(J-?6|E-?4|P-?6)\\b"},
  {"id": "elektron-digitakt", "short": "Digitakt", "name": "Elektron Digitakt, Digitakt II", "kind": "drum", "route": "usb", "sure": "high", "steps": ["cable", "elektron"], "match": "digitakt", "chip": true},
  {"id": "te-ep133", "short": "EP-133", "name": "Teenage Engineering EP-133 K.O. II, EP-40, EP-1320", "kind": "drum", "route": "usb", "sure": "mid", "steps": ["cable", "teusb"], "match": "\\bEP-?(133|40|1320)\\b|K\\.?O\\.? ?II", "chip": true},
  {"id": "roland-sp404mk2", "short": "SP-404MKII", "name": "Roland SP-404MKII", "kind": "drum", "route": "usb", "sure": "high", "steps": ["cable"], "match": "SP-?404", "chip": true},
  {"id": "roland-mc", "short": "MC-101, MC-707", "name": "Roland MC-101, MC-707", "kind": "drum", "route": "usb", "sure": "mid", "steps": ["cable", "update"], "match": "\\bMC-?(101|707)\\b"},
  {"id": "roland-sh4d", "short": "SH-4d", "name": "Roland SH-4d", "kind": "synth", "route": "usb", "sure": "mid", "steps": ["cable", "update"], "match": "\\bSH-?4D\\b"},
  {"id": "elektron-digitone2", "short": "Digitone II, Syntakt", "name": "Elektron Digitone II, Syntakt", "kind": "both", "route": "usb", "sure": "low", "steps": ["cable", "elektron", "unsure"], "match": "digitone ?(ii|2)|syntakt"},
  {"id": "elektron-digitone", "short": "Digitone", "name": "Elektron Digitone", "kind": "synth", "route": "usb", "sure": "high", "steps": ["cable", "elektron"], "match": "digitone"},
  {"id": "te-op1field", "short": "OP-1 field", "name": "Teenage Engineering OP-1 field", "kind": "synth", "route": "usb", "sure": "high", "steps": ["cable"], "match": "\\bOP-?1\\b"},
  {"id": "te-opxy", "short": "OP-XY, OP-Z", "name": "Teenage Engineering OP-XY, OP-Z", "kind": "both", "route": "usb", "sure": "mid", "steps": ["cable", "update", "unsure"], "match": "\\bOP-?(XY|Z)\\b"},
  {"id": "polyend", "short": "Tracker+, Play+", "name": "Polyend Tracker+, Play+", "kind": "drum", "route": "usb", "sure": "low", "steps": ["cable", "unsure"], "match": "polyend|tracker|play\\+"},
  {"id": "akai-mpc", "short": "MPC One, Live II", "name": "Akai MPC One, MPC Live II", "kind": "drum", "route": "usb", "sure": "low", "steps": ["cable", "unsure"], "match": "\\bMPC\\b"},
  {"id": "roland-tr8s", "short": "TR-8S, TR-6S", "name": "Roland TR-8S, TR-6S", "kind": "drum", "route": "interface", "sure": "high", "steps": ["iface"], "match": ""},
  {"id": "korg-volca", "short": "volca", "name": "Korg volca", "kind": "both", "route": "interface", "sure": "high", "steps": ["iface"], "match": ""},
  {"id": "korg-drumlogue", "short": "drumlogue", "name": "Korg drumlogue", "kind": "drum", "route": "interface", "sure": "mid", "steps": ["iface"], "match": ""},
  {"id": "novation-circuit", "short": "Circuit", "name": "Novation Circuit Tracks, Circuit Rhythm", "kind": "both", "route": "interface", "sure": "high", "steps": ["iface"], "match": ""},
  {"id": "behringer-td3", "short": "TD-3, RD-6, RD-9", "name": "Behringer TD-3, RD-6, RD-9", "kind": "both", "route": "interface", "sure": "high", "steps": ["iface"], "match": ""},
  {"id": "arturia-freak", "short": "MicroFreak, MiniFreak", "name": "Arturia MicroFreak, MiniFreak", "kind": "synth", "route": "interface", "sure": "high", "steps": ["iface"], "match": ""}
];
