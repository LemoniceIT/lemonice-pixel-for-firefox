// An invalid address must never silently become a search query.
function webURL(value){
 try{
  if(typeof value!=='string'||!/^https?:\/\//i.test(value)||/[\r\n\t\\]/.test(value))return null;
  const u=new URL(value);
  return u.hostname&&!u.username&&!u.password?u:null;
 }catch{return null}
}
function destination(raw){
 const value=raw.trim();
 if(!value||/[\r\n\t\\]/.test(value))return null;
 const blocked=/^(?:[./~]|[a-z][\w+.-]*:)|(?:^|\s)(?:\w+:\/\/|[^\s/:]+:[^\s@]*@)|[^\s]+@[^\s]+/i;
 const direct=webURL(value);
 if(direct)return {url:direct.href};
 if(!/\s/.test(value)&&/^(?:localhost|(?:[\w-]+\.)+[\w-]+|\[[0-9a-f:]+\])(?::\d+)?(?:[/?#]|$)/i.test(value)){
  const url=webURL('https://'+value);
  return url?{url:url.href}:null;
 }
 if(blocked.test(value)||/^[^\s/]*\.[^\s/]+[/?#]/.test(value))return null;
 return {query:value};
}
