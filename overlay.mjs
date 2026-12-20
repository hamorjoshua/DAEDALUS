import {routesFor} from './tools/balance/maps.mjs';
import {map} from './atlas.mjs';
import {fibre} from './routes.mjs';

// Optional flow overlays: one for water, one for dry goods. Each arrow shows
// what the next signed release moves and how much, using the same quantities
// as the release animation. The overlays explain the board and never change play.
const icons={bale:'bundle',cloth:'cloth',sack:'sack',flour:'flour',bread:'bread'};
const kinds=['water','goods'];
const key='DAEDALUS.flows';
let shown=null,last=null;
try { shown=kinds.find(k=>k===localStorage.getItem(key))??null } catch { /* Session only. */ }

// Every flow in the next release: [kind, from, to, amount, unit].
function flows(s,draft){
  const next=draft[0].state,fresh=draft[1]?.state,list=[];
  const water=(from,to,n)=>n>0&&list.push(['water',from,to,n]);
  const goods=(from,to,n,unit)=>n>0&&list.push(['goods',from,to,n,unit]);
  // Anchors are [selector, index, part]: the index-th match, then its part.
  const plaque=row=>row==='upper'?'.upper .mill':'.weaving .loom';
  const glass=(row,i)=>[plaque(row),i,'.pool'];
  const bay=(row,i)=>[plaque(row),i,'.goods'];
  const town=(i,part)=>['.cistern',i,part];
  const upper=next.upper;

  // Upper row into the middle row.
  if(fresh&&map.yard){
    const [west,east]=upper,share=fresh.middle[0].head,spare=west.head-share,weir=Math.min(1,spare);
    const inflow=east.head+weir;
    water(glass('upper',0),glass('weaving',0),share);
    water(glass('upper',0),'.race .pool',weir);
    water(glass('upper',0),glass('weaving',1),spare-weir);
    water(glass('upper',1),'.race .pool',east.head);
    water('.race .pool',glass('weaving',1),inflow);
    upper.forEach((p,i)=>goods(bay('upper',i),['.yard>span',i],p.bales,'bale'+fibre(i)));
    goods('.yard',bay('weaving',1),fresh.middle[1].cloth,'cloth');
  }else if(fresh&&map.id==='falls'){
    upper.forEach((p,i)=>{
      water(glass('upper',i),glass('weaving',i),p.head);
      goods(bay('upper',i),bay('weaving',1-i),p.bales,'bale');
    });
  }else if(fresh){
    // The lock holds the receiving bank's water with the opposite bank's sacks.
    for(const {from,to,delay} of routesFor(map,next)){
      if(delay){
        water(glass('upper',to),'.buffer .pool',upper[to].head);
        water('.buffer .pool',glass('weaving',to),next.lock.head);
        goods(bay('upper',from),'.buffer .goods',upper[from].sacks,'sack');
        goods('.buffer .goods',bay('weaving',to),next.lock.sacks,'sack');
      }else{
        water(glass('upper',to),glass('weaving',to),upper[to].head);
        goods(bay('upper',from),bay('weaving',to),upper[from].sacks,'sack');
      }
    }
  }

  // Middle row down to the towns.
  next.middle.forEach((p,i)=>{
    if(!p)return;
    water(glass('weaving',i),town(i,'.well'),p.head);
    if(map.towns[i].goods)goods(bay('weaving',i),town(i,'.goods'),p.cloth,map.id==='streams'?'flour':'cloth');
  });
  return list;
}

