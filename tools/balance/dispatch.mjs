// Build a single-release trial from verified campaigns. The other releases
// are binding, so all legal choices can be compared against the same future.
import {readFileSync, writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import * as game from './game.mjs';
import {replay} from './search.mjs';
import {prune} from './prune.mjs';

const openings = new URL('../../docs/balance/DAEDALUS-openings.json', import.meta.url);
export const page = new URL('../../dispatch.html', import.meta.url);
export const dataTag = /<script id="dispatches" type="application\/json">([\s\S]*?)<\/script>/;

function tryOrder(board, plan, state, index, order) {
  let current = state;
  let arrival;
  const days = [];
  for (let day = index + 1; day <= game.horizon + 2; day++) {
    const signed = day === index + 1 ? order : plan[day - 1] ?? '-';
    const move = game.normalize(current, signed);
    if (day <= game.horizon && !game.orders(current).includes(move)) return null;
    const towns = [];
    current = game.period(current, move, day, board, town => towns.push(town));
    if (day === index + 3) arrival = towns;
    days.push({day, served: towns.map(t => t.served), exports: towns[0].exports + towns[1].exports,
      goodsNeeded: towns.map(t => t.goodsNeeded), headNeeded: towns.map(t => t.headNeeded)});
    if (current.lost) break;
  }
  return {order, arrival, days, lost: current.lost, ...game.verdict(current)};
}

function candidates(seed, proof) {
  const board = game.scenario(seed);
  const choices = [];
  for (const {plan: line} of proof) {
    const plan = line.split(' ');
    if (!replay(plan, board).win) throw Error('Invalid source route on seed ' + seed);
    let state = game.initial(board);
    for (const [index, signed] of plan.entries()) {
      const day = index + 1;
      const options = game.orders(state);
      if (day >= 17 && day <= 23 && signed !== '-' && options.length === 8) {
        const outcomes = options.map(order => tryOrder(board, plan, state, index, order));
        // Avoid choices that invalidate a later signed purchase or end play
        // before the new release reaches town.
        if (outcomes.every(r => r?.arrival) && !outcomes[0].win) {
          choices.push({seed, day, state, outcomes, plan});
        }
      }
      state = game.step(state, signed, day, board);
    }
  }
  return choices;
}

function card(puzzle) {
  const {seed, day, state, outcomes, plan} = puzzle;
  const board = game.scenario(seed);
  const {feed, split, raw, stored, served, miss, cash} = state;
  return {seed, day, sourceOpening: plan[0], feed, split, raw, stored, served, miss, cash,
    supply: board.supply.slice(day - 1), signed: plan.slice(day),
    baseline: outcomes[0].days,
    outcomes: outcomes.map(({days, gross, ...result}) => {
      const change = days.find((row, i) => {
        const holding = outcomes[0].days[i];
        return !holding || row.exports !== holding.exports || row.served.some((v, k) => v !== holding.served[k]);
      });
      return {...result, endDay: days.at(-1).day, change: change ?? null};
    })};
}

export function campaignGuide() {
  const path = new URL('../../docs/balance/DAEDALUS.json', import.meta.url);
  const {reports, params, version} = JSON.parse(readFileSync(path));
  if (version !== game.rulesVersion || params.width !== 48) throw Error('Expected width-48 Standard search');
  return JSON.parse(readFileSync(openings)).rows.map(({seed, proof}) => {
    const board = game.scenario(seed);
    const counts = proof.map(({plan}) => {
      const reduced = prune(plan.split(' '), board);
      if (!replay(reduced, board).win) throw Error('Reduced route lost on seed ' + seed);
      return reduced.filter(order => order !== '-').length;
    });
    const report = reports.find(r => r.seed === seed);
    return {seed, found: report.found, starts: proof.length, min: Math.min(...counts), max: Math.max(...counts)};
  });
}

export function generate() {
  const sources = JSON.parse(readFileSync(openings)).rows;
  const positions = sources.map(row => candidates(row.seed, row.proof));
  return [3, 1].map(wins => {
    const usage = new Map();
    const cards = positions.map((choices, seedIndex) => {
      const eligible = choices.filter(c => c.outcomes.filter(r => r.win).length === wins);
      if (!eligible.length) throw Error('Missing trial on seed ' + sources[seedIndex].seed);
      // Favor solutions that have appeared less often in this set.
      const repeat = c => c.outcomes.reduce((sum, r) => sum + (r.win ? usage.get(r.order) ?? 0 : 0), 0);
      eligible.sort((a, b) => repeat(a) - repeat(b));
      const selected = eligible[0];
      for (const r of selected.outcomes.filter(r => r.win)) usage.set(r.order, (usage.get(r.order) ?? 0) + 1);
      return card(selected);
    });
    return {wins, cards};
  });
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const sets = generate();
  const boards = campaignGuide();
  const html = readFileSync(page, 'utf8');
  if (!dataTag.test(html)) throw Error('Missing dispatch data');
  writeFileSync(page, html.replace(dataTag, '<script id="dispatches" type="application/json">' + JSON.stringify({sets, boards}) + '</script>'));
  for (const {wins, cards} of sets) console.log(cards.length + ' boards with ' + wins + ' winning releases out of eight');
  console.table(boards);
}
