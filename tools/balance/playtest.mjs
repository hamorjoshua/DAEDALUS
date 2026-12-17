import {readFileSync,writeFileSync} from 'node:fs';
import {initial,scenario,period,orders,availableHead} from './game.mjs';
import {pathToFileURL} from 'node:url';

export function cases() {
  const z=scenario(0);
  const entry=initial(z);
  const runs={};
  for (const action of orders(entry)) {
    if (action!=='-' && action[0]!=='f') continue;
    const one=period(entry,action,1,z);
    const two=period(one,'-',2,z);
    const three=period(two,'-',3,z);
    runs[one.feed]={
      earlier:[one.served,two.served],
      sides:[0,1].map(i=>({
        upper:one.upper[i][0], sent:one.upper[i][1],
        head:availableHead(two.middle[i][0]), grades:two.middle[i][0], goods:two.middle[i][1],
        served:three.served[i]>two.served[i],
        exports:Math.max(0,two.middle[i][1]-1)
      }))
    };
  }
  return runs;
}

export const file=new URL('../../playtest.html',import.meta.url);
export const dataTag=/<script type="application\/json" id="runs">([\s\S]*?)<\/script>/;
if (process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) {
  const source=readFileSync(file,'utf8');
  if(!dataTag.test(source)) throw new Error('Missing embedded case data');
  const json=JSON.stringify(cases());
  writeFileSync(file,source.replace(dataTag,'<script type="application/json" id="runs">'+json+'</script>'));
  console.log('Updated the six opening deliveries in playtest.html');
}
