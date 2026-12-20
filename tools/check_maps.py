"""Replay a full seed-zero win with normal playback on each phone board."""

import re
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
    elif move.startswith('s') and move.endswith('r'):
        choose(page, move[:-1])
        choose(page, 'r')
    elif move.startswith('s') and page.locator('.dial').count():
        dial = page.locator('.dial')
        delta = int(move[1]) - int(dial.get_attribute('aria-valuenow'))
        for _ in range(abs(delta)):
            dial.press('ArrowLeft' if delta < 0 else 'ArrowRight')
    else:
        page.locator(f'[data-order="{move}"]').click()


def check_mill(page):
    """Seed zero stalls twice at four West, then restarts at three."""
    race, yard = page.locator('.race'), page.locator('.yard')
    expect(race).to_be_visible()
    expect(yard).to_be_visible()
    expect(race).not_to_have_class('race plaque stalled')
    expect(page.locator('.works, .routes, .dyed')).to_have_count(0)
    # A new preview replaces the whole board, but must keep the paddle angle.
    rotation = "e => e.getAnimations({subtree:true}).find(a => a.animationName === 'mill-turn')"
    race.evaluate(f"e => ({rotation})(e).currentTime = 6000")
    choose(page, 's4')
    assert race.evaluate(f"e => ({rotation})(e).currentTime") >= 6000
    choose(page, 's3')
    for fibre in ('wool', 'flax'):
        expect(page.locator('.upper .goods').filter(has=page.locator('.' + fibre))).to_have_attribute(
            'aria-label', '2 ' + fibre + ' bales')
    assert page.evaluate("""() => {
        const icon = selector => getComputedStyle(document.querySelector(selector)).backgroundPosition;
        return icon('.upper .wool') !== icon('.upper .flax') &&
            ['wool','flax'].every(f => icon('.upper .' + f) === icon('.yard .' + f));
    }""")
    baseline = page.evaluate("""() => {
        window.millFrame = () => {
            const mill = document.querySelector('.race'), yard = document.querySelector('.yard');
            if (!mill) return null;
            const board = document.querySelector('#valley').getBoundingClientRect();
            const box = mill.getBoundingClientRect(), slots = yard.getBoundingClientRect();
            const style = getComputedStyle(mill);
            return {x: box.x - board.x, y: box.y - board.y, width: box.width, height: box.height,
                yard: [slots.top - board.y, slots.height], opacity: style.opacity, visibility: style.visibility};
        };
        return millFrame();
    }""")
    assert baseline['opacity'] == '1'
    # The mill race glass sits between the Hamlet and the Market, with the
    # waiting bales on the mill roof, below the dye works ribbon.
    assert page.evaluate("""() => {
        const rect = s => document.querySelector(s).getBoundingClientRect();
        const glass = [...document.querySelectorAll('.weaving .pool')].map(n => n.getBoundingClientRect());
        return glass.length === 3 && glass[0].right < glass[1].left && glass[1].right < glass[2].left &&
            rect('.yard').bottom <= glass[1].top && rect('.yard').top >= rect('.weaving .tag').bottom;
    }""")

    # A stall leaves the bales waiting, a second stall overflows the yard, then the mill restarts.
    page.emulate_media(reduced_motion='reduce')
    assert not race.evaluate(f"e => !!({rotation})(e)")
    for move, stalled, waiting in [('s4', True, '2 wool, 1 flax'), ('-', True, '3 wool, 1 wool lost, 2 flax'),
                                   ('s3', False, '3 wool, 2 flax')]:
        choose(page, move)
        page.click('#sign')
        expect(page.locator('.race .vessel')).to_have_attribute(
            'aria-label', re.compile('stalled' if stalled else 'running'))
        assert ('stalled' in race.get_attribute('class')) == stalled
        expect(yard).to_have_attribute('aria-label', 'Bales waiting at the mill: ' + waiting)
        frame = page.evaluate('millFrame()')
        assert frame == baseline, (move, stalled, baseline, frame)
    for _ in range(3):
        page.click('#undo')
    page.emulate_media(reduced_motion='no-preference')

    # Watch the rendered paddles on both sides of a change in the water supply.
    def check_paddles(stalled):
        assert page.locator('.playing .waterwheel').evaluate("""async (wheel, stalled) => {
            const angle = () => getComputedStyle(wheel, '::before').rotate;
            const turn = wheel.getAnimations({subtree:true}).find(a => a.animationName === 'mill-turn');
            await turn.ready;
            const start = angle();
            await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
            return (angle() === start) === stalled && (turn.playState === 'paused') === stalled;
        }""", stalled)

    for move, stalled in [('s4', True), ('-', True), ('s3', False)]:
        choose(page, move)
        was_stalled = 'stalled' in race.get_attribute('class')
        page.click('#sign')
        check_paddles(was_stalled)
        if was_stalled != stalled:
            page.wait_for_function("s => !!document.querySelector('.race.stalled') === s", arg=stalled)
            check_paddles(stalled)
        page.keyboard.press('Escape')
        expect(page.locator('#skip')).to_be_hidden()
    for _ in range(3):
        page.click('#undo')


