import {map} from './atlas.mjs';
import {allocation} from './tools/balance/maps.mjs';

export function gateButtons(total,split){
  const counts=allocation(map,total,split);
  return `<div class="gates" role="group" aria-label="Three-way gate">${map.banks.map((name,i)=>
    `<button data-key="gate${i}" data-order="s${i}" aria-pressed="${split===i}">
      ${name} <strong>${counts[i]}</strong></button>`).join('')}
    <small>5 · one less here &nbsp; 7 · one more clockwise</small></div>`;
}

export function routeView(state){
  const paths=map.routes.map(({from,to,delay})=>{
    const x=i=>(i+.5)*300/map.banks.length;
    const d=delay?'M250 4 Q150 60 50 44':`M${x(from)} 5 L${map.yard?150:x(to)} 45`;
    return `<path d="${d}" class="way${from}" marker-end="url(#tip${from})"/>`;
  });
  const markers=map.routes.map(({from})=>`<marker id="tip${from}" refX="5" refY="3"
    markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L6 3L0 6Z" class="way${from}"/></marker>`);
  const loads=map.banks.map((name,i)=>`<span class="cargo">${name} ${state.upper[i].sacks??state.upper[i].bales}</span>`).join('');
  const note=map.yard?`Yard · ${state.yard.join(' / ')}`:`Lock +1 day · ${state.lock.sacks} → West`;
  return `<div class="routes"><svg aria-hidden="true" viewBox="0 0 300 52" preserveAspectRatio="none">
    <defs>${markers.join('')}</defs>${paths.join('')}</svg>
    <div class="loads">${loads}</div><span class="buffer">${note}</span></div>`;
}

export function worksView(state){
  const w=state.works;
  return `<section class="works ${w.running?'':'stopped'}">
    <b>${w.bolts} bolt${w.bolts===1?'':'s'}</b><span>Mill ${w.race}/${map.headAtLeast}</span>
    <span>${w.running?'Running':state.waiting+' held'}</span>
    ${w.spoiled?`<span>${w.spoiled} spoiled</span>`:''}</section>`;
}

// The towns, ledger and dates use the same timeline as The Two Falls.
// The middle of the turn follows this map's paths, including the lock.
export function advanceRoutes({after,ahead,fly,animate,at,change,fade,fill}){
  const all=selector=>[...document.querySelectorAll('#valley '+selector)];
  const mills=all('.mill'),looms=all('.loom');
  const works=all('.works')[0],buffer=all('.buffer')[0];
  for(const {from,to,delay} of map.routes){
    const target=works??(delay?buffer:looms[to]);
    const token=map.yard?'<i class="bundle"></i>':'<i class="sack"></i>';
    const count=after.upper[from].sacks??after.upper[from].bales;
    for(let i=0;i<count;i++)fly(mills[from].querySelector('.goods'),target,token,2100+120*i,850);
    if(delay)for(let i=0;i<after.lock.sacks;i++)fly(buffer,looms[to],token,2050+100*i,750);
  }
  for(const mill of mills){
    const stream=mill.querySelector('.stream');
    fill(stream,parseFloat(stream.style.height)/10,0,2100,900);
    for(const n of mill.querySelectorAll('.n-head,.n-used,.n-count'))fade(n,2100);
  }
  if(!ahead)return;
  const fresh=ahead.state;
  if(works&&fresh.middle[1].cloth)fly(works,looms[1],'<i class="dyed"></i>',3050,400);
  const reset=(node,value)=>{
    node.textContent=value;
    node.style.opacity='';
    node.toggleAttribute('data-none',value==='−0');
  };
  change(all('.routes'),3500,()=>all('.routes')[0].outerHTML=routeView(after));
  if(works)change([works],3090,()=>works.outerHTML=worksView(fresh));
  for(const [i,loom] of looms.entries()){
    const mill=mills[i],packet=fresh.middle[i],top=fresh.upper[i];
    const head=packet.head+(packet.flour??0);
    const source=works??(map.routes.some(r=>r.to===i&&r.delay)?buffer:mill);
    fly(source,loom,`<span class="n-head">${head}</span>`,2300,850);
    fill(loom.querySelector('.stream'),0,head,3150,450);
    at(3150,()=>reset(loom.querySelector('.n-head'),head));
    at(3450,()=>{
      reset(loom.querySelector('.n-count'),packet.cloth);
      reset(loom.querySelector('.n-used'),'−'+(packet.flour??0));
    });
    fill(mill.querySelector('.stream'),0,map.water*top.carriers,3900,600);
    const nums=[...mill.querySelectorAll('.n-head,.n-used,.n-count')];
    at(3950,()=>{
      reset(nums[0],map.water*top.carriers);
      reset(nums[1],'−'+(top.bales??0));
      reset(nums[2],top.bales??top.sacks);
      mill.querySelector('.goods b').textContent=map.product+((top.bales??top.sacks)===1?'':'s');
    });
    for(const node of nums)animate(node,[{opacity:0},{opacity:1}],550,3950,'none');
  }
}
