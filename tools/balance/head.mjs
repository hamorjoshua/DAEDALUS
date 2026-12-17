// Keep the releases, clocks and objectives fixed while changing the settlement unit.
// No search miss is taken as an impossibility proof.
import * as g from './game.mjs';
import {search,replay} from './search.mjs';
const rows=[];
for(const [unit,base] of [['count',2],['head',2],['head',3]]){
  for(const fresh of [false,true]){
    const boards=[];
    for(let seed=0;seed<5;seed++){
      const z=g.trial(seed,unit,base,fresh);
      const full=search(z,48,{allow:(s,m)=>!m.startsWith('f')});
      const open=search(z,48);
      let reversed=0;
      for(const ex of open.examples){
        if(replay(ex.plan,{...z,fresh:!fresh}).win)reversed++;
      }
      const proof=r=>r.examples[0]?.plan.join(' ')??null;
      boards.push({seed,full:full.found,open:open.found,fullExample:proof(full),example:proof(open),
        retained:open.examples.length,alsoWinReversed:reversed});
    }
    rows.push({unit,base,fresh,boards});
  }
}
// Which decisions survive a narrower strategy? A fixed feed allows changes
// to the split and storage. One-sided throttling permits full feed in between.
const restrictions={
  leftFull:new Set(['f22','f21','f20']),
  rightFull:new Set(['f22','f12','f02']),
  eitherFull:new Set(['f22','f21','f20','f12','f02'])
};
const restricted={};
for(const [label,feeds] of Object.entries(restrictions)){
  restricted[label]=[];
  for(let seed=0;seed<16;seed++){
    const z=g.scenario(seed);
    const r=search(z,24,{allow:(s,m)=>!m.startsWith('f')||feeds.has(m)});
    restricted[label].push({seed,found:r.found,example:r.examples[0]?.plan.join(' ')??null});
  }
}
// All legal upper-packet sizes fit this finite enumeration. If full feed
// reduces to a 4/1 split, both middle works finish exactly one unit.
const bounds=[5,6,7].map((n,i)=>{
  const bySplit=[2,3,4].map(split=>{
    const branch=[split,n-split],spun=branch.map(x=>Math.min(2,x));
    return branch.reduce((sum,x,k)=>sum+2*x-spun[k]-Math.min(x,spun[1-k]),0);
  });
  return {n,days:[6,10,8][i],bySplit,best:Math.max(...bySplit)};
});
const fullSupplyCeiling=bounds.reduce((s,x)=>s+x.days*x.best,0);
const demandFloor=2*(g.targets.standard[0]-2)*3;
console.log(JSON.stringify({game:g.game,rules:g.rulesVersion,width:48,rows,bounds,
  fullSupplyCeiling,demandFloor,restrictedWidth:24,restricted},null,2));
