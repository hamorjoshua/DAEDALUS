// Measures proposed Three Streams rules on the 480-board sample.
// node tools/balance/streams-variants.mjs <commit> <reversible 0|1> <lockCommit>
import {maps} from './maps.mjs';
import {catalogSize,scenario} from './game.mjs';
import {verifiedPlan} from './verify.mjs';
import {search} from './search.mjs';

const [commit=0,reversible=0,lockCommit=0,width=8,spill=0,ccw=0]=process.argv.slice(2).map(Number);
if(process.env.DIST)maps.streams.targets={...maps.streams.targets,distinction:process.env.DIST.split(',').map(Number)};
Object.assign(maps.streams,{commit,reversible:!!reversible,lockCommit,turnSpills:!!spill,startCcw:!!ccw});
let standard=0,distinction=0,fixedGate=0,noFlip=0,noFlipDistinction=0,flipsUsed=0,gateChanges=0,plans=0;
for(let i=0;i<480;i++){
  const z=scenario(Math.floor(i*catalogSize/480),'streams');
  const plan=verifiedPlan(z);
  if(plan){
    standard++;
    plans++;
    flipsUsed+=plan.filter(m=>m==='r').length;
    gateChanges+=plan.filter(m=>m[0]==='s').length;
  }
  if(search(z,width,{level:'distinction'}).found)distinction++;
  if(search(z,width,{allow:(_,m)=>m[0]!=='s'}).found)fixedGate++;
  if(reversible){
    if(search(z,width,{allow:(_,m)=>m!=='r'}).found)noFlip++;
    if(search(z,width,{level:'distinction',allow:(_,m)=>m!=='r'}).found)noFlipDistinction++;
  }
}
console.log(JSON.stringify({dist:maps.streams.targets.distinction,width,spill,ccw,commit,reversible,lockCommit,standard,distinction,fixedGate,
  noFlip:reversible?noFlip:'-',noFlipDistinction:reversible?noFlipDistinction:'-',
  perWinningPlan:{flips:+(flipsUsed/plans).toFixed(2),gateChanges:+(gateChanges/plans).toFixed(2)}}));
