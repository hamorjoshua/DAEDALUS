import {initial,orders,step,verdict,horizon} from './tools/balance/game.mjs';
import {production} from './tools/balance/forecast.mjs';

const el=id=>document.getElementById(id);
const names=['E','F'];
const pair=values=>values.join(' / ');
let move,seed,board,history;

function controls(s){
  const legal=orders(s);
  const key=(m,text,aria)=>`<button data-order="${m}" aria-label="${aria}" aria-pressed="false"
    ${legal.includes(m)?'':'disabled'}>${text}</button>`;
  const spool=(count,type)=>`<b class="${count==='0'?'empty':''}">${count} ${type}</b>`;
  const bales=['22','21','12','11','20','02'].map(([w,f])=>
    key('f'+w+f,spool(w,'W')+spool(f,'F'),'Wool '+w+', flax '+f)).join('');
  const splits=[2,3,4].map(n=>key('s'+n,n+' W',n+' carriers west')).join('');
  el('holdOrder').setAttribute('aria-pressed','true');
  el('order').innerHTML=`<div class="pegs">${bales}</div>
    <div class="switches"><div>Split west<div>${splits}</div></div>
    <div>Store · 3 funds<div>${key('E','West','Store at E')}${key('F','East','Store at F')}</div></div></div>`;
}

function gauge(t){
  return `<div class="town ${t.served?'':'miss'}">
    <b>${t.served?'Served':'Miss'}${t.exports?' · +'+t.exports+' fund':''}</b>
    <div><i class="head"></i> Head ${t.head}/${t.headNeeded} <i class="bolt"></i> Cloth ${t.goods}/${t.goodsNeeded}</div></div>`;
}

function valley(days){
  const release=days[0].state, arrival=days[2];
  const mills=release.upper.map(({carriers,bales},i)=>
    `<div class="machine"><b>${i?'East mill':'West spinner'}</b>
      <small>${carriers} carriers · ${bales} ${i?'flax':'wool'}</small></div>`).join('');
  const looms=days[1]?.state.middle.map(({cloth},i)=>
    `<div class="machine loom"><b>${i?'East':'West'} loom</b> · ${cloth} cloth</div>`).join('')??'';
  el('valley').innerHTML=`<div class="sluice">Reservoir · ${board.supply[history.length-1]} carriers</div>
    <div class="pair">${mills}</div>
    <svg class="yarn" viewBox="0 0 360 36" preserveAspectRatio="none" aria-hidden="true">
      <path d="M270 -3L90 39" stroke="#534432" stroke-width="10"/>
      <path d="M270 -3L90 39" stroke="#fff1bc" stroke-width="7"/>
      <path d="M270 -3L90 39" stroke="#a58a52" stroke-width="6" stroke-dasharray="2 5"/>
      <path d="M90 -3L270 39" stroke="#483022" stroke-width="11"/>
      <path d="M90 -3L270 39" stroke="#b34c2e" stroke-width="8"/>
      <path d="M90 -3L270 39" stroke="#ffb277" stroke-width="4" stroke-dasharray="4 3"/>
    </svg>
    <div class="pair">${looms}</div>
    ${arrival?`<div class="arrival">West · E &nbsp; ← Day ${arrival.day} → &nbsp; F · East</div>
      <div class="pair">${arrival.towns.map(gauge).join('')}</div>`:
      '<div class="arrival">Campaign ends before delivery</div>'}`;
}

function preview(){
  const day=history.length, state=history.at(-1);
  const draft=production(state,move,day,board), hold=production(state,'-',day,board);
  el('warning')?.remove();
  valley(draft);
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
  if(draft.at(-1).lost)el('forecast').insertAdjacentHTML('afterend','<p id="warning">If held, this ends the campaign on day '+draft.at(-1).day+'.</p>');
  el('sign').textContent=(day===horizon?draft.at(-1):draft[0]).lost?'Sign · end campaign':'Sign release · '+day;
}

function render(){
  const state=history.at(-1), day=history.length;
  const done=state.lost||day>horizon;
  el('settings').textContent='Seed '+seed;
  el('day').textContent=done?'Final':'Day '+day+' of 24 → Delivery '+(day+2);
  el('cash').textContent=state.cash+' / 11 funds';
  el('towns').innerHTML=names.map((name,i)=>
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
  if(done)return;
  el('filed').textContent=`On file · ${state.feed[0]} wool / ${state.feed[1]} flax · ${state.split} west · Raw ${pair(state.raw)}`;
  move='-';
  controls(state);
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
    if(!data.board)return;
    seed=choice;
    board=data.board;
    history=[initial(board)];
    el('desk').hidden=false;
    render();
  };
  worker.postMessage(choice);
}
el('deal').onsubmit=event=>{event.preventDefault();start();};
el('settings').onclick=()=>el('setup').showModal();
el('close').onclick=()=>el('setup').close();
el('holdOrder').onclick=el('order').onclick=e=>{
  const button=e.target.closest('[data-order]');
  if(!button)return;
  move=button.dataset.order;
  for(const b of document.querySelectorAll('[data-order]'))b.setAttribute('aria-pressed',b===button);
  preview();
};
el('undo').onclick=el('reopen').onclick=()=>{history.pop();render();};
el('sign').onclick=()=>{
  history.push(step(history.at(-1),move,history.length,board));
  render();
};
start();
