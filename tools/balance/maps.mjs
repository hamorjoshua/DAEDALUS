// A route goes from the source bank to a work station. Water stays on its
// own bank except where the fulling mill joins the two channels.
const pair=['West','East'];
const levels={lesson:[22,8],standard:[22,11],distinction:[24,11]};
const town=(name,head,goods,goodsDay,headDay)=>({name,head,goods,goodsDay,headDay});
// Only the Confluence tells the fibres apart, because a bolt pairs one of each.
// On the Two Falls each bank simply feeds raw fibre to its shed.
const textile={banks:pair,split:[2,3,4],initialSplit:3,water:2,inputs:['West fibre','East fibre'],
  upper:'Sheds',product:'bale',output:'cloth',tail:2,targets:levels};
export const maps={
  falls:{...textile,id:'falls',name:'The Two Falls',middle:'Looms',
    routes:[{from:0,to:1},{from:1,to:0}],
    towns:[town('West',3,1,2,1),town('East',3,1,0,3)]},
  confluence:{...textile,id:'confluence',name:'The Confluence',middle:'Dye works',
    inputs:['Wool','Flax'],fibres:['Wool','Flax'],
    routes:[{from:0,to:0},{from:1,to:0}],yard:3,headAtLeast:3,
    towns:[town('Hamlet',2,0),town('Market',5,1,0)],
    targets:{...levels,distinction:[25,13]}},
  streams:{id:'streams',name:'The Three Streams',banks:['West','Middle','East'],
    split:[0,1,2],initialSplit:0,water:3,upper:'Granaries',product:'sack',
    middle:'Mills',output:'bread',tail:3,gateCommit:3,
    routes:[{from:0,to:1},{from:1,to:2},{from:2,to:0,delay:1}],
    reverse:[{from:0,to:2,delay:1},{from:2,to:1},{from:1,to:0}],
    towns:[town('West',2,1,2,1),town('Middle',2,1,0,3),town('East',2,1,1,0)],
    targets:{...levels,distinction:[24,41]}}
};
export const mapFor=s=>maps[s?.map??'falls'];
export const routesFor=(map,s)=>s.ccw?map.reverse:map.routes;
export function allocation(map,total,split){
  if(map.banks.length===2)return [split,total-split];
  // The gate diverts a short release here and sends peak water clockwise.
  const bank=total===7?(split+1)%map.banks.length:split;
  return map.banks.map((_,i)=>i===bank?total-4:2);
}