def watch_motion(page):
    # Watch a whole release, including the turns into and out of the lock.
    page.evaluate("""() => {
        window.motionErrors = [];
        const bounds = node => node.getBoundingClientRect();
        const glass = [...document.querySelectorAll('.pool,.well')].map(bounds);
        const mill = JSON.stringify(window.millFrame?.());
        function checkFrame() {
            if (JSON.stringify(window.millFrame?.()) !== mill)
                motionErrors.push('Mill panel moved, faded or changed background');
            for (const item of document.querySelectorAll('.flying .parcel, .flying .n-head')) {
                if (getComputedStyle(item.parentElement).opacity === '0') continue;
                if (getComputedStyle(item).backgroundColor !== 'rgba(0, 0, 0, 0)')
                    motionErrors.push('Box behind moving count');
                if (!item.matches('.parcel')) continue;
                const b = bounds(item);
                if (glass.some(g => b.left < g.right && b.right > g.left &&
                                   b.top < g.bottom && b.bottom > g.top))
                    motionErrors.push('Dry goods crossed glass');
            }
            if (document.querySelector('.playing')) requestAnimationFrame(checkFrame);
        }
        document.querySelector('#sign').addEventListener('click', checkFrame, {once:true});
    }""")


def check_gate(page, feed_colors):
    """Reversals have their own Undo step, independent of signed gate commitments."""
    def check_lock(side, slide=False, pending=False):
        if slide:
            # Sample a reversal halfway across, then check the exact landing point.
            assert page.locator('.reverse').evaluate("""button => {
                const motion = button.getAnimations()[0];
                if (!motion) return false;
                motion.currentTime = motion.effect.getTiming().duration / 2;
                const lock = button.getBoundingClientRect();
                const middle = document.querySelector('.loom.middle').getBoundingClientRect();
                return Math.abs(lock.left+lock.right-middle.left-middle.right) < 2;
            }""")
        # The slide and the draining glass run together. The ripples loop forever.
        page.locator('.reverse').evaluate("""b => Promise.all(b.getAnimations({subtree:true})
            .filter(a => Number.isFinite(a.effect.getComputedTiming().endTime)).map(a => a.finished))""")
        arrows = page.locator('.reverse svg')
        if pending:
            expect(arrows).to_be_hidden()
            expect(page.locator('.reverse')).to_be_disabled()
            expect(page.locator('.reverse')).to_have_css('opacity', '1')
            expect(page.locator('#holdOrder')).to_be_disabled()
            expect(page.locator('#tanks button:enabled')).to_have_count(0)
            expect(page.locator('#undo')).to_be_enabled()
            expect(page.locator('#sign')).to_be_enabled()
        else:
            expect(page.locator('.reverse')).to_be_enabled()
            expect(page.locator('#holdOrder')).to_be_enabled()
            expect(arrows).to_be_visible()
            # The clockwise arrows are mirrored when East receives the lock.
            assert arrows.evaluate('svg => svg.getScreenCTM().a < 0') == (side == 'east')
        expect(page.locator(f'.routes.{side} .buffer .pool')).to_be_visible()
        expect(page.locator('.buffer .goods')).to_be_visible()
        assert page.evaluate("""side => {
            const box = selector => document.querySelector(selector).getBoundingClientRect();
            const mill = box('.loom.'+side), lock = box('.buffer'), reverse = box('.reverse');
            const date = box('.weaving .tag');
            return Math.abs((lock.left+lock.right)-(mill.left+mill.right)) < 2 &&
                Math.abs((lock.top+lock.bottom)-(date.top+date.bottom)) < 2 &&
                lock.bottom < mill.top && lock.width < mill.width && lock.height < mill.height &&
                reverse.width >= 44 && reverse.height >= 44 && reverse.left < lock.left &&
                reverse.right > lock.right && box('.buffer .sack').width === box('.upper .sack').width &&
                box('.buffer .n-head').height === box('.upper .n-head').height &&
                (side === 'west' ? reverse.right < date.left : date.right < reverse.left);
        }""", side)

    def check_load(head, sacks):
        expect(page.locator('.buffer .n-head')).to_have_text(str(head))
        expect(page.locator('.buffer .n-count')).to_have_text(str(sacks))
        assert page.locator('.buffer .stream').evaluate('e => e.getBoundingClientRect().height > 0') == bool(head)

    def mill_loads():
        return page.locator('.loom .n-head,.loom .n-count,.loom .n-used').all_text_contents()

    def check_buttons(low, locked, unlock_day=4):
        expect(page.locator('.gates button:disabled')).to_have_count(3 if locked else 0)
        badge = page.locator('.gate-unlock')
        if locked:
            expect(badge).to_have_text(f'Unlocks day {unlock_day}')
            assert badge.evaluate("""node => {
                const pill = node.getBoundingClientRect(), row = node.parentElement.getBoundingClientRect();
                const date = document.querySelector('.upper .tag').getBoundingClientRect();
                const count = document.querySelector('.gates button:nth-child(2) strong').getBoundingClientRect();
                return Math.abs(pill.left+pill.right-row.left-row.right) < 2 &&
                    pill.top < row.bottom && pill.bottom > row.bottom &&
                    pill.top >= count.bottom && pill.bottom < date.top;
            }""")
        else:
            expect(badge).to_have_count(0)
        assert page.locator('.gates button').evaluate_all("""(buttons, [low, colors]) => {
            const [pressed, raised, flat] = [0,1,2].map(i => buttons[(low+i)%3]);
            const face = b => b.querySelector('.gate-face');
            const y = b => face(b).getBoundingClientRect().top;
            return pressed.getAttribute('aria-pressed') === 'true' &&
                y(pressed) > y(flat) && y(flat) > y(raised) &&
                [pressed, raised, flat].every((b, i) => getComputedStyle(face(b)).backgroundImage === colors[i]) &&
                buttons.every(b => b.getBoundingClientRect().height >= 44 &&
                    face(b).getBoundingClientRect().height < b.getBoundingClientRect().height) &&
                buttons.every(b => getComputedStyle(b).filter.includes('grayscale') === b.disabled);
        }""", [low, feed_colors])

    expect(page.locator('.dam > b, .gates small')).to_have_count(0)
    expect(page.locator('.stage .tag')).to_have_text(['Granaries · day 3', 'Mills · day 2', 'Delivery · day 1'])
    expect(page.locator('#undo')).to_be_disabled()
    check_lock('west')
    check_buttons(0, False)
    for i in (2, 1):
        choose(page, 's'+str(i))
        check_buttons(i, False)
    first_loads = mill_loads()
    check_load(6, 1)
    expect(page.locator('.reverse')).to_have_attribute('aria-label', re.compile(r'Spill 6 head and 1 sack\b'))
    page.click('.buffer .pool')
    check_lock('east', slide=True, pending=True)
    check_load(0, 0)
    assert mill_loads() == first_loads
    # A reversal preserves the gate draft. Only Undo can cancel the reversal.
    page.click('.buffer .sack', force=True)
    expect(page.locator('.reverse')).to_have_attribute('aria-pressed', 'true')
    check_buttons(1, False)
    page.click('#undo')
    check_lock('west', slide=True)
    check_load(6, 1)
    check_buttons(1, False)
    expect(page.locator('#undo')).to_be_disabled()
    page.click('#sign')
    expect(page.locator('#skip')).to_be_visible()
    check_buttons(1, True)
    page.keyboard.press('Escape')
    expect(page.locator('#skip')).to_be_hidden()
    check_buttons(1, True)
    check_load(6, 2)
    before = mill_loads()
    expect(page.locator('.reverse')).to_have_attribute('aria-label', re.compile(r'Spill 6 head and 2 sacks\b'))
    page.click('.reverse')
    check_lock('east', pending=True)
    check_buttons(1, True)
    check_load(0, 0)
    assert mill_loads() == before
    page.click('#undo')
    check_lock('west')
    expect(page.locator('#day')).to_contain_text('Day 2 /')
    expect(page.locator('#holdOrder')).to_have_attribute('aria-pressed', 'true')
    page.click('.reverse')
    check_lock('east', pending=True)
    watch_motion(page)
    page.click('#sign')
    expect(page.locator('#skip')).to_be_hidden(timeout=8000)
    assert not page.evaluate('motionErrors'), page.evaluate('motionErrors')
    check_lock('east')
    check_load(6, 2)
    expect(page.locator('.loom.east .n-head')).to_have_text('0')
    expect(page.locator('.loom.east .n-count')).to_have_text('0')
    expect(page.locator('.cistern').last.locator('.n-count')).to_have_text('2')
    check_buttons(1, True)
    expect(page.locator('.stage .tag')).to_have_text(['Granaries · day 5', 'Mills · day 4', 'Delivery · day 3'])
    page.emulate_media(reduced_motion='reduce')
    page.locator('.reverse').press('Enter')
    assert page.locator('.reverse').evaluate('b => !b.getAnimations().length')
    check_lock('west', pending=True)
    check_buttons(1, True)
    check_load(0, 0)
    page.click('#undo')
    check_lock('east')
    page.click('#sign')
    expect(page.locator('.cistern').last.locator('.n-count')).to_have_text('0')
    check_buttons(1, False)
    # On day 4, gate edits move the extra carrier without cancelling the reversal.
    page.click('.reverse')
    check_buttons(1, False)
    for gate, counts in [(0, ['2', '3', '2']), (1, ['2', '2', '3']), (2, ['3', '2', '2'])]:
        choose(page, 's'+str(gate))
        check_buttons(gate, False)
        expect(page.locator('.gates strong')).to_have_text(counts)
        check_lock('west', pending=True)
        check_load(0, 0)
    # Signing commits both choices. Undo reopens both, then removes only the reversal.
    page.click('#sign')
    check_lock('west')
    check_load(9, 2)
    check_buttons(2, True, unlock_day=7)
    page.click('#undo')
    check_lock('west', pending=True)
    check_buttons(2, False)
    page.click('#undo')
    check_lock('east')
    check_buttons(2, False)
    page.click('#holdOrder')
    # Preserve a tank draft across signing and undoing another reversal.
    choose(page, 'E')
    page.click('.reverse')
    check_lock('west', pending=True)
    page.click('#sign')
    check_lock('west')
    page.click('#undo')
    check_lock('west', pending=True)
    page.click('#undo')
    expect(page.locator('#tanks [data-order="E"]')).to_have_attribute('aria-pressed', 'true')
    page.click('#holdOrder')
    page.click('#undo')
    check_buttons(1, True)
    # Undo the signature, then the reversal, then the previous day's gate order.
    page.click('#undo')
    expect(page.locator('#day')).to_contain_text('Day 2 /')
    check_lock('east', pending=True)
    check_load(0, 0)
    page.click('#undo')
    expect(page.locator('#day')).to_contain_text('Day 2 /')
    check_lock('west')
    check_load(6, 2)
    check_buttons(1, True)
    page.click('#undo')
    expect(page.locator('#undo')).to_be_disabled()
    check_lock('west')
    check_buttons(0, False)
    page.emulate_media(reduced_motion='no-preference')


