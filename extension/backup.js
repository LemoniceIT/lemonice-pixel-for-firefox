const prefsStore=browser.storage.local;
const commandNames=['_execute_action','_execute_sidebar_action','add-dial','next-theme'];
async function snapshot(){
 const {state=initial,keyTheme='Rainbow',alignment='center',solidColor,columns=defaultColumns,order='manual',rootId}=await prefsStore.get(['state','keyTheme','alignment','solidColor','columns','order','rootId']);
 const shortcuts={};
 for(const c of await browser.commands.getAll()){
  if(commandNames.includes(c.name))shortcuts[c.name]=c.shortcut||'';
 }
 const data={format:'lemonice-pixel',schema:1,state,keyTheme,alignment,solidColor:solidColor||current(state).colors[4],columns:normalizeColumns(columns),order,shortcuts};
 const view=await prefsStore.get([...viewKeys,"language"]);
 data.language=view.language||"en";
 for(const key of viewKeys)data[key]=view[key]??true;
 if(rootId)data.rootId=rootId;
 return data;
}
function validate(data){
 const check=ok=>{if(!ok)throw Error(msg('invalid'))};
 check(data?.format==='lemonice-pixel'&&data.schema===1);
 const {state:s,keyTheme,columns,order,shortcuts,rootId}=data;
 check(keyThemes.some(t=>t.name===keyTheme)&&['az','recent','manual'].includes(order));
 check(typeof columns==='string'&&/^(default|fluid|[1-9]|1[0-6])$/.test(columns));
 check(typeof s?.pixels==='boolean'&&Array.isArray(s.custom));
 const ids=new Set(presets.map(p=>p.id)),names=new Set(presets.map(p=>p.name.toLowerCase()));
 const custom=s.custom.map(p=>{
  const {name,id,colors}=p;
  check(typeof id==='string'&&/^[a-z0-9_-]{1,64}$/i.test(id)&&!ids.has(id));
  check(typeof name==='string'&&name.trim()&&name.length<=30&&!names.has(name.trim().toLowerCase()));
  check(Array.isArray(colors)&&colors.length===6&&colors.every(v=>typeof v==='string'&&/^#[a-f0-9]{6}$/i.test(v))&&!problem(colors));
  ids.add(id);names.add(name.trim().toLowerCase());
  return {name:name.trim(),id,colors};
 });
 check(ids.has(s.active));
 check(shortcuts&&Object.keys(shortcuts).length===commandNames.length);
 const seen=new Set(),bindings={};
 for(const k of commandNames){
  const v=shortcuts[k];check(typeof v==='string'&&v.length<=80&&!/[\x00-\x1f]/.test(v));
  if(v){check(!seen.has(v.toLowerCase()));seen.add(v.toLowerCase())}
  bindings[k]=v;
 }
 const {alignment='center',solidColor=current({active:s.active,custom}).colors[4]}=data;
 check(['center','left','right'].includes(alignment));
 check(typeof solidColor==='string'&&/^#[a-f0-9]{6}$/i.test(solidColor));
 const settings={alignment,solidColor,state:{active:s.active,pixels:s.pixels,custom},order,columns:normalizeColumns(columns),keyTheme};
 for(const key of viewKeys){
  check(data[key]===undefined||typeof data[key]==='boolean');
  settings[key]=data[key]??true;
 }
 if(data.language!==undefined){check(validLanguage(data.language));settings.language=data.language}
 if(rootId!==undefined){
  check(typeof rootId==='string'&&/^[\w-]{1,64}$/.test(rootId));
  settings.rootId=rootId;
 }
 return {settings,bindings};
}
async function setBindings(bindings,names){
 for(const name of names)await browser.commands.update({name,shortcut:''});
 for(const name of names)if(bindings[name])await browser.commands.update({name,shortcut:bindings[name]});
}
async function restoreSettings(file){
 if(!file||file.size>2*1024*1024)throw Error(msg('invalid'));
 let payload;
 try{payload=validate(JSON.parse(await file.text()))}catch{throw Error(msg('invalid'))}
 const {settings,bindings}=payload;
 if(settings.rootId){
  const folder=await browser.bookmarks.get(settings.rootId).catch(()=>[]);
  if(folder[0]?.type!=='folder')delete settings.rootId;
 }
 if(!confirm(msg('replace')))return;
 const prev=await snapshot();
 const edits=commandNames.filter(k=>bindings[k]!==prev.shortcuts[k]);
 try{
  await setBindings(bindings,edits);
  await apply(settings.state);
  await prefsStore.set(settings);
 }catch{
  try{await setBindings(prev.shortcuts,edits)}finally{await apply(prev.state);await keys()}
  throw Error(msg('rollback'));
 }
 for(const key of viewKeys)$('#'+key).checked=settings[key];
 columns.value=settings.columns;alignment.value=settings.alignment;state=settings.state;display();await keys();note(msg('restored'));
}
$('#export').onclick=()=>run(async()=>{
 const data=await snapshot();
 const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});
 const url=URL.createObjectURL(blob),a=el('a');
 a.href=url;a.download='Lemonice-Pixel-Settings.json';
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
});
$('#import').onclick=()=>$('#upload').click();
$('#upload').onchange=e=>run(async()=>{
 const file=e.target.files[0];e.target.value='';if(!file)return;
 $('#import').disabled=true;
 try{await restoreSettings(file)}finally{$('#import').disabled=false}
});