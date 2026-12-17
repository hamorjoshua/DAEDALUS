import * as g from './game.mjs';
export function forecast(state,move,day,board) {
  if(day<1||day>g.horizon||state.lost||!g.orders(state).includes(move))throw Error('Invalid release');
  const deliveries=[];
  let next=state;
  for(let d=day;d<=day+2;d++){
    const towns=[];
    next=g.period(next,d===day?move:'-',d,board,town=>towns.push(town));
    deliveries.push({day:d,towns,lost:next.lost});
    if(next.lost)break;
  }
  return deliveries;
}
