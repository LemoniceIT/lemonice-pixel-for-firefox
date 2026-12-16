const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const schema=JSON.parse(fs.readFileSync(0,'utf8').replace(/^\uFEFF/,'')).flatMap(s=>s.types||[]).find(t=>t.id==='ThemeType').properties;
const read=file=>fs.readFileSync('extension/'+file,'utf8');
const manifest=JSON.parse(read('manifest.json'));
assert.deepEqual(manifest.permissions,['theme','storage','bookmarks','tabs','menus','search']);
assert.equal(manifest.host_permissions,undefined);
assert.equal(manifest.optional_host_permissions,undefined);
assert.deepEqual(manifest.browser_specific_settings.gecko.data_collection_permissions,{required:['none']});
assert.match(manifest.content_security_policy.extension_pages,/connect-src 'none'/);
for(const file of fs.readdirSync('extension').filter(x=>/\.(?:js|html|css)$/.test(x))){
 const src=read(file);
 assert.doesNotMatch(src,/fetch\(|XMLHttpRequest|sendBeacon|WebSocket|captureVisibleTab|innerHTML|https:\/\/\*|openGraph\s*:/,file);
 if(file.endsWith('.html'))for(const m of src.matchAll(/(?:src|href)="([^"]+)"/g))assert.ok(fs.existsSync('extension/'+m[1]),m[1]);
}
const context={msg:key=>key,browser:{theme:{update:async t=>{
  for(const [part,values] of Object.entries(t))for(const [k,v] of Object.entries(values)){
    const def=schema[part].properties[k];
    assert.ok(def,'Unknown: '+k);
    if(def.enum)assert.ok(def.enum.includes(v),k);
    if(part==='colors')assert.match(v,/^#[a-f0-9]{6}$/i);
  }
  context.last=t;
}}},assert,console};
for(const file of fs.readdirSync('extension').filter(x=>x.endsWith('.js')))new vm.Script(read(file));
vm.runInNewContext(read('theme.js')+'\n'+read('panel.js').split('function problem(colors=draft)')[1].split('function preview')[0].replace(/^/,'let draft;function problem(colors=draft)')+`
(async()=>{
 for(const p of presets){
  draft=p.colors;assert.equal(problem(),'',p.name);
  for(const pixels of [true,false]){
   await apply({...initial,active:p.id,pixels});
   assert.equal(Boolean(last.images),pixels);
   assert.equal(last.colors.frame,p.colors[0]);
  }
  console.log(p.name,'OK');
 }
 draft=Array(6).fill('#222222');assert.ok(problem());
 const custom=[{name:'Test',id:'custom',colors:presets[1].colors}];
 await apply({...initial,active:'custom',custom});assert.equal(last.colors.frame,custom[0].colors[0]);
 console.log('Custom + contrast OK');
})();`,context);
