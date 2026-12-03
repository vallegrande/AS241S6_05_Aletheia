"""Captura el aterrizaje en cada seccion tras clic en la nav (header tapa?)."""
import asyncio
from pathlib import Path

from playwright.async_api import async_playwright

OUT = Path(r"C:\Users\carlo\AppData\Local\Temp\opencode\shots")
OUT.mkdir(parents=True, exist_ok=True)
URL = "http://localhost:4173/"

SECTIONS = ["descripcion", "proyecto", "objetivos", "beneficios", "caracteristicas", "desarrollador"]


async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        page = await browser.new_page(viewport={"width": 1440, "height": 900})
        await page.goto(URL, wait_until="networkidle")
        await page.wait_for_timeout(2500)

        for sec in SECTIONS:
            await page.evaluate(f"location.hash = '#{sec}'")
            await page.wait_for_timeout(2200)
            info = await page.evaluate(
                """() => {
                  const h = document.querySelector('.site-head .bar');
                  const hh = h ? h.getBoundingClientRect().bottom : 0;
                  // primer elemento visible de la escena activa
                  const ids = ['descripcion','proyecto','objetivos','beneficios','caracteristicas','desarrollador'];
                  let secEl = null;
                  for (const id of ids) {
                    const el = document.getElementById(id);
                    if (el && el.getBoundingClientRect().top <= innerHeight/2) secEl = el;
                  }
                  // kicker o primer heading dentro de la escena
                  let first = null;
                  if (secEl) {
                    first = secEl.querySelector('h1,h2,.kicker,p') || secEl;
                  }
                  const fr = first ? first.getBoundingClientRect() : null;
                  return { headerBottom: hh, firstTop: fr ? fr.top : null, firstText: first ? (first.textContent||'').trim().slice(0,40) : '' };
                }"""
            )
            overlap = (
                info["headerBottom"] - info["firstTop"]
                if info["firstTop"] is not None
                else None
            )
            flag = "TAPADO" if overlap is not None and overlap > 0 else "ok"
            print(f"{sec}: headerHasta={info['headerBottom']:.0f} primeroTop={info['firstTop'] and round(info['firstTop'])} overlap={overlap and round(overlap)} {flag} | {info['firstText']}")
            await page.screenshot(path=str(OUT / f"land-{sec}.png"))

        await browser.close()
        print("done ->", OUT)


asyncio.run(main())
