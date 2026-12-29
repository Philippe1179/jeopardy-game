{
const {esc,mix,nameOf,list}=Night,$=i=>document.getElementById(i),KEY='imposter-v1',CATS=Object.keys(WORDS),MIN=3;
// I is everything we save: the settings, words already used, and the round in progress. known lists the categories seen so far, so new ones start switched on.
const blank=()=>({imp:1,rand:false,mins:3,cats:[...CATS],known:[...CATS],hint:true,hintWord:false,used:[],round:null,hist:[]});
let I=blank(),shown=false,look=null,tick,toastT,lock;
try{const o=JSON.parse(localStorage.getItem(KEY));if(o){I={...I,...o};I.cats=[...I.cats.filter(c=>WORDS[c]),...CATS.filter(c=>!I.known.includes(c))];I.known=[...CATS]}}catch{}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(I))}catch{}};
const toast=t=>{$('toast').textContent=t;clearTimeout(toastT);toastT=setTimeout(()=>$('toast').textContent='',2800)};
const people=()=>Night.people(),impMax=()=>Math.max(1,people().length);
const left=()=>{const s=new Set(I.used);return I.cats.reduce((a,c)=>a+WORDS[c].filter(x=>!s.has(x.w)).length,0)};
while(people().length<MIN)people().push('');Night.save();

// I.hist keeps a copy of the round before each step, so Back can return to it. A running timer comes back paused.
const step1=f=>{const o=JSON.parse(JSON.stringify(R()));o.left=secs();o.end=0;f();if(R())I.hist=[...I.hist,o].slice(-60);save()};
const goBack=()=>{const r=R();if(!r)return;if(r.phase==='result')Night.unrecord('imposter',r.id);const o=I.hist.pop();if(!o)return A.setup();I.round=o;shown=false;save();draw();scrollTo(0,0)};
// The phone's own back button does the same thing during a round.
const guard=()=>{if(R()&&!history.state?.inGame)try{history.pushState({inGame:true},'')}catch{}};
addEventListener('popstate',()=>{if($('sheet').open){$('sheet').close();guard()}else if(R())goBack();else if(!history.state?.inGame)history.back()});
/* Rounds. phase is pass, talk, vote, guess or result. */
const R=()=>I.round,to=p=>{R().phase=p;save();draw();scrollTo(0,0)};
const hidden=r=>r.imps.filter(i=>!r.out.includes(i));
const deal=()=>{
 if(!I.cats.length)return toast('Pick at least one category.');
 const names=people().map(nameOf);if(new Set(names.map(n=>n.trim().toLowerCase())).size<names.length)return toast('Two players have the same name. Change one so votes make sense.');
 // Words only repeat once every word in the chosen categories has been used.
 if(!left()){const all=new Set(I.cats.flatMap(c=>WORDS[c].map(x=>x.w)));I.used=I.used.filter(w=>!all.has(w));toast("You've used every word in these categories, so they start over.")}
 const cat=mix(I.cats.filter(c=>WORDS[c].some(x=>!I.used.includes(x.w))))[0],x=mix(WORDS[cat].filter(x=>!I.used.includes(x.w)))[0];
 I.used.push(x.w);I.imp=Math.min(I.imp,impMax());
 const n=I.rand?1+Math.floor(Math.random()*I.imp):I.imp,imps=mix(names.map((_,i)=>i)).slice(0,n),h=mix(x.h);
 I.hist=[];I.round={id:Date.now(),phase:'pass',names,cat,word:x.w,imps,hints:Object.fromEntries(imps.map((k,j)=>[k,h[j%3]])),rand:I.rand,seeCat:I.hint,seeHint:I.hintWord,out:[],turn:0,order:[],left:0,end:0};
 shown=false;to('pass')};
const talk=()=>{const r=R(),alive=mix(r.names.map((_,i)=>i).filter(i=>!r.out.includes(i)))[0];
 r.order=r.names.map((_,i)=>(alive+i)%r.names.length).filter(i=>!r.out.includes(i));r.left=I.mins*60;r.end=0;to('talk')};
