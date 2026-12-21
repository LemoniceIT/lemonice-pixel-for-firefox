// The ID follows renames. The reserved name also works after reinstall or Sync.
const trashName='Lemonice Pixel – Trash';
const inBin=(node,id)=>node.type==='folder'&&(node.id===id||node.title===trashName);
async function usableFolder(id){
 if(!id)return null;
 const {trashId}=await browser.storage.local.get('trashId');
 let first=null;
 while(id){
  const [node]=await browser.bookmarks.get(id).catch(()=>[]);
  if(node?.type!=='folder'||inBin(node,trashId))return null;
  first??=node;
  id=node.parentId;
 }
 return first;
}
function excludeTrash(tree,id){
 if(!tree?.children)return;
 tree.children=tree.children.filter(child=>!inBin(child,id));
 for(const child of tree.children)excludeTrash(child,id);
}
async function folderChoices(select,firstRun=false){
 const [[tree],base,{trashId}]=await Promise.all([
  browser.bookmarks.getTree(),browser.runtime.sendMessage({type:'root',create:false}),
  browser.storage.local.get('trashId')
 ]);
 const options=[];
 function append(node,path){
  if(node.type!=='folder'||inBin(node,trashId))return;
  const names=path.concat(node.title||msg('folder'));
  options.push(new Option(names.join(' / '),node.id));
  for(const child of node.children||[])append(child,names);
 }
 for(const node of tree.children||[])append(node,[]);
 if(!base)options.unshift(new Option(msg('defaultFolder'),''));
 if(firstRun){
  const prompt=new Option(msg('pickHome'),'choose');
  prompt.disabled=true;options.unshift(prompt);
 }
 select.replaceChildren(...options);
 select.value=firstRun?'choose':(base?.id||'');
}
async function saveHome(id){
 if(!await usableFolder(id))throw Error(msg('invalidFolder'));
 await browser.storage.local.set({rootId:id});
}
