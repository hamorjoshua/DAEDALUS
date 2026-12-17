import {writeFileSync} from 'node:fs';
import * as g from './game.mjs';
import {search,replay} from './search.mjs';
import {prune} from './prune.mjs';
import {campaign,dailyVersion} from './daily.mjs';

const width=48;
function measure(board) {
  const result=search(board,width);
  if(!result.found)return null;
  const active=plan=>plan.filter(m=>m!=='-').length;
  const plans=result.examples.map(row=>prune(row.plan,board));
  const plan=plans.sort((a,b)=>active(a)-active(b))[0];
  if(!replay(plan,board).win)throw Error('Invalid reduced route');
  // Dropping an earlier instruction can change which later ones matter.
  // Retest all single replacements against the final reduced line.
  let required=0,forced=0,state=g.initial(board);
  for(const [i,move] of plan.entries()){
    const winning=g.orders(state).filter(order=>{
      const variant=plan.slice();
      variant[i]=order;
      return replay(variant,board,undefined,state,i).win;
    });
    if(!winning.includes('-'))required++;
    if(winning.length===1)forced++;
    state=g.step(state,move,i+1,board);
  }
  return {found:result.found,active:active(plan),required,forced,plan:plan.join(' ')};
}
const rows=Array.from({length:48},(_,seed)=>({
  seed,standing:measure(campaign(seed,false)),daily:measure(campaign(seed,true))
}));
for(const mode of ['standing','daily']){
  const results=rows.map(r=>r[mode]).filter(Boolean);
  console.log(mode,results.length);
  for(const key of ['active','required','forced','found']){
    const ns=results.map(r=>r[key]).sort((a,b)=>a-b);
    console.log(key,ns[0],(ns[(ns.length-1)>>1]+ns[ns.length>>1])/2,ns.at(-1));
  }
}
writeFileSync(new URL('../../docs/balance/DAEDALUS-daily.json',import.meta.url),
  JSON.stringify({rules:g.rulesVersion,daily:dailyVersion,width,rows},null,2)+'\n');
