import {map} from './atlas.mjs';
import {allocation,routesFor} from './tools/balance/maps.mjs';

export function gateButtons(total,split,day,wait,reversing=false){
  const counts=allocation(map,total,split);
  const status=wait?`Unlocks day ${day+wait}`:reversing?'Lock reversal pending':'Choose a gate';
  return `<div class="gates" role="group" aria-label="${total} carriers. ${status}">${map.banks.map((name,i)=>{
    const low=i===split,high=i===(split+1)%map.banks.length;
    const effect=low?'one fewer with five':high?'one extra with seven':'always two';
    const label=`${name} ${counts[i]}, ${effect}. ${status}`;
    return `<button data-key="gate${i}" data-order="s${i}" aria-pressed="${low}" class="${high?'raised':''}"
      title="${label}" aria-label="${label}" ${wait||reversing?'disabled':''}>
      <span class="gate-face">${name} <strong>${counts[i]}</strong></span></button>`;
  }).join('')}${wait?`<span class="gate-unlock">${status}</span>`:''}</div>`;
}

const icons={bale:'bundle',bolt:'dyed',sack:'sack',cloth:'cloth',flour:'flour',bread:'bread'};
const load=packet=>packet.sacks??packet.bales;
// A glass with a fixed need reads full at that need: the Hamlet at its two head,
// the mill race at the head the wheel needs. Heights are in tenths of the glass.
export const hamletNeed=map.yard?map.towns[0].head:0;
// On the Three Streams each loaf costs one more head as it is baked in town.
export const bakeOf=town=>map.id==='streams'?town.goods:0;
export const tenths=(n,need)=>need?Math.min(10,n*10/need):n;

// Bales take their bank's fibre: cream wool from the West, golden flax from the East.
export const fibre=i=>map.fibres?' '+map.fibres[i].toLowerCase():'';
export function parcel(unit,n,kind=''){
  return `<span class="parcel" data-unit="${unit}" ${n?'':'data-empty'}>
    <b class="${icons[unit]}${kind}"></b><span class="n-count">${n}</span></span>`;
}

// The entire storage pair is the reverse control. The arrows pass behind it.
export function lockView(state,next){
  const {to,head,sacks}=next.lock, reversing=state.ccw!==next.ccw;
  const bank=map.banks[to],side=bank.toLowerCase();
  const direction=next.ccw?'counterclockwise':'clockwise';
  const label=`Grain runs ${direction}. Lock feeding ${bank} mill, ${head} head and ${plural(sacks,'sack')}, one day delay`;
  const action=reversing?'Lock reversal pending. Use Undo to cancel':
    `Reverse lock to ${map.banks[to===0?2:0]}. Spill ${head} head and ${plural(sacks,'sack')}`;
  return `<button class="routes reverse ${side}" data-order="r" data-key="reverse" ${reversing?'disabled':''}
    aria-pressed="${reversing}" aria-label="${action}. ${label}" title="${action}">
    <svg viewBox="0 0 128 56" fill="currentColor" aria-hidden="true">
      <path id="returnArc" d="M29 47C5 47 -6 23 10 10L6 7L18 4L15 16L12 12C-2 25 8 44 29 44Z"/>
      <use href="#returnArc" transform="rotate(180 64 28)"/>
    </svg>
    <span class="buffer">
      <span class="vessel">
        <span class="n-head">${head}</span>
        <span class="pool"><span class="stream" style="height:${head*10}%"></span></span>
      </span>
      <span class="goods" aria-label="${plural(sacks,'sack')}">${parcel('sack',sacks)}</span>
    </span>
  </button>`;
}

const plural=(n,word)=>`${n} ${word}${n===1?'':'s'}`;
function raceLabel({works}){
  return `Mill race ${works.race} head, needs ${map.headAtLeast}, mill ${works.running?'running':'stalled'}`;
}
function yardLabel({yard,works}){
  return 'Bales waiting at the mill: '+map.fibres.map((name,i)=>`${yard[i]} ${name.toLowerCase()}`+
    (works.lost[i]?`, ${works.lost[i]} ${name.toLowerCase()} lost`:'')).join(', ');
}
// The bales waiting at the mill: a count of each fibre, with a red loss when the yard overflows.
function yardSlots({yard,works}){
  return yard.map((n,i)=>`<span class="${n?'':'none'}"><i class="bundle${fibre(i)}"></i>${n}${
    works.lost[i]?`<b class="lost">−${works.lost[i]}</b>`:''}</span>`).join('');
}

