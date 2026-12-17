// Group by information shared at setup. Each application must still win on the exact seed.
// Keep a small dictionary, so an audit or a single deal can reconstruct the line.
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads';
import {createHash} from 'node:crypto';
import {writeFileSync} from 'node:fs';
import * as g from './game.mjs';
import {family,prove} from './deal.mjs';
import {replay} from './search.mjs';
const path=new URL("../../docs/balance/"+g.game+(g.game==="ATLAS"?"-rebuilt":"-cover")+".json",import.meta.url);
function run({key,seeds}){
  const pool=[],unresolved=[],digest=createHash('sha256');
  const candidate=z=>pool.find(p=>replay(p.plan,z).win);
  for(const seed of seeds){
    const z=g.scenario(seed);
    if(family(z)!==key)throw Error('Unexpected configuration');
    let win=candidate(z);
    if(!win){
      const proof=prove(seed);
      if(!proof){unresolved.push(seed);continue;}
      win={plan:proof.orders.split(' '),first:seed,uses:0};
      pool.push(win);
    }
    win.uses++;
    digest.update(seed+' '+win.plan.join(' ')+'\n');
  }
  return {key,attempted:seeds.length,unresolved,digest:digest.digest('hex'),
    routes:pool.map(({first,plan,uses})=>({first,orders:plan.join(' '),uses}))};
}
if(!isMainThread){
  parentPort.on('message',group=>parentPort.postMessage(run(group)));
}else{
  const groups=new Map();
  for(let seed=0;seed<g.catalogSize;seed++){
    const key=family(g.scenario(seed));
    if(!groups.has(key))groups.set(key,{key,seeds:[]});
    groups.get(key).seeds.push(seed);
  }
  const work=[...groups.values()],rows=[];
  const n=+(process.env.AUDIT_JOBS??4);
  if(!Number.isInteger(n)||n<1||n>12)throw Error('Expected one to twelve workers');
  await Promise.all(Array.from({length:n},()=>new Promise((resolve,reject)=>{
    const worker=new Worker(new URL(import.meta.url));
    const next=()=>{if(work.length)worker.postMessage(work.pop());else worker.terminate().then(resolve);};
    worker.on('message',row=>{
      rows.push(row);
      if(rows.length%Math.max(1,Math.floor(groups.size/16))===0)console.error(g.game,rows.length,groups.size,row.routes.length,row.unresolved.length);
      next();
    });
    worker.on('error',reject);
    next();
  })));
  rows.sort((a,b)=>a.key<b.key?-1:a.key>b.key?1:0);
  const attempted=rows.reduce((n,x)=>n+x.attempted,0);
  const verified=rows.reduce((n,x)=>n+x.routes.reduce((s,y)=>s+y.uses,0),0);
  const unresolved=rows.flatMap(x=>x.unresolved);
  if(attempted!==g.catalogSize||verified+unresolved.length!==attempted)throw Error('Incomplete audit');
  const summary={game:g.game,rules:g.rulesVersion,targets:g.targets,attempted,verified,
    routes:rows.reduce((n,x)=>n+x.routes.length,0),misses:unresolved.length};
  writeFileSync(path,JSON.stringify({...summary,rows})+'\n');
  console.log(JSON.stringify(summary));
}
