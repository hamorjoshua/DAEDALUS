"""Run from a checkout with Python Playwright and Chromium installed."""

from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread

from playwright.sync_api import expect, sync_playwright


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def check(page):
    page.locator("#intro button").click()
    expect(page.locator(READY).first).to_be_visible(timeout=30000)
    for width in (320, 1280, 390):
        page.set_viewport_size({"width": width, "height": 844})
        assert page.evaluate("document.body.scrollWidth <= innerWidth")

    def sign(mode="normal", cue=None):
        page.locator(SIGN).click()
        skip = page.locator("#skip")
        if mode == "instant":
            expect(skip).to_be_hidden(timeout=150)
        else:
            expect(skip).to_be_visible()
            if cue:
                page.wait_for_function("selector => !!document.querySelector(selector)", arg=cue, timeout=3200)
            if mode == "tap":
                page.mouse.click(20, 140)
            elif mode == "escape":
                page.keyboard.press("Escape")
            elif mode == "reduce":
                page.emulate_media(reduced_motion="reduce")
            expect(skip).to_be_hidden(timeout=3500 if mode == "normal" else 600)
        expect(page.locator("main[inert], .playing, .flying")).to_have_count(0)

    click = page.click
    click('[data-key="1-1"]')
    expect(page.locator('.bridge .bundle')).to_have_count(2)
    expect(page.locator('.tank .ghost')).to_have_count(2)
    expect(page.locator('.arrival').first).to_contain_text('Day 3')
    sign(cue='.flying .bundle')
    expect(page.locator('.bridge .bundle')).to_have_count(3)
    click('#undo')
    expect(page.locator('#day')).to_contain_text('Day 1 /')
    click('[data-key="s2"]')
    for mode in ("tap", "escape", "reduce", "instant"):
        sign(mode)
    expect(page.locator('#day')).to_contain_text("Day 5 /")


READY, SIGN = ".pool", "#sign"


def main():
    root = Path(__file__).resolve().parents[1]
    handler = partial(Handler, directory=str(root))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(executable_path=which("chromium"))
        page = browser.new_page()
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        try:
            page.goto(f"http://127.0.0.1:{server.server_port}/")
            check(page)
            assert not errors, errors
        finally:
            browser.close()
            server.shutdown()


if __name__ == "__main__":
    main()
