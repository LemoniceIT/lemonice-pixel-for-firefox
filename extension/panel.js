let state,draft;
const statusLine=$('footer');
function paint(colors) {
 const [base,bar,field,text,accent]=colors;
 const props={base,bar,field,text,accent,on:ink(accent),line:mix(bar,text,.25)};
 for(const [key,val] of Object.entries(props)) $('main').style.setProperty('--'+key,val);
 $('#sample div').classList.toggle('pattern',state.pixels);
}
function display(){
 const p=current(state);
 $('form').hidden=true;
 $('#home').hidden=false;
 $('#pixels').checked=state.pixels;
 paint(p.colors);
 $('#choices').replaceChildren();
 for(const entry of list(state)){
   const row=document.createElement('div'),btn=document.createElement('button');
   row.className='item';
   const active=p.id===entry.id;
   btn.setAttribute('aria-pressed',active);
   const name=document.createElement('span');
   name.textContent=(active?'✓  ':'')+entry.name;
   const strip=document.createElement('em');
   for(const hex of entry.colors){
     const swatch=document.createElement('i');
     swatch.style.backgroundColor=hex;
     strip.append(swatch);
   }
   btn.append(name,strip);
   btn.onclick=()=>save({...state,active:entry.id});
   row.append(btn);
   if(state.custom.includes(entry)){
     const del=document.createElement('button');
     del.textContent='×';
     del.title=msg('delPrefix')+entry.name;
     del.setAttribute('aria-label',del.title);
     del.onclick=()=>{
       del.textContent=msg('confirmDel');
       del.onblur=()=>{del.textContent='×'};
       del.onclick=()=>{
         if(del.textContent==='×'){ del.textContent=msg('confirmDel');return; }
         save({...state,active:active?'0':state.active,custom:state.custom.filter(c=>c.id!==entry.id)});
       };
     };
     row.append(del);
   }
   $('#choices').append(row);
 }
 statusLine.textContent=msg('active')+p.name;
 const active=$('#choices [aria-pressed=true]'); $('#choices').scrollTop=active.offsetTop-$('#choices').offsetTop-100;
}
async function save(next){
 try{
   await apply(next);
   await browser.storage.local.set({state:next});
   state=next;
   display();
 }catch(e){
   await apply(state).catch(()=>{});
   statusLine.textContent=msg('saveError');
   console.error(e);
 }
}
$('#pixels').onchange=e=>save({...state,pixels:e.target.checked});
$('#cancel').onclick=display;
$('#new').onclick=()=>{
 draft=[...current(state).colors];
 $('#home').hidden=true;
 $('form').hidden=false;
 $('#name').value='';
 $('#fields').replaceChildren();
 statusLine.textContent=msg('colorHint');
 [msg('frame'),msg('bar'),msg('address'),msg('text'),msg('accent'),msg('details')].forEach((label,i)=>{
   const box=document.createElement('label');
   const color=document.createElement('input'),hex=document.createElement('input');
   color.type='color';hex.type='text';
   hex.pattern='#[0-9a-fA-F]{6}';hex.maxLength=7;hex.required=true;
   color.value=hex.value=draft[i];
   color.setAttribute('aria-label',label);
   hex.setAttribute('aria-label',label+' HEX');
   color.oninput=()=>{draft[i]=hex.value=color.value;preview()};
   hex.oninput=()=>{if(hex.validity.valid){draft[i]=color.value=hex.value;preview()}};
   box.append(color,label,hex);$('#fields').append(box);
 });
 $('#name').focus();
};
function problem(colors=draft){
 const [base,bar,field,text,accent,detail]=colors;
 if([base,bar,field].some(bg=>contrast(bg,text)<4.5))return msg('textError');
 if(contrast(accent,bar)<3||contrast(accent,base)<3)return msg('accentError');
 if(contrast(detail,bar)<3)return msg('detailError');
 return '';
}
function preview(){
 const err=problem();
 statusLine.textContent=err||msg('preview');
 if(!err)paint(draft);
}
$('form').onsubmit=e=>{
 e.preventDefault();
 const name=$('#name').value.trim();
 if(problem()){preview();return}
 if(!name||list(state).some(p=>p.name.toLowerCase()===name.toLowerCase())){
   statusLine.textContent=msg('nameError');return;
 }
 const entry={id:crypto.randomUUID(),name,colors:draft};
 save({...state,active:entry.id,custom:[...state.custom,entry]});
};
browser.storage.local.get('state').then(data=>{state=data.state||initial;display()});