const finish=(side,why)=>{const r=R();r.side=side;r.why=why;
 if(side!=='none')Night.record('imposter',r.id,r.names.filter((_,i)=>r.imps.includes(i)===(side==='imps')));to('result')};
const vote=i=>{const r=R();r.last=i;
 if(r.imps.length===r.names.length)return finish('none','Everyone was an imposter. Nobody ever had the word, and you were all bluffing each other.');
 if(i<0)return finish('imps','Nobody was voted out.');
 if(!r.imps.includes(i))return finish('imps',r.names[i]+' was innocent.');
 r.out.push(i);to('guess')};

/* Timer. It follows the real clock, so it stays right if the phone locks. */
const secs=()=>{const r=R();return r.end?Math.max(0,Math.ceil((r.end-Date.now())/1000)):r.left};
const fmt=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
let audio;
const beep=()=>{try{const o=audio.createOscillator(),g=audio.createGain();o.frequency.value=660;o.connect(g);g.connect(audio.destination);g.gain.value=.2;o.start();o.stop(audio.currentTime+.6)}catch{}};
const clock=()=>{const r=R(),s=secs();$('clock').textContent=fmt(s);$('clock').classList.toggle('low',s<=15);
 if(r.end&&!s){r.left=0;r.end=0;save();clearInterval(tick);$('tgo').textContent="Time's up";beep();if(Night.F.voice.on)Night.speak("Time's up!")}};
// Keep the screen on during a round, where the browser allows it.
const awake=async()=>{const on=R()&&R().phase!=='result';try{if(on&&!lock){lock=await navigator.wakeLock.request('screen');lock.addEventListener('release',()=>lock=null)}else if(!on&&lock)await lock.release()}catch{}};

