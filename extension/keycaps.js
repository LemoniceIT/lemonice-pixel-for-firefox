let selected=keyThemes[0];
function keyColor(theme,index,cols,total){
 if(theme===solidTheme)return theme.colors[0];
 const col=index%cols,row=Math.floor(index/cols);
 const rows=Math.ceil(total/cols),x=cols>1?col/(cols-1):0,y=rows>1?row/(rows-1):0;
 let t;
 switch(theme.pattern){
 case 'sweep':t=.78*x+.22*y;break;
 case 'wave':t=.5+.49*Math.sin(x*3.7-y*2.9-1.4);break;
 case 'vertical':t=.78*y+.22*x;break;
 case 'blossom':t=Math.abs(x-.5)*1.5+.25*y;break;
 case 'stripe':t=.7*x+.3*y;break;
 case 'radial':t=1-Math.hypot(x-.5,y-.5)*1.4;break;
 default:t=.55*x+.45*y;
 }
 if(rows===1)t=x;
 if(cols===1)t=y;
 const pos=Math.max(0,Math.min(1,t))*(theme.colors.length-1);
 return mix(theme.colors[Math.floor(pos)],theme.colors[Math.ceil(pos)],pos%1);
}
function paintKeys(theme=selected){
 const grid=$('#grid');
 if(!grid.firstElementChild)return;
 const cols=Math.max(1,getComputedStyle(grid).gridTemplateColumns.split(' ').length);
 const cards=grid.querySelectorAll('.card');
 cards.forEach((card,i)=>{
  const tone=keyColor(theme,i,cols,cards.length);
  const dark='#090a12',light='#ffffff';
  const fg=contrast(tone,light)>=4.6?light:contrast(tone,dark)>=4.5?dark:'#000000';
  card.style.setProperty('--key',tone);
  card.style.setProperty('--legend',fg);
  card.style.setProperty('--rim',mix(tone,'#080914',.29));
 });
}
function useTheme(name){
 selected=keyThemes.find(t=>t.name===name)||keyThemes[0];
 $('#styleName').textContent=selected.name;
 $('#spectrum').style.background=selected===solidTheme?selected.colors[0]:'linear-gradient(90deg,'+selected.colors.join(',')+')';
 for(const b of $('#swatches').children)b.setAttribute('aria-pressed',String(b.dataset.name===selected.name));
 paintKeys();
}
for(const theme of keyThemes){
 const b=button('',async()=>{
  if(theme===solidTheme){openSolid();return}
  useTheme(theme.name);$('#themes').close();
  await browser.storage.local.set({keyTheme:theme.name});
 },'themeChoice',theme.name);
 b.dataset.name=theme.name;
 const mini=el('span','mini');
 for(let i=0;i<24;i++){
  const k=el('i');k.style.backgroundColor=keyColor(theme,i,8,24);mini.append(k);
 }
 b.append(mini,el('span','',theme.name));$('#swatches').append(b);
 b.onpointerenter=b.onfocus=()=>paintKeys(theme);
}
$('#styles').onclick=()=>{
 $('#themes').showModal();$('#swatches [aria-pressed=true]')?.focus();
};
$('#dismiss').onclick=()=>$('#themes').close();
$('#themes').onclose=()=>paintKeys();
browser.storage.onChanged.addListener((changes,area)=>{
 if(area!=='local')return;
 if(changes.solidColor||changes.state)run(loadKeys);
 else if(changes.keyTheme)useTheme(changes.keyTheme.newValue);
});
useTheme();
function solidTone(color){
 solidTheme.colors[0]=color;
 for(const i of document.querySelectorAll('[data-name="Solid"] i'))i.style.backgroundColor=color;
}
async function loadKeys(){
 const {state=initial,keyTheme,solidColor}=await browser.storage.local.get(['state','keyTheme','solidColor']);
 solidTone(solidColor||current(state).colors[4]);useTheme(keyTheme);
}
run(loadKeys);
