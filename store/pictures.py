"""
Makes the App Store pictures from the app itself: a title, a phone (or a tablet) and the real screen inside it.
Club crests and player photos are switched off, because store pictures may only show what we own; clubs appear as
circles in their colors.

    npm run build && npx vite preview --port 4173     (in another window)
    python3 store/pictures.py out                      (needs: pip install playwright pillow, and Google Chrome)

What each picture says and shows is in pictures.json. Apple's sizes: 1320 x 2868 for iPhone, 2064 x 2752 for iPad.

The widget draws itself on a simulated iPhone (test0StoreWidget in .github/iphone/WalkWidget.swift): push main to
iphone/only-store, then copy shots/store-widget-en.png, -es.png and -fr.png from the branch iphone-pictures to widget/en.png and so on.
"""
import asyncio, io, json, os, re, sys
from pathlib import Path
from PIL import Image
from playwright.async_api import async_playwright

HERE = Path(__file__).resolve().parent
BASE = os.environ.get('PITCHSIDE_URL', 'http://127.0.0.1:4173')
FONTS = HERE.parent / 'node_modules' / '@fontsource'
SAFARI = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'

# Points and pixels per point of the picture, the screen we photograph, and how it sits under the title.
KINDS = {
    'iphone': dict(w=440, h=956, scale=3, screen=(402, 820), status=54, body=390, bezel=9, radius=56, top=208, title=66, line=16.5, room=404),
    # The screen of the smaller iPad, enlarged: on the big one's the words would be too small to read in the store.
    'ipad': dict(w=1032, h=1376, scale=2, screen=(820, 1068), status=28, body=900, bezel=15, radius=38, top=262, title=98, line=25, room=900),
}

STATUS = '''<svg width="66" height="13" viewBox="0 0 66 13" fill="currentColor"><rect x="0" y="8" width="3" height="5" rx="1"/><rect x="5" y="5.5" width="3" height="7.5" rx="1"/><rect x="10" y="3" width="3" height="10" rx="1"/><rect x="15" y="0" width="3" height="13" rx="1"/><path d="M31 2.4c2.2 0 4.3.9 5.8 2.4l1.1-1.2A10 10 0 0 0 31 .8a10 10 0 0 0-6.9 2.8l1.1 1.2A8.300 8.300 0 0 1 31 2.400zm0 3.900c1.200 0 2.300.500 3.100 1.300l1.100-1.200A6.200 6.200 0 0 0 31 4.700c-1.600 0-3.100.600-4.200 1.700l1.100 1.200c.800-.800 1.900-1.300 3.100-1.300zm0 3.500c-.700 0-1.300.300-1.800.800l1.800 2 1.800-2c-.500-.500-1.100-.800-1.800-.800z"/><rect x="43.500" y=".500" width="19" height="12" rx="3.500" fill="none" stroke="currentColor" opacity=".45"/><rect x="45" y="2" width="16" height="9" rx="2.200"/><rect x="64" y="4.500" width="1.600" height="4" rx=".8" opacity=".5"/></svg>'''


def face(family, weight, folder):
    out = []
    for part, letters in (('latin-ext', 'U+0100-02BA'), ('latin', 'U+0000-00FF,U+0152-0153,U+2000-206F,U+20AC')):
        out.append(f"@font-face{{font-family:'{family}';font-weight:{weight};src:url('{(FONTS / folder / 'files' / f'{folder}-{part}-{weight}-normal.woff2').as_uri()}') format('woff2');unicode-range:{letters}}}")
    return ''.join(out)