/* Screens */
const step=(k,v,u='',a=k)=>`<div class="step"><button data-step="${k}" data-v="-1" aria-label="Less, ${a}">−</button><b>${v}${u}</b><button data-step="${k}" data-v="1" aria-label="More, ${a}">+</button></div>`;
const tog=(k,t,d='')=>`<label class="tog"><input type="checkbox" data-tog="${k}" ${I[k]?'checked':''}><span>${t}${d?`<small>${d}</small>`:''}</span></label>`;
const face=(r,i)=>r.imps.includes(i)?`<div class="card imp"><p>You are the</p><b>Imposter</b>${r.seeHint?`<p>Hint word</p><b class="hw">${esc(r.hints[i])}</b>`:''}<p>${r.seeCat?`Category: <strong>${r.cat}</strong>. `:''}Blend in and figure out the word.</p></div>`:`<div class="card word"><p>The secret word is</p><b>${esc(r.word)}</b><p>Category: ${r.cat}</p></div>`;
const cover='<p>Make sure nobody else can see</p><b class="tap">Tap to reveal</b>';
const back='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
const bar=()=>`<nav>${R()?`<button data-a="back" class="bk">${back}Back</button><span></span><button data-a="menu">Menu</button>`:`<a href="./">${back}All games</a><span></span><button data-a="rules">Rules</button>`}</nav>`;
const steps=['<b>Look in secret.</b> Pass the phone around. Everyone sees the same word, except the imposter.','<b>Give clues.</b> Go around in the order shown. Each player says one word about the secret word. Don\'t be so obvious that the imposter works it out.','<b>Talk it over.</b> Do two or three rounds of clues, then argue about who sounds suspicious. The timer is optional.','<b>Vote.</b> Count to three and everyone points. Tap whoever got the most votes.','<b>Last chance.</b> A caught imposter gets one guess at the secret word. If they get it, they steal the win.'];
const RULES_SAID=Night.plain('Imposter. '+steps.join(' ')+' Everyone else wins if every imposter is caught and none of them can guess the word. The imposters win if the vote is tied, an innocent player is voted out, or a caught imposter guesses the word.');
window.imposterLines=()=>[RULES_SAID,"Time's up!"];
const rules=()=>`<button data-a="readRules" class="wide">Read the rules to me</button><ol class="rules">${steps.map(s=>`<li>${s}</li>`).join('')}</ol><h3>Who wins</h3><ul class="plain"><li>Everyone else wins if every imposter is caught and none of them can guess the word.</li><li>The imposters win if the vote is tied, an innocent player is voted out, or a caught imposter guesses the word.</li><li>With more than one imposter, keep hunting until they're all caught.</li></ul><h3>Tips</h3><ul class="plain"><li>If you're the imposter, listen to the first few clues and say something that fits them.</li><li>If you forgot your word, tap your name on the clue screen to look again.</li></ul>`;
const V={
setup:()=>`<header><h1>Imposter</h1><p>Everyone knows the secret word. Except one of you.</p><svg viewBox="0 0 240 190" aria-hidden="true"><ellipse cx="120" cy="186" rx="110" ry="14" opacity=".45"/><path d="M40 190C40 120 60 70 120 40C180 70 200 120 200 190Z" fill="#0d0407"/><path d="M120 40C80 58 66 92 66 120C66 150 92 168 120 168C148 168 174 150 174 120C174 92 160 58 120 40Z"/><path d="M120 40C90 56 78 80 74 100M120 40C150 56 162 80 166 100" stroke="#ff2e4d" stroke-width="3" fill="none" opacity=".6"/><path class="eye" d="M88 118q14-14 28 0q-14 8-28 0Z" fill="#ff2e4d"/><path class="eye" d="M124 118q14-14 28 0q-14 8-28 0Z" fill="#ff2e4d"/><circle cx="102" cy="116" r="3" fill="#fff"/><circle cx="138" cy="116" r="3" fill="#fff"/><text x="120" y="30" text-anchor="middle" font-size="30" fill="#ffc94a">?</text></svg></header><main>
<section><div class="row"><h2>Players</h2><div class="step"><button data-a="less" aria-label="Fewer players" ${people().length<=MIN?'disabled':''}>−</button><b>${people().length}</b><button data-a="more" aria-label="More players" ${people().length>=Night.MAX?'disabled':''}>+</button></div></div><div class="names">${people().map((n,i)=>`<input data-name="${i}" value="${esc(n)}" maxlength="14" placeholder="Player ${i+1}" aria-label="Name of player ${i+1}" autocomplete="off" autocapitalize="words">`).join('')}</div><p>Every game uses this same list.</p></section>
<section><div class="row"><h2>Imposters</h2>${step('imp',Math.min(I.imp,impMax()),'','imposters')}</div>${tog('rand','Surprise number','The game picks anywhere from 1 up to your number, and nobody is told how many.')}${tog('hint','Imposter sees the category')}${tog('hintWord','Imposter gets a hint word','Like "Mask" for Raccoon. With more than one imposter, each gets a different hint.')}</section>
<section><div class="row"><h2>Categories</h2><button class="small" data-a="all">${I.cats.length===CATS.length?'Clear all':'Pick all'}</button></div><div class="chips">${CATS.map(c=>`<button data-cat="${c}" aria-pressed="${I.cats.includes(c)}">${c}</button>`).join('')}</div><p>${I.cats.length?`${left()} words you haven't played yet. Words don't repeat until you've used them all.`:'Pick at least one category.'}</p>${I.used.length?'<button class="small" data-a="forget" data-sure="Tap again to clear">Mark all words as new</button>':''}</section>
<section><div class="row"><h2>Talk timer</h2>${step('mins',I.mins,' min','minutes')}</div></section></main><div class="foot"><button class="go" data-a="deal">Deal the roles</button></div>`,
pass:()=>{const r=R(),l=r.turn===r.names.length-1;return`<main class="stage"><div class="dots" aria-hidden="true">${r.names.map((_,i)=>`<i class="${i<r.turn?'on':''}"></i>`).join('')}</div><p>Pass the phone to</p><h2 class="big">${esc(r.names[r.turn])}</h2>${shown?face(r,r.turn):`<button class="card" data-a="reveal">${cover}</button>`}<button class="go" data-a="${shown?'pass':'reveal'}">${shown?(l?'Hide and start':'Hide and pass'):'Show my role'}</button></main>`},
talk:()=>{const r=R(),n=hidden(r).length;return`<main class="stage"><h2 class="big">Find the imposter${r.rand||n>1?'s':''}</h2>${r.rand?`<p class="gold">${r.out.length?"There's at least one more.":'How many? Nobody knows.'}</p>`:r.imps.length>1?`<p class="gold">${n} ${n>1?'imposters':'imposter'} left</p>`:''}<p>Give one-word clues in this order</p><ol class="order">${r.order.map(i=>`<li><button data-look="${i}" aria-label="${esc(r.names[i])}, look at your role again">${esc(r.names[i])}</button></li>`).join('')}</ol><p class="tiny">Forgot your word? Tap your name.</p><div id="clock" role="timer">${fmt(secs())}</div><div class="two"><button id="tgo" data-a="timer">${r.end?'Pause':secs()?'Start timer':"Time's up"}</button><button data-a="treset">Reset</button></div><button class="go" data-a="vote">Time to vote</button></main>`},
vote:()=>{const r=R();return`<main class="stage"><h2 class="big">Vote someone out</h2><p>Count to three and point. Who got the most votes?</p><div class="two votes">${r.names.map((n,i)=>r.out.includes(i)?'':`<button data-vote="${i}" data-sure="Tap again to vote out">${esc(n)}</button>`).join('')}<button class="full" data-vote="-1" data-sure="Tap again for a tie">It's a tie</button></div><button class="ghost" data-a="back">Back to the clues</button></main>`},
guess:()=>{const r=R(),n=hidden(r).length,p=esc(r.names[r.last]);
 return n?`<main class="stage"><p>${p} was voted out</p><h2 class="big gold">Imposter caught!</h2><p>${r.rand?"But there's still at least one more hiding.":`${n} more ${n>1?'imposters are':'imposter is'} still hiding.`}</p><button class="go" data-a="talk">Keep hunting</button></main>`
 :`<main class="stage"><p>${p} was voted out</p><h2 class="big gold">${r.imps.length>1?'All imposters caught!':'Imposter caught!'}</h2><div class="card"><p>Last chance</p><b class="hw">${r.imps.length>1?'Any imposter':p}, guess the secret word</b><p>Say one guess out loud. Everyone else, was it right?</p></div><div class="two"><button data-a="yes" data-sure="Tap again if right">They got it</button><button data-a="no" data-sure="Tap again if wrong">Wrong guess</button></div></main>`},
result:()=>{const r=R(),imp=r.imps.map(i=>r.names[i]),w=r.side==='imps';return`<main class="stage"><h2 class="big ${w?'red':'gold'}">${r.side==='none'?'Plot twist!':w?(imp.length>1?'The imposters win!':esc(imp[0])+' wins!'):'Imposter defeated!'}</h2><p>${esc(r.why)}</p><div class="card word"><p>The secret word was</p><b>${esc(r.word)}</b><p>Category: ${r.cat}</p></div><p>${imp.length>1?'The imposters were':'The imposter was'} <strong class="red">${r.side==='none'?'all of you':esc(list(imp))}</strong>${r.seeHint?`<br>${r.imps.map(i=>esc(r.names[i])+' got the hint "'+esc(r.hints[i])+'"').join(', ')}`:''}</p><button class="go" data-a="deal">Play again</button><button class="ghost" data-a="setup">Change players or settings</button></main>`}};
const draw=()=>{clearInterval(tick);const v=R()?R().phase:'setup';document.body.className=v;$('app').innerHTML=bar()+V[v]();if(v==='talk'){clock();if(R().end)tick=setInterval(clock,250)}awake();guard()};
const open=(t,h)=>{$('sheet').innerHTML=`<div class="row"><h2>${t}</h2><button data-a="close" class="small">Close</button></div>${h}`;if(!$('sheet').open)$('sheet').showModal()};
$('sheet').addEventListener('close',()=>{Night.hush();$('sheet').innerHTML='';look=null});

