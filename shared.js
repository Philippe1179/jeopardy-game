// Shared by every game on this device: who is playing and who has won. Load this before a game's own script.
const Night=(()=>{
const K='game-night-v1',MAX=12,read=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}};
const F={people:['','','',''],log:[],...read(K)};F.voice={on:true,rate:1,...F.voice};
const save=()=>{try{localStorage.setItem(K,JSON.stringify(F))}catch{}};
// First visit: bring over the names and finished games that Jeopardy already saved.
if(!read(K)){const j=read('jeopardy-v2'),p=j?.setup?.people||[];if(p.some(n=>n.trim()))F.people=[...p];
 F.log=(j?.log||[]).filter(g=>!g.solo).map(g=>({id:'jeopardy'+g.id,g:'jeopardy',t:g.t,w:g.w}));save()}
// Coming back with the phone's back button can show an old copy of the page, so load it again.
addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
/* Reading out loud. Each line was recorded ahead of time with an AI voice (Kokoro) and saved as voice/<hash of the text>.mp3.
   A line with no recording, or one that can't load, uses the device's own voice instead. tools/voice.md says how to record more. */
const synth=window.speechSynthesis,audio=new Audio();
const plain=t=>{const p=document.createElement('p');p.innerHTML=t;return p.textContent.replace(/_+/g,'blank').replace(/\s+/g,' ').trim()};
const hash=t=>{let a=0xdeadbeef,b=0x41c6ce57;for(const c of t){const k=c.codePointAt();a=Math.imul(a^k,2654435761);b=Math.imul(b^k,1597334677)}a=Math.imul(a^a>>>16,2246822507)^Math.imul(b^b>>>13,3266489909);b=Math.imul(b^b>>>16,2246822507)^Math.imul(a^a>>>13,3266489909);return(4294967296*(2097151&b)+(a>>>0)).toString(36)};
let job=null,ready=false;
// Phones only allow sound after a tap, so the first tap plays a moment of silence.
addEventListener('click',()=>{if(ready)return;ready=true;audio.src='data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQIAAAAAAA==';audio.play().catch(()=>{})},true);
const hush=()=>{job=null;audio.pause();if(synth&&(synth.speaking||synth.pending))synth.cancel()};
const device=(t,end)=>{if(!synth)return end();const u=job.u=new SpeechSynthesisUtterance(t),us=synth.getVoices().filter(v=>/^en.US/i.test(v.lang)),v=us.find(v=>/natural|premium|enhanced|google|samantha/i.test(v.name));if(v)u.voice=v;u.lang='en-US';u.rate=F.voice.rate;u.onend=u.onerror=end;synth.speak(u)};
// done runs once when the reading ends. The time limit covers phones that never report the end.
const speak=(text,done)=>{hush();const t=plain(text),me=job={},end=()=>{if(job===me){job=null;done?.()}};
 setTimeout(()=>{if(job===me){hush();done?.()}},5000+t.length*130/F.voice.rate);
 fetch('voice/'+hash(t)+'.mp3').then(r=>{if(!r.ok)throw 0;return r.blob()}).then(b=>{if(job!==me)return;URL.revokeObjectURL(audio.src);audio.src=URL.createObjectURL(b);audio.playbackRate=audio.defaultPlaybackRate=F.voice.rate;audio.onended=end;return audio.play()}).catch(()=>{if(job===me)device(t,end)})};
document.addEventListener('visibilitychange',()=>{if(document.hidden)hush()});addEventListener('pagehide',hush);
return{MAX,F,save,plain,hash,speak,hush,speaking:()=>!!job,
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
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).catch(()=>{});

/* Tells people with the app open when a newer version is out. Checks on opening, on coming back to the app, and every minute. */
(()=>{
let later=0;
const show=v=>{if(document.getElementById('update'))return;
 const d=document.createElement('div');d.id='update';d.setAttribute('role','status');
 d.style.cssText='position:fixed;z-index:50;left:12px;right:12px;top:calc(12px + env(safe-area-inset-top));max-width:440px;margin:auto;display:flex;align-items:center;gap:8px;padding:12px 12px 12px 16px;border-radius:16px;background:#fff;color:#16161c;box-shadow:0 8px 30px #0008;font-weight:600;text-align:left';
 const b='min-height:44px;padding:0 14px;border:0;border-radius:12px;font:inherit;cursor:pointer;flex:none;width:auto;margin:0;';
 d.innerHTML=`<span style="flex:1;line-height:1.3">An update is ready</span><button style="${b}background:#ececf1;color:#16161c">Later</button><button style="${b}background:#16161c;color:#fff">Refresh</button>`;
 const[no,yes]=d.querySelectorAll('button');no.onclick=e=>{e.stopPropagation();later=v;d.remove()};yes.onclick=e=>{e.stopPropagation();location.reload()};
 document.body.append(d)};
const check=()=>{if(document.hidden)return;fetch('version.js',{cache:'no-store'}).then(r=>r.ok?r.text():'').then(t=>{const v=+t.match(/VERSION=(\d+)/)?.[1];if(v>VERSION&&v!==later)show(v)}).catch(()=>{})};
check();setInterval(check,60000);document.addEventListener('visibilitychange',check);
})();
