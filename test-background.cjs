const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const db={},nodes=[],menus=[],ev={addListener(){}};
const browser={runtime:{onInstalled:ev,onStartup:ev,onMessage:ev},commands:{onCommand:ev},
 menus:{onClicked:ev,removeAll:async()=>{},create:x=>menus.push(x)},
 storage:{onChanged:ev,local:{getKeys:async()=>Object.keys(db),remove:async keys=>keys.forEach(k=>delete db[k]),get:async k=>({[k]:db[k]}),set:async d=>Object.assign(db,d)}},
 bookmarks:{onRemoved:ev,get:async id=>nodes.filter(n=>n.id===id),getChildren:async p=>nodes.filter(n=>n.parentId===p),
 search:async({title})=>nodes.filter(n=>n.title===title),
 create:async d=>{let n={...d,id:String(nodes.length+1),type:d.url?'bookmark':'folder'};nodes.push(n);return n}},
 theme:{update:async t=>db.theme=t}};
const ctx={browser,URL,console};
const opened=[];browser.tabs={create:async opts=>opened.push(opts.url)};browser.runtime.getURL=v=>v;
vm.runInNewContext(['catalogs','i18n','routes','theme','background'].map(x=>fs.readFileSync('extension/'+x+'.js','utf8')).join('\n'),ctx);
(async()=>{
 Object.assign(db,{'pic:1':'temp','source:1':'tmp','failed:2':'url','legacy:3':'data',openGraph:true,rootId:'bookmark',columns:'fluid',keyTheme:'Fade'});
 await ctx.removeOldMedia();await ctx.removeOldMedia();
 assert.deepEqual(db,{rootId:'bookmark',columns:'fluid',keyTheme:'Fade'});delete db.rootId;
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
 assert.equal(db.theme.colors.frame,'#d7d8dc');console.log('PASS menu, roots, duplicates, links, palette');
})();