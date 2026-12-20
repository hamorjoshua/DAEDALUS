import {play,playbackPace} from './interaction.mjs';
import {initial,orders,step,normalize,reverseOrder,verdict,horizon} from './tools/balance/game.mjs';
import {production} from './tools/balance/forecast.mjs';
import {createTips} from './tips.mjs';
import {hintsFor} from './hints.mjs';
import {createTerms} from './terms.mjs';
import {glossary} from './glossary.mjs';

import {installAtlas,map,level as tier,mapHints,goal,funds} from './atlas.mjs';
import {showFlows,flowToggle} from './overlay.mjs';
import {gateButtons,lockView,raceView,advanceRoutes,parcel,fibre,tenths,hamletNeed,bakeOf} from './routes.mjs';

const falls=map.id==='falls', streams=map.id==='streams';
if(falls)createTerms(glossary);
const guide=createTips(falls?'DAEDALUS':'DAEDALUS.'+map.id,falls?hintsFor(tier):mapHints);
installAtlas(start);
// The overlay switches sit below the board with the tanks, off the initial play screen.
document.getElementById('tanks').insertAdjacentHTML('afterend',flowToggle());
const el=id=>document.getElementById(id);
const names=map.towns.map((_,i)=>'EFG'[i]);
const townLabel=i=>falls?names[i]:map.towns[i].name.slice(0,3);
const banks=fn=>map.banks.map((_,i)=>fn(i)).join('');
const pair=values=>values.join(' / ');
let seed,board,history;

// Like the valley, the furthest release is at the top and today's is at the bottom.
const needRow=({day,towns},i)=>{
  const t=towns[i], short=bad=>bad?' class="short"':'';
  if(streams)return `<div aria-label="Day ${day}, ${t.headNeeded} head, ${t.goodsNeeded} bread">D${day} · <span${short(t.head<t.headNeeded)}>${t.headNeeded} H</span> · <span${short(t.goods<t.goodsNeeded)}>${t.goodsNeeded} B</span></div>`;
  if(!t.goodsNeeded)return `<div>Day ${day} · <span${short(t.head<t.headNeeded)}>${t.headNeeded} head</span></div>`;
  return `<div>Day ${day} · <span${short(t.head<t.headNeeded)}>${t.headNeeded} head</span> · <span${short(t.goods<t.goodsNeeded)}>${t.goodsNeeded} cloth</span></div>`;
};
const schedule=(days,i)=>days.filter(d=>d.towns[i]).slice(0,map.tail+1).reverse().map(d=>needRow(d,i)).join('');
const serviceRow=({day,towns},due)=>`<tr><th scope="row" class="${day===due?'due':''}">Day ${day}</th>${names.map((_,i)=>{
  const t=towns[i];
  if(!t)return '<td>—</td>';
  return `<td><span role="img" aria-label="${t.served?'Served':'Miss'}" class="peg ${t.served?'':'red'}"></span>${t.exports?' +'+t.exports:''}</td>`;
}).join('')}</tr>`;
const deliveryRows=({day,towns})=>towns.map((t,i)=>`<tr class="${day%2?'shaded':''}"><th scope="row">${day} · ${townLabel(i)}</th>
  <td>${t.goods}/${t.goodsNeeded}</td><td>${t.head}/${t.headNeeded}</td>
  <td>${t.served?'Served':'Miss'}</td><td>+${t.exports}</td></tr>`).join('');
const carriers=(total,split)=>Array.from({length:total},(_,k)=>`<i class="${k<split?'west':'east'}"></i>`).join('');
const boundary=(k,total)=>100*k/total+'%';
const height=n=>Math.min(98,n*10)+'%';
// The Hamlet cistern reads full at its need of two head.
const townHeight=(n,i)=>i===0&&hamletNeed?tenths(n,hamletNeed)*10+'%':height(n);

// A bay stays in place even at zero. Only the icon and quantity move.
function storage(n,unit,kind=''){
  const label=n+kind+' '+unit+((unit==='bale'||unit==='sack')&&n!==1?'s':'');
  return `<div class="goods" role="img" aria-label="${label}" title="${label}">
    ${parcel(unit,n,kind)}</div>`;
}
function stock(i,n){
  const label=map.inputs[i]+' in reserve: '+n+' of 4';
  return `<b role="img" aria-label="${label}" title="${label}">${n}/4</b>`;
}

