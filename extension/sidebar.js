let seq=0,visibleTabs=[];
async function render(){
 const k=++seq,tabs=await browser.tabs.query({currentWindow:true});
 if(k!==seq)return;
 const q=$('#filter').value.toLowerCase();
 visibleTabs=tabs.filter(t=>(t.title+' '+t.url).toLowerCase().includes(q));
 $('#count').textContent=visibleTabs.length+' / '+tabs.length+msg('tabCount');
 const rows=visibleTabs.map(t=>{
   const row=el('div','row tab'+(t.active?' active':''));
   const go=button('',()=>switchTab(t),'go grow',t.title||msg('tab'));
   go.append(el('span','ellipsis',(t.pinned?'◆ ':'')+(t.title||msg('tab'))),el('small','ellipsis',webURL(t.url)?.host||t.url));
   const change=opts=>browser.tabs.update(t.id,opts);
   row.append(go,button(t.pinned?'◆':'◇',()=>change({pinned:!t.pinned}),'',t.pinned?msg('unpin'):msg('pin')),
    button(t.mutedInfo?.muted?'M':t.audible?'♫':'·',()=>change({muted:!t.mutedInfo?.muted}),'',t.mutedInfo?.muted?msg('unmute'):msg('mute')),
    button('×',()=>browser.tabs.remove(t.id),'danger',msg('closeTab')));
   row.draggable=true;row.ondragstart=e=>e.dataTransfer.setData('application/x-pixel-tab',String(t.id));
   row.ondragover=e=>e.preventDefault();
   row.ondrop=e=>{e.preventDefault();const id=Number(e.dataTransfer.getData('application/x-pixel-tab'));
    if(tabs.some(x=>x.id===id&&x.pinned===t.pinned))run(()=>browser.tabs.move(id,{index:t.index}))};
   return row;
 });
 $('#tabs').replaceChildren(...rows);
}
$('#options').onclick=openOptions;
$('#create').onclick=()=>browser.tabs.create({});
$('#filter').oninput=()=>run(render);
$('#filter').onkeydown=e=>{if(e.key==='Enter'&&visibleTabs[0])run(()=>switchTab(visibleTabs[0]))};
const refresh=debounce(render);
for(const event of ['onActivated','onUpdated','onMoved','onCreated','onRemoved','onAttached','onDetached'])browser.tabs[event].addListener(refresh);
run(render);