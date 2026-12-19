import {map} from './atlas.mjs';
import {allocation} from './tools/balance/maps.mjs';

export function gateButtons(total,split){
  const counts=allocation(map,total,split);
  return `<div class="gates" role="group" aria-label="Three-way gate">${map.banks.map((name,i)=>
    `<button data-key="gate${i}" data-order="s${i}" aria-pressed="${split===i}">
      ${name} <strong>${counts[i]}</strong></button>`).join('')}
    <small>5 · one less here &nbsp; 7 · one more clockwise</small></div>`;
}

const icons={bale:'bundle',bolt:'dyed',sack:'sack',cloth:'cloth',flour:'flour',bread:'bread'};
const load=packet=>packet.sacks??packet.bales;
const reserve=state=>map.yard?state.yard.join(' / '):state.lock.sacks;

export function parcel(unit,n){
  return `<span class="parcel" data-unit="${unit}" ${n?'':'data-empty'}>
    <b class="${icons[unit]}"></b><span class="n-count">${n}</span></span>`;
}

export function routeView(state,next){
  const paths=map.routes.map(({from,delay})=>{
    const path=`<path class="way${from}" marker-end="url(#tip${from})"/>`;
    return delay?path+path:path;
  });
  const markers=map.routes.map(({from})=>`<marker id="tip${from}" viewBox="0 0 6 6" refX="5" refY="3"
    markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L6 3L0 6Z" class="way${from}"/></marker>`);
  const loads=map.banks.map((name,i)=>{
    const n=load(state.upper[i]);
    return `<span class="cargo" role="img" aria-label="${name}, ${n} ${map.product}${n===1?'':'s'}">
      ${name} <i class="${icons[map.product]}"></i><span>${n}</span></span>`;
  }).join('');
  const note=map.yard?`Yard · <i class="bundle"></i><span class="reserve">${reserve(next)}</span>`:
    `<span class="lock">Lock +1 day ·</span><i class="sack"></i><span class="reserve">${reserve(next)}</span> → West`;
  const label=map.yard?`Bales in yard, West ${next.yard[0]}, East ${next.yard[1]}`:
    `Lock to West, one extra day, ${next.lock.sacks} sacks and ${next.lock.head} head`;
  return `<div class="routes"><svg aria-hidden="true" viewBox="0 0 300 52" preserveAspectRatio="none">
    <defs>${markers.join('')}</defs>${paths.join('')}</svg>
    <div class="loads">${loads}</div><span class="buffer" role="img" aria-label="${label}" title="${label}">${note}</span></div>`;
}

// End arrows just outside the painted labels. The lock interrupts the ring
// between East and West, so that route has a leg on each side of its label.
export function aimRoutes(){
  const svg=document.querySelector('.routes svg');
  if(!svg)return;
  const frame=svg.getBoundingClientRect();
  const edges=node=>{
    const box=node.getBoundingClientRect(),left=box.left-frame.left,top=box.top-frame.top;
    return {left,right:left+box.width,top,bottom:top+box.height,x:left+box.width/2,y:top+box.height/2};
  };
  const stops=Array.from(document.querySelectorAll('.cargo'),edges);
  const buffer=edges(document.querySelector('.buffer'));
  svg.setAttribute('viewBox',`0 0 ${frame.width} ${frame.height}`);
  for(const {from,to,delay} of map.routes){
    const [arrow,exit]=svg.querySelectorAll(':scope>path.way'+from);
    const a=stops[from],b=stops[to];
    if(map.yard){
      const x=from?a.left-4:a.right+4,end=from?buffer.right-8:buffer.left+8;
      arrow.setAttribute('d',`M${x} ${a.y} Q${(x+end)/2} ${a.y} ${end} ${buffer.top-6}`);
    }else if(delay){
      arrow.setAttribute('d',`M${a.x} ${a.bottom+5} Q${a.x} ${buffer.y} ${buffer.right+6} ${buffer.y}`);
      exit.setAttribute('d',`M${buffer.left-4} ${buffer.y} Q${b.x} ${buffer.y} ${b.x} ${b.bottom+7}`);
    }else{
      arrow.setAttribute('d',`M${a.right+4} ${a.y} L${b.left-6} ${b.y}`);
    }
  }
}