def check(browser, url):
    errors = []
    games = {}
    feed_colors = None
    for name in ('falls', 'confluence', 'streams'):
        page = browser.new_page(viewport={'width': 390, 'height': 844})
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto(url + '?map=' + name)
        page.select_option('.tip-settings select', 'off')
        page.click('#intro .primary')
        expect(page.locator('.actions #sign .wheel')).to_be_visible()
        page.evaluate('document.fonts.ready')
        # Center of each vessel and top of its glass in painting coordinates.
        columns = {
            'falls': [[119, 768]] * 3,
            'confluence': [[119, 768], [120, 360, 768], [120, 768]],
            'streams': [[87, 383, 679]] * 3
        }[name]
        # The glass starts 45% down each building. Streams has two row sizes.
        rows = None if name == 'streams' else [419.5, 787.5, 1155.5]
        wheel = 'wheel-three' if name == 'streams' else 'wheel'
        expect(page.locator('#valley')).to_have_css('background-image', f'url("{url}{name}.webp")')
        expect(page.locator('.mount span')).to_have_css('background-image', f'url("{url}pieces/{wheel}.webp")')
        expect(page.locator('.lamps i')).to_have_count(4 * len(columns[-1]))
        expect(page.locator('.stage .goods')).to_have_count(4 if name == 'confluence' else 3 * len(columns[0]))
        expect(page.locator('#filed, #orderText')).to_have_count(0)
        expect(page.locator('.desk > #demand-calendar:first-child')).to_be_visible()
        for width, height in ((320, 667), (370, 666), (375, 812), (1280, 900), (390, 844)):
            page.set_viewport_size({'width': width, 'height': height})
            assert page.evaluate('document.body.scrollWidth <= innerWidth')
            if name == 'confluence':
                # Only the outer paddles should show between the mill wall and the Market.
                assert page.locator('.waterwheel').evaluate("""wheel => {
                    const wall = wheel.parentElement.getBoundingClientRect().right;
                    const rotor = wheel.getBoundingClientRect();
                    const exposed = (rotor.right - wall) / rotor.width;
                    return Number(getComputedStyle(wheel).zIndex) < 0 && exposed > .06 && exposed < .2 &&
                        rotor.right < document.querySelector('.weaving .goods').getBoundingClientRect().left;
                }"""), (name, width, height)
            assert page.evaluate(r"""([columns, rows]) => {
                const rect = s => document.querySelector(s).getBoundingClientRect();
                const art = rect('#valley'), wheel = rect('.wheel');
                const schedule = rect('#demand-calendar'), board = rect('#draft');
                const figures = rect('#requirements');
                const stripe = getComputedStyle(document.querySelector('#demand-calendar'));
                const x = n => art.left + n * art.width / 887;
                const y = n => art.top + n * art.height / 1774;
                if (!rows) {
                    const buildings = ['.mill','.loom','.cistern'].map(rect);
                    const dates = ['.upper','.weaving','.delivery'].map(s => rect(s+' .tag'));
                    const even = list => Math.abs(list[0].top + list[2].top - 2*list[1].top) < 1;
                    if (!even(buildings) || !even(dates) || rect('.cistern>b').bottom >= wheel.top) return false;
                    for (const i of [1,2]) {
                        const gapAbove = dates[i].top - buildings[i-1].bottom;
                        const gapBelow = buildings[i].top - dates[i].bottom;
                        if (gapAbove < 0 || Math.abs(gapAbove-gapBelow) > 1) return false;
                    }
                    rows = art.height < 710 ? [388.4,788.4,1188.4] : [375.8,779.8,1183.8];
                }
                const openings = [...document.querySelectorAll('.stage .pool,.stage .well')];
                return wheel.width >= 44 && wheel.height >= 44 &&
                    Math.abs(wheel.left + wheel.width / 2 - x(443.5)) < 1 &&
                    Math.abs(wheel.top + wheel.height / 2 - y(1506)) < 1 &&
                    ['#undo','#sign','#signText','#holdOrder'].map(rect).every(b =>
                        b.left >= 0 && b.right <= innerWidth && b.top >= 0 &&
                        b.bottom <= Math.min(board.bottom, innerHeight)) &&
                    (innerWidth >= 880 ? schedule.left >= board.right && schedule.top === rect('.desk').top
                                       : Math.abs(schedule.top - board.bottom) < 1) &&
                    stripe.backgroundImage.includes('repeating-linear-gradient') &&
                    stripe.backgroundSize === '100% 4px' && figures.top === schedule.top + 4 &&
                    [...document.querySelectorAll('.needs .days')].every(days =>
                        Math.abs(days.firstElementChild.getBoundingClientRect().top - figures.top) < 1 &&
                        days.parentElement.querySelector('b').getBoundingClientRect().bottom === figures.bottom) &&
                    rect('#demand-calendar a').top === figures.bottom &&
                    rect('#demand-calendar summary').top === figures.bottom &&
                    schedule.bottom <= rect('#tanks').top && rect('#tanks').bottom <= rect('.flow-toggle').top &&
                    rect('.flow-toggle').bottom <= rect('#release summary').top &&
                    !document.querySelector('.bridge, .load') &&
                    (!document.querySelector('.buffer') || (rect('.reverse').right < rect('.weaving .tag').left &&
                        rect('.reverse').top > rect('.mill').bottom && rect('.reverse').bottom < rect('.loom').top)) &&
                    rect('.bins,.gates').bottom <= rect('.upper .tag').top &&
                    [...document.querySelectorAll('.n-used:not([data-none])')].every(node => {
                        const cost = node.getBoundingClientRect();
                        const head = node.parentElement.querySelector('.n-head').getBoundingClientRect();
                        const rim = node.parentElement.getBoundingClientRect().bottom;
                        return head.bottom <= cost.top &&
                            Math.abs(cost.left + cost.width / 2 - head.left - head.width / 2) < 1 &&
                            Math.abs(cost.top + cost.height / 2 - rim) < 1;
                    }) &&
                    [...document.querySelectorAll('.goods')].every(node => {
                        const stock = node.querySelector('.parcel').getBoundingClientRect();
                        const glass = node.parentElement.querySelector('.well,.pool').getBoundingClientRect();
                        return (glass.right < stock.left || stock.right < glass.left) &&
                            node.hasAttribute('aria-label') && /^\d+$/.test(node.innerText.trim());
                    }) &&
                    openings.length === columns.flat().length &&
                    openings.every((opening, i) => {
                        const b = opening.getBoundingClientRect();
                        const row = columns.findIndex((_, r) => i < columns.slice(0, r + 1).flat().length);
                        return Math.abs(b.left + b.width / 2 - x(columns.flat()[i])) < 1 &&
                            Math.abs(b.top - y(rows[row])) < 1;
                    });
            }""", [columns, rows]), (name, width, height)
        page.click('#clock a')
        expect(page.locator('#requirements')).to_be_in_viewport()
        expect(page.locator('#requirements .needs')).to_have_count(len(columns[-1]))
        page.click('#demand-calendar a')
        expect(page.locator('#cover')).to_be_in_viewport()
        if name == 'falls':
            feed_colors = page.evaluate("""() => [
                '.bin:first-child button[aria-pressed=true]',
                '.bin:last-child button[aria-pressed=true]',
                '.bin button[aria-pressed=false]'
            ].map(selector => getComputedStyle(document.querySelector(selector)).backgroundImage)""")
            assert len(set(feed_colors)) == 3
        if name == 'confluence':
            check_mill(page)
        if name == 'streams':
            check_gate(page, feed_colors)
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
            if turn == 0:
                watch_motion(page)
            page.click('#signText' if turn % 2 else '.wheel')
            expect(page.locator('#skip')).to_be_visible()
            assert page.locator('.mount span').evaluate('n => n.getAnimations().length === 1')
        for page in games:
            expect(page.locator('#skip')).to_be_hidden(timeout=8000)
            expect(page.locator('.flying, main[inert], .playing')).to_have_count(0)
            if turn == 0:
                assert not page.evaluate('motionErrors'), page.evaluate('motionErrors')
        assert not errors, errors
        print(f'Completed release {turn+1} on all maps', flush=True)
    for page in games:
        expect(page.locator('#finish')).to_have_text('Standard won.')
        expect(page.locator('#demand-calendar')).to_be_hidden()
        page.click('#reopen')
        expect(page.locator('#day')).to_contain_text('Day 24 /')
        expect(page.locator('#demand-calendar')).to_be_visible()
        # Two-digit dates must fit the narrowest desktop journal.
        page.set_viewport_size({'width': 880, 'height': 1120})
        assert page.locator('#requirements .days > div').evaluate_all(
            'rows => rows.length > 0 && rows.every(row => row.scrollWidth <= row.clientWidth + 1)')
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
