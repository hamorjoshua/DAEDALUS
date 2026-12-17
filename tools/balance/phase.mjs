// Experimental intervention. Offset only the two recurring growth-demand clocks.
// The lead time, total dates, stock rules, starting packets and win requirements stay fixed.
import * as g from './game.mjs';
import {replay,search} from './search.mjs';
const fixed=g.references[0].slice();
fixed[19]='f20';
const results=[];
for (let phase=0;phase<4;phase++) {
  let portable=0;
  const checks=[];
  for (let i=0;i<5005;i++) {
    const z={...g.commonClock(i),phase};
    portable+=+replay(fixed,z).win;
    if (i<5) {
      const {found,firstOrders,checkpointStates,examples}=search(z,48);
      checks.push({seed:i,found,firstOrders,checkpointStates,example:examples[0]});
    }
  }
  results.push({phase,portable,checks});
}
console.log(JSON.stringify(results,null,2));
