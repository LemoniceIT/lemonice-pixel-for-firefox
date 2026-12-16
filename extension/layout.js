const langSelect=$('#language');
for(const id of Object.keys(catalogs).sort((a,b)=>a==='en'?-1:b==='en'?1:a.localeCompare(b))){
 langSelect.add(new Option(catalogs[id].nativeName,id));
}
langSelect.value=uiLocale;
langSelect.onchange=()=>run(()=>browser.storage.local.set({language:langSelect.value}));
const columns=$('#columns'),alignment=$('#alignment');
const minColumns=3,maxColumns=10,defaultColumns='5';
function normalizeColumns(value){
 if(value==='fluid')return value;
 // Older profiles and backups allowed one to sixteen columns.
 if(!/^(?:[1-9]|1[0-6])$/.test(value))return defaultColumns;
 return String(Math.max(minColumns,Math.min(maxColumns,Number(value))));
}
for(let i=minColumns;i<=maxColumns;i++){
 const value=String(i),isDefault=value===defaultColumns;
 columns.add(new Option(isDefault?'5 (default)':value,value,isDefault,isDefault));
}
columns.add(new Option(msg('unlimited'),'fluid'));
function showLayout(){
 if(typeof updateGrid==='function')updateGrid();
}
for(const input of [columns,alignment]){
 input.onchange=()=>run(async()=>{
  showLayout();
  await browser.storage.local.set({[input.id]:input.value});
 });
}
browser.storage.onChanged.addListener((changes,area)=>{
 if(area!=='local'||!(changes.columns||changes.alignment))return;
 if(changes.columns)columns.value=normalizeColumns(changes.columns.newValue);
 if(changes.alignment)alignment.value=changes.alignment.newValue||'center';
 showLayout();
});
run(async()=>{
 const data=await browser.storage.local.get(['columns','alignment']);
 columns.value=normalizeColumns(data.columns);alignment.value=data.alignment||'center';
 if(columns.selectedIndex<0)columns.value=defaultColumns;
 if(alignment.selectedIndex<0)alignment.value='center';
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',showLayout,{once:true});
 else showLayout();
});

const viewKeys=['showDate','showClock','showSearch','includeFolders','showFilter','showOrder','showFolder','showSite','pixelTrail'];
const isDial=!!$('#grid');
function displayVisibility(){
 if(!isDial)return;
 setPixelTrail($('#pixelTrail').checked);
 $('#date').hidden=!$('#showDate').checked;
 $('#clock').hidden=!$('#showClock').checked;
 $('#search').hidden=!$('#showSearch').checked;
 $('.hero').hidden=viewKeys.slice(0,3).every(key=>!$('#'+key).checked);
 for(const [key,id] of Object.entries({showFilter:'filter',showOrder:'order',showFolder:'folder',showSite:'add'})){
  $('#'+id).hidden=!$('#'+key).checked||(id==='folder'&&!$('#includeFolders').checked);
 }
 if($('#filter').hidden&&$('#filter').value){$('#filter').value='';renderItems()}
 updateClock();
}
async function loadFolders(){
 const roots=$('#roots');
 roots.disabled=true;
 try{
  const [tree,base]=await Promise.all([browser.bookmarks.getTree(),browser.runtime.sendMessage({type:'root',create:false})]);
  const options=[];
  function append(node,path){
   if(node.type!=='folder')return;
   const names=path.concat(node.title||msg('folder'));
   options.push(new Option(names.join(' / '),node.id));
   for(const child of node.children||[])append(child,names);
  }
  for(const node of tree[0].children||[])append(node,[]);
  if(!base)options.unshift(new Option(msg('defaultFolder'),''));
  roots.replaceChildren(...options);
  roots.value=base?.id||'';
 }finally{roots.disabled=false}
}
$('#roots').onchange=()=>run(async()=>{
 const rootId=$('#roots').value;
 if(!rootId)return;
 await browser.storage.local.set({rootId});
 if(isDial)changeScope($('#includeFolders').checked);
});
for(const key of viewKeys){
 const input=$('#'+key);
 input.onchange=()=>run(async()=>{
  displayVisibility();
  if(isDial&&key==='includeFolders')changeScope(input.checked);
  await browser.storage.local.set({[key]:input.checked});
 });
}
browser.storage.onChanged.addListener((changes,area)=>{
 if(area!=='local')return;
 for(const key of viewKeys)if(changes[key])$('#'+key).checked=changes[key].newValue??true;
 if(viewKeys.some(key=>changes[key]))displayVisibility();
 if(changes.rootId&&(!isDial||$('#prefs').open))run(loadFolders);
 if(isDial&&(changes.rootId||changes.includeFolders))changeScope($('#includeFolders').checked);
});
run(async()=>{
 const prefs=await browser.storage.local.get([...viewKeys,'order']);
 for(const key of viewKeys)$('#'+key).checked=prefs[key]??true;
 if(!isDial)return loadFolders();
 displayVisibility();
 $('#order').value=prefs.order||'manual';
 changeScope($('#includeFolders').checked);
});
