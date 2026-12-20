import test from 'node:test';
import assert from 'node:assert/strict';
import {scenario,initial,period,orders,normalize,step,verdict,horizon} from './game.mjs';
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

test('the low gate loses one on five and the next clockwise gains one on seven',()=>{
  for(const n of [5,6,7])for(const split of maps.streams.split){
    const a=allocation(maps.streams,n,split);
    assert.equal(a[split],n===5?1:2);
    assert.equal(a[(split+1)%3],n===7?3:2);
    assert.equal(a[(split+2)%3],2);
  }
});

test('the signed change counts as the first of three releases, independent of the lock',()=>{
  const s=initial(ring);
  assert.equal(period(s,'-',1,ring).gateWait,0);
  const changed=production(s,'s1',1,ring)[0].state;
  assert(orders(s).includes('s2'));
  assert.equal(changed.gateWait,2);
  assert(!orders(changed).some(m=>m.startsWith('s')));
  assert.throws(()=>production(changed,'s2',2,ring),/Invalid release/);
  const reversed=production(changed,'r',2,ring)[0].state;
  assert.equal(reversed.gateWait,1);
  assert(!orders(reversed).some(m=>m.startsWith('s')));
  const free=period(reversed,'-',3,ring);
  assert.equal(free.split,1);
  assert.equal(free.gateWait,0);
  assert(orders(free).includes('s2'));
});

test('a reversal alone leaves the gates free, even when the current gate is selected',()=>{
  const s=initial(ring);
  assert.equal(normalize(s,'s0r'),'r');
  const reversed=production(s,'r',1,ring)[0].state;
  assert.equal(reversed.gateWait,0);
  for(const move of ['s1','s2','s1r','s2r'])assert(orders(reversed).includes(move));
});

test('a gate change and reversal share one release and refill the new lock from that split',()=>{
  const z={...ring,supply:[7,5,6,6]};
  const [turn,refill,miss,recovery]=production(initial(z),'s1r',1,z);
  assert.equal(turn.state.split,1);
  assert.deepEqual(turn.state.upper.map(p=>p.carriers),[2,2,3]);
  assert.deepEqual(turn.state.lock,{carriers:0,head:0,sacks:0,to:2});
  assert.deepEqual(refill.state.lock,{carriers:3,head:9,sacks:2,to:2});
  assert.deepEqual([miss.towns[2].head,miss.towns[2].goods],[0,0]);
  assert.deepEqual([recovery.towns[2].head,recovery.towns[2].goods],[5,2]);
  assert.deepEqual([turn,refill,miss].map(d=>d.state.gateWait),[2,1,0]);
  for(const {state} of [turn,refill]){
    assert(orders(state).includes('r'));
    assert(!orders(state).some(m=>m.startsWith('s')));
  }
  assert.throws(()=>production(turn.state,'s2r',2,z),/Invalid release/);
  assert(orders(miss.state).includes('s2r'));
});

test('the lock initially delays only the West route',()=>{
  const z={...ring,supply:[5,6,6,6]};
  const days=production(initial(z),'s2',1,z);
  assert.deepEqual(days[0].state.upper.map(p=>p.sacks),[2,2,1]);
  assert.equal(days[1].state.lock.sacks,1);
  assert.deepEqual(days[2].towns.map(t=>[t.head,t.goods]),[[4,1],[2,2],[1,1]]);
  assert.deepEqual(days[3].towns.map(t=>[t.head,t.goods]),[[4,1],[2,2],[2,2]]);
});

test('reversal empties only the lock and preserves the loads already at the mills',()=>{
  // A five-carrier release gives West less water than East and fewer sacks.
  const z={...ring,supply:[5,7,6,6,6]};
  const s=period(initial(z),'-',1,z),before=structuredClone(s);
  const hold=production(s,'-',2,z);
  const [reverse,refill,miss,recovery]=production(s,'r',2,z);
  assert.deepEqual(hold[0].state.lock,{carriers:1,head:3,sacks:2,to:0});
  assert.deepEqual(reverse.state.lock,{carriers:0,head:0,sacks:0,to:2});
  assert.deepEqual(reverse.state.middle,hold[0].state.middle);
  assert.deepEqual(reverse.towns,hold[0].towns);
  assert.deepEqual(refill.towns,hold[1].towns);
  assert.deepEqual(refill.state.middle[2],{head:0,flour:0,cloth:0});
  assert.deepEqual(refill.state.lock,{carriers:2,head:6,sacks:2,to:2});
  assert.deepEqual(miss.towns.map(t=>[t.head,t.goods]),[[2,2],[5,2],[0,0]]);
  assert.deepEqual(miss.state.miss,[0,0,1]);
  assert.deepEqual([recovery.towns[2].head,recovery.towns[2].goods],[2,2]);
  assert.deepEqual(step(s,'r',2,z),reverse.state);
  assert.deepEqual(s,before);
});

test('back-to-back reversals preserve each missed load on its own bank and day',()=>{
  const east=period(initial(ring),'r',1,ring);
  const [west,eastMiss,westMiss,recovery]=production(east,'r',2,ring);
  assert.deepEqual(west.state.lock,{carriers:0,head:0,sacks:0,to:0});
  assert.deepEqual(west.state.middle,period(east,'-',2,ring).middle);
  assert.deepEqual(west.state.miss,[0,0,0]);
  assert.deepEqual(eastMiss.state.miss,[0,0,1]);
  assert.deepEqual(westMiss.state.miss,[1,0,0]);
  assert.deepEqual(recovery.state.miss,[0,0,0]);
});

const streamPlan='- - - E F G - - s1 - - - - - s2 - - - s0 - - s1 - -';
test('a full replay can combine gate changes with reversals in both directions',()=>{
  const plan=streamPlan.split(' ');
  plan[8]='s1r';
  plan[14]='s2r';
  const result=replay(plan,ring);
  assert(result.win);
  assert.deepEqual(result.served,[23,24,22]);
});

test('the final delivery follows the lock to East without recording misses elsewhere',()=>{
  let state=initial(ring);
  const plan=streamPlan.split(' ');
  for(let d=1;d<horizon;d++)state=period(state,plan[d-1],d,ring);
  const days=production(state,'r',horizon,ring);
  assert.deepEqual(days[1].towns,production(state,'-',horizon,ring)[1].towns);
  assert.equal(days[2].towns[2].goods,0);
  assert.equal(days[2].towns[2].served,false);
  const last=days.at(-1);
  assert.equal(last.day,27);
  assert.deepEqual(Object.keys(last.towns),['2']);
  assert.equal(last.towns[2].goods,2);
  assert.equal(last.state.lock,undefined);
  assert.deepEqual(last.state.miss.slice(0,2),days.at(-2).state.miss.slice(0,2));
  assert.deepEqual(last.state,step(state,'r',horizon,ring));
});

for(const [board,script,served,cash] of [
  [works,'- - - - - - - - - - - - - - s2 s3 - - s2 s3 - - s2 -',[22,24],19],
  [ring,streamPlan,[22,24,24],42]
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
