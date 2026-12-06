#!/usr/bin/env python3
"""Gera as capturas de tela do README num celular virtual (Chromium/Playwright).

Uso: python3 tools/marca/capturas.py [http://localhost:8080/] [pasta-do-modelo-e5]
  - Sirva o app antes (npm start).
  - Opcional: pasta com Xenova/multilingual-e5-small (config.json, tokenizer*.json, onnx/model_quantized.onnx)
    e a pasta dist do @huggingface/transformers em node_modules, para a tela "Sugerir versículo" mostrar a IA local.
Saída: docs/imagens/telas/*.png (600×1084)
"""
import asyncio, os, sys
from playwright.async_api import async_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8080/'
MODEL = sys.argv[2] if len(sys.argv) > 2 else ''
TJ = 'node_modules/@huggingface/transformers/dist/'
OUT = 'docs/imagens/telas'
os.makedirs(OUT, exist_ok=True)

SEED = r"""async () => {
  const outline = await import('./js/outline.js'); const store = await import('./js/store.js');
  const w = await import('./js/welcome.js');
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const o = w.sampleOutline(); o.igreja = 'Igreja Central'; o.serie = 'A fé que age'; o.data = iso(new Date());
  o.notas = 'Tiago escreve a cristãos judeus dispersos. A fé que salva não fica só na teoria.';
  await outline.save(o);
  const p = outline.toPulpit(o, 'resumo'); p.tempoAlvo = 35; await outline.save(p);
  const base = new Date();
  const serie = [['Tg 1:2-4', 'Alegria na provação'], ['Tg 1:22', 'Praticantes da Palavra'], ['Tg 3:1-12', 'O poder da língua']];
  for (let i = 0; i < serie.length; i++) {
    const d = new Date(base); d.setDate(d.getDate() + 7 * (i + 1));
    await outline.save(outline.create('estudo', { titulo: serie[i][1], textoBase: serie[i][0], serie: 'A fé que age', igreja: 'Igreja Central', data: iso(d), etiquetas: ['série'] }));
  }
  const d2 = new Date(base); d2.setDate(d2.getDate() - 5);
  await outline.save(outline.create('pulpito', { titulo: 'O Bom Pastor', textoBase: 'Jo 10:11', igreja: 'Congregação Vila Nova', data: iso(d2), topicos: [outline.newTopic('Ele conhece as ovelhas pelo nome.'), outline.newTopic('Ele dá a vida pelas ovelhas.'), outline.newTopic('Ele nos guarda: ninguém nos arranca da sua mão.')] }));
  const done = {}; for (let c = 1; c <= 9; c++) done[`0.${c}`] = iso(base);
  const st = new Date(base); st.setDate(st.getDate() - 3);
  await store.set('plan', { id: 'ano', start: iso(st), done });
  await store.set('favorites', [{ ref: { b: 42, c: 3, vs: [16] }, versao: 'BLIVRE', sigla: 'Jo 3:16', at: new Date().toISOString() }]);
  await store.set('lastBackup', new Date().toISOString());
  return o.id + '|' + p.id;
}"""


async def route_cdn(route):
    u = route.request.url
    if MODEL and '@huggingface/transformers@3.5.1' in u:
        rest = u.split('@3.5.1', 1)[1].lstrip('/')
        f = TJ + (rest.replace('dist/', '') if rest else 'transformers.min.js')
        if os.path.exists(f):
            return await route.fulfill(path=f, headers={'content-type': 'application/wasm' if f.endswith('.wasm') else 'text/javascript', 'access-control-allow-origin': '*'})
    await route.abort()


async def route_hf(route):
    name = route.request.url.split('/resolve/main/', 1)[-1].split('?')[0]
    f = os.path.join(MODEL, 'Xenova', 'multilingual-e5-small', name)
    if MODEL and os.path.exists(f): return await route.fulfill(path=f, headers={'access-control-allow-origin': '*'})
    await route.fulfill(status=404, body='')


async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch()
        ctx = await b.new_context(viewport={'width': 400, 'height': 722}, device_scale_factor=1.5, is_mobile=True, has_touch=True, locale='pt-BR')
        await ctx.add_init_script("try{localStorage.setItem('lampada:noWelcome','1')}catch(e){}")
        await ctx.route('https://cdn.jsdelivr.net/**', route_cdn)
        await ctx.route('https://huggingface.co/**', route_hf)
        pg = await ctx.new_page()
        shot = lambda n: pg.screenshot(path=f'{OUT}/{n}.png')
        await pg.goto(URL + '#inicio'); await pg.wait_for_selector('.home')
        oid, pid = (await pg.evaluate(SEED)).split('|')
        await pg.wait_for_timeout(600)
        # Bíblia (gera também a "leitura recente")
        await pg.evaluate("(async()=>{const u=await import('./js/ui.js');u.S.settings.pos={b:42,c:3,hl:16};u.S.settings.version='BLIVRE';await u.saveSettings();location.hash='biblia'})()")
        await pg.wait_for_selector('.reader .v.hl'); await pg.wait_for_timeout(700); await shot('biblia')
        await pg.evaluate("location.hash='inicio'"); await pg.wait_for_selector('.home'); await pg.wait_for_timeout(500); await shot('inicio')
        # editor e popups
        await pg.evaluate(f"location.hash='esboco-{oid}'"); await pg.wait_for_selector('.editor'); await pg.wait_for_timeout(500); await shot('editor')
        await pg.click('mark[data-h]'); await pg.wait_for_selector('.hl-note'); await pg.wait_for_timeout(500); await shot('destaque'); await pg.go_back(); await pg.wait_for_timeout(300)
        await pg.click('.tx .ref'); await pg.wait_for_selector('.vp-text'); await pg.wait_for_timeout(500); await shot('versiculo')
        await pg.click('[data-orig]'); await pg.wait_for_selector('.ow'); await pg.wait_for_timeout(600); await shot('original')
        await pg.go_back(); await pg.wait_for_timeout(200); await pg.go_back(); await pg.wait_for_timeout(300)
        # sugerir versículo
        await pg.click('[data-tool=sug]'); await pg.fill('.sg-form textarea', 'Deus não abandona quem está sofrendo')
        await pg.click('.sg-form .btn.primary'); await pg.wait_for_selector('.sg-card', timeout=180000); await pg.wait_for_timeout(500); await shot('sugerir')
        await pg.go_back(); await pg.wait_for_timeout(300)
        # púlpito (escuro, cronômetro com tempo-alvo)
        await pg.evaluate("(async()=>{const u=await import('./js/ui.js');u.S.settings.pulpitTheme='dark';u.S.settings.pulpitFont=28;await u.saveSettings()})()")
        await pg.evaluate(f"location.hash='pulpito-{pid}'"); await pg.wait_for_selector('.pulpit'); await pg.click('[data-p=tt]')
        await pg.wait_for_timeout(2600); await shot('pulpito')
        await pg.click('[data-p=exit]'); await pg.wait_for_timeout(500)
        # agenda, plano, biblioteca
        await pg.evaluate("location.hash='esbocos'"); await pg.wait_for_selector('.outlines'); await pg.click('[data-f=agenda]'); await pg.wait_for_timeout(600); await shot('agenda')
        await pg.click('[data-f=ilustr]'); await pg.wait_for_timeout(300); await pg.click('[data-libcat="*"]'); await pg.wait_for_timeout(500); await shot('biblioteca')
        await pg.evaluate("location.hash='plano'"); await pg.wait_for_selector('.days'); await pg.wait_for_timeout(500); await shot('plano')
        await b.close()
        print('OK:', sorted(os.listdir(OUT)))

asyncio.run(main())
