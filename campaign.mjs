import {play} from './interaction.mjs';
import {initial,orders,step,normalize,verdict,horizon} from './tools/balance/game.mjs';
import {production} from './tools/balance/forecast.mjs';
import {createTips} from './tips.mjs';
import {hints} from './hints.mjs';
import {createTerms} from './terms.mjs';
import {glossary} from './glossary.mjs';

createTerms(glossary);

const guide=createTips('DAEDALUS',hints);
const el=id=>document.getElementById(id);
const names=['E','F'];
const pair=values=>values.join(' / ');
let move,seed,board,history;

// A single vertical slice through time. Each row belongs to a different release.
function valley(s,days,hold){
  const {day,state:next,towns}=days[0], legal=orders(s);
  const banks=fn=>[0,1].map(fn).join('');
  const caption=(text,arrival)=>`<b class="tag">${text} · day ${arrival}</b>`;
  // The split is one lever across a row of carriers. Only boundaries 2 to 4 can be chosen.
  const total=board.supply[day-1], at=k=>100*k/total+'%';
  const pips=Array.from({length:total},(_,k)=>`<i class="${k<next.split?'west':'east'}"></i>`).join('');
  const gate=`<div class="dial" data-key="dial" role="slider" tabindex="0" aria-label="Carriers sent west"
      aria-valuemin="2" aria-valuemax="4" aria-valuenow="${next.split}"
      aria-valuetext="${next.split} west, ${total-next.split} east">
    <span class="side">West<b>${next.split}</b></span>
    <span class="track"><span class="pips">${pips}</span>${next.split!==s.split?`<i class="was" style="left:${at(s.split)}" aria-hidden="true"></i>`:''}
      <i class="lever" style="left:${at(next.split)}" aria-hidden="true"></i></span>
    <span class="side">East<b>${total-next.split}</b></span></div>`;
  function hopper(i){
    const name=i?'Flax':'Wool';
    const buttons=[0,1,2].map(n=>{
      const feed=[...next.feed];
      feed[i]=String(n);
      // Orders with fewer than two total inputs do not exist.
      if(+feed[1-i]+n<2)feed[1-i]=String(2-n);
      return `<button data-key="${i}-${n}" data-order="f${feed.join('')}" aria-pressed="${+next.feed[i]===n}"
        aria-label="${name} ${n}, sets ${feed[0]} wool and ${feed[1]} flax">${n}</button>`;
    }).join('');
    return `<div class="bin"><b>${name}</b><div>${buttons}</div></div>`;
  }
  // Both banks share a scale. A five-carrier eastern release can start at ten.
  function pool(kind,i,goods,head,initial,unit){
    // The vessel shows what is left; the badge beside it shows what the bales or cloth used.
    const used=initial-head;
    return `<div class="${kind} plaque ${i?'east':'west'}">
      <div class="vessel">
        <span class="now" aria-label="${head} head left">${head}</span>
        <div class="pool" aria-hidden="true"><span class="stream" style="height:${head*10}%"></span></div>
        ${used>0?`<span class="used" aria-label="${used} head used">−${used}</span>`:''}
      </div>
      <b>${goods} ${unit}${unit==='bale'&&goods!==1?'s':''}</b></div>`;
  }
  function mill(i){
    const u=next.upper[i];
    return pool('mill',i,u.bales,u.head,2*u.carriers,'bale');
  }
  function loom(i){
    const l=next.middle[i];
    return pool('loom',i,l.cloth,l.head,s.upper[i].head,'cloth');
  }
  function crossing(i){
    // Bales made yesterday cross today: west wool feeds the east loom, east flax the west loom.
    const n=s.upper[i].bales;
    return `<span class="load ${i?'east':'west'} ${n?'':'empty'}">${'<i class="bundle"></i>'.repeat(n)}</span>`;
  }
  function cistern(i){
    const t=towns[i],future=days[2]?.towns[i],unchanged=hold[2]?.towns[i];
    const buy=names[i], cap=next.capacity[i], selected=move===buy;
    const height=n=>Math.min(98,n*10)+'%';
    const lamps=Array.from({length:4},(_,j)=>`<i class="${s.miss[i]>j?'on':''}"></i>`).join('');
    return `<section class="cistern ${t.served?'':'missed'}">
      <b>${i?'East':'West'} · ${s.served[i]}/22 <span class="lamps" aria-label="${s.miss[i]} consecutive misses">${lamps}</span></b>
      <i class="arrivalGate"></i><div class="readout">
        <div class="tank" aria-hidden="true"><div class="well">
          <div class="level" style="height:${height(t.head)}"></div>
          <i class="need" style="bottom:${height(t.headNeeded)}"></i>
          ${future?`<i class="future" style="bottom:${height(future.head)}"></i>`:''}
          ${unchanged?`<i class="ghost" style="bottom:${height(unchanged.head)}"></i>`:''}
        </div></div>
        <div><strong>${t.served?'Served':'Miss'}${t.exports?' +'+t.exports:''}</strong>
        <span>${t.head}/${t.headNeeded} head</span><span class="rack">${t.goods}/${t.goodsNeeded} cloth${'<i></i>'.repeat(t.goods)}</span></div>
      </div>
      <div class="arrival">${future?`Day ${day+2} · ${future.head} head`:'Season ends'}</div>
      ${s.capacity[i]?`<div class="store">Stored <meter min="0" max="2" value="${s.stored[i]}"></meter> ${s.stored[i]}/${cap}</div>`:
        `<button data-key="${buy}" data-order="${buy}" aria-pressed="${selected}" ${legal.includes(buy)?'':'disabled'}>
          ${selected?'Buy tank':'Add tank'} · 3</button>`}
    </section>`;
  }
  el('holdOrder').setAttribute('aria-pressed',move==='-');
  el('valley').innerHTML=`
    <section class="dam"><b>${total} carriers today · drag to split</b>${gate}</section>
    <div class="waterway" aria-hidden="true">${banks(i=>`<div class="race">
      <i style="--depth:${next.upper[i].head}"></i>
      <i style="--depth:${next.middle[i].head}"></i>
      <i style="--depth:${s.middle[i].head}"></i></div>`)}</div>
    <div class="banks bins">${banks(hopper)}</div>
    <div class="stage">${caption('Sheds',day+2)}<div class="banks">${banks(mill)}</div></div>
    <div class="bridge" role="img" aria-label="${s.upper[0].bales} wool bales cross to the east loom, ${s.upper[1].bales} flax bales to the west loom">
      <svg class="cross" viewBox="0 0 200 64" aria-hidden="true">
        <defs>${['wool','flax'].map(k=>`<marker id="${k}Head" markerWidth="4" markerHeight="4" refX="2.2" refY="2" orient="auto">
          <path class="${k} head" d="M0 0 4 2 0 4z"/></marker>`).join('')}</defs>
        <path class="wool ${s.upper[0].bales?'':'empty'}" d="M46 8 L166 58" marker-end="url(#woolHead)"/>
        <path class="flax ${s.upper[1].bales?'':'empty'}" d="M154 8 L34 58" marker-end="url(#flaxHead)"/>
      </svg>${banks(crossing)}</div>
    <div class="stage weaving">${caption('Looms',day+1)}<div class="banks">${banks(loom)}</div></div>
    <div class="stage">${caption('Delivery',day)}<div class="banks">${banks(cistern)}</div></div>`;
}
// The crossing arrows leave from the base of each shed vessel, under its bale count,
// and keep their heads where the bridge drew them.
function aimCross(){
  const svg=document.querySelector('.bridge .cross');
  if(!svg)return;
  const box=svg.getBoundingClientRect(), k=Math.min(box.width/200,box.height/64);
  const x0=(box.width-200*k)/2, y0=(box.height-64*k)/2;
  svg.setAttribute('viewBox',`0 0 ${box.width} ${box.height}`);
  document.querySelectorAll('.mill .pool').forEach((pool,i)=>{
    const p=pool.getBoundingClientRect(), [hx,hy]=i?[34,58]:[166,58];
    const tail=[p.left+p.width/2-box.left,p.bottom-box.top-4].map(n=>n.toFixed(1));
    svg.querySelector(':scope>path.'+(i?'flax':'wool'))
      .setAttribute('d',`M${tail} L${(x0+hx*k).toFixed(1)} ${(y0+hy*k).toFixed(1)}`);
  });
}
addEventListener('resize',aimCross);
document.fonts?.ready.then(aimCross);
function preview(){
  const day=history.length, state=history.at(-1);
  const draft=production(state,move,day,board), hold=production(state,'-',day,board);
  guide.update({turn:day,state,towns:draft[0].towns});
  el('warning').textContent='';
  valley(state,draft,hold);
  aimCross();
  el('calendar').innerHTML=`<table><thead><tr><th>Service</th>${draft.map(d=>
    `<th class="${d.day===day+2?'due':''}">Day ${d.day}</th>`).join('')}</tr></thead>
    <tbody>${['West','East'].map((name,i)=>`<tr><th>${name}</th>${draft.map(d=>{
      const t=d.towns[i];
      return `<td><span role="img" aria-label="${t.served?'Served':'Miss'}" class="peg ${t.served?'':'red'}"></span>${t.exports?' +'+t.exports:''}</td>`;
    }).join('')}</tr>`).join('')}</tbody></table>`;
  const outcome=days=>days.at(-1).lost?'campaign ends on day '+days.at(-1).day:
    days[2].towns.map((t,i)=>(i?'East':'West')+(t.served?' served':' misses')+' (+'+t.exports+' fund'+(t.exports===1?'':'s')+')').join(' · ');
  el('hold').innerHTML=`<b>If you hold ${pair([...state.feed])}</b> · ${outcome(hold)}.`;
  const summary=days=>{
    const last=days.at(-1);
    return [days[2]?days[2].towns.filter(t=>t.served).length+' / 2':'—',last.state.cash,Math.max(...last.state.miss)];
  };
  const base=summary(hold);
  const comparison=i=>{
    if(move==='-')return '';
    const dayLabel=i&&draft.length!==hold.length?' day '+hold.at(-1).day:'';
    return 'Hold'+dayLabel+' · '+base[i];
  };
  const labels=['Served day '+(day+2),'Funds day '+draft.at(-1).day,'Streak day '+draft.at(-1).day];
  el('forecast').innerHTML=summary(draft).map((v,i)=>
    `<div>${labels[i]}<b>${v}</b>${comparison(i)}</div>`).join('');
  el('deliveries').innerHTML=`<table><thead><tr><th>Day</th><th>Cloth</th><th>Head</th><th>Service</th><th>Exports</th></tr></thead><tbody>
    ${draft.flatMap(d=>d.towns.map((t,i)=>`<tr><th>${d.day} · ${names[i]}</th>
      <td>${t.goods}/${t.goodsNeeded}</td><td>${t.head}/${t.headNeeded}</td>
      <td>${t.served?'Served':'Miss'}</td><td>+${t.exports}</td></tr>`)).join('')}</tbody></table>`;
  if(draft.at(-1).lost)el('warning').textContent='If held, this ends the campaign on day '+draft.at(-1).day+'.';
  const {split,feed}=draft[0].state;
  const choice=move==='-'?'Hold':move[0]==='s'?'Split':move[0]==='f'?'Feed':(move==='E'?'West':'East')+' tank · 3 funds';
  el('filed').textContent=`${choice} · ${split} west · ${feed[0]} wool · ${feed[1]} flax`;
  el('sign').textContent=(day===horizon?draft.at(-1):draft[0]).lost?'Sign · end campaign':'Sign release · '+day;
}

