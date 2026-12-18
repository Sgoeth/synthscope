#!/usr/bin/env python3
"""Maakt /devices/index.html uit assets/devices.js, en zet de link "Devices" en de merk-disclaimer op alle site-pagina's.

Draai opnieuw na een wijziging in assets/devices.js:
    python3 tools/make_devices_page.py
Kop en voet komen uit usb-c-setup/index.html, zodat de stijl overal gelijk blijft.
"""
import html, json, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE = 'https://sgoeth.github.io/timbrescope/'
PAGES = ['index.html', 'roland-s1/index.html', 'roland-t8/index.html', 'usb-c-setup/index.html', 'devices/index.html']

STEP = {
    'cable': 'USB-C data cable, plugged in directly (no hub).',
    'aira': 'On iPhone or iPad: switch it on while holding <kbd>[C (EXIT)]</kbd>.',
    'elektron': 'On the device: SETTINGS &gt; SYSTEM &gt; set USB to <b>USB AUDIO/MIDI</b>.',
    'teusb': 'Update the software and turn on USB audio in the settings.',
    'update': 'Update to the latest software.',
    'unsure': 'Not confirmed on iPhone. If it fails, use an audio interface.',
    'iface': 'No audio over USB. Connect its headphone or line output to a USB-C audio interface.',
}
SURE = {'high': 'Confirmed', 'mid': 'Partly confirmed', 'low': 'Mixed reports'}
DISCLAIMER = ('<p>Timbrescope is an independent project and is not affiliated with, endorsed or sponsored by any of the '
              'brands mentioned on this site. Product names and trademarks belong to their respective owners.</p>')

FAQ = [
    ('Does the Elektron Digitakt work with an iPhone over USB?',
     'Yes. The Digitakt and Digitakt II are class-compliant USB audio devices. Set USB to USB AUDIO/MIDI in the system settings and connect with a USB-C data cable.'),
    ('Does the Teenage Engineering EP-133 K.O. II send audio over USB?',
     'Yes, since software 2.5. Update the K.O. II and turn on USB audio in its settings.'),
    ('Does the Roland TR-8S work with an iPad over USB?',
     'Not directly. Roland offers a USB driver for it on Mac and Windows, and an iPad can\'t use that. Connect its outputs to a USB-C audio interface instead.'),
    ('Do Korg volca, Novation Circuit or Behringer TD-3 work?',
     'Yes, through a USB-C audio interface. Their USB port carries MIDI or power, not audio.'),
    ('My device isn\'t listed. Will it work?',
     'If it has a headphone or line output, it works through an audio interface. If it calls itself "class compliant" for USB audio, it most likely works directly. Anything works through the microphone, with less precision.'),
]


def load_devices():
    src = open(os.path.join(ROOT, 'assets/devices.js'), encoding='utf-8').read()
    return json.loads(src[src.index('['):src.rindex(']') + 1])


def strip(s):
    return html.unescape(re.sub(r'<[^>]+>', '', s))


