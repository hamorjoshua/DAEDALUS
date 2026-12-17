import test from 'node:test';
import assert from 'node:assert/strict';
import * as g from './game.mjs';
import {replay,search} from './search.mjs';
import {references,previousPlan} from './checks.mjs';
import {forecast,production} from './forecast.mjs';
import {readFileSync} from 'node:fs';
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
  for (const plan of references) assert(replay(plan,z).win);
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
  const p=references[0],s=play(p),r=play(p.map(m=>['E','F'].includes(m)?'-':m));
  assert.deepEqual([s.served,s.cash,s.gross],[[24,23],11,15]);
  assert.deepEqual([r.served,r.cash],[[21,17],17]);
  assert.deepEqual([s.upper,s.middle],[[],[]]);
});
test('supply timing preserves volume, opening deliveries and peak windows',()=>{
  for(let seed=1;seed<80;seed++) {
    const a=g.scenario(seed).supply;
    assert.equal(a.filter(x=>x===5).length,6);
    assert.equal(a[0],6);
    assert.equal(a.filter(x=>x===7).length,8);
    for(const t of [4,8,10,12,14,16,18,22])assert.equal(a.slice(t-2,t).filter(x=>x===7).length,1);
  }
});

test('identical supply can require four different demand forecasts',()=>{
  const boards=Array.from({length:4},(_,i)=>g.scenario(5005*5*i));
  assert.deepEqual(boards.map(x=>x.phase),[0,1,2,3]);
  for(const b of boards)assert.deepEqual(b.supply,z.supply);
  assert.deepEqual(boards.map(b=>replay(previousPlan,b).win),[true,false,false,false]);
});

test('a supply has 16 demand pairs crossed with 16 peak schedules',()=>{
  const configs=Array.from({length:256},(_,i)=>g.scenario(5005*i));
  assert.equal(new Set(configs.map(z=>JSON.stringify(z))).size,256);
  assert.equal(new Set(configs.map(z=>z.phase+' '+z.phaseF)).size,16);
  assert.equal(new Set(configs.map(z=>z.supply.join(''))).size,16);
  assert(configs.every(z=>z.supply.reduce((x,y)=>x+y,0)===146));
});

test('one delivery has one aggregate head balance after both mills',()=>{
  for(let n=1;n<=5;n++)for(let made=0;made<=Math.min(2,n);made++)for(let input=0;input<=2;input++){
    const s=g.initial();
    s.upper[0]={carriers:n,head:2*n-made,bales:made};
    s.upper[1].bales=input;
    const {head,cloth}=g.period(s,'-',2,z).middle[0];
    assert.equal(cloth,Math.min(n,input));
    assert.equal(head,2*n-made-cloth);
  }
});
test('the forecast shows the two-day lag and keeps filed inputs',()=>{
  const s=g.initial(),line=forecast(s,'f21',1,z),hold=forecast(s,'-',1,z);
  assert.deepEqual(line.slice(0,2),hold.slice(0,2));
  assert(line[2].towns.every(t=>t.served&&t.head>=t.headNeeded));
  assert.deepEqual(play(['f21','-']).feed,'21');
  assert.deepEqual(forecast(play(references[0].slice(0,23)),references[0][23],24,z).map(x=>x.day),[24,25,26]);
});
test('no full-input split supplies enough head on any generated schedule',()=>{
  const ceiling=[5,6,7].reduce((sum,n,i)=>sum+[6,10,8][i]*Math.max(...[2,3,4].map(a=>{
    const s=g.initial();
    s.split=a;
    const one=g.period(s,'-',1,{...z,supply:[n]});
    const two=g.period(one,'-',2,z);
    return two.middle.reduce((v,packet)=>v+packet.head,0);
  })),0);
  assert.equal(ceiling,118);
  assert(ceiling<2*(g.targets.standard[0]-2)*3);
});

test('the twelve seed fixtures match the rules and targets',()=>{
  const data=JSON.parse(readFileSync(new URL('../../scenarios.json',import.meta.url)));
  assert.equal(data.rules,g.rulesVersion);
  assert.equal(data.game,g.game);
  assert.deepEqual(data.targets,g.targets);
  assert.equal(new Set(data.boards.map(row=>row.seed)).size,12);
  for(const row of data.boards)assert.deepEqual(row.scenario,g.scenario(row.seed));
});

test('production pegs follow the filed orders, stop at loss and never pass day 26',()=>{
  const s=g.initial();
  const plan=production(s,'f21',1,z);
  assert.deepEqual(plan.map(d=>d.day),[1,2,3,4]);
  assert.deepEqual(plan[0].state.upper.map(m=>m.bales),[2,1]);
  assert.deepEqual(plan[1].state.middle.map(m=>m.cloth),[1,2]);
  assert.deepEqual(plan[2].towns.map(t=>t.goods),[1,2]);
  const late=play(references[0].slice(0,23));
  assert.deepEqual(production(late,references[0][23],24,z).at(-1).state,g.step(late,references[0][23],24,z));
  s.miss[0]=3;
  s.middle[0].head=0;
  assert.equal(production(s,'-',1,z).length,1);
});
