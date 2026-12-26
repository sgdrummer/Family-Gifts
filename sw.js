// Lets the app open with no signal. The page always comes from the internet first, so updates still arrive.
const NAME='gifts-1',LIB=/^https:\/\/(www\.gstatic\.com\/firebasejs|fonts\.googleapis\.com|fonts\.gstatic\.com)\//;
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('gifts-')&&x!==NAME).map(x=>caches.delete(x)))).then(()=>clients.claim())));
async function page(req){const box=await caches.open(NAME),old=await box.match('page');
  const net=fetch(req).then(r=>{if(r.ok&&r.type==='basic')box.put('page',r.clone());return r});
  if(!old)return net;
  return Promise.race([net,new Promise((_,no)=>setTimeout(no,5000))]).then(r=>r.ok?r:old).catch(()=>old)}
async function lib(req){const box=await caches.open(NAME),old=await box.match(req);if(old)return old;const r=await fetch(req);if(r.ok||r.type==='opaque')box.put(req,r.clone());return r}
self.addEventListener('fetch',e=>{const q=e.request;if(q.method!=='GET')return;
  if(q.mode==='navigate')e.respondWith(page(q));else if(LIB.test(q.url))e.respondWith(lib(q))});
// The first visit loads its libraries before this file is running, so the page asks for them to be kept.
self.addEventListener('message',e=>{if(Array.isArray(e.data?.keep))e.waitUntil(caches.open(NAME).then(async box=>{for(const u of e.data.keep)try{if(u===e.data.page){if(!await box.match('page')){const r=await fetch(u);if(r.ok)await box.put('page',r)}}else if(LIB.test(u)&&!await box.match(u)){const r=await fetch(u,u.includes('googleapis')?{mode:'no-cors'}:{mode:'cors'});if(r.ok||r.type==='opaque')await box.put(u,r)}}catch{}}))});
