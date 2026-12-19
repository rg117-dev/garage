/* Garage: Ver- und Entschlüsselung im Browser. PBKDF2-SHA256 (600000), AES-GCM 256.
   Der abgeleitete Schlüssel ist nicht exportierbar und liegt in IndexedDB "k-garage". */
(function(){
  const ITER=600000, DBN="k-garage", ST="k", KEY="key", SALT_TXT="garage-salt-v1";
  const enc=new TextEncoder(), dec=new TextDecoder();
  const b64=u=>{let s="";const c=0x8000;for(let i=0;i<u.length;i+=c)s+=String.fromCharCode.apply(null,u.subarray(i,i+c));return btoa(s)};
  const unb64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
  async function salt(){return new Uint8Array(await crypto.subtle.digest("SHA-256",enc.encode(SALT_TXT)))}
  async function deriveKey(pass){
    const m=await crypto.subtle.importKey("raw",enc.encode(pass),"PBKDF2",false,["deriveKey"]);
    return crypto.subtle.deriveKey({name:"PBKDF2",salt:await salt(),iterations:ITER,hash:"SHA-256"},m,{name:"AES-GCM",length:256},false,["encrypt","decrypt"]);
  }
  function db(){return new Promise((res,rej)=>{const r=indexedDB.open(DBN,1);r.onupgradeneeded=()=>r.result.createObjectStore(ST);r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}
  async function saveKey(k){const d=await db();return new Promise((res,rej)=>{const t=d.transaction(ST,"readwrite");t.objectStore(ST).put(k,KEY);t.oncomplete=res;t.onerror=()=>rej(t.error)})}
  async function loadKey(){try{const d=await db();return await new Promise(r=>{const q=d.transaction(ST).objectStore(ST).get(KEY);q.onsuccess=()=>r(q.result||null);q.onerror=()=>r(null)})}catch(e){return null}}
  async function encryptJson(obj,key){
    const iv=crypto.getRandomValues(new Uint8Array(12));
    const ct=new Uint8Array(await crypto.subtle.encrypt({name:"AES-GCM",iv},key,enc.encode(JSON.stringify(obj))));
    return JSON.stringify({v:1,iv:b64(iv),ct:b64(ct)});
  }
  async function decryptJson(text,key){
    const o=JSON.parse(text);
    const pt=await crypto.subtle.decrypt({name:"AES-GCM",iv:unb64(o.iv)},key,unb64(o.ct));
    return JSON.parse(dec.decode(pt));
  }
  window.GarageCrypto={deriveKey,saveKey,loadKey,encryptJson,decryptJson};
})();
