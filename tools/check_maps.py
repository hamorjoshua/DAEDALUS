"""Replay a full seed-zero win with normal playback on each phone board."""

from functools import partial
from http.server import ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread

from playwright.sync_api import sync_playwright, expect

from check_board import Handler


def choose(page, move):
    if move == '-':
        return
    if move.startswith('f'):
        for bank, n in enumerate(move[1:]):
            page.locator(f'[data-key="{bank}-{n}"]').click()
    elif move.startswith('s') and page.locator('.dial').count():
        dial = page.locator('.dial')
        delta = int(move[1]) - int(dial.get_attribute('aria-valuenow'))
        for _ in range(abs(delta)):
            dial.press('ArrowLeft' if delta < 0 else 'ArrowRight')
    else:
        page.locator(f'[data-order="{move}"]').click()


def check(browser, url):
    errors = []
    games = {}
    for name in ('falls', 'confluence', 'streams'):
        page = browser.new_page(viewport={'width': 390, 'height': 844})
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto(url + '?map=' + name)
        page.select_option('.tip-settings select', 'off')
        page.click('#intro .primary')
        expect(page.locator('.wheel')).to_be_visible()
        for width in (320, 1280, 390):
            page.set_viewport_size({'width': width, 'height': 844})
            assert page.evaluate('document.body.scrollWidth <= innerWidth')
            assert page.locator('.wheel').evaluate("""wheel => {
                const rect = wheel.getBoundingClientRect();
                return rect.width >= 44 && rect.height >= 44 &&
                    [...document.querySelectorAll('.tank')].every(tank => {
                        const t=tank.getBoundingClientRect();
                        return t.top>=rect.bottom || t.bottom<=rect.top || t.right<=rect.left || t.left>=rect.right;
                    });
            }""")
        plan = page.evaluate("""async name => {
            const {scenario} = await import('./tools/balance/game.mjs');
            const {verifiedPlan} = await import('./tools/balance/verify.mjs');
            return verifiedPlan(scenario(0,name));
        }""", name)
        assert len(plan) == 24
        games[page] = plan

    for turn in range(24):
        for page, plan in games.items():
            expect(page.locator('#day')).to_contain_text(f'Day {turn+1} /')
            choose(page, plan[turn])
            page.click('.wheel')
            expect(page.locator('#skip')).to_be_visible()
            assert page.locator('.mount span').evaluate('n => n.getAnimations().length === 1')
        for page in games:
            expect(page.locator('#skip')).to_be_hidden(timeout=8000)
            expect(page.locator('.flying, main[inert], .playing')).to_have_count(0)
        assert not errors, errors
        print(f'Completed release {turn+1} on all maps', flush=True)
    for page in games:
        expect(page.locator('#finish')).to_have_text('Standard won.')
        page.click('#reopen')
        expect(page.locator('#day')).to_contain_text('Day 24 /')
        page.close()


if __name__ == '__main__':
    handler = partial(Handler, directory=str(Path(__file__).resolve().parents[1]))
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(executable_path=which('chromium'))
        try:
            check(browser, f'http://127.0.0.1:{server.server_port}/')
        finally:
            browser.close()
            server.shutdown()
