# v173: saca la pintura de las PSN 62-68 (OBRA.dibujo) a z60_pin.png, 12 puntos por metro del plano. Necesita las páginas armadas.
import pathlib,re;from playwright.sync_api import sync_playwright
R=pathlib.Path(__file__).resolve().parents[2]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/opt/pw-browsers/chromium');g=b.new_page(viewport={'width':3120,'height':3840})
    g.goto((R/'restricciones/index.html').as_uri());g.wait_for_timeout(1500);d=g.evaluate("OBRA.dibujo('a25',true)")
    g.set_content('<body style="margin:0;background:transparent"><svg width="3120" height="3840" viewBox="1290 -910 260 320" style="display:block">'+d+'</svg>');g.screenshot(path=str(R/'tools/pintura/z60_pin.png'),omit_background=True)