function render(){
  const state=history.at(-1), day=history.length;
  const done=state.lost||day>horizon;
  el('settings').textContent='Campaign';
  el('day').textContent=done?'Final':'Day '+day+' / 24';
  el('cash').textContent=state.cash+' / 11 funds';
  el('towns').innerHTML=!done?'':names.map((name,i)=>
    `<div><b>${i?'East':'West'} · ${name}</b> ${state.served[i]}/22 served<br>Misses ${state.miss[i]}/4 · Store ${state.stored[i]}/${state.capacity[i]}</div>`).join('');
  el('reopen').hidden=!done;
  el('supply').innerHTML=board.supply.map((s,i)=>'<span'+(i+1===day&&!done?' aria-current="step"':'')+
    '><small>Day '+(i+1)+'</small>'+s+'</span>').join('');
  const dates=base=>pair([board.phase,board.phaseF].map((phase,i)=>(base[i]+phase+3)%4+1));
  el('demand').textContent='E / F need one cloth and three head. After six services, need two cloth on days '+
    dates([2,0])+' of each four-day cycle. After twelve, need four head on days '+dates([1,3])+'.';
  el('undo').disabled=day===1;
  el('draft').hidden=el('release').hidden=done;
  el('sign').hidden=done;
  el('finish').textContent=done?(state.lost?'Four consecutive misses.':verdict(state).win?'Standard won.':'Standard missed.'):'';
  if(done)return guide.update({turn:day,done});
  el('demand').textContent+=' Raw wool / flax · '+pair(state.raw)+'.';
  move='-';

  preview();
}

