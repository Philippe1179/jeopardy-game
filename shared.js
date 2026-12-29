// Shared by every game on this device: who is playing and who has won. Load this before a game's own script.
const Night=(()=>{
const K='game-night-v1',MAX=12,read=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}};
const F={people:['','','',''],log:[],...read(K)};
const save=()=>{try{localStorage.setItem(K,JSON.stringify(F))}catch{}};
// First visit: bring over the names and finished games that Jeopardy already saved.
if(!read(K)){const j=read('jeopardy-v2'),p=j?.setup?.people||[];if(p.some(n=>n.trim()))F.people=[...p];
 F.log=(j?.log||[]).filter(g=>!g.solo).map(g=>({id:'jeopardy'+g.id,g:'jeopardy',t:g.t,w:g.w}));save()}
// Coming back with the phone's back button can show an old copy of the page, so load it again.
addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
return{MAX,F,save,
 people:()=>F.people,
 setPeople:a=>{F.people=a.slice(0,MAX);save()},
 nameOf:(n,i)=>n.trim()||'Player '+(i+1),
 // Recording the same game again replaces its earlier result.
 record:(g,id,w)=>{F.log=[{id:g+id,g,t:Date.now(),w},...F.log.filter(x=>x.id!==g+id)].slice(0,500);save()},
 // Used when a finished game is reopened with Back.
 unrecord:(g,id)=>{F.log=F.log.filter(x=>x.id!==g+id);save()},
 esc:s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';'),
 mix:a=>{a=[...a];for(let i=a.length;i>1;){const j=Math.random()*i--|0;[a[i],a[j]]=[a[j],a[i]]}return a},
 list:a=>a.length<3?a.join(' and '):a.slice(0,-1).join(', ')+' and '+a.at(-1),
 colors:['#ff8a70','#4fe0c0','#ffd95e','#c9a5ff','#ff9fd2','#a9e85f','#7cc4ff','#ffb35c','#e6e0d0','#8ff0a4','#f58fff','#9fb0ff']};
})();
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
