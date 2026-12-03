"""Capture frames INSIDE the cover transition (scroll 0->900 into descripcion)."""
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
        await page.wait_for_timeout(2600)

        # transition into 'descripcion' happens while scrollY goes 0 -> 900
        for i, pos in enumerate([350, 550, 700]):
            await page.evaluate(f"window.scrollTo({{ top: {pos}, behavior: 'instant' }})")
            await page.wait_for_timeout(120)  # spring lags behind -> mid-flight frame
            await page.screenshot(path=str(OUT / f"tr-{i}.png"))

        # settled state
        await page.evaluate("window.scrollTo({ top: 900, behavior: 'instant' })")
        await page.wait_for_timeout(1500)
        await page.screenshot(path=str(OUT / "tr-settled.png"))

        # also check: no lateral clip anywhere (clip-path should be vertical-only or empty)
        clip = await page.evaluate(
            """() => {
                const st = document.querySelector('#descripcion .scene-stage')
                return st.style.clipPath || '(empty)'
            }"""
        )
        print("clip after settle:", clip)

        await browser.close()
        print("done ->", OUT)


asyncio.run(main())
