const B=browser.bookmarks,S=browser.storage.local;
const root=create=>browser.runtime.sendMessage({type:'root',create});
const dateFmt=new Intl.DateTimeFormat(uiLocale.replace('_','-'),{weekday:'long',day:'numeric',month:'long',year:'numeric'});
let clockTimer,dayShown;
function updateClock(){
 clearTimeout(clockTimer);
 const clock=$('#clock'),date=$('#date');
 if(document.hidden||(clock.hidden&&date.hidden))return;
 const now=new Date();
 if(!clock.hidden){
  const str=now.toTimeString().slice(0,8);
  if(!clock.firstChild)clock.append(document.createTextNode(''),el('b'));
  clock.firstChild.nodeValue=str.slice(0,5);clock.lastChild.textContent=str.slice(5);
 }
 if(!date.hidden&&dayShown!==now.toDateString()){
  dayShown=now.toDateString();date.textContent=dateFmt.format(now);
 }
 const midnight=new Date(now.getFullYear(),now.getMonth(),now.getDate()+1);
 clockTimer=setTimeout(updateClock,clock.hidden?midnight-now+25:1000-now.getMilliseconds());
}
document.addEventListener('visibilitychange',updateClock);
const pickerDialog=$('#palettePicker');
let savedPalette=initial,changingPalette=false;
function restorePreview(){palette(savedPalette)}
async function selectPalette(id){
 if(changingPalette)return;
 changingPalette=true;
 try{
  const {state=initial}=await S.get('state');
  savedPalette=state;
  if(!list(state).some(p=>p.id===id))throw Error(msg('saveError'));
  const next={...state,active:id};
  await apply(next);
  await S.set({state:next});
  savedPalette=next;
 }catch(error){
  await apply(savedPalette).catch(()=>{});
  throw error;
 }finally{
  changingPalette=false;
  restorePreview();
  pickerDialog.close();
 }
}
$('#options').onclick=()=>run(async()=>{
 if(changingPalette||pickerDialog.open)return;
 savedPalette=(await S.get('state')).state||initial;
 const rows=list(savedPalette).map(entry=>{
  const option=button('',()=>selectPalette(entry.id),'paletteChoice',entry.name);
  option.setAttribute('aria-pressed',String(savedPalette.active===entry.id));
  const colors=el('span','paletteStrip');
  for(const hex of entry.colors){
   const chip=el('i');chip.style.backgroundColor=hex;colors.append(chip);
  }
  option.append(el('span','ellipsis grow',entry.name),colors);
  option.onpointerenter=option.onfocus=()=>{
   if(!changingPalette)palette({...savedPalette,active:entry.id});
  };
  option.onpointerleave=option.onblur=restorePreview;
  return option;
 });
 $('#paletteList').replaceChildren(...rows);
 pickerDialog.showModal();
 $('#paletteList [aria-pressed=true]')?.focus();
});
pickerDialog.onclose=restorePreview;
pickerDialog.oncancel=e=>{if(changingPalette)e.preventDefault()};
$('#closePalette').onclick=()=>{if(!changingPalette)pickerDialog.close()};
$('#paletteSettings').onclick=()=>{
 if(changingPalette)return;
 restorePreview();pickerDialog.close();openOptions();
};
for(const box of [pickerDialog,$('#prefs')]){
 box.addEventListener('click',e=>{
  if(e.target!==box||changingPalette)return;
  const r=box.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)box.close();
 });
}
browser.storage.onChanged.addListener((changes,area)=>{
 if(area==='local'&&changes.state&&pickerDialog.open&&!changingPalette){
  savedPalette=changes.state.newValue||initial;
  pickerDialog.close();
 }
});
$('#side').onclick=()=>run(()=>browser.sidebarAction.open());
$('#search').onsubmit=e=>{
 e.preventDefault();const q=$('#query').value.trim();if(!q)return;
 const action=destination(q);
 if(!action){note(msg('searchBlocked'));return}
 if(action.url)location.assign(action.url);
 else run(()=>browser.search.query({text:action.query,disposition:'CURRENT_TAB'}));
};
let includeChildren=true,home,here,folders=[],items=[],serial=0;
function walk(n,path=[],out=[]){
 if(n.type!=='folder')return out;
 const next=[...path,n];out.push({n,path:next});
 for(const child of n.children||[])walk(child,next,out);
 return out;
}
function fill(select,all,id){
 select.replaceChildren(...all.map(x=>new Option(x.path.map(n=>n.title).filter(Boolean).join(' / '),x.n.id)));
 select.value=id;
}
function go(id){here=id;$('#filter').value='';run(refresh)}
function tabsFor(active){
 const box=$('#folderTabs');box.replaceChildren();
 if(!active||!includeChildren)return;
 for(const [i,level] of active.path.entries()){
  const children=level.children.filter(n=>n.type==='folder');
  if(!children.length)continue;
  const nav=el('nav','folders');nav.setAttribute('aria-label',msg('subfolders')+level.title);
  for(const n of [level,...children]){
   const tab=button(n===level?'⌂ '+level.title:n.title,()=>go(n.id),'ellipsis',n.title);
   tab.setAttribute('aria-pressed',String((active.path[i+1]||level).id===n.id));
   if(n!==level){
    tab.oncontextmenu=e=>{e.preventDefault();edit(n,true)};
    tab.ondragover=e=>e.preventDefault();
    tab.ondrop=e=>{e.preventDefault();const id=e.dataTransfer.getData('application/x-pixel-id');
     if(items.some(x=>x.id===id&&x.type==='bookmark'))run(async()=>{if(!await usableFolder(n.id))throw Error(msg('invalidFolder'));await B.move(id,{parentId:n.id});await refresh()})};
   }
   nav.append(tab);
  }
  box.append(nav);
 }
}
async function refresh(){
 const version=++serial,base=await root(false);
 const tree=!base?null:includeChildren?(await B.getSubTree(base.id))[0]:
  {...base,children:(await B.getChildren(base.id)).filter(n=>n.type==='bookmark')};
 if(tree)excludeTrash(tree,(await S.get('trashId')).trashId);
 if(version!==serial)return;
 home=tree;folders=home?walk(home):[];
 const active=folders.find(f=>f.n.id===here)||folders[0];
 here=active?.n.id;tabsFor(active);
 $('#path').replaceChildren();
 if(here&&here!==home?.id)$('#path').append(button('•••',()=>edit(active.n,true),'',msg('editFolder')));
 renderItems();
}
function renderItems(){
 const active=folders.find(f=>f.n.id===here)||folders[0];
 const q=$('#filter').value.trim().toLowerCase();
 items=(q?folders.flatMap(f=>f.n.children||[]):active?.n.children||[]).filter(n=>
  ((q&&n.type==='folder')||webURL(n.url))&&(n.title+' '+(n.url||'')).toLowerCase().includes(q));
 const mode=$('#order').value;
 if(mode==='az')items.sort((a,b)=>a.title.localeCompare(b.title,uiLocale));
 if(mode==='recent')items.sort((a,b)=>b.dateAdded-a.dateAdded);
 const manual=!q&&mode==='manual';
 $('#grid').replaceChildren(...items.map((n,i)=>tile(n,i,manual)));
 paintKeys();
 if(!items.length)$('#grid').append(el('div','empty',q?msg('empty'):msg('emptyFolder')));
 $('#summary').textContent=items.length+msg('items')+(manual&&items.length?msg('dragHint'):'');
}
function tile(n,index,manual){
 const folder=n.type==='folder',card=el('div','card');
 const a=el(folder?'button':'a','tile');
 const name=n.title||webURL(n.url)?.host||msg('folder');
 if(folder)a.onclick=()=>go(n.id);
 else{a.href=n.url;a.rel='noreferrer';}
 const site=folder?n.children.length+msg('items'):webURL(n.url).hostname.replace(/^www\./,'');
 a.title=name+' · '+site;
 const number=el('span','number',folder?'▰':String(index+1).padStart(2,'0'));
 number.setAttribute('aria-hidden','true');
 a.append(number,el('span','name',name),el('span','domain ellipsis',site));
 const more=button('•••',()=>edit(n,folder),'more',msg('edit')+name);
 card.append(a,more);
 card.oncontextmenu=e=>{if(!e.shiftKey){e.preventDefault();edit(n,folder)}};
 a.draggable=manual;
 if(manual){
  a.ondragstart=e=>e.dataTransfer.setData('application/x-pixel-id',n.id);
  card.ondragover=e=>e.preventDefault();
  card.ondrop=e=>{e.preventDefault();const id=e.dataTransfer.getData('application/x-pixel-id');
   if(id!==n.id&&items.some(x=>x.id===id))run(async()=>{if(!await usableFolder(here))throw Error(msg('invalidFolder'));await B.move(id,{parentId:here,index:n.index});await refresh()})};
 }
 return card;
}
function edit(n,folder){
 $('#editor').reset();$('#heading').textContent=(n?msg('edit'):msg('add'))+(folder?msg('folderLower'):msg('siteLower'));
 $('#error').textContent='';$('#title').value=n?.title||'';$('#url').value=n?.url||'';
 $('#link').hidden=folder;$('#url').required=!folder;
 $('#parent').hidden=!home;$('#remove').hidden=!n;
 fill($('#dest'),folders.filter(f=>!f.path.some(x=>x.id===n?.id)),n?.parentId||here);
 $('#remove').onclick=()=>attempt(async()=>{
  if(folder&&n.children?.length)throw Error(msg('emptyOnly'));
  if(!confirm(msg('deleteStart')+(n.title||n.url||msg('folder'))+msg('deleteEnd')))return;
  await browser.runtime.sendMessage({type:'trashMove',id:n.id,parentId:n.parentId});
  offerUndo(n.id);$('#edit').close();await refresh();
 });
 $('#editor').onsubmit=e=>{
  e.preventDefault();attempt(async()=>{
   const title=$('#title').value.trim();if(!title)throw Error(msg('enterName'));
   const url=webURL($('#url').value);if(!folder&&!url)throw Error(msg('enterUrl'));
   const parentId=$('#dest').value||(await root(true)).id;
   if((folder&&title===trashName)||!await usableFolder(parentId))throw Error(msg('invalidFolder'));
   if(n&&!await usableFolder(n.parentId))throw Error(msg('invalidFolder'));
   const data=folder?{title}:{title,url:url.href};

   if(n){
    if(n.parentId!==parentId)await B.move(n.id,{parentId});
    await B.update(n.id,data);
   }else await B.create({...data,parentId});
   $('#edit').close();go(parentId);
  })
 };
 $('#edit').showModal();
}
async function attempt(fn){
 const submit=$('#editor .primary'),remove=$('#remove');if(submit.disabled)return;
 submit.disabled=remove.disabled=true;
 try{await fn()}catch(err){$('#error').textContent=err.message}finally{submit.disabled=remove.disabled=false}
}
$('#add').onclick=()=>edit(null,false);$('#folder').onclick=()=>edit(null,true);
$('#cancel').onclick=()=>$('#edit').close();
const redraw=debounce(refresh);
$('#filter').oninput=debounce(renderItems);
$('#order').onchange=()=>run(async()=>{await S.set({order:$('#order').value});renderItems()});
for(const event of ['onCreated','onChanged','onRemoved','onMoved'])B[event].addListener(redraw);
browser.storage.onChanged.addListener((changes,area)=>{
 if(area!=='local')return; if(changes.order)$('#order').value=changes.order.newValue||'manual'; if(changes.order)renderItems()
});
function changeScope(include){
 includeChildren=include;here=null;$('#filter').value='';$('#folder').hidden=!include||!$('#showFolder').checked;run(refresh);
}