def body(devs):
    usb = [d for d in devs if d['route'] == 'usb']
    ifc = [d for d in devs if d['route'] == 'interface']
    view = {'synth': 'Synth', 'drum': 'Beat', 'both': 'Your choice'}
    rows_usb = '\n'.join(
        f'<tr><td>{html.escape(d["name"])}</td><td>{SURE[d["sure"]]}</td><td>{" ".join(STEP[s] for s in d["steps"])}</td><td>{view[d["kind"]]}</td></tr>'
        for d in usb)
    rows_ifc = '\n'.join(f'<tr><td>{html.escape(d["name"])}</td><td>{view[d["kind"]]}</td></tr>' for d in ifc)
    faq = '\n'.join(f'<details><summary>{html.escape(q)}</summary><p>{html.escape(a)}</p></details>' for q, a in FAQ)
    names = {d['id']: d['name'] for d in devs}
    return f'''<div class="wrap narrow prose" style="padding-top:44px">
<p class="label">Compatibility</p>
<h1 style="font-size:clamp(28px,4.4vw,40px);line-height:1.12;margin:0 0 16px">Which synths and drum machines work over USB-C with iPhone, iPad and laptop</h1>
<p>Timbrescope reads any sound your phone, tablet or laptop receives. Some devices send their audio over USB themselves. Others need a small USB-C audio interface. And anything works through the microphone, with less precision.</p>
<p><a class="btn" href="../app/">Open the app</a></p>
</div>

<section><div class="wrap prose">
<h2>Directly over USB-C</h2>
<p>These devices are a sound card themselves. One cable, no driver.</p>
<div class="tablewrap"><table>
<tr><th>Device</th><th>Status</th><th>Setup</th><th>Opens in</th></tr>
{rows_usb}
</table></div>
<p class="cap">"Mixed reports" means it works for some people on iPhone and not for others. Laptops are usually less fussy than phones.</p>
</div></section>

<section><div class="wrap narrow prose">
<h2>Through an audio interface</h2>
<p>These devices don't send audio over USB (their USB port is for MIDI, power or a computer driver). Connect their headphone or line output to a USB-C audio interface, then the interface to your phone, tablet or laptop.</p>
<img class="shot" src="../assets/img/interface.webp" width="1600" height="900" loading="lazy" alt="Diagram: a synth's headphone output goes by audio cable into a small USB-C audio interface, which connects to a phone, laptop or tablet">
<p class="cap">No USB audio? Synth output into a small USB-C audio interface, then the interface into your phone, laptop or tablet (one at a time).</p>
<table>
<tr><th>Device</th><th>Opens in</th></tr>
{rows_ifc}
</table>
<p>The same goes for modular systems, keyboards and guitar.</p>
</div></section>

<section><div class="wrap narrow prose">
<h2>What the app does with your device</h2>
<ol>
<li>On the start screen, pick what you're connecting. You see the steps for that device.</li>
<li>When you tap Start, the app recognises most USB devices by name and opens Synth or Beat.</li>
<li>No sound after a few seconds? It shows the checks for your device.</li>
</ol>
<p>Setup per phone, tablet and laptop: <a href="../usb-c-setup/">USB-C setup</a>.</p>
</div></section>

<section id="gear" hidden><div class="wrap narrow">
<h2>Where to buy</h2>
<ul class="gear" id="gearList"></ul>
<p class="disclose">Timbrescope is free. Some of these are affiliate links: if you buy through one, we may earn a small commission. It costs you nothing extra, doesn't change what we recommend and helps keep the app and its makers going.</p>
</div></section>
<script src="../assets/affiliates.js"></script>
<script>(function(){{var n=Object.assign({json.dumps({k: [v, ''] for k, v in names.items()})},{{"usb-c-interface":["USB-C audio interface, 2 inputs","For devices without USB audio"],"usb-c-cable":["USB-C to USB-C data cable","Carries audio, not just power"]}});if(window.renderAffiliates&&renderAffiliates(document.getElementById('gearList'),n))document.getElementById('gear').hidden=false;}})();</script>

<!-- Advertentieblok: staat uit. Aan/uit en instellingen in assets/ads.js -->
<aside class="adslot" data-adslot hidden aria-label="Advertisement"><div class="wrap narrow">
<p class="adlabel">Advertisement</p>
<div class="adbox"></div>
</div></aside>

<section><div class="wrap narrow">
<h2>Questions</h2>
{faq}
</div></section>
<section class="cta"><div class="wrap"><p>Plug it in and see what it's doing.</p><a class="btn" href="../app/">Open Timbrescope</a></div></section>'''


def main():
    devs = load_devices()
    tpl = open(os.path.join(ROOT, 'usb-c-setup/index.html'), encoding='utf-8').read()
    title = 'Synths and drum machines that work over USB-C with iPhone, iPad and laptop | Timbrescope'
    desc = ('Which synths, drum machines and grooveboxes send audio over USB-C to iPhone, iPad or laptop: Elektron, '
            'Teenage Engineering, Roland, Akai, Polyend, and which need an audio interface.')
    out = re.sub(r'<title>.*?</title>', f'<title>{title}</title>', tpl, flags=re.S)
    for k in ['og:title', 'twitter:title']:
        out = re.sub(rf'(<meta (?:property|name)="{k}" content=")[^"]*', rf'\g<1>{title}', out)
    for k in ['description', 'og:description', 'twitter:description']:
        out = re.sub(rf'(<meta (?:property|name)="{k}" content=")[^"]*', rf'\g<1>{desc}', out)
    out = out.replace(BASE + 'usb-c-setup/', BASE + 'devices/')
    ld = {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [
        {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": strip(a)}} for q, a in FAQ]}
    out = re.sub(r'<script type="application/ld\+json">.*?</script>',
                 '<script type="application/ld+json">' + json.dumps(ld, ensure_ascii=False) + '</script>', out, count=1, flags=re.S)
    out = re.sub(r'<main>.*?</main>', '<main>\n' + body(devs) + '\n</main>', out, flags=re.S)
    out = out.replace(' aria-current="page"', '')
    # oude affiliate-script van de setup-pagina zit in <main>, dus is al vervangen
    os.makedirs(os.path.join(ROOT, 'devices'), exist_ok=True)
    open(os.path.join(ROOT, 'devices/index.html'), 'w', encoding='utf-8').write(out)

    # alle pagina's: link "Devices" in kop en voet, merk-disclaimer
    for p in PAGES:
        f = os.path.join(ROOT, p)
        s = open(f, encoding='utf-8').read()
        pre = '' if p == 'index.html' else '../'
        link = f'<a href="{pre}devices/"' + (' aria-current="page"' if p.startswith('devices') else '') + '>Devices</a>'
        s = re.sub(r'<a href="[^"]*devices/"[^>]*>Devices</a>', '', s)
        # alleen in de menu's (kop en voet), niet in de lopende tekst
        s = re.sub(r'(<nav[^>]*>.*?)(<a href="' + re.escape(pre) + r'usb-c-setup/")', lambda m: m.group(1) + link + m.group(2), s, flags=re.S)
        s = re.sub(r'<p>Timbrescope is an independent project\..*?</p>', DISCLAIMER, s, flags=re.S)
        open(f, 'w', encoding='utf-8').write(s)
    print('devices/index.html:', len(devs), 'apparaten')


if __name__ == '__main__':
    main()
