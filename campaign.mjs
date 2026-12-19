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

function raceWidths(state,forecast,bank){
  return [forecast.upper[bank].head,forecast.middle[bank].head,state.middle[bank].head]
    .map(head=>Math.min(95,head*12)+'%');
}

// Like the valley, the furthest release is at the top and today's is at the bottom.
const needRow=({day,towns},i)=>{
  const t=towns[i], short=bad=>bad?' class="short"':'';
  return `<div>Day ${day} · <span${short(t.head<t.headNeeded)}>${t.headNeeded} head</span> · <span${short(t.goods<t.goodsNeeded)}>${t.goodsNeeded} cloth</span></div>`;
};
const schedule=(days,i)=>days.slice(0,3).reverse().map(d=>needRow(d,i)).join('');
const serviceRow=({day,towns},due)=>`<tr><th scope="row" class="${day===due?'due':''}">Day ${day}</th>${towns.map(t=>
  `<td><span role="img" aria-label="${t.served?'Served':'Miss'}" class="peg ${t.served?'':'red'}"></span>${t.exports?' +'+t.exports:''}</td>`
).join('')}</tr>`;
const deliveryRows=({day,towns})=>towns.map((t,i)=>`<tr class="${day%2?'shaded':''}"><th scope="row">${day} · ${names[i]}</th>
  <td>${t.goods}/${t.goodsNeeded}</td><td>${t.head}/${t.headNeeded}</td>
  <td>${t.served?'Served':'Miss'}</td><td>+${t.exports}</td></tr>`).join('');
const bundles=n=>'<i class="bundle"></i>'.repeat(n);
const baleLabel=n=>n===1?'bale':'bales';
const carriers=(total,split)=>Array.from({length:total},(_,k)=>`<i class="${k<split?'west':'east'}"></i>`).join('');
const boundary=(k,total)=>100*k/total+'%';
const height=n=>Math.min(98,n*10)+'%';