// The same rotation runs through a release and pauses when the mill stalls.
const millTurn=()=>document.querySelector('.waterwheel')?.getAnimations?.({subtree:true})
  .find(animation=>animation.animationName==='mill-turn');

// A single vertical slice through time. Each row belongs to a different release.
function valley(s,days){
  const {day,state:next,towns}=days[0];

  const caption=(text,arrival)=>`<b class="tag">${text} · day <span class="date">${arrival}</span></b>`;
  // The split is one lever across a row of carriers. Only boundaries 2 to 4 can be chosen.
  const total=board.supply[day-1];
  const gate=streams?gateButtons(total,next.split,day,s.gateWait):`<div class="dial" data-key="dial" role="slider" tabindex="0" aria-label="Carriers sent west"
      aria-valuemin="2" aria-valuemax="4" aria-valuenow="${next.split}"
      aria-valuetext="${next.split} west, ${total-next.split} east">
    <span class="side">West<b>${next.split}</b></span>
    <span class="track"><span class="pips">${carriers(total,next.split)}</span>${next.split!==s.split?`<i class="was" style="left:${boundary(s.split,total)}" aria-hidden="true"></i>`:''}
      <i class="lever" style="left:${boundary(next.split,total)}" aria-hidden="true"></i></span>
    <span class="side">East<b>${total-next.split}</b></span></div>`;
  function hopper(i){
    const name=map.inputs[i];
    const buttons=[0,1,2].map(n=>{
      const feed=[...next.feed];
      feed[i]=String(n);
      // Orders with fewer than two total inputs do not exist.
      if(+feed[1-i]+n<2)feed[1-i]=String(2-n);
      return `<button data-key="${i}-${n}" data-order="f${feed.join('')}" aria-pressed="${+next.feed[i]===n}"
        aria-label="${name} ${n}, sets ${feed[0]} ${map.inputs[0].toLowerCase()} and ${feed[1]} ${map.inputs[1].toLowerCase()}">${n}</button>`;
    }).join('');
    return `<div class="bin" role="group" aria-label="${name} input">${stock(i,s.raw[i])}<div>${buttons}</div></div>`;
  }
  // Both banks share a scale. A five-carrier eastern release can start at ten.
  function pool(kind,i,goods,head,initial,unit){
    // The vessel shows the water arriving; the red badge on its lower rim is what the bales or cloth
    // take, so the water passed on is vessel minus badge. Every number is always present,
    // so the Sign animation has somewhere to land.
    const used=initial-head;
    const waterOnly=kind==='loom'&&!map.towns[i].goods;
    return `<div class="${kind} plaque ${map.banks[i].toLowerCase()}">
      <div class="vessel">
        <span class="n-head" aria-label="${initial} head arriving">${initial}</span>
        <div class="pool" aria-hidden="true"><span class="stream" style="height:${tenths(initial,kind==='loom'&&i===0?hamletNeed:0)*10}%"></span></div>
        <span class="n-used" ${used>0?'':'data-none'} aria-label="${used} head used">−${used}</span>
      </div>
      ${waterOnly?'':storage(goods,unit,kind==='mill'&&unit==='bale'?fibre(i):'')}</div>`;
  }
  function mill(i){
    const u=next.upper[i];
    return pool('mill',i,u.bales??u.sacks,u.head,map.water*u.carriers,map.product);
  }
  function loom(i){
    const l=next.middle[i];
    const water=falls?s.upper[i].head:l.head+(l.flour??0);
    return pool('loom',i,l.cloth,l.head,water,streams?'flour':'cloth');
  }
  function cistern(i){
    // The glass shows the head arriving. On the Three Streams baking costs one head
    // per loaf, so the level and the need mark use what is left after baking.
    const t=towns[i],bake=bakeOf(t);
    const lamps=Array.from({length:4},(_,j)=>`<i class="${s.miss[i]>j?'on':''}"></i>`).join('');
    return `<section class="cistern ${t.served?'':'missed'}">
      <span class="lamps" role="img" aria-label="${s.miss[i]} consecutive misses">${lamps}</span>
      <b><span>${map.towns[i].name}</span> <span><span class="served">${s.served[i]}</span>/${goal}</span></b>
      <div class="readout">
        <div class="tank" role="img" aria-label="${t.head+bake} head delivered${bake?`, ${bake} baked, ${t.head} left`:''}, ${t.headNeeded} needed"><div class="well">
          <div class="level" style="height:${townHeight(t.head,i)}"></div>
          <i class="need" style="bottom:${townHeight(t.headNeeded,i)}"></i>
        </div><span class="n-head">${t.head+bake}</span>${streams?`<span class="n-used" ${bake?'':'data-none'}>−${bake}</span>`:''}</div>
        ${map.towns[i].goods?storage(t.goods,map.output):''}
      </div>
    </section>`;
  }
  el('requirements').innerHTML=banks(i=>`<section class="needs">
    <b>${map.towns[i].name}</b><div class="days">${schedule(days,i)}</div>
  </section>`);
  // The fullery is redrawn with each preview. Keep the paddle angle
  // through order changes, stalls and the last frame of a release.
  const angleTime=map.yard && millTurn()?.currentTime;
  el('valley').innerHTML=`
    <section class="dam">${streams?'':`<b><span class="total">${total}</span> carriers · drag to split</b>`}${gate}</section>
    ${map.inputs?`<div class="banks bins">${banks(hopper)}</div>`:''}
    <div class="stage upper">${caption(map.upper,day+2)}<div class="banks">${banks(mill)}</div></div>
    ${streams?lockView(s,next):''}
    <div class="stage weaving">${caption(map.middle,day+1)}<div class="banks">${map.yard?loom(0)+raceView(next)+loom(1):banks(loom)}</div></div>
    <div class="stage delivery">${caption('Delivery',day)}<div class="banks">${banks(cistern)}</div></div>`;
  // Tie the ripples to the page clock. Rebuilding the glasses after a draft
  // or a release must not jump the surface of every pool back to its start.
  for(const animation of el('valley').getAnimations?.({subtree:true})??[]){
    if(animation.animationName==='current')animation.startTime=0;
  }
  if(angleTime){
    const rotor=millTurn();
    if(rotor)rotor.currentTime=angleTime;
  }
}

