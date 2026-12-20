import {mapFor} from './maps.mjs';
import * as g from './game.mjs';
// Follow the filed settings until the calendar ends or the campaign is lost.
export function production(state,move,day,board) {
  if(day<1||day>g.horizon||state.lost||!g.orders(state).includes(move))throw Error('Invalid release');
  const deliveries=[];
  let next=state;
  for(let d=day;d<=Math.min(day+3,g.horizon+mapFor(state).tail);d++){
    const towns=[];
    next=g.period(next,d===day?move:'-',d,board,(town,i)=>{towns[i]=town});
    deliveries.push({day:d,towns,lost:next.lost,state:next});
    if(next.lost)break;
  }
  return deliveries;
}

export function forecast(state,move,day,board) {
  return production(state,move,day,board).slice(0,mapFor(state).tail+1).map(({day,towns,lost})=>({day,towns,lost}));
}
