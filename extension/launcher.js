let actions=[],index=0,rows=[];
const cmd=$('#cmd');
function draw(){
 const q=cmd.value.toLowerCase().trim();
 rows=actions.filter(a=>(a.title+' '+a.group+' '+(a.extra||'')).toLowerCase().includes(q));
 $('#results').replaceChildren(...rows.map((a,i)=>{
   const b=button('',()=>a.fn(),'',''+a.title);
   const dot=el('span','dot');if(a.color)dot.style.background=a.color;
   b.append(dot,el('span','ellipsis grow',a.title),el('small','',a.group));return b
 }));
 if(!rows.length)$('#results').append(el('small','',msg('empty')));
 choose(0);
}
function choose(i){
 if(!rows.length)return;
 index=(i+rows.length)%rows.length;
 const btns=$('#results').children;
 for(const [j,b] of [...btns].entries())b.classList.toggle('chosen',j===index);
 btns[index].scrollIntoView({block:'nearest'});
}
cmd.oninput=draw;
cmd.onkeydown=e=>{
 if(['ArrowDown','ArrowUp','Enter'].includes(e.key))e.preventDefault();
 if(e.key==='ArrowDown')choose(index+1);
 if(e.key==='ArrowUp')choose(index-1);
 if(e.key==='Enter'&&rows[index])run(rows[index].fn);
};
async function init(){
 const {state=initial}=await browser.storage.local.get('state');
 const closeAfter=async task=>{await task;window.close()};
 const send=id=>browser.runtime.sendMessage({type:'run',id});
 actions=[
  {title:msg('openDial'),group:msg('newTab'),fn:()=>closeAfter(send('open-dial'))},
  {title:msg('manage'),group:msg('sidebar'),fn:()=>closeAfter(browser.sidebarAction.open())},
  {title:msg('savePage'),group:msg('bookmarks'),fn:async()=>note(await send('add-dial'))},
  {title:msg('settingsAction'),group:msg('settings'),fn:()=>closeAfter(openOptions())},
  ...list(state).map(p=>({title:p.name,group:msg('palette')+(state.active===p.id?' ✓':''),color:p.colors[4],fn:async()=>{
    const next={...state,active:p.id};await apply(next);await browser.storage.local.set({state:next});await init()
  }})),
  ...(await browser.tabs.query({currentWindow:true})).map(t=>({title:t.title||msg('tab'),extra:t.url,group:msg('tab'),fn:()=>closeAfter(switchTab(t))}))
 ];draw()
}
run(init);