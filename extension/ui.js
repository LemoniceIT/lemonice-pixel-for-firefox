const $=q=>document.querySelector(q);
function el(tag,cls='',text=''){
 const e=document.createElement(tag);e.className=cls;e.textContent=text;return e;
}
function button(label,fn,cls='',title=label){
 const b=el('button',cls,label);b.title=title;b.setAttribute('aria-label',title);b.type='button';
 b.onclick=e=>run(()=>fn(e));return b;
}
async function run(fn){
 try{return await fn()}catch(err){console.error(err);note(err.message||msg('error'))}
}
let timer;
function note(msg){
 const out=$('#note');out.textContent=msg;clearTimeout(timer);timer=setTimeout(()=>out.textContent='',4200);
}
function palette(s){
 const [base,bar,field,text,accent,detail]=current(s).colors;
 const props={base,bar,field,text,accent,detail,on:ink(accent),line:mix(bar,text,.2),muted:mix(bar,text,.76),hover:mix(bar,accent,.15)};
 for(const [key,val] of Object.entries(props))document.documentElement.style.setProperty('--'+key,val);
 document.documentElement.classList.toggle('pixels',s.pixels);
 document.documentElement.style.colorScheme=luminance(bar)<.179?'dark':'light';
 document.querySelectorAll('.paletteName').forEach(e=>e.textContent=current(s).name);
}
browser.storage.local.get('state').then(x=>palette(x.state||initial));
browser.storage.onChanged.addListener((changes,area)=>{if(area==='local'&&changes.state)palette(changes.state.newValue||initial)});
function switchTab(tab){return browser.tabs.update(tab.id,{active:true})}
function openOptions(){return browser.runtime.openOptionsPage()}
function debounce(fn,ms=90){
 let t;return ()=>{clearTimeout(t);t=setTimeout(()=>run(fn),ms)};
}

// One fixed scatter across the viewport. No repeating texture or per-load randomness.
if(document.querySelector('#grid,#shortcuts')){
 const field=el('div','pixelField');
 field.setAttribute('aria-hidden','true');
 let seed=1793;
 function sample(){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  return seed/4294967296;
 }
 const animated=!!document.querySelector('#grid');
 const points=[],groups=Array.from({length:animated?4:1},()=>[]);
 for(let i=0;i<2200&&points.length<260;i++){
  const x=sample()*100,y=sample()*100;
  if(points.some(([a,b])=>((a-x)*1.6)**2+(b-y)**2<12))continue;
  points.push([x,y]);
  const color=['var(--accent)','var(--detail)','var(--text)'][Math.floor(sample()*3)];
  const shadows=groups[points.length%groups.length];
  shadows.push(x.toFixed(2)+'vw '+y.toFixed(2)+'vh 0 '+Math.floor(sample()*3)+'px color-mix(in srgb,'+color+' '+Math.round((animated?1.55:1)*(7+sample()*19))+'%,transparent)');
 }
 for(const shadows of groups){
  const dot=el('i');dot.style.boxShadow=shadows.join(',');
  field.append(dot);
 }
 document.body.prepend(field);
 if(animated){
  const pause=()=>field.classList.toggle('paused',document.hidden);
  document.addEventListener('visibilitychange',pause);pause();
 }
}
