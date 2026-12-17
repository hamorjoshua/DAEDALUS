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

test('paired prototypes embed the same six opening cases as the game',async()=>{
  const {cases,dataTag,file}=await import('./playtest.mjs');
  const {readFileSync}=await import('node:fs');
  const embedded=JSON.parse(readFileSync(file,'utf8').match(dataTag)[1]);
  assert.deepEqual(embedded,cases());
  assert.deepEqual(Object.keys(embedded).sort(),['02','11','12','20','21','22']);
  for (const trial of Object.values(embedded)) {
    assert.deepEqual(trial.earlier,[[1,1],[2,2]]);
    for (const [i,side] of trial.sides.entries()) {
      assert.equal(side.grades.length,3);
      assert.equal(side.head,g.availableHead(side.grades));
      assert.equal(side.goods,trial.sides[1-i].sent);
      assert.equal(side.served,side.goods>=1 && side.head>=3);
    }
  }
  assert.deepEqual(embedded['22'].sides.map(s=>s.grades),[[0,0,2],[0,0,2]]);
  assert.deepEqual(embedded['21'].sides.map(s=>s.grades),[[0,1,2],[0,1,2]]);
  assert.deepEqual(embedded['21'].sides.map(s=>s.exports),[0,1]);
});

test('identical supply can require four different demand forecasts',()=>{
  const boards=Array.from({length:4},(_,i)=>g.scenario(5005*5*i));
  assert.deepEqual(boards.map(x=>x.phase),[0,1,2,3]);
  for(const b of boards)assert.deepEqual(b.supply,z.supply);
  assert.deepEqual(boards.map(b=>replay(g.previousPlan,b).win),[true,false,false,false]);
});

test('a supply has 16 demand pairs crossed with 16 peak schedules',()=>{
  const configs=Array.from({length:256},(_,i)=>g.scenario(5005*i));
  assert.equal(new Set(configs.map(z=>JSON.stringify(z))).size,256);
  assert.equal(new Set(configs.map(z=>z.phase+' '+z.phaseF)).size,16);
  assert.equal(new Set(configs.map(z=>z.supply.join(''))).size,16);
  assert(configs.every(z=>z.supply.reduce((x,y)=>x+y,0)===146));
});

test('head, service and funding survive both middle draw orders',()=>{
  for(let seed=0;seed<60;seed++){
    const board=g.scenario(seed);
    for(const plan of [g.references[0],g.previousPlan,Array(24).fill('-')]){
      assert.deepEqual(replay(plan,board),replay(plan,{...board,fresh:true}));
    }
  }
  for(let n=1;n<=5;n++)for(let made=0;made<=Math.min(2,n);made++)for(let input=0;input<=2;input++){
    const s=g.initial();
    s.upper[0]=[Array(n).fill(2).fill(1,0,made),made];
    s.upper[1][1]=input;
    for(const fresh of [false,true]){
      const [grades,count]=g.period(s,'-',2,{...z,fresh}).middle[0];
      assert.equal(count,Math.min(n,input));
      assert.equal(g.availableHead(grades),2*n-made-count);
    }
  }
});
test('no full-input split supplies enough head on any generated schedule',()=>{
  const ceiling=[5,6,7].reduce((sum,n,i)=>sum+[6,10,8][i]*Math.max(...[2,3,4].map(a=>{
    const s=g.initial();
    s.split=a;
    const one=g.period(s,'-',1,{...z,supply:[n]});
    const two=g.period(one,'-',2,z);
    return two.middle.reduce((v,[packet])=>v+g.availableHead(packet),0);
  })),0);
  assert.equal(ceiling,118);
  assert(ceiling<2*(g.targets.standard[0]-2)*z.base);
});
