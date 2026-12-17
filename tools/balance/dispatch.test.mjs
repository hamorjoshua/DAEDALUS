import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {generate, campaignGuide, page, dataTag} from './dispatch.mjs';
import * as game from './game.mjs';
import {replay} from './search.mjs';

test('each dispatch set matches its advertised choice count on every seed', () => {
  const data = JSON.parse(readFileSync(page, 'utf8').match(dataTag)[1]);
  assert.deepEqual(data.boards, campaignGuide());
  assert.deepEqual(data.sets, generate());
  assert.deepEqual(data.sets.map(t => t.wins), [3, 1]);
  const sources = JSON.parse(readFileSync(new URL('../../docs/balance/DAEDALUS-openings.json', import.meta.url))).rows;
  for (const {wins, cards} of data.sets) {
    assert.deepEqual(cards.map(c => c.seed), [0, 1, 2, 3, 4]);
    for (const c of cards) {
      const board = game.scenario(c.seed);
      const source = sources.find(row => row.seed === c.seed).proof.find(p => p.opening === c.sourceOpening);
      const plan = source.plan.split(' ');
      assert.deepEqual(c.signed, plan.slice(c.day));
      let state = game.initial(board);
      for (let day = 1; day < c.day; day++) state = game.step(state, plan[day-1], day, board);
      assert.deepEqual(c.outcomes.map(r => r.order), game.orders(state));
      assert.equal(c.outcomes.length, 8);
      assert.equal(c.outcomes[0].order, '-');
      assert.equal(c.outcomes[0].win, false);
      assert.equal(c.outcomes.filter(r => r.win).length, wins);
      for (const r of c.outcomes) {
        const branch = plan.slice();
        branch[c.day-1] = r.order;
        const score = replay(branch, board);
        assert.equal(r.win, score.win);
        let finish = state;
        for (let day = c.day; day <= game.horizon && !finish.lost; day++) {
          const m = game.normalize(finish, branch[day-1]);
          finish = game.step(finish, m, day, board);
        }
        assert.equal(r.lost, finish.lost);
        if (r.lost) assert.equal(score.failed, Math.min(r.endDay, game.horizon));
        else assert.equal(r.endDay, 26);
        assert.deepEqual(r.served, finish.served);
        assert.equal(r.cash, finish.cash);
        for (const a of r.arrival) assert.equal(a.served, a.head >= a.headNeeded && a.goods >= a.goodsNeeded);
      }
    }
  }
});
