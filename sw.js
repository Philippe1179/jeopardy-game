// Tries the network first so updates show up, and uses the saved copy when offline.
importScripts('version.js');
const CACHE='jeopardy-app-'+VERSION;
const FILES=['./','index.html','hub.css','hub.js','version.js','shared.js','jeopardy.html','style.css','questions.js','app.js','imposter.html','imposter.css','words.js','imposter.js','games.js','play.html','party.css','party.js','game-fake.js','game-closest.js','game-feud.js','game-spy.js','game-headsup.js','game-taboo.js','game-potato.js','game-letters.js','game-who.js','game-scale.js','game-timeline.js','game-truth.js','game-clues.js','game-odd.js','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('jeopardy-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET')return;
 // Voice recordings never change, so a saved one is always used first. They are saved as they are played.
 if(e.request.url.includes('/voice/'))return e.respondWith(caches.open('voice-1').then(c=>c.match(e.request).then(m=>m||fetch(e.request).then(r=>{if(r.status===200)e.waitUntil(c.put(e.request,r.clone()));return r}))));
 e.respondWith(fetch(e.request).then(r=>{if(r.ok||r.type==='opaque'){const copy=r.clone();e.waitUntil(caches.open(CACHE).then(c=>c.put(e.request,copy)))}return r})
  .catch(()=>caches.match(e.request,{ignoreSearch:e.request.mode==='navigate'}).then(r=>r||Response.error())))});
