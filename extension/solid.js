const disc=$('#disc'),hex=$('#hex'),brightness=$('#value'),picker=$('#solid');
let hue=0,saturation=0,chosen;
function showColor(color,typing=false){
 chosen=color.toLowerCase();
 if(!typing)hex.value=chosen;
 $('#saveSolid').disabled=false;
 const [r,g,b]=chosen.slice(1).match(/../g).map(x=>parseInt(x,16));
 const v=Math.max(r,g,b),delta=v-Math.min(r,g,b);
 if(v)saturation=delta/v;
 if(delta)hue=((v===r?(g-b)/delta:v===g?(b-r)/delta+2:(r-g)/delta+4)+6)%6;
 brightness.value=v;
 displayColor();
}
function displayColor(){
 const radians=hue*Math.PI/3,marker=disc.firstElementChild;
 marker.style.left=50+50*saturation*Math.sin(radians)+'%';
 marker.style.top=50-50*saturation*Math.cos(radians)+'%';
 disc.style.setProperty('--shade','rgba(0,0,0,'+(1-brightness.value/255)+')');
 const sample=$('#sampleKey');
 sample.style.background=chosen;sample.style.color=ink(chosen);
 for(const b of $('#tones').children)b.setAttribute('aria-pressed',String(b.dataset.color===chosen));
}
function fromWheel(){
 const channel=n=>{
  const k=(n+hue)%6;
  return Math.round(brightness.value*(1-saturation*Math.max(0,Math.min(k,4-k,1)))).toString(16).padStart(2,'0');
 };
 chosen='#'+[5,3,1].map(channel).join('');
 hex.value=chosen;$('#saveSolid').disabled=false;displayColor();
}
function position(e){
 const box=disc.getBoundingClientRect();
 const x=2*(e.clientX-box.left)/box.width-1,y=2*(e.clientY-box.top)/box.height-1;
 saturation=Math.min(1,Math.hypot(x,y));
 hue=(Math.atan2(x,-y)*3/Math.PI+6)%6;fromWheel();
}
disc.onpointerdown=e=>{if(e.button===0){disc.setPointerCapture(e.pointerId);position(e)}};
disc.onpointermove=e=>{if(disc.hasPointerCapture(e.pointerId))position(e)};
brightness.oninput=fromWheel;
hex.oninput=()=>{
 if(hex.validity.valid)showColor(hex.value,true);
 else $('#saveSolid').disabled=true;
};
async function openSolid(){
 const {state=initial}=await browser.storage.local.get('state');
 const p=current(state);
 $('#tones').replaceChildren(...p.colors.map((color,i)=>{
  const label=msg(['frame','bar','address','text','accent','details'][i])+' '+color;
  const b=button('',()=>showColor(color),'',label);
  b.style.background=color;b.dataset.color=color.toLowerCase();return b;
 }));
 showColor(solidTheme.colors[0]);$('#themes').close();picker.showModal();
}
$('#exitSolid').onclick=$('#undoSolid').onclick=()=>picker.close();
$('#saveSolid').onclick=()=>run(async()=>{
 if(!hex.validity.valid)return;
 const color=chosen;
 await browser.storage.local.set({keyTheme:'Solid',solidColor:color});
 solidTone(color);useTheme('Solid');picker.close();
});
