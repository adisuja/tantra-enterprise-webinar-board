"""Cover for the Revenue Growth Plan (Adi, 19 Nov 2026), in the same layout as the bonus books (build.py).
Art: art/growthplan-a.webp (gen_art.py growthplan-a). usage: python3 growthplan_cover.py <out dir>"""
import io, pathlib, sys
from PIL import Image
from playwright.sync_api import sync_playwright
import build as B
B.BOOKS['growthplan'] = {'no': '', 'kicker': 'Your AI', 'title': ['Revenue', 'Growth', 'Plan'],
                         'sub': 'Every task to build your AI revenue engine, in order, with the context to run it yourself.'}
B.PAL[('growthplan', 'a')] = {'accent': '#a78bfa', 'ink': '#0b0d12', 'glow': 'rgba(109,74,255,.55)'}
out = pathlib.Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
sec = B.cover('growthplan', 'a').replace('<p class="no">Bonus <b></b></p>', '<p class="no">Your <b>build plan</b></p>')
html = ('<!doctype html><html><head><meta charset="utf-8">'
        '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,700..900&family=Inter:wght@500;600;800&family=JetBrains+Mono:wght@600;700&display=swap">'
        f'<style>{B.CSS}</style></head><body>{sec}</body></html>')
doc = B.HERE / 'growthplan-cover.html'; doc.write_text(html)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/Users/adithyamurali/Library/Caches/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-mac-arm64/chrome-headless-shell'); pg = b.new_page(viewport={'width': B.W, 'height': B.H})
    pg.goto(doc.resolve().as_uri(), wait_until='networkidle'); pg.evaluate('document.fonts.ready'); pg.wait_for_timeout(800)
    im = Image.open(io.BytesIO(pg.locator('#growthplan-a').screenshot())).convert('RGB'); b.close()
im.save(out / 'growthplan-full.webp', 'WEBP', quality=92, method=6)
im.resize((800, 1200), Image.LANCZOS).save(out / 'growthplan.webp', 'WEBP', quality=90, method=6)
im.resize((600, 900), Image.LANCZOS).save('/tmp/qs/rgp/cover.jpg', quality=85)
print('ok', im.size)
