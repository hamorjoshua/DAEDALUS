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
  falls:['Cross the falls','Each loom uses water from its own bank and bales from the opposite bank.'],
  confluence:['Pair the bales','Match wool with flax at the dye works. Keep the mill running and leave enough water for the hamlet.'],
  streams:['Time the lock','The lock holds a day’s supply for the mill below. Move it to the other bank and that town misses a delivery two days later.']
};
const instructions={
  confluence:[
    'Each carrier brings two head. Each shed makes up to two bales at one head each. The ferry leaves room for just one bale on banks with one or two carriers. Unused fibre stays in stock, up to four.',
    'When the mill runs, it pairs one wool with one flax into cloth, up to two a day. Bales that are not paired wait at the mill, up to three of each. Extra bales are lost.',
    'The hamlet gets one head per West carrier after the first. The rest reaches the market. At most one spare West head joins the East stream above the mill. Two head bypass the wheel for washing. The mill needs three at the wheel to run. A stalled mill pairs nothing, so the bales wait.',
    'On a five-carrier day, try two West to run the mill or three West to supply the hamlet. Save surplus water in a tank on peak days.'
  ],
  streams:[
    'Press a gate to give it one fewer carrier on five. The next gate clockwise rises and gets one extra on seven. Six split evenly. Sign a change to fix the gate for this release and the next two.',
    'Each carrier brings three head. Each granary sends one sack per carrier, up to two. Grain starts clockwise from West to Middle to East and back through the lock to West. The arrows on the lock show the current direction.',
    'Tap the small tank or grain bin to preview a reversal. The lock slides across empty and its arrows disappear. You can still change an available gate. Undo cancels the reversal and keeps your gate choice. Signing spills the load and reverses the grain routes.',
    'The mills keep their loads. Two days later, the town you moved the lock to gets no fresh water or bread. To take back a signed reversal, tap Undo once to reopen the preview and again to cancel it.',
    'A mill grinds one sack per local carrier. Each flour costs one head to grind and one more to bake into bread. The mill beneath the lock delivers three days after release. The other mills take two days.',
    'H means head and B means bread. Watch the fourth forecast day for the town served by the lock. Only that town has a delivery on day 27.'
  ]
};
export const mapHints=map.id==='falls'?[]:[
  opening('goal',copy[map.id][0],copy[map.id][1],'#valley'),
  opening('gate','Set the gate',instructions[map.id][0],'.dam'),
  opening('turn','Sign a release',(map.id==='streams'?'You can set the gate and reverse the lock together. Tap the red handwheel to sign.':'Choose one change or hold, then tap the red handwheel.')+
    ` Serve each town ${goal} times and keep ${funds} funds. Four consecutive misses at one town end the campaign.`,'#sign')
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
    falls:'Send bales across the river to weave cloth on the opposite bank.',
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
      (map.id==='streams'?'You can reverse even when the gates are grey. Buying a tank takes a separate day.':'Change one setting or buy a tank per day.')+
      ' Every spare item earns one fund. Three funds buy storage for two spare head. After 24 orders the remaining deliveries settle automatically.'
    ].map(p=>'<p>'+p+'</p>').join('');
  }
}
