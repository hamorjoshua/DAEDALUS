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
        # Centers of the spindles and the openings in the three paintings.
        hub, columns, rows = {
            'falls': (1549, [201, 683], [486, 931, 1249]),
            'confluence': (1577, [198, 686], [484, 912, 1282]),
            'streams': (1510, [162, 444, 724], [458, 906, 1193])
        }[name]
        wheel = 'wheel-three' if name == 'streams' else 'wheel'
        expect(page.locator('#valley')).to_have_css('background-image', f'url("{url}{name}.webp")')
        expect(page.locator('.mount span')).to_have_css('background-image', f'url("{url}pieces/{wheel}.webp")')
        for width, height in ((320, 667), (375, 812), (1280, 900), (390, 844)):
            page.set_viewport_size({'width': width, 'height': height})
            assert page.evaluate('document.body.scrollWidth <= innerWidth')
            assert page.evaluate("""([hub, columns, rows]) => {
                const rect = s => document.querySelector(s).getBoundingClientRect();
                const art = rect('#valley'), wheel = rect('.wheel');
                const x = n => art.left + n * art.width / 887;
                const y = n => art.top + n * art.height / 1774;
                const openings = [...document.querySelectorAll('.pool,.well')];
                return wheel.width >= 44 && wheel.height >= 44 &&
                    Math.abs(wheel.left + wheel.width / 2 - x(443.5)) < 1 &&
                    Math.abs(wheel.top + wheel.height / 2 - y(hub)) < 1 &&
                    rect('#signText').bottom <= rect('#filed').top &&
                    rect('#filed').bottom <= innerHeight &&
                    rect('#demand-calendar').top >= rect('.play').bottom &&
                    rect('.buffer,.bridge').bottom <= rect('.weaving .tag').top &&
                    rect('.bins,.gates').bottom <= rect('.upper .tag').top &&
                    openings.length === columns.length * rows.length &&
                    openings.every((opening, i) => {
                        const b = opening.getBoundingClientRect();
                        return Math.abs(b.left + b.width / 2 - x(columns[i % columns.length])) < 1 &&
                            Math.abs(b.top - y(rows[Math.floor(i / columns.length)])) < 1;
                    });
            }""", [hub, columns, rows]), (name, width, height)
        page.click('#clock a')
        expect(page.locator('#requirements')).to_be_in_viewport()
        expect(page.locator('#requirements .needs')).to_have_count(len(columns))
        page.click('#demand-calendar a')
        expect(page.locator('#cover')).to_be_in_viewport()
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
