"""Screenshot the new hero (desktop + mobile + tablet)."""
import asyncio
from pathlib import Path

from playwright.async_api import async_playwright

OUT = Path(r"C:\Users\carlo\AppData\Local\Temp\opencode\shots")
OUT.mkdir(parents=True, exist_ok=True)
URL = "http://localhost:4173/"

SHOTS = [
    ("hero2-desktop", 1440, 900),
    ("hero2-laptop", 1180, 800),
    ("hero2-tablet", 820, 1180),
    ("hero2-mobile", 390, 844),
]


async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        for name, w, h in SHOTS:
            page = await browser.new_page(viewport={"width": w, "height": h})
            await page.goto(URL, wait_until="networkidle")
            await page.wait_for_timeout(2800)
            await page.screenshot(path=str(OUT / f"{name}.png"))
            await page.close()
        await browser.close()
        print("done ->", OUT)


asyncio.run(main())