function start(){
  el('setup').close();
  const choice=el('seed').valueAsNumber;
  el('start').disabled=true;
  el('desk').inert=true;
  el('error').textContent='Checking campaign…';
  const worker=new Worker('./tools/balance/deal-worker.mjs',{type:'module'});
  worker.onerror=()=>{
    el('start').disabled=false;
    el('desk').inert=false;
    el('error').textContent='Unable to check this seed.';
  };
  worker.onmessage=({data})=>{
    el('start').disabled=false;
    el('desk').inert=false;
    el('error').textContent=data.error??'';
    el('seed').value=data.board?choice:seed??0;
    if(!data.board)return;
    seed=choice;
    board=data.board;
    guide.restart();
    history=[initial(board)];
    el('desk').hidden=false;
    render();
  };
  worker.postMessage(choice);
}
el('deal').onsubmit=event=>{event.preventDefault();start();};
el('settings').onclick=()=>el('setup').showModal();
el('close').onclick=()=>el('setup').close();

function choose(choice){
  const s=history.at(-1);
  move=normalize(s,choice);
  if(!orders(s).includes(move))move='-';
  preview();
}
el('holdOrder').onclick=()=>choose('-');
el('valley').onclick=e=>{
  const btn=e.target.closest('button');
  if(!btn)return;
  const key=btn.dataset.key;
  choose(btn.dataset.order);
  el('valley').querySelector('[data-key="'+key+'"]')?.focus({preventScroll:true});
};
// Drag or tap along the dial; the nearest legal boundary wins. Arrow keys step it.
function splitAt(x){
  const track=el('valley').querySelector('.dial .track').getBoundingClientRect();
  const total=board.supply[history.length-1];
  const k=Math.max(2,Math.min(4,Math.round((x-track.left)/track.width*total)));
  if(k!==currentSplit())choose('s'+k);
}
const currentSplit=()=>+el('valley').querySelector('.dial').getAttribute('aria-valuenow');
let sliding=false;
el('valley').addEventListener('pointerdown',e=>{
  if(!e.target.closest('.dial'))return;
  sliding=true;
  e.preventDefault();
  splitAt(e.clientX);
});
document.addEventListener('pointermove',e=>{if(sliding)splitAt(e.clientX)});
for(const end of ['pointerup','pointercancel'])document.addEventListener(end,()=>{
  if(!sliding)return;
  sliding=false;
  el('valley').querySelector('.dial')?.focus({preventScroll:true});
});
el('valley').addEventListener('keydown',e=>{
  if(!e.target.closest('.dial'))return;
  const step={ArrowLeft:-1,ArrowDown:-1,ArrowRight:1,ArrowUp:1}[e.key];
  if(!step)return;
  e.preventDefault();
  const k=currentSplit()+step;
  if(k>=2&&k<=4)choose('s'+k);
  el('valley').querySelector('.dial').focus({preventScroll:true});
});
el('undo').onclick=el('reopen').onclick=()=>{history.pop();render();};
el('sign').onclick=()=>play(el('valley'),({fly,animate,at})=>{
  const prev=history.at(-1),[today]=production(prev,move,history.length,board);
  for(const bank of [0,1]){
    const edge=selector=>document.querySelectorAll(selector)[bank];
    const town=today.towns[bank],upper=prev.upper[bank];
    const tank=edge('.tank'),mill=edge('.mill'),loom=edge('.loom');
    const crossing=edge('.bridge .load');
    const drop=(start,end,art,time,count=1)=>{
      for(let i=0;i<count;i++)fly(start,end,'<i class="'+art+'"></i>',time+58*i,270);
    };
    // Today's delivery was woven before today's bales cross.
    if(prev.middle[bank].head)drop(edge('.arrivalGate'),tank,'droplet',0);
    animate(edge('.level'),[{height:prev.stored[bank]*10+'%'},{height:Math.min(98,town.head*10)+'%'}],300,0);
    at(260,()=>edge('.lamps').querySelectorAll('i').forEach((lamp,i)=>
      lamp.classList.toggle('on',i<today.state.miss[bank])));
    drop(loom,edge('.arrivalGate'),'bolt',155,prev.middle[bank].cloth);
    drop(crossing,document.querySelectorAll('.loom')[1-bank],'bundle',353,upper.bales);
    animate(crossing,[{opacity:1},{opacity:0}],95,353);
    animate(edge('.arrivalGate'),[{scale:'1 0'},{scale:'1 1',offset:.28},{scale:'1 0'}],255);
    if(!prev.middle[bank].head)edge('.arrivalGate').hidden=true;
    drop(document.querySelector('.dial .lever'),mill,'droplet',614);
    for(const [node,amount,to,start] of [[loom,upper.head,today.state.middle[bank].head,505],
      [mill,2*today.state.upper[bank].carriers,today.state.upper[bank].head,765]]){
      animate(node.querySelector('.stream'),[{height:amount*10+'%'},{height:to*10+'%'}],210,start);
    }
  }
  document.querySelectorAll('.race i').forEach(n=>animate(n,[
    {backgroundPosition:'0 0',opacity:.4},{opacity:1},{backgroundPosition:'0 100px',opacity:.4}
  ],900));
},()=>{
  history.push(step(history.at(-1),move,history.length,board));
  render();
});
start();
