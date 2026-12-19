// Measures the Three Streams redesign (two-bank split with a named overflow
// bank, grain feed per granary, reversible lock) on the balance sample.
// DIST=25,43 N=480 node tools/balance/streams-redesign.mjs
import {maps} from './maps.mjs';
import {catalogSize,scenario} from './game.mjs';
import {verifiedPlan} from './verify.mjs';
import {search} from './search.mjs';

Object.assign(maps.streams,{threeWay:true,reversible:true});
if(process.env.GRIND)maps.streams.grind=+process.env.GRIND;
if(process.env.TOWNHEAD)maps.streams.towns=maps.streams.towns.map(t=>({...t,head:+process.env.TOWNHEAD}));
if(process.env.BONUS)maps.streams.headBonusAt=+process.env.BONUS;
if(process.env.WATER)maps.streams.water=+process.env.WATER;
if(process.env.DIST)maps.streams.targets={...maps.streams.targets,distinction:process.env.DIST.split(',').map(Number)};
const n=+(process.env.N??480),width=+(process.env.W??8);
const count={standard:0,distinction:0,noSplit:0,noFeed:0,noFlip:0,distinctionNoFlip:0};
const used={splits:0,feeds:0,flips:0,plans:0};
for(let i=0;i<n;i++){
  const z=scenario(Math.floor(i*catalogSize/n),'streams');
  const plan=verifiedPlan(z);
  if(plan){
    count.standard++;
    used.plans++;
    used.splits+=plan.filter(m=>m[0]==='w').length;
    used.feeds+=plan.filter(m=>m[0]==='f').length;
    used.flips+=plan.filter(m=>m==='r').length;
  }
  const found=(o)=>search(z,width,o).found>0;
  if(found({level:'distinction'}))count.distinction++;
  if(found({allow:(_,m)=>m[0]!=='w'}))count.noSplit++;
  if(found({allow:(_,m)=>m[0]!=='f'}))count.noFeed++;
  if(found({allow:(_,m)=>m!=='r'}))count.noFlip++;
  if(found({level:'distinction',allow:(_,m)=>m!=='r'}))count.distinctionNoFlip++;
}
const per=k=>+(used[k]/used.plans).toFixed(2);
console.log(JSON.stringify({env:{GRIND:process.env.GRIND,TOWNHEAD:process.env.TOWNHEAD,BONUS:process.env.BONUS},dist:maps.streams.targets.distinction,n,width,...count,
  perStandardPlan:{splits:per('splits'),feeds:per('feeds'),flips:per('flips')}}));
