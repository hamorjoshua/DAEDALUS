import {maps,mapFor,allocation} from './maps.mjs';
export const rulesVersion=4, catalogSize=1281280;
export const targets=Object.freeze(maps.falls.targets);
export const game='DAEDALUS', horizon=24, checkpoint=6;
const feeds=['22','21','12','11','20','02'];
const pairs=[[1,1],[1,2],[2,1],[1,3],[3,1],[2,2]];
const grain=Array.from({length:27},(_,i)=>[i/9|0,(i/3|0)%3,i%3].join(''));
const original=Array.from({length:24},(_,i)=>[4,8,10,12,14,16,18,22].includes(i+1)
  ?7:[9,15,19,20,23,24].includes(i+1)?5:6);
// Select 6 of the 15 non-peak dates after day one by combination rank.
export function scenario(seed,map='falls') {
  const i=seed%5005;
  // One clock per town and four independent pairs of peak releases.
  // For a fixed base supply, each of the 256 variants appears exactly once.
  const variant=(Math.floor(seed/5005)+53*i)%256;
  const supply=supplyAt(i);
  const peaks=[4,8,10,12,14,16,18,22];
  for(const [j,day] of peaks.entries()){
    if(variant & (16<<(j>>1))){
      const t=day-1;
      [supply[t-1],supply[t]]=[supply[t],supply[t-1]];
    }
  }
  if(!Object.hasOwn(maps,map))throw new RangeError('Unknown map');
  const z={supply,phase:variant%4,phaseF:(variant>>2)%4};
  if(map!=='falls')z.map=map;
  return z;
}
function supplyAt(seed) {
  if (!seed) return original.slice();
  const choose=(n,k)=>{
    let v=1;
    for(let i=1;i<=k;i++) v=v*(n-i+1)/i;
    return v;
  };
  let n=15,k=6,r=(92+seed*3079)%5005;
  const supply=original.map((a,i)=>{
    if (!i || a===7) return a;
    const prefix=choose(--n,k);
    if (r<prefix) return 6;
    r-=prefix; k--;
    return 5;
  });
  return supply;
}

export function initial(z) {
  const map=mapFor(z);
  const zeros=()=>map.banks.map(()=>0);
  const s={split:map.initialSplit,feed:'22',cash:2,gross:0,capacity:zeros(),stored:zeros(),
    served:zeros(),miss:zeros(),raw:zeros(),lost:false,
    upper:map.banks.map(()=>({carriers:3,head:5,bales:1})),
    middle:map.towns.map(t=>({head:t.head,cloth:t.goods}))};
  if(z?.map)s.map=z.map;
  if(map.yard)s.yard=zeros();
  if(map.id==='streams'){
    s.upper=map.banks.map(()=>({carriers:2,head:6,sacks:1}));
    s.lock={carriers:2,head:6,sacks:1,to:map.startCcw?2:0};
    if(map.startCcw)s.ccw=true;
    // Redesign: Middle takes the rest of a 2-and-2 split; every granary takes two grain.
    if(map.threeWay){
      s.split='122';
      s.feed='222';
    }
  }
  return s;
}
export function orders(s) {
  const map=mapFor(s),xs=['-'];
  // Optional Three Streams rules: a gate change, and a lock reversal, can
  // commit for several releases before they can be changed again.
  if(map.threeWay){
    // Set two banks' carriers and name the bank that takes the rest.
    for(let o=0;o<3;o++)for(const [a,b] of pairs)if(o+a+b!==s.split)xs.push('w'+o+a+b);
    for(const f of grain)if(f!==s.feed)xs.push('f'+f);
  }else if(!(s.gateWait>0))for(const a of map.split)if(a!==s.split)xs.push('s'+a);
  if(map.reversible&&!(s.lockWait>0))xs.push('r');
  if(map.inputs&&!map.threeWay)for(const b of feeds)if(b!==s.feed)xs.push('f'+b);
  for(let i=0;i<map.towns.length;i++)if(!s.capacity[i]&&s.cash>=3)xs.push('EFG'[i]);
  return xs;
}
export function normalize(s,m) {
  return m==='s'+s.split || m==='w'+s.split || m==='f'+s.feed ? '-' : m;
}

