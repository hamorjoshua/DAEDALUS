import test from 'node:test';
import assert from 'node:assert/strict';
import * as g from './game.mjs';
import {production} from './forecast.mjs';
import {report,outlook,pace} from './story.mjs';

test('turn reports match the engine day by day',()=>{
  for(const seed of [0,5,4242,1281279]){
    const z=g.scenario(seed);
    const history=[g.initial(z)];
    for(let day=1;day<=g.horizon&&!history.at(-1).lost;day++){
      const s=history.at(-1), legal=g.orders(s);
      const move=legal[(seed*3+day*5)%legal.length];
      const {title,lines}=report(history,move,day,z);
      const text=lines.map(l=>l.text).join(' ');
      assert.ok(title.startsWith('Day '+day));
      assert.doesNotMatch(text,/undefined|NaN/);
      const next=g.step(s,move,day,z);
      const served=next.served.map((n,i)=>n-s.served[i]);
      if(day<g.horizon)for(const [i,name] of ['West','East'].entries())
        assert.match(text,new RegExp(name+(served[i]?' served':' missed')));
      // The water arithmetic in a miss matches the head that arrived.
      for(const m of text.matchAll(/only (\d+) of \d+ head\. Its (\d+) carriers brought (\d+) head(?:; bales took (\d+))?(?: and cloth took (\d+)|; cloth took (\d+))?(?:; the tank added (\d+))?/g)){
        const [,got,carriers,brought,bales=0,c1,c2,tank=0]=m;
        assert.equal(+brought,2*+carriers);
        assert.equal(+got,+brought-+bales-+(c1??c2??0)+ +tank);
      }
      if(next.lost)assert.match(text,/campaign is over/);
      for(const l of lines)assert.ok(l.text.split(/\s+/).length<=30,l.text);
      const draft=production(s,move,day,z), hold=production(s,'-',day,z);
      assert.doesNotMatch(outlook(draft,hold,day,move),/undefined|NaN/);
      history.push(next);
    }
  }
});

test('pace counts deliveries through day 26',()=>{
  const s=g.initial();
  assert.equal(pace({...s,served:[2,2],miss:[1,0],cash:4},3),
    'West 2 / 22 (can miss 3 more, 1 of 4 misses in a row). East 2 / 22 (can miss 3 more). Funds 4 / 11.');
});
