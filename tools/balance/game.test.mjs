import test from 'node:test';
import assert from 'node:assert/strict';
import * as g from './game.mjs';
import {replay,search} from './search.mjs';
const z=g.scenario(0);
function play(plan,scenario=z) {
  let s=g.initial(scenario);
  for(const [i,m] of plan.entries()) {
    assert(g.orders(s,i+1,scenario).includes(m));
    s=g.step(s,m,i+1,scenario);
    if(s.lost) break;
  }
  return s;
}

test('all reference solutions replay as wins',()=>{
  for (const plan of g.references) assert(replay(plan,z).win);
});
test('distinct layouts and deterministic step without input mutation',()=>{
  const layouts=new Set();
  for(let i=0;i<5005;i++) layouts.add(JSON.stringify(g.scenario(i)));
  assert.equal(layouts.size,5005);
  for(let i=0;i<8;i++) {
    const board=g.scenario(i),s=g.initial(board);
    const before=JSON.stringify([board,s]),m=g.orders(s,1,board).at(-1);
    const first=g.step(s,m,1,board);
    assert.deepEqual(g.step(s,m,1,board),first);
    assert.equal(JSON.stringify([board,s]),before);
  }
});
test('search discovers a winning route on a generated board and reproduces it',()=>{
  const board=g.scenario(2);
  const r=search(board,48);
  assert(r.found>0);
  for (const ex of r.examples) assert.deepEqual(replay(ex.plan,board),ex.score);
});

test('the first two deliveries are fixed, then both towns diverge',()=>{
  for(let t=1;t<=3;t++) {
    const a=play(Array(t).fill('-')),b=play(['f21',...Array(t-1).fill('-')]);
    assert.deepEqual(a.served,t<3?b.served:[2,2]);
    assert.deepEqual(b.served,[t,t]);
  }
  assert.equal(replay(Array(24).fill('-'),z).failed,6);
});
test('growth, storage and automatic terminal settlement',()=>{
  const p=g.references[0],s=play(p),r=play(p.map(m=>['E','F'].includes(m)?'-':m));
  assert.deepEqual([s.served,s.cash,s.gross],[[24,25],11,15]);
  assert.deepEqual([r.served,r.cash],[[21,17],17]);
  assert.deepEqual([s.upper,s.middle],[[],[]]);
});
test('supply timing preserves volume and peak dates',()=>{
  for(let seed=1;seed<80;seed++) {
    const a=g.scenario(seed).supply;
    assert.equal(a.filter(x=>x===5).length,6);
    assert.deepEqual(a.map(x=>x===7),z.supply.map(x=>x===7));
  }
});
