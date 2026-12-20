import {initial,normalize,step,verdict,horizon} from './game.mjs';
import {replay,search} from './search.mjs';

// Try inexpensive rotations of the gate before expanding the search beam.
// Every candidate, including the automatic last deliveries, must replay.
function rotation(board,start){
  let s=initial(board),low=start;
  const plan=[];
  for(let day=1;day<=horizon;day++){
    const total=board.supply[day-1];
    let move='-';
    if(board.map==='confluence'){
      move=total===5&&low++%3!==0?'s2':'s3';
    }else if(total===5){
      move='s'+(low++%3);
    }else if(s.cash>=3&&s.capacity.includes(0)){
      move='EFG'[s.capacity.indexOf(0)];
    }else if(total===7){
      move='s'+((low+2)%3);
    }
    move=s.gateWait&&move[0]==='s'?'-':normalize(s,move);
    plan.push(move);
    s=step(s,move,day,board);
    if(s.lost)return;
  }
  if(verdict(s).win)return plan;
}

export function verifiedPlan(board){
  if(board.map==='streams'||board.map==='confluence'){
    for(let start=0;start<3;start++){
      const plan=rotation(board,start);
      if(plan&&replay(plan,board).win)return plan;
    }
  }
  for(const width of [8,16,32,64,128,256]){
    for(const {plan} of search(board,width).examples){
      if(replay(plan,board).win)return plan;
    }
  }
}
