let uiLocale='en';
const validLanguage=id=>typeof id==='string'&&Object.hasOwn(catalogs,id);
const msg=key=>catalogs[uiLocale][key]??catalogs.en[key]??key;
const localeReady=browser.storage.local.get('language').then(({language})=>{
 uiLocale=validLanguage(language)?language:'en';
});
const pages=typeof document==='undefined'?null:document.currentScript?.dataset.pages;
if(pages)localeReady.then(()=>{
 document.documentElement.lang=uiLocale;
 const replaceTokens=value=>value.replace(/__MSG_(\w+)__/g,(_,key)=>msg(key));
 const walker=document.createTreeWalker(document.documentElement,NodeFilter.SHOW_TEXT);
 while(walker.nextNode()){
  const node=walker.currentNode;
  if(node.nodeValue.includes('__MSG_')&&!node.parentElement.matches('script,style'))node.nodeValue=replaceTokens(node.nodeValue);
 }
 for(const e of document.querySelectorAll('[title],[placeholder],[aria-label]')){
  for(const name of ['title','placeholder','aria-label']){
   if(e.hasAttribute(name))e.setAttribute(name,replaceTokens(e.getAttribute(name)));
  }
 }

 const scripts=pages.split(' ');
 for(const file of scripts){
  const script=document.createElement('script');
  script.src=file;script.async=false;
  if(file===scripts.at(-1))script.onload=()=>{
   document.documentElement.classList.remove('loading');
   if(document.querySelector('#settings')&&sessionStorage.getItem('prefsOpen')){
    sessionStorage.removeItem('prefsOpen');document.querySelector('#settings').click();
   }
  };
  document.body.append(script);
 }
 browser.storage.onChanged.addListener((changes,area)=>{
  if(area!=='local'||!changes.language||(changes.language.newValue||'en')===uiLocale)return;
  if(document.querySelector('#edit[open],#solid[open],#name')&&
     (document.querySelector('#edit[open],#solid[open]')||document.querySelector('#name')?.closest('form')?.hidden===false))return;
  if(document.querySelector('#prefs[open]'))sessionStorage.setItem('prefsOpen','1');
  location.reload();
 });
});
