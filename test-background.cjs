const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const manifest=require('./extension/manifest.json');
assert.deepEqual(manifest.chrome_settings_overrides,{homepage:'dial.html'});
assert.equal(manifest.chrome_url_overrides.newtab,manifest.chrome_settings_overrides.homepage);
assert.ok(fs.statSync('extension/'+manifest.chrome_settings_overrides.homepage).isFile());
const db={},nodes=[],menus=[],ev={addListener(){}};
const browser={runtime:{onInstalled:ev,onStartup:ev,onMessage:ev},commands:{onCommand:ev},
 menus:{onClicked:ev,removeAll:async()=>{},create:x=>menus.push(x)},
 storage:{onChanged:ev,local:{get:async k=>({[k]:db[k]}),set:async d=>Object.assign(db,d)}},
 bookmarks:{onMoved:ev,onRemoved:ev,get:async id=>nodes.filter(n=>n.id===id),getChildren:async p=>nodes.filter(n=>n.parentId===p),
 search:async({title})=>nodes.filter(n=>n.title===title),
 create:async d=>{let n={...d,id:String(nodes.length+1),type:d.url?'bookmark':'folder'};nodes.push(n);return n}},
 theme:{update:async t=>db.theme=t}};
browser.storage.local.remove=async key=>delete db[key];
browser.bookmarks.move=async (id,props)=>{
 const item=nodes.find(n=>n.id===id);
 Object.assign(item,props);
 return item;
};
const ctx={browser,URL,console};
const opened=[];browser.tabs={create:async opts=>opened.push(opts.url)};browser.runtime.getURL=v=>v;
vm.runInNewContext(require('./extension/manifest.json').background.scripts.map(s=>s.slice(0,-3)).map(x=>fs.readFileSync('extension/'+x+'.js','utf8')).join('\n'),ctx);
(async()=>{
 Object.assign(db,{rootId:'bookmark',columns:'fluid',keyTheme:'Fade'});
 const saved={...db};
 await ctx.restore();
 const {theme,...preferences}=db;
 assert.ok(theme.colors.frame);
 assert.deepEqual(preferences,saved);
 delete db.rootId;
 for(const v of ['https://demo:example@site.example/path','file:///example/document','C:/Users/Example/test','javascript:alert(1)','about:config','data:text/plain,abc','demo:pass@server','~/Documents','/private/doc','https://','http://user@site.org'])assert.equal(ctx.destination(v),null,v);
 assert.equal(ctx.destination('firefox themes').query,'firefox themes');
 assert.equal(ctx.destination('site.example/page').url,'https://site.example/page');
 assert.equal(ctx.destination('localhost:8080').url,'https://localhost:8080/');
 await ctx.menus();assert.equal(new Set(menus.map(m=>m.id)).size,6);
 assert.equal(await ctx.root(false),null);assert.equal(nodes.length,0);
 await Promise.all([ctx.root(true),ctx.root(true)]);assert.equal(nodes.length,1);
 const tab={url:'https://example.org/',title:'Prova'};
 await ctx.execute('add-dial',tab);await ctx.execute('add-dial',tab);assert.equal(nodes.length,2);
 await ctx.execute('add-link',tab,{linkUrl:'https://example.org/link'});assert.equal(nodes.length,3);
 await assert.rejects(ctx.execute('add-link',tab,{linkUrl:'javascript:void(0)'}));
 assert.equal(await ctx.execute('next-theme'),'Catppuccin Latte');
 await ctx.installed({reason:'install'});await ctx.installed({reason:'install'});await ctx.installed({reason:'update'});assert.deepEqual(opened,['welcome.html']);
 assert.equal(db.theme.colors.frame,'#d7d8dc');
 const home=nodes[0],one=nodes[1],two=nodes[2];
 one.index=0;two.index=1;
 const trash=n=>ctx.queueTrash({type:'trashMove',id:n.id,parentId:n.parentId});
 const recover=n=>ctx.queueTrash({type:'trashRestore',id:n.id});
 const full=await browser.bookmarks.create({title:'Full',parentId:home.id});
 await browser.bookmarks.create({title:'Child',parentId:full.id,url:tab.url});
 await assert.rejects(trash(full));assert.equal(db.trashId,undefined);
 await Promise.all([trash(one),trash(two)]);
 const bin=nodes.find(n=>n.id===db.trashId);
 assert.equal(nodes.filter(n=>n.title===bin.title).length,1);
 assert.equal(one.parentId,bin.id);
 await assert.rejects(trash(one));
 bin.title='Changed in Firefox';
 assert.equal(await ctx.usableFolder(bin.id),null);
 assert.equal((await ctx.findBin(true)).id,bin.id);
 const nested=await browser.bookmarks.create({title:'Speed Dial',parentId:bin.id});
 assert.equal(await ctx.usableFolder(nested.id),null);
 db.rootId=bin.id;assert.equal((await ctx.root(false)).id,home.id);
 db.rootId=home.id;
 await recover(one);assert.equal(one.parentId,home.id);assert.equal(one.index,0);
 await assert.rejects(recover(one));
 db['trashOrigin:'+two.id].parent='missing';
 await recover(two);assert.equal(two.parentId,home.id);
 const empty=await browser.bookmarks.create({title:'Empty',parentId:home.id});
 await trash(empty);await recover(empty);assert.equal(empty.parentId,home.id);
 // Simulate removing the bin in Firefox without recycling its ID.
 nodes[nodes.indexOf(bin)]={type:'separator',id:'replacement'};
 assert.equal(await ctx.findBin(false),undefined);
 await trash(one);
 assert.notEqual(db.trashId,bin.id);
 assert.equal(one.parentId,db.trashId);
 assert.equal(await ctx.usableFolder(db.trashId),null);
 await recover(one);
 const existing=db.trashId;
 const move=browser.bookmarks.move;
 browser.bookmarks.move=async()=>{throw Error('move failed')};
 await assert.rejects(trash(one));
 assert.equal(one.parentId,home.id);
 assert.equal(db['trashOrigin:'+one.id],undefined);
 assert.equal(existing,db.trashId);
 browser.bookmarks.move=move;
 console.log('PASS trash, concurrent moves, nested folders, rename, recovery and fallback');
 console.log('PASS menu, roots, duplicates, links, palette');
})();