// The mill race is the water that turns the wheel: East's head plus at most
// one spare West head, less two for washing. The glass reads full at the
// head the mill needs. The bales waiting for it sit on its roof, where a label would go.
export function raceView(state){
  const {race,running}=state.works;
  return `<div class="race plaque ${running?'':'stalled'}">
    <span class="waterwheel" aria-hidden="true"></span>
    <div class="vessel" role="img" aria-label="${raceLabel(state)}" title="${raceLabel(state)}">
      <span class="n-head">${race}</span>
      <div class="pool" aria-hidden="true"><span class="stream" style="height:${tenths(race,map.headAtLeast)*10}%"></span></div>
    </div>
    <div class="yard" role="img" aria-label="${yardLabel(state)}" title="${yardLabel(state)}">${yardSlots(state)}</div>
  </div>`;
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
  const race=all('.race')[0],yard=all('.yard')[0],buffer=all('.buffer')[0],fresh=ahead?.state;
  const routes=routesFor(map,after);
  const head=node=>node.querySelector('.n-head');
  const goods=node=>node.querySelector('.parcel');
  const pool=node=>node.querySelector('.stream');

  const lockWater=buffer&&head(buffer),lockGoods=buffer&&goods(buffer);

  // Travel in the open space between rows. Leave each bay vertically before
  // crossing the river, and finish crossing before descending into the next bay.
  const top=Math.max(...all('.mill .pool').map(n=>n.getBoundingClientRect().bottom));
  const bottom=Math.min(...all('.loom .pool').map(n=>n.getBoundingClientRect().top));
  // Cloth leaving the waiting bales on the mill roof takes the open lane
  // beside the mill glass, never across it.
  const lane=yard&&(race.getBoundingClientRect().right+looms[1].getBoundingClientRect().left)/2;
  function carry(from,to,unit,n,start,duration){
    if(from.matches('.parcel'))at(start,()=>from.style.opacity='0');
    if(!n)return;
    const sample=from.matches('.parcel')?from:goods(mills[0]);
    const token=sample.cloneNode(true);
    token.dataset.unit=unit;
    // A token keeps its fibre while it stays the same item.
    const icon=token.querySelector('b');
    if(!icon.classList.contains(icons[unit]))icon.className=icons[unit];
    token.style.fontSize=getComputedStyle(sample).fontSize;
    token.style.gap=getComputedStyle(sample).gap;
    show(token,n);
    const a=from.getBoundingClientRect(),b=to.getBoundingClientRect();
    const via=[],pad=sample.getBoundingClientRect().height/2+2;
    if(from.closest('.mill'))via.push([a.left+a.width/2,top+pad]);
    // Pass above the lock when crossing into it or leaving the granary over it.
    if(to===lockGoods||buffer&&from===goods(mills[after.lock.to]))via.push([b.left+b.width/2,top+pad]);
    else if(from===yard)via.push([lane,a.top+a.height/2]);
    else if(to.closest('.loom'))via.push([b.left+b.width/2,bottom-pad]);
    // On the mill roof a bale occupies a smaller slot. Land the icon itself
    // on that slot, independent of the width of the quantity or loss.
    if(yard&&to.parentElement===yard){
      const bale=to.querySelector('i');
      fly(from,bale,token,start,duration,via);
      const size=getComputedStyle(bale).width,style=getComputedStyle(to);
      const settle=(node,values)=>animate(node,[{},values],300,start+duration-300);
      settle(icon,{width:size,height:size});
      settle(token,{gap:style.gap,translate:`calc(50% - ${size} / 2)`});
      settle(token.querySelector('.n-count'),{fontSize:style.fontSize,color:style.color});
    }else fly(from,to,token,start,duration,via);
  }
  // A head count that flies without emptying its source: water passing a checkpoint.
  function pour(from,to,n,start,duration){
    if(!n)return;
    const token=from.cloneNode(false);
    token.textContent=n;
    token.style.fontSize=getComputedStyle(from).fontSize;
    token.style.opacity='';
    token.removeAttribute('data-none');
    fly(from,to,token,start,duration);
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
    // The whole head leaves the mill. Baking is shown at the town as a red cost.
    const bake=bakeOf(next),cost=town.querySelector('.n-used');
    water(head(loom),head(town),next.head+bake,departure,arrival-departure);
    if(cost){
      fade(cost,150);
      at(arrival,()=>show(cost,'−'+bake));
      animate(cost,[{opacity:0},{opacity:1}],400,arrival,'none');
    }
    if(!goods(loom))continue;
    carry(goods(loom),goods(town),goods(loom).dataset.unit,next.goods,departure,arrival-departure);
    at(arrival,()=>show(goods(town),next.goods));
  }

  // Upper goods join at the shared works, cross banks, or enter the lock.
  // The stored load leaves for the receiving mill before the next sacks arrive.
  for(const {from,to,delay} of routes){
    const upper=after.upper[from];
    // At the confluence each bank's bales fly into their own fibre's slot on the mill roof.
    const target=yard?yard.children[from]:delay?lockGoods:goods(looms[to]);
    const start=2100+from*120;
    carry(goods(mills[from]),target,map.product,load(upper),start,(yard?2950:3450)-start);
    if(delay)carry(lockGoods,goods(looms[to]),'sack',after.lock.sacks,2100,1050);
  }
  if(race){
    // The race drains with the rest of the middle row as yesterday's water leaves for the towns.
    fade(head(race),departure,300);
    fill(pool(race),parseFloat(pool(race).style.height)/10,0,departure,900);
  }
  if(race&&fresh){
    // Follow the water in order: the Hamlet's share at the West fork, then the
    // mill race, then everything rejoining below the mill for the Market.
    const [west,east]=after.upper,[hamlet,market]=looms,need=map.headAtLeast;
    const share=fresh.middle[0].head,spare=west.head-share,weir=Math.min(1,spare),bypass=spare-weir;
    const inflow=east.head+weir,wheel=fresh.works.race,wash=inflow-wheel;
    const label=raceLabel(fresh);
    // 1 · West water forks: the Hamlet share, one head over the weir. East water joins the race.
    pour(head(mills[0]),head(hamlet),share,2100,650);
    pour(head(mills[0]),head(race),weir,2100,650);
    pour(head(mills[1]),head(race),east.head,2100,650);
    at(2750,()=>{
      show(head(hamlet),share);
      show(head(race),inflow);
    });
    fill(pool(hamlet),0,tenths(share,hamletNeed),2750,350);
    fill(pool(race),0,tenths(inflow,need),2750,350);
    // 2 · The wash leaves the race before the wheel. The West bypass goes around the mill.
    pour(head(race),head(market),wash,2950,650);
    pour(head(mills[0]),head(market),bypass,2950,650);
    at(2950,()=>{
      show(head(race),wheel);
      race.classList.toggle('stalled',!fresh.works.running);
      race.querySelector('.vessel').setAttribute('aria-label',label);
      race.querySelector('.vessel').title=label;
    });
    fill(pool(race),tenths(inflow,need),tenths(wheel,need),2950,300);
    // 3 · The wheel water rejoins below the mill. The Market receives all three.
    pour(head(race),head(market),wheel,3100,500);
    at(3600,()=>show(head(market),fresh.middle[1].head));
    fill(pool(market),0,fresh.middle[1].head,3600,350);
    change([yard],2950,()=>{
      yard.innerHTML=yardSlots(fresh);
      yard.setAttribute('aria-label',yardLabel(fresh));
      yard.title=yardLabel(fresh);
    },.35,320);
    carry(yard,goods(market),'cloth',fresh.middle[1].cloth,3000,450);
  }
  if(buffer){
    fill(pool(buffer),after.lock.head,0,2100,650);
    if(fresh){
      fill(pool(buffer),0,fresh.lock.head,3450,450);
      at(3450,()=>show(lockGoods,fresh.lock.sacks));
    }
  }

  for(const [i,mill] of mills.entries()){
    const upper=after.upper[i],loom=looms[i];
    fill(pool(mill),map.water*upper.carriers,0,2100,900);
    fade(mill.querySelector('.n-used'),2100,350);
    if(!fresh){
      fade(head(mill),2100);
      continue;
    }
    const packet=fresh.middle[i],delayed=routes.some(r=>r.to===i&&r.delay);
    const cost=packet.flour??(map.yard?0:packet.cloth);
    const incoming=packet.head+cost;
    if(delayed)water(head(mill),lockWater,upper.head,2340,1110);
    if(race)at(2100,()=>head(mill).style.opacity='0');
    else{
      water(delayed?lockWater:head(mill),head(loom),incoming,2100,1050);
      fill(pool(loom),0,incoming,3150,450);
    }
    at(3450,()=>{
      show(goods(loom),packet.cloth);
      show(loom.querySelector('.n-used'),'−'+cost);
    });
    const refill=fresh.upper[i],gross=map.water*refill.carriers;
    fill(pool(mill),0,gross,3900,600);
    const values=[[head(mill),gross],[mill.querySelector('.n-used'),'−'+(refill.bales??0)],[goods(mill),load(refill)]];
    for(const [node,value] of values){
      at(3950,()=>show(node,value));
      animate(node,[{opacity:0},{opacity:1}],550,3950,'none');
    }
  }
}
