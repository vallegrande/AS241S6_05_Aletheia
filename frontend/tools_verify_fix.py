"""Verify the two polish fixes: deck card opacity + nav scroll-spy at page bottom."""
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

        # 1) beneficios deck: cards must be fully opaque now
        await page.evaluate(
            """() => {
                const el = document.getElementById('beneficios')
                const pull = parseFloat(el.style.getPropertyValue('--pull')) || 0
                window.scrollTo({ top: el.offsetTop + pull * window.innerHeight, behavior: 'instant' })
            }"""
        )
        await page.wait_for_timeout(2200)
        await page.screenshot(path=str(OUT / "fix-beneficios.png"))
        opacities = await page.evaluate(
            """() => [...document.querySelectorAll('#beneficios .card')]
                .slice(0, 6)
                .map((c) => getComputedStyle(c).opacity)"""
        )
        print("card opacities:", opacities)

        # 2) nav scroll-spy at the absolute bottom of the page
        await page.evaluate("window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' })")
        await page.wait_for_timeout(1200)
        await page.screenshot(path=str(OUT / "fix-bottom-nav.png"))
        active = await page.evaluate(
            """() => {
                const a = document.querySelector('.expand-pill .link.active')
                return a ? a.textContent.trim() : '(none)'
            }"""
        )
        print("nav active at bottom:", active)

        await browser.close()


asyncio.run(main())