def home_screen(language):
    """A Home Screen with our widget and our icon on it. The other apps are blank: they are not ours to show."""
    icon = (HERE.parent / 'ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png').as_uri()
    apps = [f'<i style="background:url({icon}) center/cover"></i><b>Pitchside</b>'] + ['<i></i><s></s>'] * 11
    return f'''<style>
.glass{{background:linear-gradient(168deg,#2C8155 0%,#17643F 38%,#0E3C29 100%);height:900px;color:#fff}}
.widget{{display:block;width:342px;margin:16px auto 7px;border-radius:24px;box-shadow:0 10px 30px rgba(0,0,0,.22)}}
.name{{font:500 12.5px 'IBM Plex Sans';text-align:center}}
.apps{{display:grid;grid-template-columns:repeat(4,1fr);gap:19px 0;padding:18px 15px 0}} .apps span{{display:flex;flex-direction:column;align-items:center;gap:6px;height:84px}}
.apps i{{width:62px;height:62px;border-radius:15px;background:rgba(255,255,255,.15)}} .apps s{{width:40px;height:7px;margin-top:3px;border-radius:4px;background:rgba(255,255,255,.17)}} .apps b{{font:500 12.5px 'IBM Plex Sans';white-space:nowrap}}
</style><img class="widget" src="{(HERE / 'widget' / (language + '.png')).as_uri()}"><div class="name">Pitchside</div><div class="apps">{''.join(f'<span>{a}</span>' for a in apps)}</div>'''


def page_for(kind, look, words, inside):
    k = KINDS[kind]
    lines = ''.join('<span>' + re.sub(r'\*(.+?)\*', r'<em>\1</em>', row) + '</span>' for row in words['title'])
    return f'''<!doctype html><meta charset="utf-8"><style>
{face('Barlow Condensed', 700, 'barlow-condensed')}{face('IBM Plex Sans', 500, 'ibm-plex-sans')}{face('IBM Plex Sans', 600, 'ibm-plex-sans')}
*{{box-sizing:border-box;margin:0}} body{{width:{k['w']}px;height:{k['h']}px;overflow:hidden;position:relative}}
.pitch{{background:#0E3C29;color:#FBF8F0}} .paper{{background:#F3EFE4;color:#121813}}
.lines{{position:absolute;inset:0;width:100%;height:100%;fill:none;stroke:currentColor;stroke-width:{2 if kind == 'iphone' else 3};opacity:.12}}
header{{position:absolute;left:0;right:0;top:0;height:{k['top']}px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding-top:{10 if kind == 'iphone' else 14}px}}
h1{{font:700 {k['title']}px/0.98 'Barlow Condensed';letter-spacing:-.005em;text-transform:uppercase}} h1 span{{display:block;white-space:nowrap;width:max-content;margin:0 auto}}
em{{font-style:normal}} .pitch em{{color:#E5A62E}} .paper em{{color:#17643F}}
p{{font:500 {k['line']}px/1.3 'IBM Plex Sans';margin-top:{11 if kind == 'iphone' else 16}px;opacity:.86}}
.body{{position:absolute;top:{k['top'] + (12 if kind == 'iphone' else 14)}px;left:50%;width:{k['body'] + 2 * k['bezel']}px;margin-left:-{k['body'] / 2 + k['bezel']}px;padding:{k['bezel']}px;background:#0A0F0C;border-radius:{k['radius']}px;box-shadow:0 0 0 1.5px rgba(255,255,255,.16),0 22px 60px rgba(0,0,0,.34)}}
.glass{{border-radius:{k['radius'] - k['bezel']}px;overflow:hidden;background:#F3EFE4;color:#121813;position:relative}}
.status{{height:{k['status'] * k['body'] / k['screen'][0]}px;display:flex;align-items:center;justify-content:space-between;padding:0 {30 if kind == 'iphone' else 26}px;font:600 {16 if kind == 'iphone' else 15}px 'IBM Plex Sans'}}
.island{{position:absolute;left:50%;top:{11 if kind == 'iphone' else -99}px;width:104px;height:30px;margin-left:-52px;border-radius:15px;background:#0A0F0C}}
.shot{{display:block;width:100%}}</style>
<body class="{look}"><svg class="lines" viewBox="0 0 {k['w']} {k['h']}"><circle cx="{k['w'] / 2}" cy="{k['top'] - 6}" r="{k['w'] * .43}"/><path d="M0 {k['top'] - 6}H{k['w']}"/></svg>
<header><h1>{lines}</h1><p>{words['line']}</p></header>
<div class="body"><div class="glass"><div class="status"><span>9:41</span>{STATUS}</div><div class="island"></div>{inside}</div></div>'''