const boltLabel=n=>`${n} bolt${n===1?'':'s'}`;
function millStatus({works,waiting}){
  if(works.running)return 'Running';
  return waiting+' held'+(works.spoiled?'\n'+works.spoiled+' spoiled':'');
}

export function worksView(state){
  const {bolts,race}=state.works;
  return `<section class="works">
    <b role="img" aria-label="${boltLabel(bolts)}"><span class="bolt-count">${bolts}</span></b>
    <span>Mill <span class="mill-race">${race}</span>/${map.headAtLeast}</span>
    <span class="mill-status">${millStatus(state)}</span></section>`;
}

function show(node,value){
  if(!node)return;
  if(node.matches('.parcel')){
    node.querySelector('.n-count').textContent=value;
    node.toggleAttribute('data-empty',!value);
  }else{
    node.textContent=value;
    node.toggleAttribute('data-none',value==='−0');
  }
  node.style.opacity='';
}

// The same pipeline serves every valley. The preview supplies all quantities.
// Only the destinations and the routes between rows vary by valley.
export function advanceRoutes({after,ahead,tomorrow,fly,animate,at,change,fade,fill,departure,arrival}){
  const all=selector=>[...document.querySelectorAll('#valley '+selector)];
  const mills=all('.mill'),looms=all('.loom'),towns=all('.cistern');
  const works=all('.works')[0],buffer=all('.buffer')[0],fresh=ahead?.state;
  const lockWater=all('.buffer .lock')[0],lockGoods=all('.buffer .sack')[0];
  const head=node=>node.querySelector('.n-head');
  const goods=node=>node.querySelector('.parcel');
  const pool=node=>node.querySelector('.stream');

  // Travel in the open space between rows. Leave each bay vertically before
  // crossing the river, and finish crossing before descending into the next bay.
  const top=Math.max(...all('.mill .pool').map(n=>n.getBoundingClientRect().bottom));
  const bottom=Math.min(...all('.loom .pool').map(n=>n.getBoundingClientRect().top));
  function carry(from,to,unit,n,start,duration){
    if(from.matches('.parcel'))at(start,()=>from.style.opacity='0');
    if(!n)return;
    const sample=from.matches('.parcel')?from:goods(mills[0]);
    const token=sample.cloneNode(true);
    token.dataset.unit=unit;
    token.querySelector('b').className=icons[unit];
    token.style.fontSize=getComputedStyle(sample).fontSize;
    token.style.gap=getComputedStyle(sample).gap;
    show(token,n);
    const a=from.getBoundingClientRect(),b=to.getBoundingClientRect();
    const via=[],pad=sample.getBoundingClientRect().height/2+2;
    if(from.closest('.mill'))via.push([a.left+a.width/2,top+pad]);
    if(to.closest('.loom') && from!==works)via.push([b.left+b.width/2,bottom-pad]);
    fly(from,to,token,start,duration,via);
  }
  function water(from,to,n,start,duration){
    const original=from.matches('.n-head')?from:to;
    const token=original.cloneNode(false);
    token.textContent=n;
    token.style.fontSize=getComputedStyle(original).fontSize;
    if(from===original)at(start,()=>from.style.opacity='0');
    const via=[];
    if(from===lockWater||to===lockWater){
      const r=original.getBoundingClientRect(),pad=goods(mills[0]).getBoundingClientRect().height/2+2;
      via.push([r.left+r.width/2,from===lockWater?bottom-pad:top+pad]);
    }
    if(n)fly(from,to,token,start,duration,via);
    if(to.matches('.n-head'))at(start+duration,()=>show(to,n));
  }

  // Consume the previous stock, then deliver from dry bay to dry bay. A flour
  // parcel becomes bread on arrival. There is no goods route to the Hamlet.
  for(const [i,loom] of looms.entries()){
    const town=towns[i],next=tomorrow?.towns[i];
    fade(goods(town),150);
    fade(loom.querySelector('.n-used'),departure);
    fill(pool(loom),parseFloat(pool(loom).style.height)/10,0,departure,900);
    if(!next){
      fade(head(loom),departure);
      fade(goods(loom),departure);
      continue;
    }
    water(head(loom),head(town),next.head,departure,arrival-departure);
    if(!goods(loom))continue;
    carry(goods(loom),goods(town),goods(loom).dataset.unit,next.goods,departure,arrival-departure);
    at(arrival,()=>show(goods(town),next.goods));
  }

  // Upper goods join at the shared works, cross banks, or enter the lock.
  // The previous lock contents leave for West before the new sacks arrive.
  for(const {from,to,delay} of map.routes){
    const upper=after.upper[from];
    // At the confluence both banks unload at the yard above the mill.
    const target=works?buffer:(delay?lockGoods:goods(looms[to]));
    const start=2100+from*120;
    carry(goods(mills[from]),target,map.product,load(upper),start,(works?2950:3450)-start);
    if(delay)carry(lockGoods,goods(looms[to]),'sack',after.lock.sacks,2100,1050);
  }
  if(works&&fresh){
    // Leave the frame, icon and fixed text fully opaque. Keep changed
    // readings faintly visible at the midpoint so the mill never blanks.
    const {bolts,race}=fresh.works;
    const reading=(selector,value)=>{
      const node=works.querySelector(selector);
      if(node.textContent!==String(value))change([node],3000,()=>node.textContent=value,.35,320);
    };
    reading('.bolt-count',bolts);
    reading('.mill-race',race);
    reading('.mill-status',millStatus(fresh));
    at(3000,()=>works.querySelector('b').setAttribute('aria-label',boltLabel(bolts)));
    carry(works,goods(looms[1]),'bolt',fresh.middle[1].cloth,3000,450);
  }
  if(buffer&&fresh){
    // Keep the route signs and their arrows mounted. Only the quantities change.
    const update=(node,value)=>{
      if(node.textContent!==String(value))change([node],3500,()=>node.textContent=value);
    };
    all('.cargo span').forEach((node,i)=>update(node,load(after.upper[i])));
    const count=buffer.querySelector('.reserve');
    if(lockWater){
      // The two halves of the lock sign are separate landing points. Clear
      // its lettering during transit so it never doubles the moving count.
      for(const node of buffer.children)animate(node,[{opacity:1},{opacity:0,offset:.1},
        {opacity:0,offset:.9},{opacity:1}],1750,1900,'none');
      at(3450,()=>count.textContent=reserve(fresh));
    }else update(count,reserve(fresh));
  }

  for(const [i,mill] of mills.entries()){
    const upper=after.upper[i],loom=looms[i];
    fill(pool(mill),map.water*upper.carriers,0,2100,900);
    fade(mill.querySelector('.n-used'),2100,350);
    if(!fresh){
      fade(head(mill),2100);
      continue;
    }
    const packet=fresh.middle[i],delayed=map.routes.some(r=>r.to===i&&r.delay);
    const cost=packet.flour??(map.yard?0:packet.cloth);
    const incoming=packet.head+cost;
    if(delayed)water(head(mill),lockWater,upper.head,2340,1110);
    water(delayed?lockWater:head(mill),head(loom),incoming,2100,1050);
    fill(pool(loom),0,incoming,3150,450);
    at(3450,()=>{
      show(goods(loom),packet.cloth);
      show(loom.querySelector('.n-used'),'−'+cost);
    });
    const crossing=all('.bridge .load')[i];
    if(crossing){
      const arrow=all('.cross > path')[i],empty=!upper.bales;
      fade(crossing,1950,250);
      at(3500,()=>{
        arrow.classList.toggle('empty',empty);
        crossing.innerHTML='<i class="bundle"></i>'.repeat(upper.bales);
        crossing.classList.toggle('empty',empty);
        crossing.style.opacity='';
      });
      animate(crossing,[{opacity:0},{opacity:1}],500,3500,'none');
    }
    const refill=fresh.upper[i],gross=map.water*refill.carriers;
    fill(pool(mill),0,gross,3900,600);
    const values=[[head(mill),gross],[mill.querySelector('.n-used'),'−'+(refill.bales??0)],[goods(mill),load(refill)]];
    for(const [node,value] of values){
      at(3950,()=>show(node,value));
      animate(node,[{opacity:0},{opacity:1}],550,3950,'none');
    }
  }
}