function release(map,s,total) {
  if(map.threeWay){
    // The named bank takes whatever the other two leave. Filling a sack costs a head.
    const over=+s.split[0],set=[+s.split[1],+s.split[2]];
    const shares=map.banks.map((_,i)=>i===over?0:set.shift());
    shares[over]=total-shares.reduce((a,b)=>a+b,0);
    return shares.map((carriers,i)=>{
      const available=Math.min(4,s.raw[i]+Number(s.feed[i]));
      const sacks=Math.min(carriers,2,available);
      s.raw[i]=available-sacks;
      return {carriers,head:map.water*carriers-sacks,sacks};
    });
  }
  return allocation(map,total,s.split).map((carriers,i)=>{
    const head=map.water*carriers;
    if(!map.inputs)return {carriers,head,sacks:Math.min(2,carriers)};
    const available=Math.min(4,s.raw[i]+Number(s.feed[i]));
    // On the shared works route one carrier tends the ferry.
    const limit=map.yard?Math.max(1,carriers-1):carriers;
    const bales=Math.min(limit,2,available);
    s.raw[i]=available-bales;
    return {carriers,head:head-bales,bales};
  });
}

function dye(map,prev,s){
  const stock=map.routes.map(({from})=>prev.upper[from].bales+prev.yard[from]);
  const [west,east]=prev.upper;
  const hamlet=west.carriers-1;
  // One head at most crosses the west weir. Two take the wash channel.
  // All bypass water rejoins the mill tailrace before the market.
  const race=Math.max(0,east.head+Math.min(1,west.head-hamlet)-2);
  const running=race>=map.headAtLeast;
  // A running mill pairs and finishes up to two bolts. A stalled mill pairs
  // nothing, so the bales wait in the yard, which holds a few of each.
  const bolts=running?Math.min(2,...stock):0;
  s.yard=stock.map(n=>Math.min(map.yard,n-bolts));
  s.works={bolts,race,running,lost:stock.map((n,i)=>n-bolts-s.yard[i])};
  return [{head:hamlet,cloth:0},{head:west.head+east.head-hamlet,cloth:bolts}];
}

function processGoods(map,prev,s){
  if(map.yard)return dye(map,prev,s);
  const packets=[];
  if(map.output==='cloth'){
    for(const {from,to} of map.routes){
      const water=prev.upper[to], goods=prev.upper[from];
      const cloth=Math.min(water.carriers,2,goods.bales);
      packets[to]={head:water.head-cloth,cloth};
    }
    return packets;
  }
  // Sacks pass clockwise, or counterclockwise once the lock is reversed.
  // A packet in the lock keeps its destination when the lock turns, so on
  // the turn one mill grinds two days' water and the other grinds nothing.
  const due=[];
  // Each packet is ground on its own, so two days at one mill make no more
  // flour than they would have made apart.
  const add=(to,p)=>{
    const q=due[to],flour=Math.min(p.carriers,p.sacks);
    due[to]=q?{flour:q.flour+flour,head:q.head+p.head}:{flour,head:p.head};
  };
  for(const {from,to,delay} of s.ccw?map.reverse:map.routes){
    const water=prev.upper[to], goods=prev.upper[from];
    // Hold the receiving mill's water with the far bank's sacks in the lock.
    const packet=water&&{carriers:water.carriers,head:water.head,sacks:goods.sacks};
    if(delay){
      s.lock=packet&&{...packet,to};
      // Optionally, turning the lock spills what it held.
      const spilled=map.turnSpills&&!!s.ccw!==!!prev.ccw;
      if(prev.lock&&!spilled)add(prev.lock.to??to,prev.lock);
    }else if(packet)add(to,packet);
  }
  // While releases continue, a mill that receives nothing still delivers
  // nothing to its town, which counts as a missed day.
  if(prev.upper.length)for(let i=0;i<map.banks.length;i++)due[i]??={flour:0,head:0};
  // In the redesign the sack was paid for at the granary, so grinding is free.
  const grind=map.threeWay?map.grind??0:1;
  due.forEach(({flour,head},to)=>packets[to]={flour,head:head-grind*flour,cloth:flour});
  return packets;
}

