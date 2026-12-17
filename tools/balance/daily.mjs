import * as g from './game.mjs';
import {replay} from './search.mjs';

export const dailyVersion='daily-1';
export function campaign(seed,daily) {
  if(!Number.isSafeInteger(seed)||seed<0||seed>=g.catalogSize)throw RangeError('Invalid seed');
  const board=g.scenario(seed);
  return daily?{...board,daily:dailyVersion}:board;
}

export function dealCampaign(seed,daily,book) {
  if(book.rules!==g.rulesVersion || book.daily!==dailyVersion)throw Error('Outdated campaign book');
  const board=campaign(seed,daily);
  const row=book.rows.find(row=>row.seed===seed);
  const proof=daily?row?.daily:row?.standing;
  if(!proof || !replay(proof.plan.split(' '),board).win)throw Error('No verified Standard win');
  return board;
}

// The two deliveries already en route settle before today's release arrives.
// Tomorrow's hold cannot alter the packets that left today.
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