// The preview rebuilds the board. Carry the lock from its last visible position
// to the new receiving mill, leaving the date clear while it crosses.
function slideLock(from,waterHeight){
  const duration=360*playbackPace();
  if(!from?.width||!duration)return;
  const lock=document.querySelector('.reverse');
  const dx=from.left-lock.getBoundingClientRect().left;
  if(Math.abs(dx)<1)return;
  lock.animate([{transform:`translateX(${dx}px)`},{transform:'translateX(0)'}],
    {duration,easing:'ease-in-out'});
  // Drain during the crossing. Cancelling the draft restores the water
  // from its current height, even if the first slide is still playing.
  lock.querySelector('.stream').animate([{height:waterHeight+'px'},{}],
    {duration,easing:'ease-in-out'});
  for(const count of lock.querySelectorAll('.n-head,.parcel')){
    count.animate([{opacity:0},{opacity:0,offset:.4},{opacity:1}],duration);
  }
  document.querySelector('.weaving .tag').animate([
    {opacity:1},{opacity:0,offset:.18},{opacity:0,offset:.82},{opacity:1}
  ],duration);
  document.querySelector('.flows')?.animate([{opacity:0},{opacity:0,offset:.8},{opacity:1}],duration);
}

// Keep the reversal separate so Undo leaves the latest gate choice in place.
const draftOrder=turn=>turn.reversing?reverseOrder(turn.move):turn.move;
function preview(){
  const day=history.length, turn=history.at(-1), {state}=turn, move=draftOrder(turn);
  const draft=production(state,move,day,board), hold=production(state,'-',day,board);
  guide.update({turn:day,state,towns:draft[0].towns});
  const lock=streams&&document.querySelector('.reverse');
  const from=lock&&lock.getBoundingClientRect();
  const waterHeight=lock&&lock.querySelector('.stream').getBoundingClientRect().height;
  valley(state,draft);
  showFlows(state,draft);
  if(from)slideLock(from,waterHeight);
  showOrder(state,move,draft,hold);
}
function showOrder(state,move,draft,hold){
  const {day}=draft[0], legal=orders(state);
  const reversing=state.ccw!==draft[0].state.ccw;
  el('undo').disabled=day===1&&!reversing;
  el('undo').setAttribute('aria-label',reversing?'Undo lock reversal':'Undo last release');
  el('holdOrder').disabled=reversing;
  // Tanks are bought below the board, out of the default view.
  el('tanks').innerHTML=names.map((buy,i)=>{
    const side=map.towns[i].name;
    return state.capacity[i]?`<div class="store">${side} tank <meter min="0" max="2" value="${state.stored[i]}"></meter> ${state.stored[i]}/${state.capacity[i]}</div>`:
      `<button data-order="${buy}" aria-pressed="${move===buy}" ${!reversing&&legal.includes(buy)?'':'disabled'}>${side} · ${move===buy?'Buy tank':'Add tank'} · 3</button>`;
  }).join('');
  el('holdOrder').setAttribute('aria-pressed',move==='-');
  el('warning').textContent='';
  const dates=draft.slice().reverse();
  el('calendar').innerHTML=`<table><thead><tr><th>Service</th>${map.towns.map(t=>'<th>'+t.name+'</th>').join('')}</tr></thead>
    <tbody class="days">${dates.map(d=>serviceRow(d,day+2)).join('')}</tbody></table>`;
  const outcome=days=>days.at(-1).lost?'campaign ends on day '+days.at(-1).day:
    days[2].towns.map((t,i)=>map.towns[i].name+(t.served?' served':' misses')+' (+'+t.exports+' fund'+(t.exports===1?'':'s')+')').join(' · ');
  el('hold').innerHTML=`<b>If you hold ${streams?map.banks[state.split]:pair([...state.feed])}</b> · ${outcome(hold)}.`;
  const summary=days=>{
    const last=days.at(-1);
    return [days[2]?days[2].towns.filter(t=>t.served).length+' / '+names.length:'—',last.state.cash,Math.max(...last.state.miss)];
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
  el('deliveries').innerHTML=`<table><thead><tr><th>Day</th><th>${streams?'Bread':'Cloth'}</th><th>Head</th><th>Service</th><th>Exports</th></tr></thead>
    <tbody class="days">${dates.map(deliveryRows).join('')}</tbody></table>`;
  if(draft.at(-1).lost)el('warning').textContent='If held, this ends the campaign on day '+draft.at(-1).day+'.';
  const {split,feed}=draft[0].state;
  const choice=move==='-'?'Hold':move==='r'?'Reverse':move[0]==='s'?'Split':move[0]==='f'?'Feed':map.towns[names.indexOf(move)].name+' tank · 3 funds';
  const input=i=>`<i class="fibre${fibre(i)}" role="img" aria-label="${map.inputs[i]}"></i> ${feed[i]}`;
  el('orderText').innerHTML=streams?`${choice} · ${map.banks[split]} gate · ${pair(draft[0].state.upper.map(p=>p.carriers))}`:
    `${choice} · ${split} west · ${input(0)} · ${input(1)}`;
  if(reversing){
    const {head,sacks}=hold[0].state.lock;
    const gate=split===state.split?'':map.banks[split]+' gate + ';
    el('orderText').textContent=`${gate}Reverse · spill ${head} head + ${sacks} sack${sacks===1?'':'s'}`;
  }else if(state.gateWait&&day+state.gateWait>horizon){
    el('orderText').textContent=`${choice} · ${map.banks[split]} gate locked through the last release`;
  }
  el('signText').textContent=(day===horizon?draft.at(-1):draft[0]).lost?'Sign · end campaign':'Sign release · '+day;
}

function showDay(state,day){
  const done=state.lost||day>horizon;
  el('settings').textContent='Campaign';
  el('day').textContent=(done?'Final':'Day '+day+' / 24')+' · '+tier[0].toUpperCase()+tier.slice(1);
  el('cash').textContent=state.cash+' / '+funds+' funds';
  el('towns').innerHTML=!done?'':names.map((name,i)=>
    `<div><b>${map.towns[i].name}${falls?' · '+name:''}</b> ${state.served[i]}/${goal} served<br>Misses ${state.miss[i]}/4 · Store ${state.stored[i]}/${state.capacity[i]}</div>`).join('');
  el('reopen').hidden=!done;
  el('supply').innerHTML=board.supply.map((s,i)=>'<span'+(i+1===day&&!done?' aria-current="step"':'')+
    '><small>Day '+(i+1)+'</small>'+s+'</span>').join('');
  el('demand').textContent=map.towns.map((t,i)=>{
    const phase=[board.phase,board.phaseF,board.phase+board.phaseF][i];
    const date=d=>(d+phase+3)%4+1;
    return t.name+' needs '+t.head+' head'+(t.goods?' and '+t.goods+' '+map.output:'')+'. '+
      (t.goodsDay!=null?'After six services, double goods on day '+date(t.goodsDay)+' of each four-day cycle. ':'')+
      (t.headDay!=null?'After twelve, add one head on day '+date(t.headDay)+'. ':'');
  }).join('');
  el('draft').hidden=el('release').hidden=el('demand-calendar').hidden=done;
  el('clock').querySelector('a').hidden=done;
  el('finish').textContent=done?(state.lost?'Four consecutive misses.':tier[0].toUpperCase()+tier.slice(1)+(verdict(state,tier).win?' won.':' missed.')):'';
  if(!done&&map.inputs)el('demand').textContent+=' Raw '+(map.fibres?'wool / flax':'fibre west / east')+' · '+pair(state.raw)+'.';
  return done;
}

function render(){
  const {state}=history.at(-1), day=history.length;
  const done=showDay(state,day);
  if(done)return guide.update({turn:day,done});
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
    if(board){
      const url=new URL(location.href);
      url.searchParams.set('seed',choice);
      window.history.replaceState(null,'',url);
    }
    seed=choice;
    board=data.board;
    guide.restart();
    history=[{state:initial(board),move:'-'}];
    el('desk').hidden=false;
    render();
  };
  worker.postMessage({seed:choice,map:map.id});
}
el('close').onclick=()=>el('setup').close();

