// Times are in normal-speed ms.
const speedKey='board-motion';
const speed=document.createElement('label');
speed.className='pace';
speed.innerHTML='Playback <select aria-label="Playback speed"><option value="1">Normal</option><option value="2">Half speed</option><option value="0">Instant</option></select>';
const picker=speed.querySelector('select');
document.querySelector('#intro .primary').before(speed);
function readPace(){
  try { picker.value=localStorage.getItem(speedKey)??'1' } catch { /* Session only. */ }
  if(!picker.value)picker.value='1';
}
readPace();
window.addEventListener('storage',readPace);
picker.onchange=()=>{try{localStorage.setItem(speedKey,picker.value)}catch{/* Session only. */}};
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
export const playbackPace=()=>reduced.matches||!Element.prototype.animate?0:Number(picker.value);

// Each callback may schedule further cues relative to its own start.
// Resolve even on interruption. The authoritative game state is committed only here.
export function play(board,stage,resolve,duration=1000){
  const main=document.querySelector('main'),skip=document.querySelector('#skip');
  if(main.inert)return;
  const pace=playbackPace();
  if(!pace)return resolve();

  const actors=[],animations=[],timers=[];
  const events=new AbortController(),options={capture:true,signal:events.signal};
  const focus=document.activeElement,width=innerWidth;
  let done=false;
  function finish(){
    if(done)return;
    done=true;
    events.abort();
    timers.forEach(clearTimeout);
    animations.forEach(a=>a.cancel());
    actors.forEach(n=>n.remove());
    skip.hidden=true;
    main.inert=false;
    board.classList.remove('playing');
    resolve();
    if(document.activeElement===document.body&&focus?.isConnected)focus.focus({preventScroll:true});
  }
  function at(time,fn){
    timers.push(setTimeout(()=>{
      if(done)return;
      try{fn()}catch(error){finish();throw error}
    },time*pace));
  }
  function animate(node,frames,duration,delay=0,fill='forwards'){
    if(!node)return;
    animations.push(node.animate(frames,{duration:duration*pace,delay:delay*pace,fill,easing:'ease-in-out'}));
  }
  // Anchor actors to the board so scrolling during playback cannot separate
  // a parcel from its route. Waypoints are measured in the same viewport.
  function fly(start,target,token,delay,duration,via=[]){
    const center=node=>{
      const r=node.getBoundingClientRect();
      return [r.left+r.width/2,r.top+r.height/2];
    };
    const [x,y]=center(start),frame=board.getBoundingClientRect();
    const piece=document.createElement('div');
    piece.className='flying';
    piece.setAttribute('aria-hidden','true');
    piece.append(token);
    Object.assign(piece.style,{position:'absolute',display:'flex',width:'max-content',
      left:x-frame.left+'px',top:y-frame.top+'px',translate:'-50% -50%',opacity:'0'});
    board.append(piece);
    actors.push(piece);
    const path=[[x,y],...via,center(target)].map(([u,v])=>({transform:`translate(${u-x}px,${v-y}px)`}));
    animate(piece,path,duration,delay);
    at(delay,()=>piece.style.opacity='');
    at(delay+duration,()=>piece.remove());
  }
  board.scrollIntoView({block:'nearest',behavior:'instant'});
  board.classList.add('playing');
  main.inert=true;
  skip.hidden=false;
  skip.focus({preventScroll:true});
  document.addEventListener('click',e=>{e.preventDefault();e.stopImmediatePropagation();finish()},options);
  document.addEventListener('keydown',e=>{if(e.key==='Escape')finish()},options);
  reduced.addEventListener('change',finish,options);
  window.addEventListener('resize',()=>{if(innerWidth!==width)finish()},options);
  try{
    stage({fly,animate,at,playbackMs:duration*pace});
    timers.push(setTimeout(finish,duration*pace));
  }catch(error){finish();throw error}
}