// Align quantities with the open spaces around the date ribbons. All
// coordinates are CSS pixels measured from the top left of the valley.
function route(a,b,from,to,unit,box,width){
  const x=a.x,y=a.bottom+2,X=b.x,Y=b.top-2;
  const start=`M${x} ${y}`,end=`L${X} ${Y}`;
  const toTown=to[0]==='.cistern';
  const date=box(toTown?'.delivery .tag':'.weaving .tag');
  const gap=Math.min(16,Math.max(12,width*.035));
  const straight=at=>[`${start} ${end}`,(x+X)/2,at];

  // Keep the mill return out of the Market's cloth bay.
  if(from==='.race .pool'){
    const cloth=box(['.weaving .loom',1,'.goods']);
    const base=cloth.bottom+gap;
    return [`M${a.right} ${a.y} Q${a.right} ${base} ${cloth.x} ${base}
      Q${b.left} ${base} ${b.left} ${b.y}`,cloth.x,base];
  }
  if(toTown){
    const beside=map.id!=='streams'&&!unit;
    const at=beside?date.y:map.id==='streams'?date.bottom+gap:date.top-gap;
    return straight(at);
  }
  if(map.id==='streams'){
    if(to==='.buffer .goods'){
      // Only the long route goes through the lock. Follow the granaries
      // all the way across before turning into its receiving bin.
      const lane=Math.min(y+gap*1.3,Y-8);
      const mid=date.x;
      return [`${start} Q${x} ${lane} ${mid} ${lane} Q${X} ${lane} ${X} ${Y}`,mid,lane];
    }
    const lock=box('.routes');
    if(to==='.buffer .pool')return straight((a.bottom+lock.top)/2);
    if(from==='.buffer .goods'||from==='.buffer .pool')
      return straight(lock.bottom+gap);
    const lane=date.bottom+gap;
    if(unit==='sack'){
      // The sack leaving the bank above the lock arcs past its inside
      // edge. The short route out of Middle follows the other edge.
      const side=to[1]===1?(x<X?lock.right:lock.left):(x<X?date.right:date.left);
      return [`${start} Q${side} ${y} ${side} ${date.y} C${side} ${lane} ${X} ${date.bottom} ${X} ${lane} ${end}`,X,lane];
    }
    return straight(lane);
  }
  if(map.id==='falls'){
    if(!unit)return straight(date.y);
    // The bales cross just above the ribbon, then follow separate lanes.
    const lane=date.bottom+gap;
    return [`${start} C${x} ${date.top} ${X} ${y} ${X} ${lane} ${end}`,X,lane];
  }
  if(from==='.yard'){
    // Overflow counts widen the waiting strip. Keep the outbound
    // cloth clear of its right edge even with both losses visible.
    const middle=Y-gap, label=Math.max(X-gap*1.9,a.right+gap*1.8);
    const slot=Math.max(X,label+gap*1.9);
    return [`M${a.x} ${a.bottom} Q${slot} ${middle} ${slot} ${Y}`,label,middle];
  }
  if(unit){
    const left=from[1]===0;
    const yard=box('.yard');
    const side=left?Math.min(date.left-gap*2,yard.left-gap*2):date.right+gap*2;
    const slot=left?yard.left-1:yard.right+1;
    return [`${start} Q${side} ${y} ${side} ${date.y} Q${side} ${b.y} ${slot} ${b.y}`,side,date.y];
  }
  if(to==='.race .pool'){
    // Offset the two intakes so their arrowheads do not meet.
    const west=from[1]===0;
    const slot=X+(west?-1:1)*(b.right-b.left)*.29;
    const side=west?date.left-gap*1.5:date.right+gap*1.5;
    return [`${start} Q${side} ${y} ${side} ${date.y} Q${side} ${Y-8} ${slot} ${Y}`,side,date.y];
  }
  if(to[1]===0)return straight(date.y);
  // Extra West water bypasses the race.
  const mid=(x+X)/2,lane=date.top-gap;
  return [`${start} Q${x} ${lane} ${mid} ${lane} Q${X} ${lane} ${X} ${lane+gap} ${end}`,mid,lane];
}

function draw(){
  document.querySelector('#valley .flows')?.remove();
  for(const button of document.querySelectorAll('.flow-toggle button'))
    button.setAttribute('aria-pressed',button.dataset.flow===shown);
  if(!shown||!last)return;
  const valley=document.querySelector('#valley'),frame=valley.getBoundingClientRect();
  const layer=document.createElement('div');
  layer.className='flows flows-'+shown;
  layer.setAttribute('aria-hidden','true');
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox',`0 0 ${frame.width} ${frame.height}`);
  svg.innerHTML=`<defs><marker id="flowStart" refX="3" refY="3" viewBox="0 0 6 6" markerWidth="3" markerHeight="3">
    <circle cx="3" cy="3" r="2"/></marker><marker id="flowTip" viewBox="-2 -2 14 14" refX="10" refY="5" markerWidth="6" markerHeight="6"
    orient="auto"><path d="M0 0Q6 2 10 5Q6 8 0 10L2 5Z"/></marker></defs>`;
  layer.append(svg);
  const box=anchor=>{
    const [selector,i=0,part]=Array.isArray(anchor)?anchor:[anchor];
    let node=valley.querySelectorAll(selector)[i];
    if(node&&part)node=node.querySelector(part);
    if(!node)return null;
    const r=node.getBoundingClientRect();
    const cost=node.parentElement.querySelector(':scope > .n-used:not([data-none])');
    return {x:r.left-frame.left+r.width/2,y:r.top-frame.top+r.height/2,top:r.top-frame.top,
      bottom:(cost?.getBoundingClientRect().bottom??r.bottom)-frame.top,left:r.left-frame.left,right:r.right-frame.left};
  };
  for(const [kind,from,to,n,unit] of flows(...last)){
    if(kind!==shown)continue;
    const a=box(from),b=box(to);
    if(!a||!b)continue;
    const [d,x,y]=route(a,b,from,to,unit,box,frame.width);
    const path=document.createElementNS('http://www.w3.org/2000/svg','path');
    path.setAttribute('d',d);
    path.setAttribute('marker-start','url(#flowStart)');
    path.setAttribute('marker-end','url(#flowTip)');
    svg.append(path);
    const label=document.createElement('span');
    label.className='flow-label';
    const [icon,variant='']=(unit??'').split(' ');
    label.innerHTML=kind==='water'?`<span class="n-head">${n}</span>`:`<i class="${icons[icon]}${variant?' '+variant:''}"></i>${n}`;
    label.style.left=x+'px';
    label.style.top=y+'px';
    layer.append(label);
  }
  valley.append(layer);
}

export function showFlows(state,draft){
  last=[state,draft];
  draw();
}

export function flowToggle(){
  return `<div class="flow-toggle" role="group" aria-label="Flow overlay">${kinds.map(k=>
    `<button data-flow="${k}" aria-pressed="${k===shown}">${k==='water'?'<span class="n-head"></span>Water flow':'<i class="bundle"></i>Goods flow'}</button>`).join('')}</div>`;
}

document.addEventListener('click',e=>{
  const button=e.target.closest?.('.flow-toggle button');
  if(!button)return;
  shown=shown===button.dataset.flow?null:button.dataset.flow;
  try { localStorage.setItem(key,shown??'') } catch { /* Session only. */ }
  draw();
});
addEventListener('resize',draw);
