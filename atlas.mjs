import {catalogSize} from './tools/balance/game.mjs';
import {maps} from './tools/balance/maps.mjs';
import {opening} from './tips.mjs';

const byId=id=>document.getElementById(id);
const params=new URLSearchParams(location.search);
const id=params.get('map');
export const map=Object.hasOwn(maps,id)?maps[id]:maps.falls;
export const level=Object.hasOwn(map.targets,params.get('level'))?params.get('level'):'standard';
export const [goal,funds]=map.targets[level];
const copy={
  falls:['Cross the falls','Send bales across the bridge. Each loom needs the other bank’s bales and its own water.'],
  confluence:['Pair the bales','Match wool with flax at the dye works. Keep the mill running and leave enough water for the hamlet.'],
  streams:['Time the lock','Grain travels clockwise. East sacks spend an extra day in the lock on the way to the West mill.']
};
const instructions={
  confluence:[
    'Each carrier brings two head. Each shed makes up to two bales at one head each. The ferry leaves room for just one bale on banks with one or two carriers. Unused fibre stays in stock, up to four.',
    'When the mill runs, it pairs one wool with one flax into cloth, up to two a day. Bales that are not paired wait at the mill, up to three of each. Extra bales are lost.',
    'The hamlet gets one head per West carrier after the first. The rest reaches the market. At most one spare West head joins the East stream above the mill. Two head bypass the wheel for washing. The mill needs three at the wheel to run. A stalled mill pairs nothing, so the bales wait.',
    'On a five-carrier day, try two West to run the mill or three West to supply the hamlet. Save surplus water in a tank on peak days.'
  ],
  streams:[
    'Choose one of three gates. Six carriers split evenly. On five, the selected bank gets one fewer. On seven, the next bank clockwise gets one extra. The gate stays set until you change it.',
    'Each carrier brings three head. Each granary sends up to two sacks clockwise, one per carrier. West feeds Middle, Middle feeds East and East feeds West through the lock.',
    'A mill grinds one sack per local carrier. Each flour costs one head to grind and one more to bake into bread. The West lock holds its sacks and mill water for an extra day. A release arrives two days later at Middle and East, three days later at West.',
    'H means head and B means bread. Rotate the short releases so one town does not go dry. Watch the fourth forecast day for West. Only West receives a final delivery on day 27.'
  ]
};
export const mapHints=map.id==='falls'?[]:[
  opening('goal',copy[map.id][0],copy[map.id][1],'#valley'),
  opening('gate','Set the gate',instructions[map.id][0],'.dam'),
  opening('turn','Sign a release',`Choose one change or hold, then tap the red handwheel. Serve each town ${goal} times and keep ${funds} funds. Four consecutive misses at one town end the campaign.`,'#sign')
];
export function installAtlas(start){
  document.body.dataset.map=map.id;
  document.title=map.name+' · Daedalus';
  byId('mapName').textContent=map.name;
  const seed=Number(params.get('seed'));
  if(Number.isInteger(seed)&&seed>=0&&seed<catalogSize)byId('seed').value=seed;
  const setup=byId('mapChoice'),tiers=byId('level');
  setup.innerHTML=Object.values(maps).map(m=>`<option value="${m.id}">${m.name}</option>`).join('');
  function describe(){
    const [days,cash]=maps[setup.value].targets[tiers.value];
    byId('objective').textContent=`Serve every town ${days} times and finish with ${cash} funds. Four straight misses in any town end the season.`;
  }
  setup.onchange=tiers.onchange=describe;
  byId('again').onclick=byId('settings').onclick=()=>{
    setup.value=map.id;
    tiers.value=level;
    describe();
    byId('setup').showModal();
  };
  function navigate(id,tier){
    const url=new URL(location.href);
    url.hash='';
    url.search=new URLSearchParams({map:id,level:tier,seed:byId('seed').value});
    try{
      sessionStorage.setItem(location.pathname+'-entered','yes');
      sessionStorage.setItem('daedalus-next-tips',byId('intro').querySelector('.tip-settings select').value);
    }catch{}
    location.assign(url);
  }
  byId('deal').onsubmit=event=>{
    event.preventDefault();
    if(setup.value===map.id&&tiers.value===level)start();
    else navigate(setup.value,tiers.value);
  };
  const menu=byId('atlas'),intro=byId('intro');
  try{
    const preference=sessionStorage.getItem('daedalus-next-tips');
    if(preference){
      sessionStorage.removeItem('daedalus-next-tips');
      const toggle=intro.querySelector('.tip-settings select');
      toggle.value=preference;
      toggle.dispatchEvent(new Event('change'));
    }
  }catch{ /* The per-map preference still works without session storage. */ }
  const open=intro.querySelector('.primary');
  menu.innerHTML=Object.values(maps).map(m=>`
    <button type="button" data-id="${m.id}">
      <img src="${m.id}.webp" alt="">
      <span>${m.name}</span>
    </button>`).join('');
  const replay=intro.querySelector('.tip-settings button');
  replay.title=replay.textContent;
  // Keep the title menu's tab order in step with the visible controls.
  open.after(intro.querySelector('.pace'),intro.querySelector('.tip-settings'));
  const summary={
    falls:'Send bales across the bridge to weave cloth on the opposite bank.',
    confluence:'Pair bales at the dye works while keeping water flowing to the hamlet.',
    streams:'Send grain around three mills and plan for a day’s delay at the lock.'
  };
  function select(m){
    for(const b of menu.children)b.setAttribute('aria-pressed',b.dataset.id===m.id);
    const [days,cash]=m.targets[level];
    byId('overview').textContent=summary[m.id];
    intro.querySelector('.tip').textContent=`Serve each town ${days} times and save ${cash} funds.`;
    open.textContent=m===map?'Open the sluice':'Start '+m.name;
    open.onclick=()=>m===map?intro.close():navigate(m.id,level);
  }
  select(map);
  menu.onclick=e=>{
    const b=e.target.closest('button');
    if(b)select(maps[b.dataset.id]);
  };
  intro.addEventListener('close',()=>select(map));
  if(instructions[map.id]){
    byId('rules').innerHTML='<summary>How releases travel</summary>'+[...instructions[map.id],
      'Change one setting or buy a tank per day. Every spare item earns one fund. Three funds buy storage for two spare head. After 24 orders the remaining deliveries settle automatically.'
    ].map(p=>'<p>'+p+'</p>').join('');
  }
}