// A single vertical slice through time. Each row belongs to a different release.
function valley(s,days){
  const {day,state:next,towns}=days[0];
  const banks=fn=>[0,1].map(fn).join('');
  const caption=(text,arrival)=>`<b class="tag">${text} · day <span class="days"><span>${arrival}</span></span></b>`;
  // The split is one lever across a row of carriers. Only boundaries 2 to 4 can be chosen.
  const total=board.supply[day-1];
  const gate=`<div class="dial" data-key="dial" role="slider" tabindex="0" aria-label="Carriers sent west"
      aria-valuemin="2" aria-valuemax="4" aria-valuenow="${next.split}"
      aria-valuetext="${next.split} west, ${total-next.split} east">
    <span class="side">West<b>${next.split}</b></span>
    <span class="track"><span class="pips">${carriers(total,next.split)}</span>${next.split!==s.split?`<i class="was" style="left:${boundary(s.split,total)}" aria-hidden="true"></i>`:''}
      <i class="lever" style="left:${boundary(next.split,total)}" aria-hidden="true"></i></span>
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
    // The vessel shows the water arriving; the red badge beside it is what the bales or cloth
    // take, so the water passed on is vessel minus badge. Every number is always present,
    // so the Sign animation has somewhere to land.
    const used=initial-head;
    const word=unit==='cloth'?'cloth':baleLabel(goods);
    return `<div class="${kind} plaque ${i?'east':'west'}">
      <div class="vessel">
        <span class="n-head" aria-label="${initial} head arriving">${initial}</span>
        <div class="pool" aria-hidden="true"><span class="stream" style="height:${initial*10}%"></span></div>
        <span class="n-used" ${used>0?'':'data-none'} aria-label="${used} head used">−${used}</span>
      </div>
      <div class="goods"><span class="n-count" aria-label="${goods}">${goods}</span><b>${word}</b></div></div>`;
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
    return `<span class="load ${i?'east':'west'} ${n?'':'empty'}">${bundles(n)}</span>`;
  }
  function cistern(i){
    const t=towns[i];
    const lamps=Array.from({length:4},(_,j)=>`<i class="${s.miss[i]>j?'on':''}"></i>`).join('');
    return `<section class="cistern ${t.served?'':'missed'}">
      <b>${i?'East':'West'} · <span class="served">${s.served[i]}</span>/22 <span class="lamps" aria-label="${s.miss[i]} consecutive misses">${lamps}</span></b>
      <i class="arrivalGate"></i><div class="readout" role="img" aria-label="${t.head} head and ${t.goods} cloth delivered">
        <div class="tank" aria-hidden="true"><div class="well">
          <div class="level" style="height:${height(t.head)}"></div>
          <i class="need" style="bottom:${height(t.headNeeded)}"></i>
        </div><span class="n-head">${t.head}</span></div>
        <div class="goods" aria-hidden="true"><span class="n-count">${t.goods}</span><b>cloth</b></div>
      </div>
      <div class="needs"><div class="days">${schedule(days,i)}</div></div>
    </section>`;
  }
  el('valley').innerHTML=`
    <section class="dam"><b><span class="total">${total}</span> carriers today · drag to split</b>${gate}</section>
    <div class="waterway" aria-hidden="true">${banks(i=>`<div class="race">
      ${raceWidths(s,next,i).map(width=>`<i style="width:${width}"></i>`).join('')}</div>`)}</div>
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
    <div class="stage">${caption('Delivery',day)}<div class="banks">${banks(cistern)}</div></div>
    <button class="wheel" aria-label="Turn the wheel to sign release ${day}"><span aria-hidden="true"></span></button>`;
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
  valley(state,draft);
  aimCross();
  showOrder(state,move,draft,hold);
}
function showOrder(state,move,draft,hold){
  const {day}=draft[0], legal=orders(state);
  // Tanks are bought below the board, out of the default view.
  el('tanks').innerHTML=[0,1].map(i=>{
    const buy=names[i], side=i?'East':'West';
    return state.capacity[i]?`<div class="store">${side} tank <meter min="0" max="2" value="${state.stored[i]}"></meter> ${state.stored[i]}/${state.capacity[i]}</div>`:
      `<button data-order="${buy}" aria-pressed="${move===buy}" ${legal.includes(buy)?'':'disabled'}>${side} · ${move===buy?'Buy tank':'Add tank'} · 3</button>`;
  }).join('');
  el('holdOrder').setAttribute('aria-pressed',move==='-');
  el('warning').textContent='';
  const dates=draft.slice().reverse();
  el('calendar').innerHTML=`<table><thead><tr><th>Service</th><th>West</th><th>East</th></tr></thead>
    <tbody class="days">${dates.map(d=>serviceRow(d,day+2)).join('')}</tbody></table>`;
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
    `<div>${labels[i]}<b>${v}</b><span class="comparison">${comparison(i)}</span></div>`).join('');
  el('deliveries').innerHTML=`<table><thead><tr><th>Day</th><th>Cloth</th><th>Head</th><th>Service</th><th>Exports</th></tr></thead>
    <tbody class="days">${dates.map(deliveryRows).join('')}</tbody></table>`;
  if(draft.at(-1).lost)el('warning').textContent='If held, this ends the campaign on day '+draft.at(-1).day+'.';
  const {split,feed}=draft[0].state;
  const choice=move==='-'?'Hold':move[0]==='s'?'Split':move[0]==='f'?'Feed':(move==='E'?'West':'East')+' tank · 3 funds';
  el('orderText').textContent=`${choice} · ${split} west · ${feed[0]} wool · ${feed[1]} flax`;
  el('signText').textContent=(day===horizon?draft.at(-1):draft[0]).lost?'Sign · end campaign':'Sign release · '+day;
}

function showDay(state,day){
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
  if(!done)el('demand').textContent+=' Raw wool / flax · '+pair(state.raw)+'.';
  return done;
}

function render(){
  const state=history.at(-1), day=history.length;
  const done=showDay(state,day);
  if(done)return guide.update({turn:day,done});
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
el('tanks').onclick=e=>{const btn=e.target.closest('button');if(btn)choose(btn.dataset.order);};
el('valley').onclick=e=>{
  const btn=e.target.closest('button');
  if(!btn)return;
  // The painted wheel between the towns signs the release, like the Sign button.
  if(btn.classList.contains('wheel'))return el('sign').click();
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
// Signing moves every number one row down the valley, in the order the water runs:
// looms deliver to the towns, bales cross to the far looms, then the dam fills the sheds.
el('sign').onclick=()=>{
  const prev=history.at(-1), day=history.length, [today]=production(prev,move,day,board);
  const after=today.state;
  const result=step(prev,move,day,board);
  let coming=null,ahead=null;
  if(!after.lost&&day<horizon)[ahead]=coming=production(after,'-',day+1,board);
  play(el('valley'),({fly,animate,at})=>{
    // Reach the last spoke pose before fading it into the painting.
    animate(el('valley').querySelector('.wheel span'),[
      {backgroundPosition:'0% 0',opacity:1,easing:'steps(16, end)'},
      {backgroundPosition:'100% 0',opacity:1,offset:.97},
      {backgroundPosition:'100% 0',opacity:0}
    ],950,0,'none');
    const all=selector=>[...document.querySelectorAll(selector)];
    const set=(node,text)=>{node.textContent=text;node.toggleAttribute('data-none',text==='−0');node.style.opacity='';};
    // A solid copy travels with no fading: the original vanishes as it leaves, and the
    // destination takes its value as it lands. Water carries its new value from the start;
    // cloth and its water cost change, if they change, only on arrival.
    const travel=(from,to,cls,text,time,length,arrive=text)=>{
      if(!from||!to)return;
      fly(from,to,`<span class="${cls}">${text}</span>`,time,length);
      const piece=document.body.lastElementChild;
      piece.getAnimations().forEach(a=>a.cancel());
      piece.style.opacity='0';
      const a=from.getBoundingClientRect(), b=to.getBoundingClientRect();
      const dx=b.x+b.width/2-a.x-a.width/2, dy=b.y+b.height/2-a.y-a.height/2;
      at(time,()=>{piece.style.opacity='';from.style.opacity='0';});
      animate(piece,[{transform:'translate(0,0)'},{transform:`translate(${dx}px,${dy}px)`}],length,time);
      at(time+length,()=>{set(to,String(arrive));piece.remove();});
    };
    // Icons glide without fading and shrink into where they land.
    const glide=(from,to,html,time,length)=>{
      if(!from||!to)return;
      fly(from,to,html,time,length);
      const piece=document.body.lastElementChild;
      piece.getAnimations().forEach(a=>a.cancel());
      piece.style.opacity='0';
      const a=from.getBoundingClientRect(), b=to.getBoundingClientRect();
      const move=`translate(${b.x+b.width/2-a.x-a.width/2}px,${b.y+b.height/2-a.y-a.height/2}px)`;
      at(time,()=>{piece.style.opacity='';});
      animate(piece,[{transform:'translate(0,0)'},{transform:move,offset:.85},{transform:move+' scale(.2)'}],length,time);
      at(time+length,()=>piece.remove());
    };
    // Swap labels at the dimmest point, keeping their painted backgrounds in place.
    const change=(nodes,time,update,low=0,length=500)=>{
      for(const node of nodes)
        animate(node,[{},{opacity:low,offset:.4},{opacity:low,offset:.6},{}],length,time-length/2,'none');
      at(time,update);
    };
    // The bottom-aligned frame holds the incoming day just above its top edge.
    // A shortened forecast simply lets the oldest day leave without adding another.
    const slideDays=(frame,incoming,time,rows=1)=>{
      if(incoming)frame.insertAdjacentHTML('afterbegin',incoming);
      for(const row of frame.children)
        animate(row,[{transform:'translateY(0)'},{transform:`translateY(${100*rows}%)`}],650,time);
    };
    // Fade without a forwards fill, so a later set() can show the node again.
    const fade=(node,time,length=600)=>{
      if(!node)return;
      animate(node,[{opacity:getComputedStyle(node).opacity},{opacity:0}],length,time,'none');
      at(time+50,()=>{node.style.opacity='0';});
    };
    const fill=(node,from,to,time,length)=>node&&animate(node,[{height:from*10+'%'},{height:to*10+'%'}],length,time);
    if(ahead){
      // Advance each date with its delivery, from the towns back up to the dam.
      const [sheds,looms,delivery]=all('.tag .days');
      const slideDate=(frame,date,time)=>{
        const incoming=`<span>${date}</span>`;
        slideDays(frame,incoming,time);
        at(time+700,()=>frame.innerHTML=incoming);
      };
      slideDate(delivery,ahead.day,1650);
      slideDate(looms,ahead.day+1,2950);
      slideDate(sheds,ahead.day+2,3650);

      const total=board.supply[day], split=after.split;
      fade(document.querySelector('.dial .was'),3700,300);
      if(total!==board.supply[day-1]){
        const count=document.querySelector('.dam .total'), east=document.querySelector('.dial .side:last-child b');
        const pips=document.querySelector('.dial .pips'), lever=document.querySelector('.dial .lever');
        change([count,east,pips],4000,()=>{
          count.textContent=total;
          east.textContent=total-split;
          pips.innerHTML=carriers(total,split);
        });
        animate(lever,[{left:lever.style.left},{left:boundary(split,total)}],500,3750);
      }

      // Preview the same Hold order render() will show. Only play's completion commits it.
      slideDays(document.querySelector('#calendar .days'),coming[3] && serviceRow(coming[3]),3600);
      slideDays(document.querySelector('#deliveries .days'),coming[3] && deliveryRows(coming[3]),3600,2);
      const fields=all('#day, #signText, #warning, #forecast, #hold');
      if(after.cash!==prev.cash)fields.push(el('cash'));
      if(move!=='-')fields.push(el('orderText'));
      if(names.includes(move)||after.stored.some((n,i)=>n!==prev.stored[i]))fields.push(el('tanks'));
      if(day===1)animate(el('undo'),[{opacity:getComputedStyle(el('undo')).opacity},{opacity:1}],500,4050);
      change(fields,4300,()=>{
        const warning=el('warning'), hadWarning=!!warning.textContent;
        showDay(after,ahead.day);
        showOrder(after,'-',coming,coming);
        // Make space gradually when the new forecast first reaches a loss.
        if(!hadWarning && warning.textContent)
          animate(warning,[{height:'0px',marginBlock:'0px',paddingBlock:'0px'},
            {height:warning.getBoundingClientRect().height+'px'}],350,0,'none');
      },.5);
    }else{
      // The final score replaces the whole board, including its layout.
      change([document.querySelector('main')],4250,()=>showDay(result,day+1),0,900);
    }
    for(const bank of [0,1]){
      const mill=all('.mill')[bank], loom=all('.loom')[bank], far=all('.loom')[1-bank];
      const town=all('.cistern')[bank], tank=town.querySelector('.tank');
      const part=(node,cls)=>node.querySelector('.'+cls);
      const cut=today.towns[bank], next=ahead?.towns[bank];

      // 1 · Today's delivery lands. 0–900
      if(prev.middle[bank].head)glide(town.querySelector('.arrivalGate'),tank,'<i class="droplet"></i>',0,600);
      animate(town.querySelector('.arrivalGate'),[{scale:'1 0'},{scale:'1 1',offset:.28},{scale:'1 0'}],700);
      animate(town.querySelector('.level'),[{height:height(prev.stored[bank])},{height:height(cut.head)}],600,150);
      at(800,()=>{
        town.querySelectorAll('.lamps i').forEach((lamp,i)=>lamp.classList.toggle('on',i<after.miss[bank]));
        town.querySelector('.served').textContent=after.served[bank];
      });
      const marker=town.querySelector('.need');
      fade(marker,0,250);

      // 2 · The looms' water and cloth flow down to the towns. 900–2000
      const loomCloth=part(loom,'n-count').textContent;
      travel(part(loom,'n-head'),part(town,'n-head'),'n-head',next?next.head:part(loom,'n-head').textContent,900,1100);
      travel(part(loom,'n-count'),part(town,'n-count'),'n-count',loomCloth,900,1100,next?next.goods:loomCloth);
      fade(part(loom,'n-used'),900);
      // Yesterday's delivered numbers fade out while today's come down.
      fade(part(town,'n-head'),900,800);
      fade(part(town,'n-count'),900,800);
      fill(part(loom,'stream'),prev.upper[bank].head,0,900,900);
      if(next){
        const need=town.querySelector('.needs .days');
        slideDays(need,coming[2] && needRow(coming[2],bank),1650);
        at(2350,()=>need.innerHTML=schedule(coming,bank));
        animate(town.querySelector('.level'),[{height:height(cut.head)},{height:height(next.head)}],600,1400);
        at(2000,()=>{
          town.classList.toggle('missed',!next.served);
          marker.style.bottom=height(next.headNeeded);
        });
        animate(marker,[{opacity:0},{opacity:1}],400,2000);
      }

      // 3 · Shed water leaves net of its bales and arrives at its own loom;
      //     bales and the loom's water cost cross the bridge. 2100–3500
      const upper=after.upper[bank];
      travel(part(mill,'n-head'),part(loom,'n-head'),'n-head',upper.head,2100,1100);
      fill(part(mill,'stream'),2*upper.carriers,0,2100,900);
      fill(part(loom,'stream'),0,upper.head,2600,700);
      const crossing=all('.bridge .load')[bank];
      for(let i=0;i<prev.upper[bank].bales;i++)glide(crossing,far,bundles(1),2150+90*i,1000);
      at(2150,()=>crossing.style.opacity='0');
      const cloth=ahead?ahead.state.middle[1-bank].cloth:upper.bales;
      travel(part(mill,'n-count'),part(far,'n-count'),'n-count',upper.bales,2200,1300,cloth);
      if(upper.bales)travel(part(mill,'n-used'),part(far,'n-used'),'n-used','−'+upper.bales,2200,1300,'−'+cloth);
      else at(3500,()=>set(part(far,'n-used'),'−0'));

      // 4 · Restock the crossing, then refill the sheds. 3500–4600
      if(ahead){
        const arrow=all('.cross > path')[bank];
        const empty=upper.bales===0;
        if(arrow.classList.contains('empty')!==empty)
          change([arrow],3500,()=>arrow.classList.toggle('empty',empty));
        at(3500,()=>{
          crossing.innerHTML=bundles(upper.bales);
          crossing.classList.toggle('empty',empty);
        });
        animate(crossing,[{opacity:0},{opacity:1}],500,3500);
        const fresh=ahead.state.upper[bank];
        const label=mill.querySelector('.goods b'), word=baleLabel(fresh.bales);
        if(label.textContent!==word)change([label],4000,()=>label.textContent=word);
        glide(document.querySelector('.dial .lever'),mill,'<i class="droplet"></i>',3700,600);
        fill(part(mill,'stream'),0,2*fresh.carriers,3900,600);
        // The new shed numbers fade in as the water fills.
        const appear=(node,text)=>{
          at(4000,()=>{set(node,text);node.style.opacity='0';});
          animate(node,[{opacity:0},{opacity:1}],600,4000,'none');
          at(4020,()=>{node.style.opacity='';});
        };
        appear(part(mill,'n-head'),String(2*fresh.carriers));
        appear(part(mill,'n-used'),'−'+fresh.bales);
        appear(part(mill,'n-count'),String(fresh.bales));
      }
    }
    all('.race').forEach((race,bank)=>{
      const widths=ahead && raceWidths(after,ahead.state,bank);
      [...race.children].forEach((stream,i)=>{
        // Travel six texture tiles downstream and land at the resting position.
        animate(stream,[{backgroundPosition:'0 calc(-6 * var(--tile-height))'},{opacity:1},{backgroundPosition:'0 0'}],4600);
        if(widths && widths[i]!==stream.style.width)
          animate(stream,[{width:stream.style.width},{width:widths[i]}],700,3700);
      });
    });
  },()=>{
    history.push(result);
    render();
  },4800);
};
start();
