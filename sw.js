// Garde l'appli utilisable sans réseau (version en ligne d'abord, copie en secours) et affiche les rappels.
const C='maison-3',CP='maison-prive',F=['./','index.html','config.js','html5-qrcode.min.js','fredoka.woff2','nunito-sans.woff2','manifest.webmanifest','icone-192.png','icone-notif.png'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(F)))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!=C&&x!=CP&&x.startsWith('maison-')).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!='GET'||new URL(r.url).origin!=location.origin)return;
e.respondWith((async()=>{const c=await caches.open(C);try{const x=await fetch(r.url,{cache:'no-cache',signal:AbortSignal.timeout(6000)});if(x.ok)c.put(r.url,x.clone());return x}catch(_){return await c.match(r.url,{ignoreSearch:true})||await c.match('index.html')||Response.error()}})())});
// Le signal reçu est vide : le texte est lu sur le serveur, avec l'accès de cet appareil.
self.addEventListener('push',e=>e.waitUntil((async()=>{let l=[];try{const a=await(await(await caches.open(CP)).match('acces')).json();
l=(await(await fetch(a.api,{method:'POST',body:JSON.stringify({a:'notifs',jeton:a.jeton}),signal:AbortSignal.timeout(20000)})).json()).l||[]}catch(_){}
if(!l.length)l=[{id:'rappel',t:'Un rappel vous attend',b:'Ouvrez l\'appli pour le voir.',u:'rappels'}];
const cp=await caches.open(CP);let vus=[];try{vus=await(await cp.match('vus')).json()}catch(_){}
const c=x=>x.id+'|'+(x.z||''),n=l.filter(x=>!vus.includes(c(x)));await cp.put('vus',new Response(JSON.stringify([...n.map(c),...vus].slice(0,60))));
await Promise.all((n.length?n:l.slice(-1)).map(x=>self.registration.showNotification(x.t,{body:x.b,tag:x.id,renotify:n.length>0,icon:'icone-192.png',badge:'icone-notif.png',data:x.u})))})()));
self.addEventListener('notificationclick',e=>{e.notification.close();const u=new URL('./#'+(e.notification.data||'accueil'),self.registration.scope).href;
e.waitUntil(self.clients.matchAll({type:'window'}).then(async l=>{for(const c of l)if('focus' in c){try{await c.navigate(u);return c.focus()}catch(_){}}return self.clients.openWindow(u)}))});