async def screen(browser, kind, language, fan, words):
    """One screen of the app, as the fan in pictures.json would see it at that moment."""
    k = KINDS[kind]
    choices = {
        'sfp.language.v1': language, 'sfp.country.v1': fan['country'], 'sfp.follows.v1': fan['follows'], 'sfp.subscriptions.v1': fan['apps'],
        'sfp.players.v1': [], 'sfp.provider.v2': 1, 'sfp.onboarded.v1': True, 'sfp.showCrests.v1': False, 'sfp.hideScores.v1': words.get('hide', False),
        'sfp.watchLater.v1': words.get('saved', []), 'sfp.theme.v1': 'light',
    }
    phone = await browser.new_context(
        viewport={'width': k['screen'][0], 'height': k['screen'][1]}, device_scale_factor=3, is_mobile=True, has_touch=True, user_agent=SAFARI,
        timezone_id=fan['zone'], locale={'en': 'en-US', 'es': 'es-MX', 'fr': 'fr-CA'}[language], color_scheme='light', reduced_motion='reduce',
        storage_state={'cookies': [], 'origins': [{'origin': BASE, 'localStorage': [{'name': n, 'value': json.dumps(v)} for n, v in choices.items()]}]})
    page = await phone.new_page()
    if words.get('at'):
        await page.clock.install(time=words['at'])
    await page.goto(BASE + words['path'])
    await page.wait_for_timeout(8000)
    if await page.evaluate("location.pathname") == '/welcome':
        raise SystemExit('The app asked the fan to start over: a choice it keeps on the phone has a new name (src/stores/AppState.tsx).')
    if words.get('tab'):
        await page.locator('[role=tab]', has_text=words['tab']).first.click()
        await page.wait_for_timeout(4000)
    if words.get('press'):
        await page.get_by_text(words['press'], exact=True).first.click()
        await page.wait_for_timeout(2500)
    picture = await page.screenshot()
    await phone.close()
    return picture


async def main(out, only):
    plan = json.loads((HERE / 'pictures.json').read_text())
    out.mkdir(parents=True, exist_ok=True)
    proxy = {'server': os.environ['HTTPS_PROXY'], 'bypass': 'localhost,127.0.0.1'} if os.environ.get('HTTPS_PROXY') else None
    async with async_playwright() as p:
        browser = await p.chromium.launch(channel='chrome', headless=True, proxy=proxy, args=['--no-sandbox', '--allow-file-access-from-files'])
        busy = asyncio.Semaphore(3)

        async def make(kind, language, picture):
            name = f"{language}-{kind}-{picture['name']}"
            if (only and not any(o in name for o in only)) or kind not in picture.get('on', KINDS) or language not in picture:
                return
            async with busy:
                k, words = KINDS[kind], picture[language]
                raw = out / f'.{name}.screen.png'
                if 'path' in words:
                    raw.write_bytes(await screen(browser, kind, language, plan['fans'][language], words))
                inside = f'<img class="shot" src="{raw.name}">' if 'path' in words else home_screen(language)
                html = out / f'.{name}.html'
                html.write_text(page_for(kind, picture['look'], words, inside))
                easel = await browser.new_context(viewport={'width': k['w'], 'height': k['h']}, device_scale_factor=k['scale'])
                page = await easel.new_page()
                await page.goto(html.as_uri())
                await page.evaluate('document.fonts.ready')
                # A long title gets smaller letters, both lines alike, rather than a third line.
                await page.evaluate(f"()=>{{const h=document.querySelector('h1');const wide=Math.max(...[...h.children].map(e=>e.getBoundingClientRect().width));if(wide>{k['room']})h.style.fontSize={k['title']}*{k['room']}/wide+'px'}}")
                done = await page.screenshot()
                await easel.close()
                Image.open(io.BytesIO(done)).convert('RGB').save(out / f'{name}.png')
                raw.unlink(missing_ok=True)
                html.unlink()
                print(name)

        await asyncio.gather(*[make(kind, language, picture) for kind in KINDS for language in plan['fans'] for picture in plan['pictures']])
        await browser.close()


if __name__ == '__main__':
    asyncio.run(main(Path(sys.argv[1] if len(sys.argv) > 1 else 'store/out'), sys.argv[2:]))
