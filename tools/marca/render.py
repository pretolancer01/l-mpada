# Renderiza HTML/SVG em PNG com o Chromium (Playwright). Uso: python3 render.py <entrada.html|svg> <saida.png> <largura> <altura> [escala]
import asyncio, sys, pathlib
from playwright.async_api import async_playwright
async def main(src, out, w, h, scale=1):
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={'width': w, 'height': h}, device_scale_factor=scale)
        await pg.goto(pathlib.Path(src).resolve().as_uri()); await pg.wait_for_timeout(500)
        await pg.screenshot(path=out, omit_background=True); await b.close()
a = sys.argv; asyncio.run(main(a[1], a[2], int(a[3]), int(a[4]), float(a[5]) if len(a) > 5 else 1))
