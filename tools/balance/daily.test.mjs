import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as g from './game.mjs';
import {replay} from './search.mjs';
import {campaign,dealCampaign,forecast} from './daily.mjs';

const book=JSON.parse(readFileSync(new URL('../../docs/balance/DAEDALUS-daily.json',import.meta.url)));

test('only the input limit expires, and only on daily boards',()=>{
  const daily=campaign(0,true),normal=campaign(0,false);
  const input=g.initial(daily);
  const split=g.step(input,'s4',1,daily);
  const day=g.step(split,'f11',2,daily), standing=g.step(split,'f11',2,normal);
  assert.equal(day.feed,'22');
  assert.equal(day.split,4);
  assert.deepEqual({...day,feed:'11'},standing);
  assert.deepEqual(g.step(day,'-',3,daily),g.step(standing,'f22',3,normal));
  assert.throws(()=>dealCampaign(0,true,{...book,daily:'old'}),/Outdated/);
  assert.throws(()=>dealCampaign(48,true,book),/verified/);
  assert.throws(()=>forecast(input,'E',1,daily),/Invalid/);
});

test('all 48 pairs reproduce their single-order sensitivity and final deliveries',()=>{
  assert.deepEqual(book.rows.map(row=>row.seed),Array.from({length:48},(_,i)=>i));
  for(const row of book.rows)for(const mode of ['standing','daily']){
    const board=dealCampaign(row.seed,mode==='daily',book);
    const proof=row[mode];
    const line=proof.plan.split(' ');
    assert.equal(proof.active,line.filter(m=>m!=='-').length);
    let required=0,forced=0,state=g.initial(board);
    for(const [i,move] of line.entries()){
      const wins=g.orders(state).filter(m=>{
        const plan=line.slice();
        plan[i]=m;
        return replay(plan,board,undefined,state,i).win;
      });
      if(!wins.includes('-'))required++;
      if(wins.length===1)forced++;
      if(i===23){
        const preview=forecast(state,move,24,board);
        assert.deepEqual(preview.map(r=>r.day),[24,25,26]);
        const expected=state.served.map((value,k)=>value+preview.filter(day=>day.towns[k].served).length);
        assert.deepEqual(g.step(state,move,24,board).served,expected);
      }
      state=g.step(state,move,i+1,board);
    }
    assert(g.verdict(state).win);
    assert.deepEqual([required,forced],[proof.required,proof.forced]);
  }
});
