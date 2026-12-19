import {scenario,catalogSize} from './game.mjs';
import {verifiedPlan} from './verify.mjs';

self.onmessage=({data:{seed,map}})=>{
  if(Number.isInteger(seed)&&seed>=0&&seed<catalogSize){
    const board=scenario(seed,map);
    if(verifiedPlan(board)){
      self.postMessage({board});
      self.close();
      return;
    }
  }
  self.postMessage({error:'No verified win found for this seed. Try a different seed.'});
  self.close();
};
