// The engine behind the smaller party games: setup screen, rules, passing the phone, timers, scores and saving.
// Each game-<id>.js calls Party.game({...}) with its rules, settings, screens (views) and actions (acts).
const Party=(()=>{
const {esc,mix,nameOf,list,colors}=Night,$=i=>document.getElementById(i);
const info=GAMES.find(g=>g.id===new URLSearchParams(location.search).get('g')&&g.href.startsWith('play'));
if(!info){location.replace('./');return{game(){}}}
document.title=info.name+', Game Night';
document.documentElement.style.cssText=`--bg:${info.bg};--ac:${info.ac}`;
document.querySelector('[name=theme-color]').content=info.bg;
const KEY='party-'+info.id;
// S is everything saved for this game: settings, questions already used, and the game in progress (S.game).
let S={set:{},side:[],used:{},game:null,hist:[],seen:false},def,tick,toastT,lock,audio;
try{S={...S,...JSON.parse(localStorage.getItem(KEY))}}catch{}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch{}};
const people=()=>Night.people(),G=()=>S.game;
const toast=t=>{$('toast').textContent=t;clearTimeout(toastT);toastT=setTimeout(()=>$('toast').textContent='',2800)};
const ui={shown:false};

/* Questions. Used ones are remembered by their text, and only repeat once everything has been used. */
const key=x=>typeof x==='string'?x:x.w||x.q||x[0];
const unused=(name,items)=>{const u=new Set(S.used[name]||[]);return items.filter(x=>!u.has(key(x)))};
const deal=(name,items,n=1)=>{let f=mix(unused(name,items)).slice(0,n);
 if(f.length<n){const have=new Set(f.map(key)),keys=new Set(items.map(key));S.used[name]=(S.used[name]||[]).filter(k=>!keys.has(k));f=[...f,...mix(items.filter(x=>!have.has(key(x)))).slice(0,n-f.length)]}
 S.used[name]=[...(S.used[name]||[]),...f.map(key)];return f};

/* Teams for team games: side[i] is 0 or 1 for each player. */
const sides=()=>{const n=people().length;if(S.side.length!==n)S.side=people().map((_,i)=>i%2);return S.side};

/* Timer. It follows the real clock, so it stays right if the phone locks. */
const secs=()=>{const g=G();return g.end?Math.max(0,Math.ceil((g.end-Date.now())/1000)):g.left||0};
const fmt=s=>s>=60||def.minutes?Math.floor(s/60)+':'+String(s%60).padStart(2,'0'):String(s);
const run=s=>{G().left=s;G().end=Date.now()+s*1000};
const stop=()=>{const g=G();g.left=secs();g.end=0};
const sound=(f=660,d=.5,type='sine',v=.2)=>{try{const o=audio.createOscillator(),g=audio.createGain();o.type=type;o.frequency.value=f;o.connect(g);g.connect(audio.destination);g.gain.setValueAtTime(v,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+d);o.start();o.stop(audio.currentTime+d)}catch{}};
const wakeAudio=()=>{try{audio??=new(window.AudioContext||window.webkitAudioContext)();if(audio.state!=='running')audio.resume()}catch{}};
const clock=()=>{const g=G();if(!g?.end)return clearInterval(tick);const s=secs(),c=$('clock');if(c&&c.textContent!==fmt(s)){c.textContent=fmt(s);c.classList.toggle('low',s<=10)}
 def.tick?.(g);if(!s){g.end=0;g.left=0;clearInterval(tick);while(S.hist.at(-1)?.end)S.hist.pop();def.timeup(g);if(!def.quiet&&Night.F.voice.on)Night.speak("Time's up!")}};
const awake=async()=>{const on=G()&&G().phase!=='over';try{if(on&&!lock){lock=await navigator.wakeLock.request('screen');lock.addEventListener('release',()=>lock=null)}else if(!on&&lock)await lock.release()}catch{}};

/* Moving through a game. S.hist keeps a copy of the game before each step, so Back can return to it. */
let moved=false;
const copy=()=>{const g=JSON.parse(JSON.stringify(G()));g.left=secs();return g};
// Runs a game's own action. Small changes that are easy to tap again (soft) don't count as a step.
const SOFT=['flip','less','more','bet','ask','hide','roll'];
const act=(name,...a)=>{const old=copy();moved=false;def.acts[name](...a);
 if(G()&&(moved||!SOFT.includes(name)&&!def.soft?.includes(name))&&JSON.stringify({...copy(),left:0})!==JSON.stringify({...old,left:0})){S.hist=[...S.hist,old].slice(-80);save();draw()}};
const goBack=()=>{const g=G();if(!g)return;if(g.phase==='over')Night.unrecord(info.id,g.id);
 const o=S.hist.pop();if(!o)return base._setup();
 if(o.end)o.end=g.end&&g.phase===o.phase?g.end:Date.now()+o.left*1000;
 S.game=o;ui.shown=false;save();draw();scrollTo(0,0)};
// The phone's own back button does the same thing while a game is on.
const guard=()=>{if(G()&&!history.state?.inGame)try{history.pushState({inGame:true},'')}catch{}};
addEventListener('popstate',()=>{if($('sheet').open){$('sheet').close();guard()}else if(G())goBack();else if(!history.state?.inGame)history.back()});
const go=phase=>{moved=true;G().phase=phase;ui.shown=false;save();draw();scrollTo(0,0)};
const start=()=>{const n=people().length,names=people().map(nameOf);
 if(n<info.min)return toast(`You need at least ${info.min} players.`);if(n>info.max)return toast(`This game takes up to ${info.max} players.`);
 if(new Set(names.map(x=>x.trim().toLowerCase())).size<n)return toast('Two players have the same name. Change one first.');
 if(def.teams&&[0,1].some(t=>sides().filter(s=>s===t).length<2))return toast('Each team needs at least two players. Tap a name to switch teams.');
 if(def.decks&&!cats().length)return toast('Pick at least one category.');
 // Games marked fresh never repeat an item by surprise: they won't start without enough new ones.
 if(def.fresh){const un=unused('main',pool()).length;if(un<S.set[def.fresh])return toast(un?`Only ${un} new ${def.noun} left. Pick fewer rounds, or mark all as new.`:`You've played every one! Mark all as new to play them again.`)}
 S.hist=[];S.game={id:Date.now(),phase:'',names,score:names.map(()=>0),end:0,left:0};
 if(def.teams)Object.assign(S.game,{teams:[0,1].map(t=>names.map((_,i)=>i).filter(i=>sides()[i]===t)),tscore:[0,0]});
 def.start(S.game,S.set)};
const teamName=t=>list(G().teams[t].map(i=>G().names[i]));
// Ends the game. w is a list of player numbers. Leave it empty when nobody wins.
const over=(w,title,note='')=>{const g=G();g.title=title;g.note=note;if(w.length)Night.record(info.id,g.id,w.map(i=>g.names[i]));go('over')};
const byScore=()=>{const g=G(),m=Math.max(...g.score),w=g.score.map((s,i)=>s===m?i:-1).filter(i=>i>=0);over(m>0?w:[],m>0?list(w.map(i=>g.names[i]))+(w.length>1?' tie!':' wins!'):'Nobody scored!')};
const byTeam=()=>{const g=G(),[a,b]=g.tscore;over(a===b?[]:g.teams[a>b?0:1],a===b?"It's a tie!":teamName(a>b?0:1)+' win!')};

/* Pieces of screens */
const btn=(t,a,v='',x='')=>`<button data-a="${a}" data-v="${v}" ${x}>${t}</button>`;
const big=(t,a,v='',x='')=>`<button class="go" data-a="${a}" data-v="${v}" ${x}>${t}</button>`;
const sure=t=>`data-sure="${t}"`;
const timer=()=>`<div id="clock" role="timer">${fmt(secs())}</div>`;
// A private screen: shows a cover until the right person has the phone.
const pass=(name,secret,next='')=>`<p>Pass the phone to</p><h2 class="big">${esc(name)}</h2>${ui.shown?secret+next:`<button class="card cover" data-a="_show"><span>Make sure nobody else can see</span><b>Tap to start</b></button>${big("I'm "+esc(name),'_show')}`}`;
const scores=(plus)=>{const g=G(),r=g.teams?[0,1].map(t=>({n:teamName(t),s:g.tscore[t],i:g.teams[t][0]})):g.names.map((n,i)=>({n,s:g.score[i],i,d:plus?.[i]}));return`<ol class="rank">${r.sort((a,b)=>b.s-a.s).map(p=>`<li><i style="--c:${colors[p.i]}" aria-hidden="true">${esc([...p.n][0])}</i><span>${esc(p.n)}${p.d?`<small>+${p.d} this round</small>`:''}</span><b>${p.s}</b></li>`).join('')}</ol>`};
const back='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
const rules=()=>`${btn('Read the rules to me','_readRules','','class="wide"')}<ol class="rules">${def.rules.map(([b,t])=>`<li><b>${b}</b> ${t}</li>`).join('')}</ol><p class="winrule"><b>To win:</b> ${def.win}</p>${def.tip?`<p>${def.tip}</p>`:''}`;
// Everything said in the rules, as one recording.
const rulesSaid=()=>Night.plain(`${info.name}. ${def.rules.map(([b,t])=>b+' '+t).join(' ')} To win: ${def.win} ${def.tip||''}`);
const cats=()=>{S.set.cats=(S.set.cats||Object.keys(def.decks)).filter(c=>def.decks[c]);return S.set.cats};
const pool=()=>def.decks?cats().flatMap(c=>def.decks[c]):def.items;

const setup=()=>{const p=people(),un=pool()?unused('main',pool()).length:0,n=pool()?.length;return`<header>${info.art}<h1>${info.name}</h1><p>${info.line}</p></header><main>
<section><div class="row"><h2>How it works</h2>${btn('Full rules','_rules')}</div><p>${def.short}</p></section>
<section><div class="row"><h2>${def.teams?'Teams':'Players'}</h2><div class="step"><button data-a="_less" aria-label="Fewer players" ${p.length<=1?'disabled':''}>−</button><b>${p.length}</b><button data-a="_more" aria-label="More players" ${p.length>=info.max?'disabled':''}>+</button></div></div><div class="names">${p.map((x,i)=>`<input data-name="${i}" value="${esc(x)}" maxlength="14" placeholder="Player ${i+1}" aria-label="Name of player ${i+1}" autocomplete="off" autocapitalize="words">`).join('')}</div>
${def.teams?`<div class="teams">${[0,1].map(t=>`<div><h3>Team ${t+1}</h3>${p.map((x,i)=>sides()[i]===t?`<button data-a="_side" data-v="${i}" id="side${i}">${esc(nameOf(x,i))}</button>`:'').join('')}</div>`).join('')}</div><div class="row"><p>Tap a name to switch teams.</p>${btn('Mix up','_mix')}</div>`:''}</section>
${def.settings?.length?`<section>${def.settings.map(([k,t,o])=>`<h2>${t}</h2><div class="seg">${o.map(([v,l])=>`<button data-a="_set" data-k="${k}" data-v="${v}" aria-pressed="${S.set[k]===v}">${l}</button>`).join('')}</div>`).join('')}</section>`:''}
${def.say?`<section><h2>Read questions out loud</h2><div class="seg">${[[1,'On'],[0,'Off']].map(([v,t])=>`<button data-a="_talk" data-v="${v}" aria-pressed="${+Night.F.voice.on===v}">${t}</button>`).join('')}</div></section>`:''}
${def.decks?`<section><div class="row"><h2>Categories</h2>${btn(cats().length===Object.keys(def.decks).length?'Clear all':'Pick all','_all')}</div><div class="chips">${Object.keys(def.decks).map(c=>`<button data-a="_cat" data-v="${esc(c)}" aria-pressed="${cats().includes(c)}">${c}</button>`).join('')}</div></section>`:''}
${n?`<section><p>${un} of ${n} ${def.noun} still new. ${def.fresh?'You never get one twice on this phone, unless you mark them all as new.':"They don't repeat until you've used them all."}</p>${un<n?btn('Mark all as new','_forget','',sure('Tap again to clear')):''}</section>`:''}</main><div class="foot">${big("Let's play",'_start')}</div>`};
// The question on screen, if the game has one to read. It's read once when it first appears.
const said=()=>{const g=G();return g&&g.phase!=='over'&&def.say?.(g)||''};
let last=null;
const read=()=>{const t=said();if(t===last)return;const first=last===null;last=t;if(!t)Night.hush();else if(!first&&Night.F.voice.on)Night.speak(t)};
const speaker='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9zM16.5 8.5a5 5 0 010 7M19 6a8.5 8.5 0 010 12"/></svg>';
const voiceBtn=()=>def.say?btn('Read questions out loud: '+(Night.F.voice.on?'on':'off'),'_voice'):'';
const overView=()=>`<main class="stage"><h2 class="big ac">${esc(G().title)}</h2>${G().note}${def.noscore?'':scores()}${big('Play again','_start')}${btn('Change players or settings','_setup')}</main>`;
const draw=()=>{clearInterval(tick);const g=G(),v=g?.phase;document.body.className=g?'in p-'+v:'setup';
 $('app').innerHTML=`<nav>${g?`<button data-a="_back" class="bk">${back}Back</button><span></span>${said()?`<button data-a="_say" class="ic" aria-label="Read it again">${speaker}</button>`:''}${btn('Menu','_menu')}`:`<a href="./">${back}All games</a><span></span>${btn('Rules','_rules')}`}</nav>`+(!g?setup():v==='over'?overView():`<main class="stage">${def.views[v](g)}</main>`);
 if(g?.end){tick=setInterval(clock,100);clock()}awake();guard();read()};
const keep=()=>{save();const y=scrollY;draw();scrollTo(0,y)};
const open=(t,h)=>{$('sheet').innerHTML=`<div class="row"><h2>${t}</h2>${btn('Close','_close')}</div>${h}`;if(!$('sheet').open)$('sheet').showModal()};

const base={
 _show:()=>{ui.shown=true;draw();document.querySelector('.stage input,.stage textarea')?.focus()},_rules:()=>open('How to play',rules()),_readRules:(v,b)=>{const t='Read the rules to me';if(Night.speaking()){Night.hush();b.textContent=t}else{b.textContent='Stop reading';Night.speak(rulesSaid(),()=>b.textContent=t)}},_close:()=>$('sheet').close(),_start:start,_back:goBack,_menu:()=>open('Menu',`<div class="list">${btn('Restart this game<small>Same players and settings, scores back to zero</small>','_restart','',sure('Tap again to restart'))}${btn('Change players or settings<small>Ends this game</small>','_setup','',sure('Tap again to end this game'))}${voiceBtn()}${btn('How to play','_rules')}${btn('All games<small>Your game is saved, so you can come back to it</small>','_hub')}</div>`),
 _say:()=>Night.speak(said()),_talk:v=>{Night.F.voice.on=!!+v;Night.save();keep()},_voice:()=>{const v=Night.F.voice;v.on=!v.on;Night.save();if(v.on&&said())Night.speak(said());else Night.hush();base._menu()},
 _restart:()=>{$('sheet').close();start()},_hub:()=>{location.href='./'},
 _setup:()=>{if($('sheet').open)$('sheet').close();S.game=null;S.hist=[];save();draw();scrollTo(0,0)},
 _less:()=>{people().pop();Night.save();keep()},_more:()=>{people().push('');Night.save();keep()},
 _side:v=>{S.side[v]=1-S.side[v];keep()},_mix:()=>{S.side=mix(people().map((_,i)=>i%2));keep()},
 _set:(v,b)=>{S.set[b.dataset.k]=+v;keep()},_forget:()=>{S.used={};keep()},
 _cat:v=>{S.set.cats=cats().includes(v)?cats().filter(c=>c!==v):[...cats(),v];keep()},_all:()=>{const a=Object.keys(def.decks);S.set.cats=cats().length===a.length?[]:a;keep()}};
document.addEventListener('click',e=>{if(e.target===$('sheet'))return $('sheet').close();const b=e.target.closest('[data-a]');if(!b||b.disabled)return;const d=b.dataset;wakeAudio();
 // Buttons that can't be undone need a second tap.
 if(d.sure&&!('armed' in d)){document.querySelectorAll('[data-armed]').forEach(x=>x.off());d.armed='';const was=b.innerHTML;b.textContent=d.sure;b.classList.add('armed');const t=setTimeout(()=>b.off(),4000);b.off=()=>{clearTimeout(t);delete d.armed;b.innerHTML=was;b.classList.remove('armed')};return}
 if(base[d.a])base[d.a](d.v,b);else act(d.a,isNaN(d.v)||d.v===''?d.v:+d.v,G(),b)});
document.addEventListener('input',e=>{const i=e.target.dataset.name;if(i!=null){people()[i]=e.target.value;Night.save();const s=$('side'+i);if(s)s.textContent=nameOf(e.target.value,+i)}else def.input?.(e.target,G())});
document.addEventListener('keydown',e=>{if(e.key!=='Enter'||e.target.tagName!=='INPUT')return;const i=e.target.dataset.name;if(i!=null){const n=document.querySelector(`[data-name="${+i+1}"]`);n?n.focus():e.target.blur()}else document.querySelector('.stage .go')?.click()});
// Hide a private screen if the app goes to the background, but keep anything being typed.
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(ui.shown&&!document.querySelector('.stage input,.stage textarea')){ui.shown=false;draw()}}else{awake();clock()}});

const game=d=>{def=d;for(const[k,,o,v]of d.settings||[])S.set[k]??=v??o[0][0];if(G()&&G().phase!=='over'&&!d.views[G().phase]){S.game=null;S.hist=[]}
 // If a timed turn was left open and the app was closed, it carries on by the clock.
 draw();if(!S.seen){S.seen=true;save();base._rules()}};
const s=document.createElement('script');s.src=`game-${info.id}.js`;setTimeout(()=>document.body.append(s));
$('sheet').addEventListener('close',()=>Night.hush());
// lines lists everything this game can say, for making the recordings.
return{lines:()=>[...(def.lines?.()||[]),rulesSaid(),"Time's up!"],game,go,draw,save,toast,deal,pool,run,stop,secs,sound,over,byScore,byTeam,teamName,open,ui:Object.assign(ui,{btn,big,sure,timer,pass,scores}),esc,mix,list,set:()=>S.set,G}})();
