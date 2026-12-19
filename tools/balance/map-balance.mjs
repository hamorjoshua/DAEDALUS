import assert from 'node:assert/strict';
import {catalogSize,scenario} from './game.mjs';
import {verifiedPlan} from './verify.mjs';
import {search} from './search.mjs';

const full=process.argv.includes('--all');
const size=full?catalogSize:480;
const sample=new Set(Array.from({length:480},(_,i)=>Math.floor(i*catalogSize/480)));
for(const map of ['confluence','streams']){
  let distinction=0,fixed=0;
  const failed=[];
  for(let i=0;i<size;i++){
    const seed=full?i:Math.floor(i*catalogSize/size);
    const z=scenario(seed,map);
    if(!verifiedPlan(z))failed.push(seed);
    if(sample.has(seed)){
      if(search(z,8,{level:'distinction'}).found)distinction++;
      if(search(z,8,{allow:(_,m)=>m[0]!=='s'}).found)fixed++;
    }
    if(full&&i%100000===0)console.log(map,i,failed.length);
  }
  console.log({map,standard:size-failed.length,size,sampled:480,distinction,fixed,failed:failed.slice(0,20)});
  assert.equal(failed.length,0);
  assert(distinction>0&&distinction<240);
  assert(fixed<240);
}
