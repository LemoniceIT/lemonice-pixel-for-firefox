async function keys(){
 const list=await browser.commands.getAll();
 const labels={_execute_action:msg('launcher'),_execute_sidebar_action:msg('manager'),'add-dial':msg('saveShort'),'next-theme':msg('next')};
 $('#keys').replaceChildren();
 for(const cmd of list){
  const row=el('div','row');
  const label=el('label','grow',labels[cmd.name]||cmd.description);
  const input=el('input');input.value=cmd.shortcut||'';input.placeholder=msg('unassigned');input.id=cmd.name;
  label.htmlFor=input.id;
  const saveKey=async()=>{
    const shortcut=input.value.trim();
    if(shortcut&&list.some(x=>x.name!==cmd.name&&x.shortcut?.toLowerCase()===shortcut.toLowerCase()))throw Error(msg('duplicate'));
    await browser.commands.update({name:cmd.name,shortcut});await keys();note(msg('updated'));
  };
  input.onkeydown=e=>{if(e.key==='Enter')run(saveKey)};
  row.append(label,input,button('✓',saveKey,'',msg('saveShortcut')),button('↺',async()=>{await browser.commands.reset(cmd.name);await keys()},'',msg('resetShortcut')));
  $('#keys').append(row);
 }
}
run(keys);