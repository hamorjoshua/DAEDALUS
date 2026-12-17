import {initial,orders,step,verdict,horizon} from './tools/balance/game.mjs';
import {forecast} from './tools/balance/forecast.mjs';

const el=id=>document.getElementById(id);
const names=['E','F'];
const pair=values=>values.join(' / ');
let move,seed,board,history;

function label(move){
  if(move==='-')return 'Hold';
  if(move[0]==='s')return 'Split · '+move[1]+' west';
  if(move[0]==='f')return 'Inputs · '+pair([...move.slice(1)]);
  return 'Install storage at '+move+' · 3 funds';
}

function preview(){
  const day=history.length;
  const draft=forecast(history.at(-1),move,day,board);
  const hold=forecast(history.at(-1),'-',day,board);
  const rows=draft.flatMap(({day,towns})=>towns.map((town,i)=>
    '<tr><th scope="row">'+day+' · '+names[i]+'</th><td>'+town.goods+' / '+town.goodsNeeded+
    '</td><td><meter aria-label="Head at '+names[i]+' on day '+day+'" min="0" max="'+Math.max(town.headNeeded,town.head)+'" low="'+town.headNeeded+'" optimum="'+town.headNeeded+'" value="'+town.head+'"></meter>'+town.head+' / '+town.headNeeded+'</td><td class="'+(town.served?'':'miss')+'">'+
    (town.served?'Served':'Miss')+'</td></tr>'));
  const outcome=days=>days.at(-1).lost?'Campaign ends on day '+days.at(-1).day:
    days.at(-1).towns.map((town,i)=>names[i]+(town.served?' served':' misses')+' (+'+town.exports+')').join(' · ');
  el('forecast').innerHTML='<table><caption>Available / needed if you hold after today</caption>'+
    '<thead><tr><th>Day</th><th>Cloth</th><th>Head</th><th>Service</th></tr></thead><tbody>'+rows.join('')+
    '</tbody></table><p>Arrival on day '+(day+2)+' · exports in brackets</p>'+
    '<b>Draft</b> · '+outcome(draft)+'<br><b>Hold</b> · '+outcome(hold);
}

function render(){
  const state=history.at(-1), day=history.length;
  const done=state.lost||day>horizon;
  el('day').textContent='Seed '+seed+' · '+(done?'Final':'Day '+day+' / 24');
  el('cash').textContent=state.cash+' funds';
  el('towns').innerHTML=names.map((name,i)=>'<tr><th scope="row">'+name+'</th><td>'+state.served[i]+
    '</td><td>'+state.miss[i]+'</td><td>'+state.stored[i]+' / '+state.capacity[i]+'</td></tr>').join('');
  el('supply').innerHTML=board.supply.map((s,i)=>'<span'+(i+1===day&&!done?' aria-current="step"':'')+
    '><small>Day '+(i+1)+'</small>'+s+'</span>').join('');
  const dates=base=>pair([board.phase,board.phaseF].map((phase,i)=>(base[i]+phase+3)%4+1));
  el('demand').textContent='E / F need one cloth and three head. After six services, need two cloth on days '+
    dates([2,0])+' of each four-day cycle. After twelve, need four head on days '+dates([1,3])+'.';
  el('undo').disabled=day===1;
  el('draft').hidden=done;
  el('sign').hidden=done;
  el('finish').textContent=done?(state.lost?'Four consecutive misses.':verdict(state).win?'Standard won.':'Standard missed.'):'';
  if(done)return;
  el('filed').textContent='Supply '+board.supply[day-1]+' · '+state.split+' west · Raw '+pair(state.raw)+
    ' · Inputs '+pair([...state.feed])+'. Inputs and split stay until changed.';
  move='-';
  el('order').innerHTML=orders(state).map(m=>'<button data-order="'+m+'" aria-pressed="'+(m===move)+'">'+label(m)+'</button>').join('');
  preview();
}

function start(){
  const choice=el('seed').valueAsNumber;
  el('start').disabled=true;
  el('error').textContent='Checking campaign…';
  const worker=new Worker('./tools/balance/deal-worker.mjs',{type:'module'});
  worker.onerror=()=>{
    el('start').disabled=false;
    el('error').textContent='Unable to check this seed.';
  };
  worker.onmessage=({data})=>{
    el('start').disabled=false;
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
el('order').onclick=e=>{
  if(!e.target.dataset.order)return;
  move=e.target.dataset.order;
  for(const b of el('order').children)b.setAttribute('aria-pressed',b===e.target);
  preview();
};
el('undo').onclick=()=>{history.pop();render();};
el('sign').onclick=()=>{
  history.push(step(history.at(-1),move,history.length,board));
  render();
};
start();
