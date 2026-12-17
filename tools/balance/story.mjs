// Plain-language turn report and move preview. Every figure comes from the engine's own states.
import {horizon,targets} from './game.mjs';
import {production} from './forecast.mjs';

const banks=['West','East'];
const last=horizon+2;
const plural=(n,word)=>n+' '+word+(n===1?'':'s');

// One town's delivery as the engine observed it.
export function delivery(name,t){
  const sold=t.exports?' Spare cloth: +'+plural(t.exports,'fund')+'.':'';
  if(t.served)return {tone:'gain',text:name+' served ('+t.head+'/'+t.headNeeded+' head, '+t.goods+'/'+t.goodsNeeded+' cloth).'+sold};
  const short=[t.head<t.headNeeded?t.head+' of '+t.headNeeded+' head':'',t.goods<t.goodsNeeded?t.goods+' of '+t.goodsNeeded+' cloth':''].filter(Boolean);
  return {tone:'loss',text:name+' missed: only '+short.join(' and ')+'.'+sold};
}

// Water for day d left the dam on day d-2: two head per carrier, less what the shed and loom used.
function water(history,d,i,stored){
  if(d<3||!history[d-1])return '';
  const upper=history[d-2].upper[i], middle=history[d-1].middle[i];
  const used=[upper.bales?'bales took '+upper.bales:'',middle.cloth?'cloth took '+middle.cloth:''].filter(Boolean);
  return ' Its '+upper.carriers+' carriers brought '+2*upper.carriers+' head'+
    (used.length?'; '+used.join(' and '):'')+(stored?'; the tank added '+stored:'')+'.';
}

// history holds the state after each signed day, starting with the opening state.
export function report(history,move,day,board,target=targets.standard){
  const prev=history.at(-1);
  const days=production(prev,move,day,board).filter(d=>d.day===day||day===horizon);
  const next=days.at(-1).state, lines=[];
  for(const d of days){
    const prefix=days.length>1?'Day '+d.day+' · ':'';
    d.towns.forEach((t,i)=>{
      const line=delivery(banks[i],t);
      const why=!t.served&&t.head<t.headNeeded&&d.day===day?water(history,day,i,prev.stored[i]):'';
      // Keep the water reason next to the shortfall, before any sale.
      const text=why?line.text.replace(/\.( Spare|$)/,'.'+why+'$1'):line.text;
      lines.push({...line,text:prefix+text});
    });
  }
  if(move==='E'||move==='F')lines.push({text:'You bought a '+banks['EF'.indexOf(move)]+' tank for 3 funds. It stores up to 2 spare head.'});
  if(day<horizon)lines.push({text:'Today’s release reaches the towns on day '+(day+2)+'.'});
  if(next.lost)lines.push({tone:'loss',text:'Four misses in a row. The campaign is over.'});
  else lines.push({tone:'pace',text:pace(next,days.at(-1).day,target)});
  return {title:'Day '+day+(days.length>1?' to '+days.at(-1).day:''),lines};
}

// Deliveries continue two days past the last release.
export function pace(s,day,target=targets.standard){
  const left=last-day;
  const towns=s.served.map((n,i)=>{
    const spare=n+left-target[0];
    const streak=s.miss[i]?', '+s.miss[i]+' of 4 misses in a row':'';
    return banks[i]+' '+n+' / '+target[0]+(n>=target[0]?' (done)':spare<0?' (out of reach)':' (can miss '+spare+' more'+streak+')');
  });
  return towns.join('. ')+'. Funds '+s.cash+' / '+target[1]+'.';
}

// draft and hold are production() for the drafted move and for holding.
export function outlook(draft,hold,day,move){
  const arrive=draft.find(d=>d.day===day+2);
  if(draft.at(-1).lost&&!arrive)return 'the campaign ends on day '+draft.at(-1).day+'.';
  if(!arrive)return 'no further release reaches the towns.';
  const say=d=>d.towns.map((t,i)=>banks[i]+(t.served?' served':' misses')+(t.exports?' (+'+plural(t.exports,'fund')+')':'')).join(', ');
  let text='this reaches the towns on day '+arrive.day+': '+say(arrive)+'.';
  const same=hold.find(d=>d.day===day+2);
  if(move!=='-'&&same&&say(same)!==say(arrive))text+=' Holding: '+say(same)+'.';
  return text;
}