const A={
 readRules:()=>{const b=document.querySelector('[data-a=readRules]'),t='Read the rules to me';if(Night.speaking()){Night.hush();b.textContent=t}else{b.textContent='Stop reading';Night.speak(RULES_SAID,()=>b.textContent=t)}},
 rules:()=>open('How to play',rules()),close:()=>$('sheet').close(),
 less:()=>{people().pop();Night.save();I.imp=Math.min(I.imp,impMax());keep()},more:()=>{people().push('');Night.save();keep()},
 all:()=>{I.cats=I.cats.length===CATS.length?[]:[...CATS];keep()},forget:()=>{I.used=[];keep();toast('Every word is new again.')},
 back:goBack,menu:()=>open('Menu','<div class="list"><button data-a="restart" data-sure="Tap again to restart">Restart with a new word<small>Same players and settings, new roles</small></button><button data-a="setup" data-sure="Tap again to end this round">Change players or settings<small>Ends this round</small></button><button data-a="rules">How to play</button><button data-a="hub">All games<small>Your round is saved, so you can come back to it</small></button></div>'),
 restart:()=>{$('sheet').close();deal()},hub:()=>{location.href='./'},
 deal,reveal:()=>{shown=true;draw()},pass:()=>{shown=false;const r=R();if(++r.turn<r.names.length)to('pass');else talk()},
 look:()=>{$('sheet').querySelector('.peek').innerHTML=face(R(),look)+'<button class="go" data-a="close">Hide it</button>'},
 timer:()=>{const r=R();if(r.end){r.left=secs();r.end=0}else if(r.left){try{audio??=new(window.AudioContext||window.webkitAudioContext)();audio.resume()}catch{}r.end=Date.now()+r.left*1000}save();draw()},
 treset:()=>{const r=R();r.left=I.mins*60;r.end=0;save();draw()},
 vote:()=>{const r=R();r.left=secs();r.end=0;to('vote')},talk,
 yes:()=>finish('imps','They were caught, but guessed the secret word and stole the win.'),no:()=>finish('crew',list(R().names.filter((_,i)=>!R().imps.includes(i)))+' win this round.'),
 setup:()=>{if($('sheet').open)$('sheet').close();I.round=null;I.hist=[];save();draw();scrollTo(0,0)}};
