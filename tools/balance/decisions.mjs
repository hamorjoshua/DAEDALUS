import * as g from './game.mjs';
import {replay} from './search.mjs';
import {readFileSync} from 'node:fs';
const {rows}=JSON.parse(readFileSync(new URL('../../docs/balance/DAEDALUS-openings.json',import.meta.url)));
const summary={routes:0,orders:0,holds:0,changes:0,lossOnHold:0,illegalAfterHold:0,reducible:0,removed:0,after:0};
for(const {seed,proof} of rows){
  const z=g.scenario(seed);
  for(const row of proof) {
    const plan=row.plan.split(' ');
    if(!replay(plan,z).win)throw Error('Opening witness lost');
    summary.routes++;
    for(const [i,m] of plan.entries()){
      summary.orders++;
      if(m==='-'){summary.holds++;continue;}
      summary.changes++;
      const trial=plan.slice();trial[i]='-';
      const r=replay(trial,z);
      if(r.illegal)summary.illegalAfterHold++;
      else if(!r.win)summary.lossOnHold++;
      else summary.reducible++;
    }
    // Remove redundant orders in chronological order. The result is a
    // reproducible simpler witness, with no claim of global minimality.
    for(let i=0;i<plan.length;i++){
      if(plan[i]!=='-'){
        const trial=plan.slice();trial[i]='-';
        if(replay(trial,z).win){plan[i]='-';summary.removed++;}
      }
    }
    if(!replay(plan,z).win)throw Error('Reduction changed outcome');
    summary.after+=plan.filter(m=>m!=='-').length;
  }
}
console.log(JSON.stringify(summary,null,2));
