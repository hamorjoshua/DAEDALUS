export const rulesVersion=3, catalogSize=1281280;
export const targets=Object.freeze({"lesson":[22,8],"standard":[23,10],"distinction":[24,11]});
export const game='DAEDALUS', horizon=24, checkpoint=6;
export const references=['f21 - - - - F f12 - f21 E s4 f12 s3 f21 - f20 f21 - - f02 f21 s2 f12 s3'.split(' ')];
const feeds=['22','21','12','11','20','02'];
const original=Array.from({length:24},(_,i)=>[4,8,10,12,14,16,18,22].includes(i+1)
  ?7:[9,15,19,20,23,24].includes(i+1)?5:6);
// Select 6 of the 15 non-peak dates after day one by combination rank.
// Historical control. Hold peak dates fixed and shift both towns together.
export function commonClock(seed) {
  return {measure:'head',base:3,supply:supplyAt(seed%5005),phase:(Math.floor(seed/5005)+seed%5005)%4};
}
export function scenario(seed) {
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
  return {measure:'head',base:3,supply,phase:variant%4,phaseF:(variant>>2)%4};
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

// For head trials the storage number is measured in units of head.
// Both arriving packets and storage use the same settlement unit.
export function trial(seed,measure='head',base=3,fresh=false){
  if(!['count','head'].includes(measure)||![2,3].includes(base))throw RangeError('Unknown terminal treatment');
  return {...scenario(seed),measure,base,fresh};
}
export function availableHead(delivery){
  return delivery.reduce((total,grade)=>total+grade,0);
}
export function initial() {
  return {split:3,feed:'22',cash:2,gross:0,capacity:[0,0],stored:[0,0],served:[0,0],
    miss:[0,0],raw:[0,0],upper:[[[1,2,2],1],[[1,2,2],1]],middle:[[[0,1,2],1],[[0,1,2],1]],lost:false};
}
export function orders(s) {
  const xs=['-'];
  for (const a of [2,3,4]) if (a!==s.split) xs.push('s'+a);
  for (const b of feeds) if (b!==s.feed) xs.push('f'+b);
  for (let i=0;i<2;i++) if (!s.capacity[i]&&s.cash>=3) xs.push('EF'[i]);
  return xs;
}
// Setting the order already on file is equivalent to holding it.
export function normalize(s,m) {
  return m==='s'+s.split || m==='f'+s.feed ? '-' : m;
}
export function period(prev,m,t,z,observe) {
  const s={...prev,upper:[],middle:[]};
  for(const a of ['capacity','stored','served','miss','raw']) s[a]=prev[a].slice();
  if (m[0]==='s') s.split=+m[1];
  if (m[0]==='f') s.feed=m.slice(1);
  if (m==='E'||m==='F') {
    s.capacity['EF'.indexOf(m)]=2;
    s.cash-=3;
  }
  for (let i=0;i<2;i++) {
    if (t<=24) {
      const n=i===0 ? s.split : z.supply[t-1]-s.split;
      const available=Math.min(4,s.raw[i]+Number(s.feed[i]));
      const made=Math.min(n,2,available);
      s.raw[i]=available-made;
      s.upper.push([Array(n).fill(2).fill(1,0,made),made]);
    }
    if (t<=25) {
      const grades=prev.upper[i][0].slice();
      const count=Math.min(grades.length,2,prev.upper[1-i][1]);
      // Upper packets are already sorted with all positive grades.
      for (let j=0;j<count;j++) grades[z.fresh?grades.length-1-j:j]--;
      s.middle.push([grades,count]);
    }
    const [delivery,items]=prev.middle[i];
    const usable=(z.measure==='head'?availableHead(delivery):delivery.filter(Boolean).length)+s.stored[i];
    const offset=i===1?(z.phaseF??z.phase??0):(z.phase??0);
    const need=1+ +(s.served[i]>=6 && t%4===([2,0][i]+offset)%4);
    const water=(z.base??2)+ +(s.served[i]>=12 && t%4===([1,3][i]+offset)%4);
    s.stored[i]=Math.max(0,Math.min(s.capacity[i],usable-water));
    if (items>=need && usable>=water) {
      s.served[i]++;
      s.miss[i]=0;
    } else s.miss[i]++;
    const earned=Math.max(0,items-need);
    s.cash+=earned;
    s.gross+=earned;
    if (observe) observe({head:usable, headNeeded:water, goods:items, goodsNeeded:need,
      served:s.served[i]>prev.served[i], exports:earned});
  }
  // A daily permit withholds inputs for just this release. Inventory,
  // installed works and the split still carry over to tomorrow.
  if (z.daily) s.feed='22';
  s.lost=Math.max(...s.miss)>=4;
  return s;
}
export function step(input,m,t,z) {
  let s=period(input,m,t,z);
  if (t===24) for (const day of [25,26]) if (!s.lost) s=period(s,'-',day,z);
  return s;
}
export function verdict(s,level='standard') {
  if (!Object.hasOwn(targets,level)) throw new RangeError('Unknown target level');
  const target=targets[level];
  return {win:!s.lost && Math.min(...s.served)>=target[0] && s.cash>=target[1],
    served:s.served,cash:s.cash,gross:s.gross};
}
// Score actual service plus the effect of two packets already in transit.
export function rank(s,t,z) {
  let future=s;
  for(let d=t+1;d<=Math.min(24,t+2);d++) future=period(future,'-',d,z);
  return Math.min(...future.served)*4+future.served[0]+future.served[1]+
    .5*Math.min(future.cash,10)+.6*(s.capacity[0]+s.capacity[1])+
    .25*(future.stored[0]+future.stored[1])-.25*Math.max(...future.miss);
}
export const key = s => JSON.stringify(s);

// Previously published stress plan, retained for comparisons.
export const previousPlan='f21 - - - - F f12 - f21 E s4 f12 s3 f21 - f20 f21 - - f20 f21 s2 f12 s3'.split(' ');
