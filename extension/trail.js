// Small, bounded bursts on an 8px grid. The fixed background stays untouched.
const setPixelTrail=(()=>{
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const groups=[
  '-16px 8px var(--detail),8px -16px var(--accent),24px 8px var(--text)',
  '-8px -16px var(--accent),16px -8px var(--detail),8px 16px var(--accent),-24px 0 var(--text)',
  '-16px -8px var(--detail),0 16px var(--text),16px 8px var(--accent)',
  '8px 8px var(--accent),-24px -8px var(--detail),16px -16px var(--text)'
 ];
 const pool=[];
 let enabled=false,listening=false,frame=0,x,y,lastX,lastY,lastTime=-Infinity,index=0;
 function draw(time){
  frame=0;
  if(time-lastTime<24||Math.hypot(x-lastX,y-lastY)<12)return;
  lastTime=time;lastX=x;lastY=y;
  const slot=index++%20;
  let dot=pool[slot];
  if(!dot){
   dot=el('span','pixelTrace');dot.setAttribute('aria-hidden','true');
   dot.style.boxShadow=groups[slot%groups.length];
   document.body.append(dot);pool.push(dot);
  }
  dot.style.transform='translate('+x+'px,'+y+'px)';
  dot.animate([{opacity:.55},{opacity:.24,offset:.36},{opacity:0}],{duration:420,easing:'steps(8,end)'});
 }
 function move(e){
  if(e.pointerType!=='mouse'||e.buttons||e.target.closest('dialog,button,input,select,a,.card'))return;
  x=Math.round(e.clientX/8)*8;y=Math.round(e.clientY/8)*8;
  if(!frame)frame=requestAnimationFrame(draw);
 }
 function sync(){
  const active=enabled&&!reduced.matches&&!document.hidden;
  if(active===listening)return;
  listening=active;
  if(active){document.addEventListener('pointermove',move,{passive:true});return}
  document.removeEventListener('pointermove',move);
  cancelAnimationFrame(frame);frame=0;lastTime=-Infinity;lastX=lastY=undefined;index=0;
  for(const dot of pool)dot.remove();
  pool.length=0;
 }
 reduced.addEventListener('change',sync);
 document.addEventListener('visibilitychange',sync);
 return value=>{enabled=value;sync()};
})();
