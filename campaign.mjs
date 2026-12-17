import {initial,orders,step,verdict,horizon} from './tools/balance/game.mjs';
import {dealCampaign,forecast} from './tools/balance/daily.mjs';

const el=id=>document.getElementById(id);
const names=['E','F'];
const pair=values=>values.join(' / ');
let book,seed,board,history;

function label(move){
  if(move==='-')return 'Hold';
  if(move[0]==='s')return 'Split · '+move[1]+' west';
  if(move[0]==='f')return 'Inputs · '+pair([...move.slice(1)]);
  return 'Install storage at '+move+' · 3 funds';
}

function preview(){
  const day=history.length;
  const draft=forecast(history.at(-1),el('order').value,day,board);
  const hold=forecast(history.at(-1),'-',day,board);
  const rows=draft.flatMap(({day,towns})=>towns.map((town,i)=>
    '<tr><th scope="row">'+day+' · '+names[i]+'</th><td>'+town.goods+' / '+town.goodsNeeded+
    '</td><td>'+town.head+' / '+town.headNeeded+'</td><td class="'+(town.served?'':'miss')+'">'+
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
  const mode=board.daily?'Daily':'Standing';
  el('day').textContent=mode+' · Seed '+seed+' · '+(done?'Final':'Day '+day+' / 24');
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
    ' · Inputs '+pair([...state.feed])+'. '+(board.daily?'Inputs reset to 2 / 2 tomorrow. The split stays.':'Inputs and split stay until changed.');
  el('order').replaceChildren(...orders(state).map(m=>new Option(label(m),m)));
  preview();
}

function start(){
  try{
    const choice=Number(el('seed').value);
    board=dealCampaign(choice,el('mode').value==='daily',book);
    seed=choice;
    history=[initial(board)];
    el('error').textContent='';
    el('desk').hidden=false;
    render();
  }catch(error){el('error').textContent=error.message;}
}
el('deal').onsubmit=event=>{event.preventDefault();start();};
el('order').onchange=preview;
el('undo').onclick=()=>{history.pop();render();};
el('sign').onclick=()=>{
  history.push(step(history.at(-1),el('order').value,history.length,board));
  render();
};
try{
  book=await fetch('./docs/balance/DAEDALUS-daily.json').then(response=>response.json());
  el('seed').replaceChildren(...book.rows.map(row=>new Option(row.seed,row.seed)));
  el('start').disabled=false;
  start();
}catch{el('error').textContent='Could not load campaigns. Serve this directory over HTTP.';}
