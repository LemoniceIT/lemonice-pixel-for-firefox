$('#options').onclick=openOptions;
async function shortcuts(){
 const labels={_execute_action:msg('launcher'),_execute_sidebar_action:msg('manager'),'add-dial':msg('saveShort'),'next-theme':msg('next')};
 const commands=await browser.commands.getAll();
 $('#shortcuts').replaceChildren(...commands.map(c=>{
  const box=el('div','shortcut');
  const keys=el('div','combo');
  for(const key of (c.shortcut||msg('unassigned')).split('+'))keys.append(el('kbd','',key));
  box.append(keys,el('span','',labels[c.name]||c.description));
  return box;
 }));
}
window.addEventListener('focus',()=>run(shortcuts));
run(shortcuts);