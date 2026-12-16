const B=browser.bookmarks,S=browser.storage.local;
async function removeOldMedia(){
 const keys=S.getKeys?await S.getKeys():Object.keys(await S.get(null));
 const obsolete=keys.filter(k=>k==='openGraph'||/^(pic|failed|legacy|source):/.test(k));
 if(obsolete.length)await S.remove(obsolete);
}
async function restore(){
 await removeOldMedia();
 const {state=initial}=await S.get('state');await apply(state);
}
async function menus(){
 await localeReady;
 await browser.menus.removeAll();
 for(const [id,title,contexts] of [
  ['add-dial',msg('saveDial'),['page','tab']],
  ['add-link',msg('addLink'),['link']],
  ['open-dial',msg('openDial'),['page','tab']],
  ['sidebar',msg('manage'),['tab','page']],
  ['next-theme',msg('next'),['page','tab']],
  ['search',msg('contextSearch'),['selection']]
 ])browser.menus.create({id,title,contexts});
}
async function installed(details){
 await Promise.all([restore(),menus()]);
 if(details.reason==='install'&&!(await S.get('welcomed')).welcomed){
  await browser.tabs.create({url:browser.runtime.getURL('welcome.html')});
 }
 await S.set({welcomed:true});
}
browser.runtime.onInstalled.addListener(installed);
browser.runtime.onStartup.addListener(restore);
async function getRoot(create=false){
 const {rootId}=await S.get('rootId');
 if(rootId){
   const node=await B.get(rootId).catch(()=>[]);
   if(node[0]?.type==='folder')return node[0];
 }
 const found=(await B.search({title:'Speed Dial'})).find(x=>x.type==='folder');
 if(found)return found;
 if(create){
  const folder=await B.create({title:'Speed Dial'});
  await S.set({rootId:folder.id});return folder;
 }
 return null;
}
let pending=Promise.resolve();
function root(create){
 const request=pending.then(()=>getRoot(create));
 pending=request.catch(()=>{});return request;
}
async function execute(id,tab,info={}){
 if(id!=='sidebar')await localeReady;
 switch(id){
 case 'sidebar':return browser.sidebarAction.open();
 case 'open-dial':await browser.tabs.create({url:browser.runtime.getURL('dial.html')});return;
 case 'search':{
   const action=destination(info.selectionText||'');
   if(!action)throw Error(msg('notSent'));
   return browser.search.query({text:info.selectionText,disposition:'NEW_TAB'});
 }
 case 'next-theme':{
   const {state=initial}=await S.get('state'),all=list(state);
   state.active=all[(all.findIndex(p=>p.id===state.active)+1)%all.length].id;
   await apply(state);await S.set({state});return current(state).name;
 }
 case 'add-link':case 'add-dial':{
   const t=tab||(await browser.tabs.query({currentWindow:true,active:true}))[0];
   const url=id==='add-link'?info.linkUrl:t?.url;
   if(!webURL(url))throw Error(msg('openSite'));
   const parentId=(await root(true)).id;
   const title=(id==='add-link'?info.linkText:t.title)||new URL(url).hostname;
   if((await B.getChildren(parentId)).some(x=>x.url===url))return msg('exists');
   await B.create({parentId,title,url});return msg('saved');
 }
 }
}
async function signal(task){
 try{const msg=await task;if(msg)await browser.action.setBadgeText({text:'✓'})}
 catch{await browser.action.setBadgeText({text:'!'})}
 setTimeout(()=>browser.action.setBadgeText({text:''}),1800);
}
browser.menus.onClicked.addListener((info,tab)=>signal(execute(info.menuItemId,tab,info)));
browser.commands.onCommand.addListener((id,tab)=>signal(execute(id,tab)));
browser.runtime.onMessage.addListener(m=>{
 if(m.type==='root')return root(m.create);
 if(m.type==='run')return execute(m.id);
});

browser.storage.onChanged.addListener(async(changes,area)=>{
 if(area!=='local'||!changes.language||changes.language.oldValue===changes.language.newValue)return;
 await localeReady;
 const next=changes.language.newValue;
 uiLocale=validLanguage(next)?next:'en';
 await menus();
});
