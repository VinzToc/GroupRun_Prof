importScripts('version.js');
const V='grouprun-prof-v'+APP_VERSION,F=['./', 'index.html', 'version.js', 'manifest.webmanifest', 'css/style.css', 'js/biblio-partage.js', 'js/biblio-qr.js', 'js/course.js', 'lib/jsQR-1.4.0.js', 'js/prof.js', 'js/sp-grouprun.js', 'sp-send.js', 'eps-core.js', 'footer.js','portail-barre.js', 'nouveautes.js', 'nouveautes.json', 'icons/icon-192-GroupRun-Prof-v2.png', 'icons/icon-512-GroupRun-Prof-v2.png', 'icons/logo-GroupRun-Prof.png', 'icons/icon-maskable-192-v2.png', 'icons/icon-maskable-512-v2.png'];
const T=2500; // si le réseau ne répond pas en 2,5 s (wifi sans Internet, borne coupée…), on sert tout de suite la copie hors ligne
const net=r=>new Promise((ok,ko)=>{const t=setTimeout(()=>ko(new Error('timeout')),T);fetch(r,{cache:'no-cache'}).then(x=>{clearTimeout(t);ok(x)},e=>{clearTimeout(t);ko(e)})});
// Installation : chaque fichier est chargé séparément ; un fichier manquant ne bloque pas l'installation (donc le mode hors ligne).
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>Promise.all(F.map(u=>fetch(u,{cache:'reload'}).then(r=>r.ok&&c.put(u,r)).catch(()=>{})))));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('grouprun-prof-')&&x!==V).map(x=>caches.delete(x)))));self.clients.claim()});
// Réseau d'abord (dernière version en ligne), copie locale en secours (hors ligne ou réseau trop lent).
self.addEventListener('fetch',e=>{const q=e.request;if(q.method!=='GET')return;
 e.respondWith(net(q).then(r=>{if(r.ok){const c=r.clone();caches.open(V).then(x=>x.put(q,c))}return r})
  .catch(()=>caches.match(q,{ignoreSearch:true}).then(h=>h||(q.mode==='navigate'?caches.match('index.html').then(x=>x||caches.match('./')):undefined)||Response.error())))});