// Redraw the settings without losing the scroll position.
const keep=()=>{save();const y=scrollY;draw();scrollTo(0,y)};
document.addEventListener('click',e=>{if(e.target===$('sheet'))return $('sheet').close();const b=e.target.closest('button');if(!b||b.disabled)return;const d=b.dataset;
 // Votes, guesses and anything that throws work away need a second tap.
 if(d.sure&&!('armed' in d)){document.querySelectorAll('[data-armed]').forEach(x=>x.off());d.armed='';const was=b.innerHTML;b.textContent=d.vote>=0?d.sure+' '+R().names[d.vote]:d.sure;b.classList.add('armed');const t=setTimeout(()=>b.off(),4000);b.off=()=>{clearTimeout(t);delete d.armed;b.innerHTML=was;b.classList.remove('armed')};return}
 if(d.a)['pass','vote','talk','yes','no'].includes(d.a)?step1(A[d.a]):A[d.a]();
 else if(d.cat){I.cats=I.cats.includes(d.cat)?I.cats.filter(c=>c!==d.cat):[...I.cats,d.cat];keep()}
 else if(d.step){const m=d.step==='imp'?impMax():10;I[d.step]=Math.max(1,Math.min(m,Math.min(I[d.step],m)+ +d.v));keep()}
 else if(d.vote)step1(()=>vote(+d.vote));
 else if(d.look){look=+d.look;open(esc(R().names[look]),`<div class="peek"><button class="card" data-a="look">${cover}</button></div>`)}});
document.addEventListener('change',e=>{const k=e.target.dataset.tog;if(k){I[k]=e.target.checked;save()}});
document.addEventListener('input',e=>{const i=e.target.dataset.name;if(i!=null){people()[i]=e.target.value;Night.save()}});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.dataset?.name){const n=document.querySelector(`[data-name="${+e.target.dataset.name+1}"]`);n?n.focus():e.target.blur()}});
// Hide a role that is showing if the app goes to the background.
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(shown){shown=false;draw()}if($('sheet').open&&look!=null)$('sheet').close()}else awake()});
draw();
}
