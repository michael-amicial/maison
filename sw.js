// Garde l'appli utilisable sans réseau (version en ligne d'abord, copie en secours) et affiche les rappels.
const C='maison-14',CP='maison-prive',F=['./','index.html','config.js','html5-qrcode.min.js','fredoka.woff2','nunito-sans.woff2','manifest.webmanifest','icone-192.png','icone-notif.png'];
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
await Promise.all((n.length?n:l.slice(-1)).map(x=>montre(x,n.length>0)))})()));
// Un rappel régulier porte deux boutons sur Android. L'iPhone ne les affiche pas : toucher la notification ouvre alors l'écran de réponse.
const CLE=/^(.+)(\d{4}-\d\d-\d\d)(\d{4})$/,BOUTONS=(self.Notification&&Notification.maxActions||0)>=2;
const montre=(x,encore,note)=>{const r=x.u=='rappels'&&CLE.test(x.id),b=!r?x.b:note||(/^Pas encore/.test(x.b)?'Toujours sans réponse. ':'')+(BOUTONS?'C\'est fait, ou plus tard ?':'Touchez pour répondre.');
return self.registration.showNotification(x.t,{body:b,tag:x.id,renotify:encore,icon:'icone-192.png',badge:'icone-notif.png',data:{u:r?'rep-'+x.id:x.u,x},...(r&&{requireInteraction:true,actions:[{action:'fait',title:'C\'est fait'},{action:'plus',title:'Dans 30 min'}]})})};
const paris=(d,o)=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Paris',...o}).format(d),jour=d=>paris(d,{year:'numeric',month:'2-digit',day:'2-digit'}),heure=d=>paris(d,{hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
const repond=async(x,plus)=>{const m=CLE.exec(x.id),a=await(await(await caches.open(CP)).match('acces')).json(),n=new Date;
const envoie=async ops=>{const R=await(await fetch(a.api,{method:'POST',body:JSON.stringify({a:'sync',jeton:a.jeton,rev:0,ops}),signal:AbortSignal.timeout(25000)})).json();if(R.err)throw Error(R.err);return R};
const pris={k:'pr:'+m.slice(1).join(':'),v:JSON.stringify({q:heure(n),...(plus&&{r:1})})};if(!plus){const v=JSON.parse(((await envoie([pris])).recs.find(z=>z[0]=='m:'+m[1])||[0,'{}'])[1]);return v.n?envoie([{k:'v:t:'+v.n,v:null}]):0}  // rappel d'un pense-bête : la note est cochée aussi
// Le nouveau rappel est créé avant de clore l'ancien : une coupure entre les deux ne fait rien perdre.
const v=JSON.parse(((await envoie([])).recs.find(z=>z[0]=='m:'+m[1])||[0,'{"t":"Rappel","k":"a","x":0}'])[1]),t=new Date(+n+18e5),d=jour(t);
await envoie([{k:'m:r'+(+n).toString(36),v:JSON.stringify({t:v.t,h:[heure(t)],k:v.k,j:[],du:d,au:d,x:v.x,s:1,z:+n,...(v.n&&{n:v.n})})},pris])};
self.addEventListener('notificationclick',e=>{const D=e.notification.data||{},x=D.x;e.notification.close();
if(e.action&&x)return e.waitUntil(repond(x,e.action=='plus').catch(()=>montre(x,true,'Pas enregistré : pas de connexion. Réessayez.')));
const u=new URL('./#'+(D.u||'accueil'),self.registration.scope).href;
e.waitUntil(self.clients.matchAll({type:'window'}).then(async l=>{for(const c of l)if('focus' in c){try{await c.navigate(u);return c.focus()}catch(_){}}return self.clients.openWindow(u)}))});
