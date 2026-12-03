"""Fluidez de la transición de cubierta + barra de proximidad del HUD."""
import asyncio
from pathlib import Path

from playwright.async_api import async_playwright

OUT = Path(r"C:\Users\carlo\AppData\Local\Temp\opencode\shots")
OUT.mkdir(parents=True, exist_ok=True)
URL = "http://localhost:4173/"


async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        page = await browser.new_page(viewport={"width": 1440, "height": 900})
        await page.goto(URL, wait_until="networkidle")
        await page.wait_for_timeout(2500)
        await page.mouse.move(720, 450)

        # --- Fase 1: llegar al borde de la primera transición (hero→01) ---
        # El hero clavado tiene 2vh; la lámina 01 empieza a cubrir ~900px.
        for _ in range(14):
            await page.mouse.wheel(0, 120)
            await page.wait_for_timeout(60)
        await page.wait_for_timeout(400)

        # Muestrear la transición completa: rueda fuerte y grabar 3 s
        ys = []
        t = 0.0
        for _ in range(3):
            await page.mouse.wheel(0, 340)
            await page.wait_for_timeout(40)
        while t < 3.0:
            y = await page.evaluate("window.scrollY")
            ys.append(y)
            await page.wait_for_timeout(50)
            t += 0.05
        deltas = [ys[i + 1] - ys[i] for i in range(len(ys) - 1)]
        jumps = [d for d in deltas if abs(d) > 120]  # saltos > 120px/50ms = brusco
        print("puntos muestreados:", len(ys), "| y:", ys[0], "->", ys[-1])
        print("max |delta| por frame:", max(abs(d) for d in deltas))
        print("saltos bruscos (>120px/50ms):", len(jumps), jumps[:5])

        # --- Fase 2: barra de proximidad del HUD dentro de una escena ---
        # scrollear hasta mitad de la escena 01 y leer el fill
        info = await page.evaluate(
            """() => {
              const el = document.getElementById('descripcion');
              const len = el.offsetHeight - innerHeight;
              return { top: el.offsetTop, len };
            }"""
        )
        mid = info["top"] + info["len"] * 0.55
        await page.evaluate(f"window.scrollTo({{top: {mid}, behavior: 'instant'}})")
        await page.wait_for_timeout(900)
        fill = await page.locator(".hud-fill").evaluate(
            "el => el.getBoundingClientRect().width"
        )
        bar = await page.locator(".hud-bar").evaluate(
            "el => el.getBoundingClientRect().width"
        )
        label = await page.locator(".hud-label").inner_text()
        print(f"escena: {label} | fill: {fill:.0f}/{bar:.0f}px = {fill / bar * 100:.0f}%")

        await page.screenshot(path=str(OUT / "hud-mid-scene.png"))
        await page.close()
        await browser.close()
        print("done")


asyncio.run(main())
