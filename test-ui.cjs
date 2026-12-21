const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
(async()=>{
 const b=await chromium.launch({executablePath:'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',headless:true,timeout:12000,args:['--disable-background-networking','--disable-crash-reporter','--disable-breakpad']});
 try{
 const p=await b.newPage({viewport:{width:1280,height:800}});
 p.setDefaultTimeout(2800);
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await p.route(/^https?:/,r=>{errors.push('unexpected network request');return r.abort()});
 const language=process.env.TESTLANG||'it';
 const messages=require('./extension/_locales/'+language+'/messages.json');
 const commands=Object.entries(require('./extension/manifest.json').commands).map(([name,v])=>({name,shortcut:v.suggested_key.default}));
 await p.addInitScript(({language,messages,commands})=>{
 const event={addListener(){}},noop=async()=>{};
 const db=language==="en"?{}:{language},folder={type:'folder',id:'1',title:'Speed Dial',children:[]};
 let id=10;
 const node=i=>({type:'bookmark',title:['GitHub','Mozilla','Progetti','Musica','Agenda'][i],url:'https://example.org/'+i,id:String(i+3),parentId:'1',index:i});
 folder.children=[0,1,2,3,4].map(node);
 folder.children.push({type:'folder',title:'Lavoro',children:[],id:'2',parentId:'1'});
 const tabs=[{title:'Prova scheda',id:1,active:true,url:'https://example.org'}];
 const api=x=>new Proxy(x,{get:(o,k)=>o[k]||event});
 window.browser={i18n:{getMessage:k=>messages[k]?.message||'',getUILanguage:()=>"it"},
 storage:{local:{get:async k=>Array.isArray(k)?Object.fromEntries(k.map(i=>[i,db[i]])):{[k]:db[k]},set:async obj=>Object.assign(db,obj),remove:noop},onChanged:event},
 permissions:api({contains:async()=>false}),runtime:{sendMessage:async()=>db.rootId==="2"?folder.children.find(n=>n.id==="2"):folder,openOptionsPage:noop},
 bookmarks:api({get:async id=>[folder,...folder.children].filter(n=>n.id===id),getTree:async()=>[{children:[folder]}],getChildren:async id=>id==="1"?folder.children:[],getSubTree:async id=>[id==="1"?folder:folder.children.find(n=>n.id===id)],create:async x=>{const n={...x,id:String(id++),type:x.url?'bookmark':'folder',children:[]};folder.children.push(n);return n}}),
 tabs:api({query:async()=>tabs}),commands:{getAll:async()=>structuredClone(commands),update:async({name,shortcut})=>{if(shortcut==='BAD')throw Error('invalid');commands.find(x=>x.name===name).shortcut=shortcut}},theme:{update:noop}};
 },{language,messages,commands});
 const visit=async file=>{await p.goto(pathToFileURL('extension/'+file+'.html').href);await p.waitForTimeout(200);assert.equal(await p.locator('html').getAttribute('lang'),language);
 assert.ok(!await p.evaluate(()=>document.documentElement.outerHTML.includes('__MSG_')));if(errors.length)throw Error(errors.join(';'))};
 await visit('dial');
 await p.evaluate(()=>{window.openedSettings=0;browser.runtime.openOptionsPage=async()=>window.openedSettings++});
 await p.click('#options');
 assert.equal(await p.locator('.paletteChoice').count(),6);
 await p.locator('.paletteChoice').nth(1).hover();
 assert.equal(await p.locator('#options .paletteName').innerText(),'Catppuccin Latte');
 await p.keyboard.press('Escape');
 await p.waitForFunction(()=>document.querySelector('#options .paletteName').textContent==='Tokyo Night');
 await p.click('#options');await p.locator('.paletteChoice').nth(3).click();
 await p.waitForSelector('#palettePicker',{state:'hidden'});
 assert.equal(await p.evaluate(async()=>(await S.get('state')).state.active),'3');
 await p.click('#options');await p.locator('.paletteChoice').nth(0).click();
 await p.click('#settings');await p.mouse.click(10,350);
 assert.ok(!await p.isVisible('#prefs'));assert.equal(await p.evaluate(()=>window.openedSettings),0);
 await p.click('#options');await p.click('#paletteSettings');
 assert.equal(await p.evaluate(()=>window.openedSettings),1);
 await p.emulateMedia({reducedMotion:'no-preference'});
 await p.mouse.move(110,140);await p.waitForSelector('.pixelTrace',{state:'attached'});
 await p.waitForTimeout(500);assert.equal(await p.locator('.pixelTrace').first().evaluate(e=>e.getAnimations().length),0);
 await p.emulateMedia({reducedMotion:'reduce'});await p.waitForSelector('.pixelTrace',{state:'detached'});
 await p.emulateMedia({reducedMotion:'no-preference'});
 await p.click('#settings');await p.uncheck('#pixelTrail');await p.click('#donePrefs');
 await p.mouse.move(155,125);await p.waitForTimeout(80);assert.equal(await p.locator('.pixelTrace').count(),0);
 await p.click('#settings');await p.check('#pixelTrail');await p.click('#donePrefs');
 await p.mouse.move(240,150);await p.waitForSelector('.pixelTrace',{state:'attached'});
 assert.equal(await p.locator('.tile').count(),5);

 const expectedColumns=['3','4','5','6','7','8','9','10','fluid'];
 assert.equal(await p.locator('#columns option[value=fluid]').textContent(),'Auto');
 assert.deepEqual(await p.locator('#columns option').evaluateAll(nodes=>nodes.map(n=>n.value)),expectedColumns);
 assert.equal(await p.inputValue('#columns'),'5');
 assert.equal(await p.locator('#columns option:checked').innerText(),'5 (default)');
 const tracks=()=>p.evaluate(()=>getComputedStyle(document.querySelector('#grid')).gridTemplateColumns.split(' ').length);
 assert.equal(await tracks(),5);
 const align=()=>p.locator('.domain').first().evaluate(e=>getComputedStyle(e).textAlign);
 assert.equal(await align(),'center');await p.click('#settings');
 assert.equal(await p.locator('#path').innerText(),'');
 assert.equal(await p.inputValue('#language'),language);
 assert.equal(await p.locator('#language option').count(),5);
 for(const k of ['showFilter','showOrder','showFolder','showSite'])await p.uncheck('#'+k);
 assert.ok(await p.locator('.tools').isHidden());
 for(const k of ['showFilter','showOrder','showFolder','showSite'])await p.check('#'+k);
 for(const k of ['showDate','showClock','showSearch'])await p.uncheck('#'+k);
 assert.ok(await p.locator('.hero').isHidden());
 for(const k of ['showDate','showClock','showSearch'])await p.check('#'+k);
 await p.uncheck('#includeFolders');await p.waitForSelector('.folders',{state:'detached'});
 assert.ok(await p.locator('#folder').isHidden());
 await p.selectOption('#roots','2');await p.waitForSelector('.empty');
 await p.selectOption('#roots','1');await p.check('#includeFolders');await p.waitForSelector('.folders');
 for(const a of ['right','left','center']){await p.selectOption('#alignment',a);assert.equal(await align(),a)}
 await p.selectOption('#columns','3');assert.equal(await tracks(),3);
 await p.selectOption('#columns','7');assert.equal(await tracks(),7);
 await p.setViewportSize({width:1920,height:940});await p.selectOption('#columns','10');assert.equal(await tracks(),10);
 await p.setViewportSize({width:2560,height:940});
 const measurements=[];
 for(let n=3;n<=10;n++){
  await p.selectOption('#columns',String(n));
  const size=await p.locator('#grid').boundingBox();
  const tile=await p.locator('.tile').first().boundingBox();
  assert.equal(await tracks(),n);
  assert.ok(Math.abs(tile.width-223.2)<0.1);
  assert.ok(Math.abs(size.width-(n*239.2-16))<0.1);
  assert.ok(Math.abs(size.x*2+size.width-2560)<1);
  measurements.push([n,Math.round(size.width),tile.width]);
 }
 console.log(measurements);
 await p.selectOption('#columns','fluid');await p.setViewportSize({width:1920,height:940});assert.equal(await tracks(),8);
 await p.setViewportSize({width:800,height:720});assert.equal(await tracks(),3);
 await p.setViewportSize({width:1280,height:800});await p.selectOption('#columns','5');

 await p.click('#donePrefs');
 const colors=new Set();
 for(let i=0;i<10;i++){
  await p.click('#styles');await p.locator('.themeChoice').nth(i).click();
  const result=await p.evaluate(()=>[selected.name,Array.from(document.querySelectorAll('.card')).map(c=>c.style.getPropertyValue('--key')).join(','),document.documentElement.scrollWidth]);
  colors.add(result[1]);assert.equal(await p.locator('#styleName').innerText(),result[0]);assert.ok(result[2]<=1280);
 }
 assert.equal(colors.size,10);
 const solid=async()=>{await p.click('#styles');await p.click('[data-name="Solid"]');await p.waitForSelector('#solid[open]')};
 await solid();assert.equal(await p.locator('#tones button').count(),6);
 await p.locator('#tones button').nth(4).click();assert.equal(await p.inputValue('#hex'),'#7aa2f7');
 await p.click('#disc');await p.fill('#hex','#abcd');assert.ok(await p.isDisabled('#saveSolid'));
 await p.fill('#hex','#112233');await p.click('#saveSolid');
 assert.equal(await p.locator('#styleName').innerText(),'Solid');
 assert.ok(await p.evaluate(()=>Array.from(document.querySelectorAll('.card')).every(c=>c.style.getPropertyValue('--key')==='#112233')));
 await solid();await p.click('#disc');await p.keyboard.press('Escape');
 assert.equal(await p.evaluate(()=>solidTheme.colors[0]),'#112233');
 await p.setViewportSize({width:375,height:720});
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),375);
 await p.setViewportSize({width:1280,height:800});
 await p.locator('.more').first().click();await p.click('#cancel');
 await p.fill('#query','file:///example/doc');await p.press('#query','Enter');await p.waitForSelector('#note:not(:empty)');
 assert.equal(await p.locator('input[type=file],.tile img,canvas').count(),0);
  await p.getByRole('button',{name:'Lavoro',exact:true}).click();await p.waitForSelector('.empty');
 await p.locator('.folders button').first().click();await p.waitForSelector('.tile');
 await p.click('#add');await p.fill('#title','Test');await p.fill('#url','https://example.com');await p.click('#editor .primary');
 await p.waitForSelector('.tile:nth-child(1)');await p.waitForTimeout(200);
 assert.equal(await p.locator('.tile').count(),6);
 await p.fill('#filter','Mozilla');await p.waitForTimeout(240);assert.equal(await p.locator('.tile').count(),1);
 await visit('panel');assert.equal(await p.locator('.item').count(),6);
 await p.click('#new');await p.fill('#name','Test');await p.click('form .primary');await p.waitForTimeout(120);assert.equal(await p.locator('.item').count(),7);

 assert.equal(await p.locator('#columns option[value=fluid]').textContent(),'Auto');
 assert.deepEqual(await p.locator('#columns option').evaluateAll(nodes=>nodes.map(n=>n.value)),expectedColumns);
 const [download]=await Promise.all([p.waitForEvent('download'),p.click('#export')]);
 const data=JSON.parse(require('fs').readFileSync(await download.path(),'utf8'));
 assert.equal(data.columns,'5');
 assert.equal(data.state.custom[0].name,'Test');
 assert.ok(!JSON.stringify(data).includes('example.org'));
 assert.equal(data.pixelTrail,true);data.pixelTrail=false;data.showDate=false;data.includeFolders=false;data.alignment='right';data.solidColor='#123456';data.keyTheme='Solid';data.columns='7';data.state.custom[0].name='Restored';data.shortcuts['next-theme']='Alt+Shift+U';
 const upload=async payload=>p.setInputFiles('#upload',{name:'settings.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(payload))});
 p.on('dialog',d=>d.accept());await upload(data);await p.waitForTimeout(100);
 assert.equal(await p.evaluate(()=>state.custom[0].name),'Restored');
 assert.equal(await p.evaluate(async()=>(await snapshot()).keyTheme),'Solid');assert.equal(await p.inputValue('#alignment'),'right');assert.ok(!await p.isChecked('#includeFolders'));assert.ok(!await p.isChecked('#showDate'));assert.ok(!await p.isChecked('#pixelTrail'));assert.equal(await p.evaluate(async()=>(await snapshot()).solidColor),'#123456');
 for(const [old,expected] of [['1','3'],['2','3'],['11','10'],['16','10'],['fluid','fluid'],['default','5']]){
  assert.equal(await p.evaluate(([data,columns])=>validate({...data,columns}).settings.columns,[data,old]),expected);
 }
 await upload({...data,columns:'500'});await p.waitForTimeout(100);
 assert.equal(await p.locator('#note').textContent(),messages.invalid.message);
 await upload({...data,shortcuts:{...data.shortcuts,'next-theme':'BAD'}});await p.waitForTimeout(150);
 assert.equal(await p.evaluate(async()=>(await snapshot()).shortcuts['next-theme']),'Alt+Shift+U');
 assert.equal(await p.locator('#note').textContent(),messages.rollback.message);
 assert.equal(errors.length,2);
 assert.ok(errors.shift().startsWith('Error: '+messages.invalid.message));
 assert.ok(errors.shift().startsWith('Error: '+messages.rollback.message));
 await visit('dial');
 await p.evaluate(()=>{
  const orig=browser.runtime.sendMessage;
  const bin=[];
  browser.runtime.sendMessage=async m=>{
   const folder=await orig(m);
   if(m.type==='trashList')return bin;
   if(m.type==='trashMove'){bin.push(...folder.children.splice(folder.children.findIndex(x=>x.id===m.id),1));return true}
   if(m.type==='trashRestore'){folder.children.unshift(bin.pop());return folder.title}
   return folder;
  };
 });
 await p.locator('.more').first().click();
 p.removeAllListeners('dialog');p.once('dialog',d=>d.dismiss());await p.click('#remove');
 assert.equal(await p.locator('.tile').count(),5);
 p.once('dialog',d=>d.accept());await p.click('#remove');
 await p.waitForSelector('#note button');await p.click('#note button');
 await p.waitForFunction(()=>document.querySelectorAll('.tile').length===5);
 await p.locator('.more').first().click();p.once('dialog',d=>d.accept());await p.click('#remove');
 await p.click('#openBin');await p.click('#binItems button');await p.waitForSelector('#binItems p');
 await p.click('#closeBin');
 await visit('welcome');
 assert.ok(await p.isDisabled('#start'));
 await p.selectOption('#startFolder','2');assert.ok(await p.isEnabled('#start'));
 await p.evaluate(async()=>{
  const [tree]=await browser.bookmarks.getTree();
  tree.children[0].children.push({type:'folder',title:trashName,id:'99',children:[{id:'98',type:'folder',title:'Hidden'}]});
  await folderChoices(document.querySelector('#startFolder'),true);
 });
 assert.equal(await p.locator('#startFolder option[value="99"],#startFolder option[value="98"]').count(),0);
 assert.equal(await p.locator('.shortcut').count(),4);assert.equal(await p.locator('h1').textContent(),messages.welcome.message);
 await p.selectOption('#startFolder','2');
 await p.evaluate(()=>{browser.storage.local.set=async obj=>sessionStorage.setItem('testRoot',obj.rootId)});
 await p.click('#start');await p.waitForURL('**/dial.html');
 assert.equal(await p.evaluate(()=>sessionStorage.getItem('testRoot')),'2');
 await visit('launcher');await p.fill('#cmd','gruvbox');await p.keyboard.press('Enter');await p.waitForTimeout(100);
 assert.ok((await p.locator('#results').innerText()).includes(messages.palette.message+' ✓'));
 await visit('sidebar');await p.waitForSelector('.tab');await p.fill('#filter','zzz');await p.waitForTimeout(110);assert.equal(await p.locator('.tab').count(),0);
 assert.deepEqual(errors,[]);console.log('PASS 5 views, JSON roundtrip, invalid and rollback, first run, folder tabs, save, filters, 11 keyboard themes, no network, theme, launcher');
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});