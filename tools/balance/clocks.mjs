// How much can the player solve by reading the clocks just once?
import * as g from './game.mjs';
import {split,measure} from './portfolio.mjs';
import {search} from './search.mjs';
function compare(generator,size){
  const {training,unseen}=split(false,size);
  const train=training.map(generator),evaluation=unseen.map(generator);
  const options=[...g.references,...search(generator(0),48).examples.map(x=>x.plan),g.previousPlan,...train.flatMap(z=>search(z,24).examples.map(x=>x.plan))];
  const plans=Array.from(new Map(options.map(p=>[p.join(' '),p])).values());
  const key=z=>[z.phase,z.phaseF??z.phase].join('/');
  const groups=[];
  for(const pair of [...new Set(train.map(key))].sort()){
    const boards=train.filter(b=>key(b)===pair);
    const best=plans.map(plan=>({plan,train:measure(plan,boards)})).sort((a,b)=>b.train.wins-a.train.wins)[0];
    groups.push({pair,...best,heldOut:measure(best.plan,evaluation.filter(b=>key(b)===pair))});
  }
  if(groups.reduce((n,x)=>n+x.heldOut.total,0)!==unseen.length)throw Error('Missing a demand pair');
  return {plans:plans.length,total:evaluation.length,wins:groups.reduce((n,x)=>n+x.heldOut.wins,0),groups};
}
console.log(JSON.stringify({synchronized:compare(g.commonClock,20020),countControl:compare(i=>g.trial(i,'count',2),g.catalogSize),current:compare(g.scenario,g.catalogSize)},null,2));
