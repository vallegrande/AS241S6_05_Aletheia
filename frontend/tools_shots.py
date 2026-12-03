"""Screenshot the redesigned landing at multiple scroll positions + viewports."""
import asyncio
from pathlib import Path

from playwright.async_api import async_playwright

OUT = Path(r"C:\Users\carlo\AppData\Local\Temp\opencode\shots")
OUT.mkdir(parents=True, exist_ok=True)

URL = "http://localhost:4173/"

SECTIONS = ["inicio", "descripcion", "proyecto", "objetivos", "beneficios", "caracteristicas", "desarrollador", "empezar"]


async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        page = await browser.new_page(viewport={"width": 1440, "height": 900})
        await page.goto(URL, wait_until="networkidle")
        await page.wait_for_timeout(2600)

        # hero
        await page.screenshot(path=str(OUT / "00-hero.png"))

        # scroll to each section anchor
        for i, sec in enumerate(SECTIONS[1:], start=1):
            await page.evaluate(
                """(id) => {
                    const el = document.getElementById(id)
                    if (el) {
                        const pull = parseFloat(el.style.getPropertyValue('--pull')) || 0
                        window.scrollTo({ top: el.offsetTop + pull * window.innerHeight, behavior: 'instant' })
                    }
                }""",
                sec,
            )
            await page.wait_for_timeout(2200)
            await page.screenshot(path=str(OUT / f"{i:02d}-{sec}.png"))

        # mobile hero
        page_m = await browser.new_page(viewport={"width": 390, "height": 844})
        await page_m.goto(URL, wait_until="networkidle")
        await page_m.wait_for_timeout(2400)
        await page_m.screenshot(path=str(OUT / "m-hero.png"))
        await page_m.evaluate("window.scrollTo({top: document.getElementById('descripcion').offsetTop, behavior:'instant'})")
        await page_m.wait_for_timeout(1500)
        await page_m.screenshot(path=str(OUT / "m-descripcion.png"))

        # tablet
        page_t = await browser.new_page(viewport={"width": 820, "height": 1180})
        await page_t.goto(URL, wait_until="networkidle")
        await page_t.wait_for_timeout(2400)
        await page_t.screenshot(path=str(OUT / "t-hero.png"))

        await browser.close()
        print("done ->", OUT)


asyncio.run(main())
