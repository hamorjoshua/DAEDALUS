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
    note = page.locator("#tip-note")
    expect(note).to_be_hidden()
    page.locator("#intro .primary").click()
    expect(note).to_have_attribute("data-tip", "goal", timeout=30000)
    expect(page.locator(".tip-focus")).to_be_visible()
    note.locator(".ack").click()
    expect(note).to_have_attribute("data-tip", "valley")
    note.locator(".off").click()
    expect(page.locator(".tip-notice")).to_contain_text("Tips off")
    expect(page.locator(".tip-log details")).to_have_count(2)
    page.reload()
    page.locator("#cover").click()
    expect(page.locator(".tip-settings select")).to_have_value("off")
    page.locator(".tip-settings button").click()
    expect(note).to_have_attribute("data-tip", "goal", timeout=30000)
    expect(page.locator(".tip-log details")).to_have_count(0)
    for name in ('goal', 'valley', 'sign'):
        expect(note).to_have_attribute("data-tip", name)
        expect(page.locator(".tip-focus")).to_be_visible()
        note.locator(".ack").click()
    expect(note).to_be_hidden()
    expect(page.locator(".tip-log details")).to_have_count(3)
    page.click('#cover')
    page.select_option('.tip-settings select', 'off')
    page.click('#intro .primary')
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
            if mode == "normal":
                expect(page.locator('.tag .date')).to_have_count(3)
                assert page.locator('.tag').evaluate_all(
                    "tags => tags.every(tag => !tag.getAnimations({subtree:true}).length)"
                )
                # Read the flight and both tanks in the same frame. A second trip
                # through Playwright can land after the refill on a busy device.
                approaching = page.wait_for_function("""() => {
                    const flight = document.querySelector('.flying .n-head').parentElement.getAnimations()[0];
                    if (flight.effect.getComputedTiming().progress < 0.8) return;
                    return {dry: [...document.querySelectorAll('.tank')].every(tank =>
                        tank.querySelector('.level').getBoundingClientRect().height === 0 &&
                        getComputedStyle(tank.querySelector('.n-head')).opacity === '0'
                    )};
                }""", timeout=3000)
                assert approaching.json_value()['dry']
                # Mid-slide the outgoing date straddles the frame's lower edge.
                for selector in (".needs .days", "#calendar .days, #deliveries .days"):
                    if page.locator(selector).first.is_visible():
                        page.wait_for_function("""selector => [...document.querySelectorAll(selector)].every(frame => {
                            const row = frame.lastElementChild.getBoundingClientRect();
                            const edge = frame.getBoundingClientRect().bottom;
                            return row.top < edge && row.bottom > edge + 1 &&
                                getComputedStyle(frame).overflow === 'hidden' &&
                                getComputedStyle(frame.parentElement.closest('.needs, #calendar, #deliveries')).opacity === '1';
                        })""", arg=selector, timeout=4000)
                # Compare the last visible playback frame with the newly rendered board.
                page.evaluate("""() => {
                    window.ripples = () => document.querySelector('#valley').getAnimations({subtree:true})
                        .filter(a => a.animationName === 'current').map(a => a.currentTime);
                    window.boardFrame = () => Array.from(document.querySelectorAll(
                        '#day, #cash, .dam, .lever, .tag, .need, .days, .goods, .stream, .level, .n-head, .n-used, .parcel, #filed, #sign'
                    ), node => {
                        const box = node.getBoundingClientRect();
                        return [node.textContent, node.childElementCount, getComputedStyle(node).opacity,
                                box.x, box.y, box.width, box.height];
                    });
                    function sample() {
                        if (!document.querySelector('.playing')) return;
                        window.lastFrame = boardFrame();
                        window.lastRipples = ripples();
                        requestAnimationFrame(sample);
                    }
                    sample();
                }""")
            expect(skip).to_be_hidden(timeout=6500 if mode == "normal" else 600)
            if mode == "normal":
                assert page.evaluate("lastFrame") == page.evaluate("boardFrame()")
                assert page.evaluate("""() => {
                    const now = ripples();
                    return now.length > 0 && now.length === lastRipples.length &&
                        now.every((time, i) => time >= lastRipples[i]);
                }""")
        expect(page.locator("main[inert], .playing, .flying")).to_have_count(0)

    click = page.click
    click('[data-key="1-1"]')
    # Only the sheds display bales. The next loom row reflects the crossing.
    expect(page.locator('#valley .bundle')).to_have_count(2)
    expect(page.locator('.mill .n-count')).to_have_text(['2', '1'])
    expect(page.locator('.loom .n-count')).to_have_text(['1', '1'])
    expect(page.locator('.tank .need')).to_have_count(2)
    expect(page.locator('.needs').first).to_contain_text('Day 3')
    sign(cue='.flying .bundle')
    expect(page.locator('.loom .n-count')).to_have_text(['1', '2'])
    expect(page.locator('#valley .bundle')).to_have_count(2)
    expect(page.locator('.needs').first.locator('.days > div')).to_have_text([
        f'Day {day} · 3 head · 1 cloth' for day in (4, 3, 2)
    ])
    expect(page.locator('#calendar tbody th')).to_have_text(['Day 5', 'Day 4', 'Day 3', 'Day 2'])
    expect(page.locator('#deliveries tbody th')).to_have_text([
        f'{day} · {bank}' for day in (5, 4, 3, 2) for bank in ('E', 'F')
    ])
    click('#undo')
    expect(page.locator('#day')).to_contain_text('Day 1 /')
    page.locator('.dial').press('ArrowLeft')
    expect(page.locator('.dial')).to_have_attribute('aria-valuenow', '2')
    for mode in ("tap", "escape", "reduce", "instant"):
        sign(mode)
    expect(page.locator('#day')).to_contain_text("Day 5 /")
    page.emulate_media(reduced_motion="no-preference")
    page.set_viewport_size({"width": 1280, "height": 900})
    click('#undo')
    click('#undo')
    click('[data-key="1-0"]')
    sign()
    expect(page.locator('.dial .pips i')).to_have_count(7)
    expect(page.locator('.loom.west .n-count')).to_have_text('0')
    expect(page.locator('.loom.west [data-empty]')).to_have_count(1)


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
