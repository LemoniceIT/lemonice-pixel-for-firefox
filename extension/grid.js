const grid=$("#grid");
function setColumns(value){
 const mode=normalizeColumns(value);
 const main=document.querySelector('main');
 main.classList.toggle('wide',mode==='fluid');
 main.style.setProperty('--columns',mode==='fluid'?defaultColumns:mode);
 layout();
}
function layout(){
 const count=Number(columns.value);
 if(!count||columns.value===defaultColumns){grid.style.removeProperty('grid-template-columns');paintKeys();return}
 const gap=parseFloat(getComputedStyle(grid).columnGap)||0;
 const fit=Math.max(1,Math.floor((grid.clientWidth+gap)/(110+gap)));
 grid.style.gridTemplateColumns='repeat('+Math.min(count,fit)+',minmax(0,1fr))';paintKeys();
}
new ResizeObserver(layout).observe(grid);

function updateGrid(){
 grid.style.setProperty('--align',alignment.value);
 setColumns(columns.value);
}
$('#settings').onclick=()=>{$('#prefs').showModal();run(loadFolders)};
$('#donePrefs').onclick=()=>$('#prefs').close();
$('#allPrefs').onclick=()=>{$('#prefs').close();openOptions()};
updateGrid();
