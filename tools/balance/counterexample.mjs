// A targeted falsification attempt. Find a single script beating even the synchronized subset of the family.
// This uses every synchronized calendar for evaluation and has no out-of-sample interpretation.
import {commonClock,references} from './game.mjs';
import {replay} from './search.mjs';
const base=references[0].slice();
base[19]='f20';
const boards=Array.from({length:20020},(_,i)=>commonClock(i));
const failed=boards.filter(z=>!replay(base,z).win);
const cases=[...new Set([boards[0],...failed,...boards])];
const actions=['-','s2','s3','s4','f22','f21','f12','f11','f20','f02','E','F'];
const report={controlBoards:boards.length,base,misses:failed.length,universal:null,attempts:0};
outer: for(let i=0;i<base.length;i++) for(let j=i+1;j<base.length;j++) {
  for(const a of actions) for(const b of actions) {
    if(a===base[i] && b===base[j]) continue;
    const plan=base.slice();
    plan[i]=a; plan[j]=b;
    report.attempts++;
    const fail=cases.findIndex(z=>!replay(plan,z).win);
    if(fail<0) {report.universal=plan;break outer;}
    if(fail>1) cases.splice(1,0,...cases.splice(fail,1));
  }
}
console.log(JSON.stringify(report,null,2));
