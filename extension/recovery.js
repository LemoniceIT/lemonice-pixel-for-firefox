const binDialog=$('#binDialog');
async function recover(id){
 const title=await browser.runtime.sendMessage({type:'trashRestore',id});
 if(binDialog.open)await showBin();
 note(msg('backIn')+title);
 await refresh();
}
function offerUndo(id){
 note(msg('inTrash'));
 const undo=button(msg('undoTrash'),async()=>{undo.disabled=true;await recover(id)},'primary');
 $('#note').append(' ',undo);
 clearTimeout(timer);
 timer=setTimeout(()=>$('#note').replaceChildren(),15000);
}
async function showBin(){
 const nodes=await browser.runtime.sendMessage({type:'trashList'});
 const list=$('#binItems');
 list.replaceChildren();
 for(const n of nodes){
  if(!['bookmark','folder'].includes(n.type))continue;
  const row=el('div','row'),label=el('div','grow',n.title||n.url||msg('folder'));
  label.append(el('small','',n.url||msg('folder')));
  const restore=button(msg('restoreItem'),async()=>{
   restore.disabled=true;
   try{await recover(n.id)}
   catch(e){$('#binStatus').textContent=e.message;restore.disabled=false}
  });
  row.append(label,restore);list.append(row);
 }
 if(!list.childElementCount)list.append(el('p','',msg('trashEmpty')));
 $('#binStatus').textContent='';
 if(!binDialog.open)binDialog.showModal();
}
$('#openBin').onclick=()=>run(showBin);
$('#closeBin').onclick=()=>binDialog.close();