function choose(choice){
  const turn=history.at(-1);
  if(turn.reversing&&choice[0]!=='s')return;
  const move=normalize(turn.state,choice);
  if(!orders(turn.state).includes(move))return;
  if(move==='r')turn.reversing=true;
  else turn.move=move;
  preview();
}
el('holdOrder').onclick=()=>choose('-');
el('tanks').onclick=e=>{const btn=e.target.closest('button');if(btn)choose(btn.dataset.order);};
el('valley').onclick=e=>{
  const btn=e.target.closest('button');
  if(!btn||btn.disabled)return;
  const key=btn.dataset.key;
  choose(btn.dataset.order);
  const focus=key==='reverse'?el('undo'):el('valley').querySelector('[data-key="'+key+'"]');
  focus?.focus({preventScroll:true});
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
// Reversing is an undoable step within the day. It never advances the clock.
el('undo').onclick=el('reopen').onclick=()=>{
  const turn=history.at(-1);
  if(turn.reversing){
    turn.reversing=false;
    preview();
    document.querySelector('.reverse').focus({preventScroll:true});
  }else if(history.length>1){
    history.pop();
    render();
  }
};
// Signing moves every number one row down the valley, in the order the water runs:
// looms deliver to the towns, bales cross to the far looms, then the dam fills the sheds.
el('sign').onclick=()=>{
  // A quick sign must measure the arrivals at the destination, even mid-slide.
  if(streams)for(const node of document.querySelectorAll('.reverse,.weaving .tag')){
    for(const animation of node.getAnimations())animation.finish();
  }
  const turn=history.at(-1), prev=turn.state, move=draftOrder(turn), day=history.length;
  const [today,tomorrow]=production(prev,move,day,board);
  const after=today.state;
  const result=step(prev,move,day,board);
  let coming=null,ahead=null;
  if(!after.lost&&day<horizon)[ahead]=coming=production(after,'-',day+1,board);
  play(el('draft'),({fly,animate,at,playbackMs})=>{
    // A running mill makes one revolution per release at either playback speed.
    // Keep its angle and let the race's stalled class pause or resume it mid-turn.
    const rotor=millTurn();
    if(rotor)rotor.updatePlaybackRate(rotor.effect.getTiming().duration/playbackMs);
    // Rotate the handwheel while its circular mount stays still.
    animate(el('sign').querySelector('.mount span'),[
      {transform:'rotate(0turn)'},{transform:'rotate(1turn)'}
    ],950,0,'none');
    if(streams&&move[0]==='s'){
      // The committed wait starts tomorrow, but today's counts stay until the refill.
      document.querySelector('.gates').outerHTML=gateButtons(board.supply[day-1],after.split,day+1,after.gateWait);
    }
    const all=selector=>[...document.querySelectorAll(selector)];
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
    // Release the animation after the fade so the next count can reappear.
    const fade=(node,time,length=600)=>{
      if(!node)return;
      animate(node,[{opacity:getComputedStyle(node).opacity},{opacity:0}],length,time,'none');
      at(time+50,()=>{node.style.opacity='0';});
    };
    const fill=(node,from,to,time,length)=>node&&animate(node,[{height:from*10+'%'},{height:to*10+'%'}],length,time);
    const departure=900, arrival=2000;
    if(ahead){
      // Advance each date with its delivery, from the towns back up to the dam.
      const [sheds,looms,delivery]=all('.tag .date');
      at(arrival,()=>delivery.textContent=ahead.day);
      at(3300,()=>looms.textContent=ahead.day+1);
      at(4000,()=>sheds.textContent=ahead.day+2);

      all('.bin b').forEach((label,i)=>{
        if(prev.raw[i]!==after.raw[i])change([label],4000,()=>label.textContent=after.raw[i]+'/4');
      });
      const total=board.supply[day], split=after.split;
      fade(document.querySelector('.dial .was'),3700,300);
      if(streams){
        const gate=document.querySelector('.gates');
        change(gate.querySelectorAll('strong'),4000,()=>{
          gate.outerHTML=gateButtons(total,split,ahead.day,after.gateWait);
          // Replacing the keys also replaces the numbers carrying the fade.
          for(const count of all('.gates strong'))
            animate(count,[{opacity:0},{opacity:1}],200,50,'backwards');
        });
      }else if(total!==board.supply[day-1]){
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
      slideDays(document.querySelector('#deliveries .days'),coming[3] && deliveryRows(coming[3]),3600,names.length);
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
    advanceRoutes({after,ahead,tomorrow,fly,animate,at,change,fade,fill,departure,arrival});
    for(const bank of map.banks.keys()){
      const town=all('.cistern')[bank];
      const part=(node,cls)=>node.querySelector('.'+cls);
      const level=part(town,'level'), next=tomorrow?.towns[bank];

      // 1 · The towns use today's delivery. Leave the cisterns empty until the next head lands.
      animate(level,[{height:level.style.height},{height:'0%'}],600,150);
      fade(part(town,'n-head'),150);
      at(800,()=>{
        town.querySelectorAll('.lamps i').forEach((lamp,i)=>lamp.classList.toggle('on',i<after.miss[bank]));
        town.querySelector('.served').textContent=after.served[bank];
      });
      const marker=town.querySelector('.need');
      fade(marker,0,250);

      // Refill only when the delivery reaches the town, even at half speed.
      if(next)animate(level,[{height:'0%'},{height:townHeight(next.head,bank)}],600,arrival);
      if(ahead){
        const need=all('#requirements .days')[bank];
        const incoming=coming[map.tail];
        slideDays(need,incoming?.towns[bank] && needRow(incoming,bank),1650);
        at(2350,()=>need.innerHTML=schedule(coming,bank));
        at(arrival,()=>{
          town.classList.toggle('missed',!next.served);
          marker.style.bottom=townHeight(next.headNeeded,bank);
        });
        animate(marker,[{opacity:0},{opacity:1}],400,arrival);
      }
    }
  },()=>{
    // Undoing a release reopens its reversal, or Hold for ordinary orders.
    if(!turn.reversing)turn.move='-';
    history.push({state:result,move:'-'});
    render();
  },4800);
};
start();