export function period(prev,m,t,z,observe) {
  const map=mapFor(prev),s={...prev,upper:[],middle:[]};
  for(const a of ['capacity','stored','served','miss','raw'])s[a]=prev[a].slice();
  if(prev.gateWait)s.gateWait=prev.gateWait-1;
  if(prev.lockWait)s.lockWait=prev.lockWait-1;
  if(m[0]==='s'){
    s.split=+m[1];
    if(map.commit)s.gateWait=map.commit-1;
  }
  if(m==='r'){
    s.ccw=!prev.ccw;
    if(map.lockCommit)s.lockWait=map.lockCommit-1;
  }
  if(m[0]==='w')s.split=m.slice(1);
  if(m[0]==='f')s.feed=m.slice(1);
  const tank='EFG'.indexOf(m);
  if(tank>=0){
    s.capacity[tank]=2;
    s.cash-=3;
  }
  if(t<=horizon)s.upper=release(map,s,z.supply[t-1]);
  if(t<horizon+map.tail)s.middle=processGoods(map,prev,s);
  for(let i=0;i<prev.middle.length;i++){
    if(!prev.middle[i])continue;
    const town=map.towns[i],{head,cloth:items,flour=0}=prev.middle[i];
    // Bread spends its second head in the bakery on delivery day.
    const usable=head-flour+s.stored[i];
    const offset=[z.phase??0,z.phaseF??z.phase??0,((z.phase??0)+(z.phaseF??0))%4][i];
    const need=town.goods+ +(s.served[i]>=6 && t%4===(town.goodsDay+offset)%4);
    const water=town.head+ +(s.served[i]>=(map.headBonusAt??12) && t%4===(town.headDay+offset)%4);
    s.stored[i]=Math.max(0,Math.min(s.capacity[i],usable-water));
    if(items>=need && usable>=water){
      s.served[i]++;
      s.miss[i]=0;
    }else s.miss[i]++;
    const earned=Math.max(0,items-need);
    s.cash+=earned;
    s.gross+=earned;
    if(observe)observe({head:usable,headNeeded:water,goods:items,goodsNeeded:need,
      served:s.served[i]>prev.served[i],exports:earned});
  }
  s.lost=Math.max(...s.miss)>=4;
  return s;
}
export function step(input,m,t,z) {
  let s=period(input,m,t,z);
  if(t===horizon)for(let day=t+1;day<=t+mapFor(s).tail&&!s.lost;day++)s=period(s,'-',day,z);
  return s;
}
export function verdict(s,level='standard') {
  if(!Object.hasOwn(targets,level))throw new RangeError('Unknown target level');
  const target=mapFor(s).targets[level];
  return {win:!s.lost&&Math.min(...s.served)>=target[0]&&s.cash>=target[1],
    served:s.served,cash:s.cash,gross:s.gross};
}
export function rank(s,t,z) {
  let future=s;
  for(let d=t+1;d<=Math.min(horizon,t+mapFor(s).tail);d++)future=period(future,'-',d,z);
  const sum=xs=>xs.reduce((a,b)=>a+b,0);
  return Math.min(...future.served)*4+sum(future.served)+
    .5*Math.min(future.cash,10)+.6*sum(s.capacity)+.25*sum(future.stored)-.25*Math.max(...future.miss);
}
export const key = s => JSON.stringify(s);
