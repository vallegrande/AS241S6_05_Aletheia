"""Verify new header states: scrolled+progress, scrolled-spy mid-page, mobile menu, panel mode."""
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

        # 1) mid-page: scroll-spy + progress ink
        await page.evaluate(
            """() => {
                const el = document.getElementById('objetivos')
                const pull = parseFloat(el.style.getPropertyValue('--pull')) || 0
                window.scrollTo({ top: el.offsetTop + pull * window.innerHeight, behavior: 'instant' })
            }"""
        )
        await page.wait_for_timeout(1500)
        await page.screenshot(path=str(OUT / "nav-mid.png"), clip={"x": 0, "y": 0, "width": 1440, "height": 120})
        active = await page.evaluate("""() => document.querySelector('.link.active')?.textContent.trim()""")
        prog = await page.evaluate("""() => document.querySelector('.ink-progress')?.style.width""")
        print("active mid-page:", active, "| progress width:", prog)

        # 2) bottom: last real section active + full progress
        await page.evaluate("window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' })")
        await page.wait_for_timeout(1200)
        active2 = await page.evaluate("""() => document.querySelector('.link.active')?.textContent.trim()""")
        print("active bottom:", active2)
        await page.screenshot(path=str(OUT / "nav-bottom.png"), clip={"x": 0, "y": 0, "width": 1440, "height": 120})

        # 3) mobile: hamburger bar
        m = await browser.new_page(viewport={"width": 390, "height": 844})
        await m.goto(URL, wait_until="networkidle")
        await m.wait_for_timeout(2400)
        await m.screenshot(path=str(OUT / "nav-mobile.png"), clip={"x": 0, "y": 0, "width": 390, "height": 200})
        # open mobile menu
        await m.click(".hamburger")
        await m.wait_for_timeout(500)
        await m.screenshot(path=str(OUT / "nav-mobile-menu.png"))

        await browser.close()
        print("done ->", OUT)


asyncio.run(main())
