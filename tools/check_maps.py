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
        expect(page.locator('.actions #sign .wheel')).to_be_visible()
        page.evaluate('document.fonts.ready')
        # The three-bank junction and wheel have their own artwork.
        body, wheel = page.locator('.console').evaluate("""panel => [
            getComputedStyle(panel, '::before').backgroundImage,
            getComputedStyle(panel.querySelector('.mount span')).backgroundImage
        ]""")
        if name == 'streams':
            assert 'valve-three.webp' in body and 'handwheel-three.svg' in wheel
        else:
            assert 'valve-body.webp' in body and 'handwheel.svg' in wheel
        for width, height in ((320, 690), (1280, 900), (390, 844)):
            page.set_viewport_size({'width': width, 'height': height})
            assert page.evaluate('document.body.scrollWidth <= innerWidth')
            # Each render starts at the stone sill directly below the water.
            # Keep the mounts centered on their respective tank walls.
            assert page.locator('.console').evaluate("""panel => {
                const base = panel.getBoundingClientRect();
                const wheel = panel.querySelector('.wheel').getBoundingClientRect();
                const pipe = getComputedStyle(panel, '::before');
                const sill = base.top + parseFloat(pipe.top);
                const tanks = [...document.querySelectorAll('.cistern .tank')];
                const x = tanks.length === 3 ? [.185, .5, .815] : [.25, .75];
                return wheel.width >= 44 && wheel.height >= 44 &&
                    Math.abs(wheel.left + wheel.width / 2 - base.left - base.width / 2) < 1 &&
                    wheel.top + wheel.height / 2 > base.top &&
                    panel.querySelector('#signText').getBoundingClientRect().bottom <= innerHeight &&
                    tanks.length === x.length && tanks.every((tank, i) => {
                        const t = tank.getBoundingClientRect();
                        const water = tank.querySelector('.well').getBoundingClientRect();
                        return t.bottom <= base.top && Math.abs(sill - water.bottom) < 1 &&
                            Math.abs(t.left + t.width / 2 - base.left - x[i] * base.width) < 2;
                    });
            }"""), (name, width, height)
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
            page.click('#signText' if turn % 2 else '.wheel')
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
