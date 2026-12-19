import test from 'node:test';
import assert from 'node:assert/strict';
import {scenario,initial,period,orders,step,verdict,horizon} from './game.mjs';
import {allocation,maps} from './maps.mjs';
import {production,forecast} from './forecast.mjs';
import {verifiedPlan} from './verify.mjs';
import {replay} from './search.mjs';

const works=scenario(0,'confluence'),ring=scenario(0,'streams');

test('a pair needs both bales and the yard keeps up to three of each',()=>{
  const s=initial(works);
  s.upper[0].bales=2;
  s.upper[1].bales=0;
  const a=period(s,'-',1,works);
  assert.equal(a.works.bolts,0);
  assert.deepEqual(a.yard,[2,0]);
  assert.deepEqual(s.yard,[0,0]);
  a.upper[0].bales=1;
  a.upper[1].bales=2;
  const b=period(a,'-',2,works);
  assert.equal(b.middle[1].cloth,2);
  assert.deepEqual(b.yard,[1,0]);
  b.yard=[3,0];
  b.upper[0].bales=2;
  b.upper[1].bales=0;
  const c=period(b,'-',3,works);
  assert.deepEqual(c.yard,[3,0]);
  assert.deepEqual(c.works.lost,[2,0]);
});

test('a stalled mill pairs nothing, the bales wait and bypasses return downstream',()=>{
  const z={...works,supply:[5,5,6,6]};
  const a=period(initial(z),'-',1,z);
  const b=period(a,'-',2,z);
  assert.deepEqual(b.works,{bolts:0,race:2,running:false,lost:[0,0]});
  assert.deepEqual(b.yard,[2,1]);
  assert.equal(b.middle[1].cloth,0);
  assert.deepEqual(b.middle.map(p=>p.head),[2,5]);
  const c=period(b,'-',3,z);
  assert.deepEqual(c.yard,[3,2]);
  assert.deepEqual(c.works.lost,[1,0]);
  const d=period(c,'-',4,z);
  assert.equal(d.middle[1].cloth,2);
  assert.deepEqual(d.yard,[3,2]);
});

test('the gate conserves supply and the lock delays only the West route',()=>{
  for(const n of [5,6,7])for(const split of maps.streams.split){
    const a=allocation(maps.streams,n,split);
    assert.equal(a.reduce((x,y)=>x+y),n);
    assert(a.every(x=>x>=1&&x<=3));
  }
  const z={...ring,supply:[5,6,6,6]};
  const days=production(initial(z),'s2',1,z);
  assert.deepEqual(days[0].state.upper.map(p=>p.sacks),[2,2,1]);
  assert.equal(days[1].state.lock.sacks,1);
  assert.deepEqual(days[2].towns.map(t=>[t.head,t.goods]),[[4,1],[2,2],[1,1]]);
  assert.deepEqual(days[3].towns.map(t=>[t.head,t.goods]),[[4,1],[2,2],[2,2]]);
});

for(const [board,script,served,cash] of [
  [works,'- - - - - - - - - - - - - - s2 s3 - - s2 s3 - - s2 -',[22,24],19],
  [ring,'- - - E F G - s2 s0 - - - - - s1 - - - s2 s0 - - s1 s2',[24,26,22],42]
]){
  test(board.map+' seed zero settles every outstanding delivery exactly once',()=>{
    let state=initial(board);
    for(const [i,order] of script.split(' ').entries()){
      assert(orders(state).includes(order));
      const before=structuredClone(state);
      const days=production(state,order,i+1,board);
      const after=step(state,order,i+1,board);
      assert.deepEqual(state,before);
      assert.deepEqual(i+1<horizon?days[0].state:days.at(-1).state,after);
      if(i+1===horizon){
        assert.equal(days.at(-1).day,horizon+maps[board.map].tail);
        if(board===ring)assert.equal(days.at(-1).towns.length,1);
      }
      state=after;
    }
    assert.deepEqual(state.served,served);
    assert.equal(state.cash,cash);
    assert(verdict(state).win);
    assert(!verdict(state,'distinction').win);
    assert.deepEqual(state.middle,[]);
    assert.deepEqual(state.upper,[]);
    assert(replay(verifiedPlan(board),board).win);
  });
}

test('West sees the gate change on the fourth forecast day',()=>{
  const z={...ring,supply:[5,6,6,6]};
  const short=forecast(initial(z),'-',1,z);
  const full=forecast(initial(z),'s1',1,z);
  assert.equal(short.length,4);
  const west=days=>days.map(d=>d.towns[0].head);
  assert.deepEqual(west(short),[2,4,4,1]);
  assert.deepEqual(west(full),[2,4,4,2]);
});

test('optional Three Streams rules: a committed gate and a reversible lock',()=>{
  const saved={...maps.streams};
  Object.assign(maps.streams,{commit:3,reversible:true,lockCommit:3});
  try{
    let s=initial(ring);
    s=period(s,'s1',1,ring);
    // The gate holds for three releases, counting the one that changed it.
    assert(!orders(s).some(m=>m[0]==='s'));
    s=period(s,'-',2,ring);
    assert(!orders(s).some(m=>m[0]==='s'));
    s=period(s,'-',3,ring);
    assert(orders(s).includes('s0'));
    // Reversing the lock: the packet already in it still reaches West, so West
    // grinds two days' water while East's water now waits in the lock.
    const before=s;
    s=period(s,'r',4,ring);
    assert.equal(s.ccw,true);
    assert.equal(s.lock.to,2);
    assert.deepEqual(s.middle[2],{flour:0,head:0,cloth:0});
    const p=before.upper,l=before.lock;
    const carriers=p[0].carriers+l.carriers,sacks=p[1].sacks+l.sacks,flour=Math.min(carriers,sacks);
    assert.deepEqual(s.middle[0],{flour,head:p[0].head+l.head-flour,cloth:flour});
    assert(!orders(s).includes('r'));
  }finally{
    for(const k of ['commit','reversible','lockCommit'])delete maps.streams[k];
    Object.assign(maps.streams,saved);
  }
});
