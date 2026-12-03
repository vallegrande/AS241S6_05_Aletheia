"""Test del scroll suave + HUD de escenas."""
import asyncio
from pathlib import Path

from playwright.async_api import async_playwright

OUT = Path(r"C:\Users\carlo\AppData\Local\Temp\opencode\shots")
OUT.mkdir(parents=True, exist_ok=True)
URL = "http://localhost:4173/"


async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch()

        # ---- Desktop: probar rueda + HUD ----
        page = await browser.new_page(viewport={"width": 1440, "height": 900})
        await page.goto(URL, wait_until="networkidle")
        await page.wait_for_timeout(2500)

        # HUD debe estar visible
        hud = page.locator(".hud")
        print("HUD visible:", await hud.is_visible())

        # Estado inicial del HUD
        label = await page.locator(".hud-label").inner_text()
        num = await page.locator(".hud-num").inner_text()
        print(f"HUD inicial: {num} · {label}")

        # Scroll con rueda (2 muescas fuertes)
        await page.mouse.move(720, 450)
        for _ in range(2):
            await page.mouse.wheel(0, 400)
            await page.wait_for_timeout(120)

        # Muestrear scrollY durante el asentamiento: debe ser CONTINUO
        ys = []
        for _ in range(30):
            y = await page.evaluate("window.scrollY")
            ys.append(y)
            await page.wait_for_timeout(60)
        deltas = [round(ys[i + 1] - ys[i], 1) for i in range(len(ys) - 1)]
        print("trayectoria scrollY:", [int(v) for v in ys[:12]])
        print("deltas frame a frame:", deltas[:14])
        print("max delta (px/frame):", max(abs(d) for d in deltas))
        print("scrollY final:", ys[-1])

        # Espera a que asiente y mira el HUD de nuevo
        await page.wait_for_timeout(1200)
        label2 = await page.locator(".hud-label").inner_text()
        num2 = await page.locator(".hud-num").inner_text()
        width = await page.locator(".hud-fill").evaluate(
            "el => el.getBoundingClientRect().width"
        )
        print(f"HUD tras scroll: {num2} · {label2} · fill={width:.0f}px")

        await page.screenshot(path=str(OUT / "hud-desktop.png"))

        # ---- Probar el clic del HUD (avanza a la siguiente escena) ----
        await page.locator(".hud-pill").click()
        await page.wait_for_timeout(1800)
        label3 = await page.locator(".hud-label").inner_text()
        num3 = await page.locator(".hud-num").inner_text()
        print(f"HUD tras clic: {num3} · {label3}")
        await page.screenshot(path=str(OUT / "hud-after-click.png"))

        await page.close()

        # ---- Mobile: HUD debe estar oculto ----
        page_m = await browser.new_page(viewport={"width": 390, "height": 844})
        await page_m.goto(URL, wait_until="networkidle")
        await page_m.wait_for_timeout(2000)
        print("HUD visible en móvil:", await page_m.locator(".hud").is_visible())
        await page_m.close()

        await browser.close()
        print("done ->", OUT)


asyncio.run(main())
