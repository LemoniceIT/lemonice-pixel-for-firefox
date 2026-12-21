// Only the background page creates the bin and moves items, serially across tabs.
const originKey=id=>'trashOrigin:'+id;
async function findBin(create){
 const {trashId}=await S.get('trashId');
 if(trashId){
  const [folder]=await B.get(trashId).catch(()=>[]);
  if(folder?.type==='folder')return folder;
 }
 let bin=(await B.search({title:trashName})).find(n=>n.type==='folder'&&n.title===trashName);
 if(!bin&&create)bin=await B.create({title:trashName});
 if(bin)await S.set({trashId:bin.id});
 return bin;
}
async function trashAction({type,id,parentId}){
 await localeReady;
 const bin=await findBin(false);
 if(type==='trashList')return bin?B.getChildren(bin.id):[];
 const [node]=await B.get(id);
 if(!node||!node.parentId||node.id===bin?.id)throw Error(msg('invalidFolder'));
 const key=originKey(id);
 if(type==='trashMove'){
  if(node.parentId!==parentId||!await usableFolder(parentId)||inBin(node,bin?.id))
   throw Error(msg('invalidFolder'));
  if(node.type==='folder'&&(await B.getChildren(id)).length)throw Error(msg('emptyOnly'));
  const dest=bin||await findBin(true);
  await S.set({[key]:{parent:parentId,index:node.index}});
  try{await B.move(id,{parentId:dest.id})}
  catch(e){await S.remove(key);throw e}
  return true;
 }
 if(type!=='trashRestore'||node.parentId!==bin?.id)throw Error(msg('invalidFolder'));
 const origin=(await S.get(key))[key];
 const folder=await usableFolder(origin?.parent)||await root(true);
 if(!folder||folder.id===id)throw Error(msg('invalidFolder'));
 const target={parentId:folder.id};
 if(folder.id===origin?.parent&&Number.isInteger(origin.index))
  target.index=Math.min(origin.index,(await B.getChildren(folder.id)).length);
 await B.move(id,target);
 await S.remove(key);
 return folder.title;
}
let trashQueue=Promise.resolve();
function queueTrash(m){
 const task=trashQueue.then(()=>trashAction(m));
 trashQueue=task.catch(()=>{});
 return task;
}
// Forget local restore metadata when Firefox moves or removes an item externally.
async function forgetOrigin(id,parent){
 if(parent&&(await S.get('trashId')).trashId===parent)await S.remove(originKey(id));
}
B.onMoved.addListener((id,info)=>forgetOrigin(id,info.oldParentId));
B.onRemoved.addListener((id,info)=>forgetOrigin(id,info.parentId));
