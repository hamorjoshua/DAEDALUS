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
  svg.innerHTML=`<defs><marker id="flowTip" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5"
    orient="auto"><path d="M0 0Q6 2 10 5Q6 8 0 10L2 5Z"/></marker></defs>`;
  layer.append(svg);
  const box=anchor=>{
    const [selector,i=0,part]=Array.isArray(anchor)?anchor:[anchor];
    let node=valley.querySelectorAll(selector)[i];
    if(node&&part)node=node.querySelector(part);
    if(!node)return null;
    const r=node.getBoundingClientRect();
    return {x:r.left-frame.left+r.width/2,y:r.top-frame.top+r.height/2,top:r.top-frame.top,
      bottom:r.bottom-frame.top,left:r.left-frame.left,right:r.right-frame.left};
  };
  for(const [kind,from,to,n,unit] of flows(...last)){
    if(kind!==shown)continue;
    const a=box(from),b=box(to);
    if(!a||!b)continue;
    // Leave from the facing edge and arrive at the facing edge.
    const down=b.top>a.bottom-4;
    const start=down?[a.x,a.bottom]:[b.x<a.x?a.left:a.right,a.y];
    const end=down?[b.x,b.top]:[b.x<a.x?b.right:b.left,b.y];
    // Curve sack routes around the lock.
    const toMiddle=unit==='sack'&&from[0]==='.upper .mill'&&to[1]===1;
    const bend=[(start[0]+end[0])/2,(start[1]+end[1])/2-(down?0:18)];
    if(to==='.buffer .goods')bend[0]=end[0];
    if(toMiddle){
      bend[0]=end[0]+(end[0]-start[0])*.45;
      bend[1]=start[1];
    }
    const path=document.createElementNS('http://www.w3.org/2000/svg','path');
    path.setAttribute('d',`M${start} Q${bend} ${end}`);
    path.setAttribute('marker-end','url(#flowTip)');
    svg.append(path);
    const label=document.createElement('span');
    label.className='flow-label';
    const [icon,variant='']=(unit??'').split(' ');
    label.innerHTML=kind==='water'?`<span class="n-head">${n}</span>`:`<i class="${icons[icon]}${variant?' '+variant:''}"></i>${n}`;
    // Label most routes near departure. The lock occupies that space on
    // the way to the three mills, so label those arrows nearer the mills.
    let u=.3;
    if(map.id==='streams'){
      u=toMiddle ? .91 : to[0]==='.weaving .loom' ? .82 : .22;
      if(to==='.buffer .goods')u=.45;
    }
    const at=k=>(1-u)**2*start[k]+2*(1-u)*u*bend[k]+u*u*end[k];
    label.style.left=at(0)+'px';
    label.style.top=at(1)+'px';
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
