// Only the static app is cached. Drafts stay in the browser database.
const root=new URL(self.registration.scope);
const group='xubai-app:'+root.pathname+'|',cacheName=group+'afc012945d0dfd52';
const files=['index.html','manifest.webmanifest','icon-192.png','icon-512.png','apple-touch-icon.png'];
const urls=files.map(f=>new URL(f,root).href);
async function checked(url){
 const res=await fetch(url,{cache:'no-cache',credentials:'same-origin'});
 if(!res.ok||res.redirected)throw Error('static file unavailable');
 if(url===urls[0]&&!(await res.clone().text()).includes('name="xubai-app"'))throw Error('unknown page');
 if(url===urls[1]&&!(await res.clone().json()).start_url)throw Error('unknown manifest');
 if(url.endsWith('.png')&&!/^image\/png/i.test(res.headers.get('content-type')||''))throw Error('unknown image');
 return res
}
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const assets=await Promise.all(urls.map(checked));
 const store=await caches.open(cacheName);
 await Promise.all(urls.map((url,i)=>store.put(url,assets[i])));
 await self.skipWaiting()
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 const keys=await caches.keys();
 await Promise.all(keys.filter(k=>k.startsWith(group)&&k!==cacheName).map(k=>caches.delete(k)));
 await self.clients.claim()
})()));
self.addEventListener('fetch',e=>{
 const request=e.request;if(request.method!=='GET')return;
 const address=new URL(request.url);
 if(address.origin!==root.origin)return;
 if(address.pathname===root.pathname)address.pathname+='index.html';
 address.search='';address.hash='';
 if(!urls.includes(address.href))return;
 // sw.js is versioned by the complete build; a new version will apply on the next open.
 e.respondWith((async()=>{
  try{const saved=await (await caches.open(cacheName)).match(address.href);if(saved)return saved}catch{}
  return fetch(request)
 })())
});
