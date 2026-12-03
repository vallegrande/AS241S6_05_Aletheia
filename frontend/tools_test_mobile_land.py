"""Verifica aterrizaje en modo flujo (mobile) tras salto por hash."""
import asyncio
from pathlib import Path

from playwright.async_api import async_playwright

OUT = Path(r"C:\Users\carlo\AppData\Local\Temp\opencode\shots")
OUT.mkdir(parents=True, exist_ok=True)
URL = "http://localhost:4173/"


async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch()

        # Mobile: modo flujo - el pull NO existe, offsetTop puro debe aterrizar bien
        page = await browser.new_page(viewport={"width": 390, "height": 844})
        await page.goto(URL, wait_until="networkidle")
        await page.wait_for_timeout(2200)

        for sec in ["descripcion", "objetivos", "desarrollador"]:
            await page.evaluate(f"location.hash = '#{sec}'")
            await page.wait_for_timeout(1800)
            info = await page.evaluate(
                """() => {
                  const header = document.querySelector('.site-head .bar');
                  const hh = header ? header.getBoundingClientRect().bottom : 0;
                  const ids = ['descripcion','proyecto','objetivos','beneficios','caracteristicas','desarrollador'];
                  let secEl = null;
                  for (const id of ids) {
                    const el = document.getElementById(id);
                    if (el && el.getBoundingClientRect().top <= innerHeight/2) secEl = el;
                  }
                  const first = secEl ? (secEl.querySelector('h1,h2,.kicker') || secEl) : null;
                  const fr = first ? first.getBoundingClientRect() : null;
                  return { hh, firstTop: fr ? fr.top : null };
                }"""
            )
            ok = info["firstTop"] is not None and info["firstTop"] >= info["hh"] - 2
            print(
                f"[m] {sec}: headerHasta={info['hh']:.0f} primeroTop={info['firstTop'] and round(info['firstTop'])} {'ok' if ok else 'TAPADO'}"
            )
            await page.screenshot(path=str(OUT / f"m-land-{sec}.png"))
        await page.close()

        # Desktop: aterrizaje en Inicio (hero)
        page = await browser.new_page(viewport={"width": 1440, "height": 900})
        await page.goto(URL, wait_until="networkidle")
        await page.wait_for_timeout(2200)
        await page.evaluate("location.hash = '#objetivos'")
        await page.wait_for_timeout(1500)
        await page.evaluate("location.hash = '#inicio'")
        await page.wait_for_timeout(1500)
        y = await page.evaluate("window.scrollY")
        print("desktop #inicio scrollY:", y, "(esperado 0)")
        await page.screenshot(path=str(OUT / "land-inicio.png"))
        await page.close()

        await browser.close()
        print("done")


asyncio.run(main())
