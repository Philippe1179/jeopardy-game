{
const $=i=>document.getElementById(i),esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';'),
 money=n=>(n<0?'−$':'$')+Math.abs(n).toLocaleString('en-US'),
 mix=a=>{a=[...a];for(let i=a.length;i>1;){const j=Math.random()*i--|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const CATS=Object.assign({},...GROUPS.map(g=>g[1])),NAMES=Object.keys(CATS);
// Each preset lists 12 categories, best fits first: a quick game uses six of them.
const PRESETS=[
["Family night","A bit of everything",["Famous movie quotes","Space","The 50 states","Weird but true","Finish the lyric","Everyday science","Famous landmarks","80s and 90s throwbacks","US presidents","Ocean creatures","Before and after","Name that slogan"]],
["Fun","Movies, music and silly stuff",["Famous movie quotes","Finish the lyric","Weird but true","Candy and snacks","80s and 90s throwbacks","Before and after","TV time","Name that slogan","Video games","At the movies","Food and drink","Double letters"]],
["Educational","History, science and books",["World history","US presidents","Everyday science","World capitals","Famous books","The human body","Inventors","The 50 states","Famous landmarks","Word origins","Languages","Rivers and lakes"]],
["Science","Space, animals and tech",["Space","Everyday science","The human body","Animal kingdom","Dinosaurs","Ocean creatures","Plants","Computers and tech","Weather report","Inventors","By the numbers","Weird but true"]],
["World traveler","Places, food and cultures",["World capitals","Famous landmarks","Island hopping","Rivers and lakes","Languages","Food and drink","World history","The 50 states","Myths and legends","Animal kingdom","Art gallery","Weather report"]]];
const init=n=>esc(/^Player \d$/.test(n)?n.at(-1):[...n][0]);
const COLORS=['#ff8a70','#4fe0c0','#ffd95e','#c9a5ff','#ff9fd2','#a9e85f'],MAX=6;
const P={menu:'<path d="M4 7h16M4 12h16M4 17h16"/>',x:'<path d="M6 6l12 12M18 6L6 18"/>',back:'<path d="M15 5l-7 7 7 7"/>',check:'<path d="M5 13l4 4L19 7"/>',undo:'<path d="M9 7L4 12l5 5M4 12h10a6 6 0 010 12"/>',people:'<path d="M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0"/>',help:'<path d="M9 9a3 3 0 114 3c-1 .6-1 1-1 2M12 18v.1"/>',home:'<path d="M4 11l8-7 8 7v9H4z"/>',skip:'<path d="M5 5l9 7-9 7zM19 5v14"/>'};
const ico=n=>`<svg viewBox="0 0 24 24" aria-hidden="true">${P[n]}</svg>`;
const KEY='jeopardy-v2';
// D is everything we save: the setup choices, which question sets were used, and the game in progress with its undo steps.
let D={view:'home',setup:{people:[1,2].map(()=>''),len:12,timer:20,picked:[]},used:{},finUsed:[],game:null,hist:[]},tick,toastT,sure=-1;
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(D))}catch{}};
const toast=t=>{$('toast').textContent=t;clearTimeout(toastT);toastT=setTimeout(()=>$('toast').textContent='',2600)};

/* Moving between screens. The phone's back button works too. */
const show=v=>{$('toast').textContent='';D.view=v;save();draw();scrollTo(0,0)};
const go=v=>{try{history.pushState({v},'')}catch{}show(v)};
addEventListener('popstate',e=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());const v=D.view==='play'?'home':e.state?.v||'home';show(v==='play'&&!D.game?'home':v)});

/* Setup */
const people=()=>D.setup.people,nameOf=(n,i)=>n.trim()||'Player '+(i+1);
const fresh=n=>CATS[n].length-(D.used[n]||[]).length;
const nextSet=n=>{const u=D.used[n]||[];const i=CATS[n].findIndex((_,k)=>!u.includes(k));return i<0?u[0]:i};
const toggle=n=>{const p=D.setup.picked,i=p.indexOf(n);if(i>=0)p.splice(i,1);else if(p.length>=D.setup.len)return toast(`You have ${D.setup.len}. Tap one to take it off first.`);else p.push(n);save();draw()};
const fill=()=>{const p=D.setup.picked,rest=mix(NAMES.filter(n=>!p.includes(n))).sort((a,b)=>(fresh(b)>0)-(fresh(a)>0));p.push(...rest.slice(0,D.setup.len-p.length));save();draw()};
// Prefers categories that still have questions nobody has played.
const presetCats=i=>PRESETS[i][2].map((n,k)=>[n,k]).sort((a,b)=>(fresh(b[0])>0)-(fresh(a[0])>0)||a[1]-b[1]).slice(0,D.setup.len).map(x=>x[0]);
const isPreset=i=>{const p=D.setup.picked,q=presetCats(i);return p.length===q.length&&q.every(n=>p.includes(n))};
const begin=()=>{const s=D.setup,cats=mix(s.picked).map(n=>({n,s:nextSet(n)}));
 let f=FINALS.map((_,i)=>i).filter(i=>!D.finUsed.includes(i));if(!f.length)f=[D.finUsed[0]];
 const spot=()=>(Math.random()*6|0)+'-'+(1+(Math.random()*4|0)),a=spot();let b=spot();while(b[0]===a[0])b=spot();
 D.game={phase:'board',round:1,rounds:s.len/6,cats,final:mix(f)[0],dd:[[spot()],[a,b]],used:[],pick:0,cur:null,fin:null,
  players:people().map((n,i)=>({name:nameOf(n,i),score:0,c:COLORS[i]}))};
 D.hist=[];s.picked=[];
 try{history.replaceState({v:'play'},'')}catch{}show('play')};
// A set counts as used once the first clue of its game is opened.
const markUsed=()=>{const S=D.game;if(S.marked)return;S.marked=true;S.cats.forEach(({n,s})=>{D.used[n]=[...(D.used[n]||[]).filter(k=>k!==s),s]});D.finUsed=[...D.finUsed.filter(k=>k!==S.final),S.final]};

/* Playing */
const act=f=>{const S=D.game;D.hist.push(JSON.stringify(S));D.hist=D.hist.slice(-40);f(S);save();draw(true)};
const val=(S,r)=>(r+1)*200*S.round,cat=(S,c)=>S.cats[(S.round-1)*6+c];
const clue=S=>{const c=cat(S,S.cur.c);return CATS[c.n][c.s][S.cur.r]};
const maxBet=S=>Math.max(S.players[S.cur.who].score,1000*S.round);
const toBoard=S=>{S.cur=null;S.phase=S.used.length===30?'break':'board'};
const nextRound=S=>{S.cur=null;if(S.round<S.rounds){S.round++;S.used=[];S.phase='board';let m=0;S.players.forEach((p,i)=>{if(p.score<S.players[m].score)m=i});S.pick=m}
 else{const q=S.players.map((p,i)=>i).filter(i=>S.players[i].score>0);S.fin={q,w:{},m:{},i:0};S.phase=q.length?'finbet':'over'}};
const rname=S=>S.phase==='over'?'Final scores':S.phase.startsWith('fin')?'Final Jeopardy!':S.round===2?'Double Jeopardy!':'Jeopardy!';
const names=a=>a.length<3?a.join(' and '):a.slice(0,-1).join(', ')+' and '+a.at(-1);
const last=S=>S.round>=S.rounds;
const timer=()=>D.setup.timer?'<div class="time" id="tw"><i id="tb"></i></div><p id="tl"></p>':'';

const G={
board:S=>'<div class="board">'+[0,1,2,3,4,5].map(c=>{const n=cat(S,c).n;return`<div class="cat"><h2>${n}</h2>${[0,1,2,3,4].map(r=>S.used.includes(c+'-'+r)?`<button disabled aria-label="${n}, played"></button>`:`<button data-c="${c}" data-r="${r}" aria-label="${n} for $${val(S,r)}">$${val(S,r)}</button>`).join('')}</div>`}).join('')+'</div>',
break:S=>`<div class="panel"><h2 class="huge">${last(S)?'Final Jeopardy!':'Double Jeopardy!'}</h2><p>${last(S)?'One clue left. Everyone with money can bet on it.':'New categories, and every clue is worth twice as much. The player in last place picks first.'}</p><button class="go big" data-a="next">${last(S)?'Go to the final':'Start round two'}</button></div>`,
wager:S=>`<div class="panel"><h2 class="huge">Daily Double!</h2><p class="meta">${cat(S,S.cur.c).n}</p><p>${esc(S.players[S.cur.who].name)}, only you can answer. How much will you bet?</p>${betBox(5,maxBet(S),Math.min(val(S,S.cur.r),maxBet(S)))}<button class="go big" data-a="bet">Show the clue</button></div>`,
clue:S=>{const q=clue(S),w=S.players[S.cur.who];return`<div class="panel"><p class="meta">${cat(S,S.cur.c).n} for ${money(S.cur.v)}</p><p class="clue">${q[0]}</p>${S.cur.shown?`<p class="ans">${q[1]}</p>${w?`<p>Did ${esc(w.name)} get it?</p>`:''}<div class="row">${w?`<button class="good" data-a="right">Right, +${money(S.cur.v)}</button><button class="bad" data-a="wrong">Wrong, −${money(S.cur.v)}</button>`:''}${S.cur.dd?'':'<button data-a="pass">No one got it</button>'}</div>`:timer()+'<button class="go" data-a="show">Show the answer</button>'}</div>`},
finbet:S=>{const p=S.players[S.fin.q[S.fin.i]];return`<div class="panel"><p class="meta">The final category is</p><h2 class="huge">${FINALS[S.final][0]}</h2><p>Hand the screen to <b>${esc(p.name)}</b>. Everyone else, look away! You have ${money(p.score)}.</p>${betBox(0,p.score,'')}<button class="go big" data-a="finbet">Lock it in</button></div>`},
finclue:S=>`<div class="panel"><p class="meta">${FINALS[S.final][0]}</p><p class="clue">${FINALS[S.final][1]}</p><p>Everyone who bet, write your answer down in secret.</p>${timer()}<button class="go" data-a="finshow">Show the answer</button></div>`,
finjudge:S=>`<div class="panel"><p class="clue">${FINALS[S.final][1]}</p><p class="ans">${FINALS[S.final][2]}</p><div class="judge">${S.fin.q.map(i=>`<div><span><b>${esc(S.players[i].name)}</b>bet ${money(S.fin.w[i])}</span><button class="r" data-j="${i}" data-v="1" aria-pressed="${S.fin.m[i]===1}">Right</button><button class="w" data-j="${i}" data-v="-1" aria-pressed="${S.fin.m[i]===-1}">Wrong</button></div>`).join('')}</div><button class="go big" data-a="finish" ${S.fin.q.every(i=>S.fin.m[i])?'':'disabled'}>See who won</button></div>`,
over:S=>{const r=[...S.players].sort((a,b)=>b.score-a.score),w=r.filter(p=>p.score===r[0].score);return`<div class="conf" aria-hidden="true">${Array.from({length:36},(_,i)=>`<i style="left:${i*2.8}%;background:${COLORS[i%6]};animation-duration:${2.2+i%5*.5}s;animation-delay:${i%7*.18}s"></i>`).join('')}</div><div class="panel"><h2 class="huge">${r.length===1?money(r[0].score):esc(names(w.map(p=>p.name)))+(w.length>1?' tie!':' wins!')}</h2>${r.length===1?'<p>That is your final score.</p>':`<ol class="ranks">${r.map(p=>`<li><span class="av" style="--c:${p.c}">${init(p.name)}</span><span>${esc(p.name)}</span><span class="n ${p.score<0?'neg':''}">${money(p.score)}</span></li>`).join('')}</ol>`}${S.fin&&!S.fin.q.length?'<p>No one had money left to bet, so there was no final clue.</p>':''}<div class="row"><button class="go big" data-a="again">Play again</button><button class="big" data-a="home">Home</button></div></div>`}};
const betBox=(min,max,v)=>`<div class="row"><input class="bet" id="bet" type="number" inputmode="numeric" min="${min}" max="${max}" value="${v}" aria-label="Your bet"></div><div class="row">${[[.25,'A quarter'],[.5,'Half'],[1,'Everything']].map(([f,t])=>`<button data-bet="${Math.max(min,Math.round(max*f))}">${t}</button>`).join('')}</div><p id="err" role="alert"></p>`;
const hint=S=>{const c=S.cur,p=S.players;
 if(S.phase==='board')return p.length===1?'Pick a clue':esc(p[S.pick].name)+', pick a clue';
 if(S.phase==='clue')return c.dd?'Only '+esc(p[c.who].name)+' can answer':c.who!=null?(c.shown?'':esc(p[c.who].name)+' is answering'):c.shown?'Did someone get it? Tap their name':'Know it? Tap your name to buzz in';
 return''};
const bar=(t,back,x='')=>`<header class="bar">${back?`<button class="icon" data-a="back" aria-label="Back">${ico('back')}</button>`:''}<h1 tabindex="-1">${t}</h1>${x}</header>`;
const seg=(k,o)=>`<div class="seg">${o.map(([v,t])=>`<button data-set="${k}" data-v="${v}" aria-pressed="${D.setup[k]===v}">${t}</button>`).join('')}</div>`;
const busy=()=>D.game&&D.game.phase!=='over';

const V={
home:()=>{const S=D.game,vals=[200,400,600,800,1000];return`<main class="home"><div class="art" aria-hidden="true"><div>${Array.from({length:36},(_,i)=>`<b class="${[3,8,16,21,29].includes(i)?'x':i===14?'on':''}">$${vals[(i/6|0)%5]}</b>`).join('')}</div></div><div class="start"><h1>Jeopardy!</h1><p>Trivia for 1 to 6 players on one screen</p>${busy()?`<button class="go big" data-a="resume">Continue game<small>${S.players.map(p=>esc(p.name)+' '+money(p.score)).join(', ')}</small></button>`:''}<button class="big ${busy()?'':'go'}" data-a="setup">New game</button><button class="big" data-a="rules">How to play</button></div></main>`},
players:()=>bar("Who's playing?",1)+`<main class="wrap"><p class="sub">Add up to six players. You can change names later.</p>${people().map((n,i)=>`<div class="prow"><span class="av" style="--c:${COLORS[i]}" aria-hidden="true" id="av${i}">${init(nameOf(n,i))}</span><input id="p${i}" data-name="${i}" value="${esc(n)}" placeholder="Player ${i+1}" aria-label="Name of player ${i+1}" maxlength="14" autocomplete="off" autocapitalize="words" enterkeyhint="${i<people().length-1?'next':'done'}">${people().length>1?`<button class="icon" data-rm="${i}" aria-label="Remove ${esc(nameOf(n,i))}">${ico('x')}</button>`:''}</div>`).join('')}${people().length<MAX?'<button class="addp" data-a="addp">+ Add player</button>':'<p class="note">That\'s the most players a game can have.</p>'}
<h2 class="q">Game length</h2>${seg('len',[[12,'Full game'],[6,'Quick game']])}<p class="note">${D.setup.len===12?'Two rounds with 12 categories, then the final.':'One round with 6 categories, then the final.'}</p>
<h2 class="q">Time to answer</h2>${seg('timer',[[0,'No limit'],[10,'10 sec'],[20,'20 sec'],[30,'30 sec']])}${busy()?'<p class="note">Starting a new game replaces the one in progress.</p>':''}</main><div class="foot"><div><button class="go big" data-a="tocats">Choose categories</button></div></div>`,
cats:()=>{const p=D.setup.picked,n=D.setup.len;return bar('Pick your categories',1)+`<main class="wrap wide"><p class="sub">Start with a ready-made mix, then tap any category to swap it. You need ${n}. Each set is five questions, and new ones come up first.</p><div class="pre">${PRESETS.map(([t,d],i)=>`<button data-pre="${i}" aria-pressed="${isPreset(i)}">${t}<small>${d}</small></button>`).join('')}</div><div class="quick"><button data-a="fill" ${p.length>=n?'disabled':''}>${p.length?'Fill the rest for me':'Surprise me'}</button><button data-a="clear" ${p.length?'':'disabled'}>Clear all</button></div>${GROUPS.map(([g,cs])=>`<h2 class="q">${g}</h2><div class="cats">${Object.keys(cs).map(c=>{const f=fresh(c);return`<button data-cat="${c}" aria-pressed="${p.includes(c)}">${c}<small>${f?f+' new '+(f===1?'set':'sets'):'Played, will repeat'}</small>${ico('check')}</button>`}).join('')}</div>`).join('')}</main><div class="foot"><div><span class="count" aria-live="polite">${p.length} of ${n}</span><button class="go big" data-a="begin" ${p.length===n?'':'disabled'}>Start game</button></div></div>`},
play:()=>{const S=D.game,on=S.phase==='board'?S.pick:S.cur?S.cur.who:S.phase==='finbet'?S.fin.q[S.fin.i]:-1,live=S.phase==='board'||S.phase==='clue'&&!S.cur.dd,n=S.players.length;
 return`<header class="bar"><h1>${rname(S)}</h1><button class="icon" data-a="undo" aria-label="Undo" ${D.hist.length?'':'disabled'}>${ico('undo')}</button><button class="icon" data-a="menu" aria-label="Menu">${ico('menu')}</button></header><main class="stagearea">${G[S.phase](S)}<p class="hint" role="status">${hint(S)}</p>${S.phase==='over'?'':`<div class="pods ${n>4?'many':S.phase==='clue'?'buzz':''}" style="--n:${n};--m:${n>4?3:n}">${S.players.map((p,i)=>`<button class="pod ${i===on?'on':''}" style="--c:${p.c}" data-p="${i}" ${live?'':'disabled'} aria-label="${esc(p.name)}, ${money(p.score)}"><span class="sc ${p.score<0?'neg':''}">${money(p.score)}</span><span class="nm">${esc(p.name)}</span></button>`).join('')}</div>`}</main>`},
rules:()=>bar('How to play',1)+`<main class="wrap wide"><div class="rules">
<section><h2>The goal</h2><p>Answer trivia clues to win money. Whoever has the most at the end wins.</p></section>
<section><h2>The twist: answer with a question</h2><p style="margin-bottom:10px">The board gives you the answer, and you reply with the question. Start with "What is" or "Who is".</p><div class="demo"><p>This planet is famous for its wide, bright rings</p><div><p class="y">Say: "What is Saturn?"</p><p class="z">Not just: "Saturn"</p></div></div><p style="margin-top:10px">Playing casually? Agree before you start whether you'll be strict about it.</p></section>
<section><h2>How a turn works</h2><ol class="steps"><li><b>Pick a clue.</b> The highlighted player chooses a category and a dollar amount. Bigger amounts are harder.</li><li><b>Read it out loud</b> so everyone can hear.</li><li><b>Buzz in.</b> The first person to tap their own name gets to answer.</li><li><b>Check it.</b> Tap "Show the answer", then mark it right or wrong.</li></ol></section>
<section><h2>Keeping score</h2><ul><li>Right: you win the clue's amount and pick the next clue.</li><li>Wrong: you lose that amount. Scores can go below zero.</li><li>Not sure? You don't have to buzz in, and it costs nothing.</li></ul></section>
<section><h2>Daily Doubles</h2><p>These are hidden on the board: one in round one, two in round two. Whoever finds one answers alone and chooses how much to bet, up to everything they have. If you're low on money, you can still bet up to $1,000 in round one or $2,000 in round two.</p></section>
<section><h2>Round two</h2><p>In a full game, Double Jeopardy brings six new categories, and every clue is worth twice as much. The player in last place picks first. A quick game skips this round.</p></section>
<section><h2>Final Jeopardy</h2><ol class="steps"><li><b>See the category</b> and bet in secret. You need more than $0 to play.</li><li><b>Read the clue</b> and write your answer on paper.</li><li><b>Reveal together.</b> Right adds your bet, and wrong takes it away.</li></ol></section>
<section><h2>Handy to know</h2><ul><li>Made a mistake? The undo arrow takes back the last step.</li><li>On the board, tap any player's name to rename them, fix a score, or add or remove someone.</li><li>On a computer, players can buzz in with number keys 1 to 6.</li><li>Your game saves itself on this device, so you can close it and come back.</li></ul></section>
</div><p style="margin-top:28px"><button class="go big" style="width:100%" data-a="${busy()?'resume':'setup'}">${busy()?'Back to the game':"Let's play"}</button></p></main>`};

const draw=focus=>{clearInterval(tick);if(D.view==='play'&&!D.game)D.view='home';$('app').innerHTML=V[D.view]();
 const S=D.game;if(D.view!=='play')return;
 if(S.phase==='clue'&&!S.cur.shown||S.phase==='finclue')run(S);
 if(focus){const f=$('app').querySelector('.clue,.panel .huge');if(f){f.tabIndex=-1;f.focus({preventScroll:true});scrollTo(0,0)}}};
const run=S=>{const T=D.setup.timer;if(!T)return;const t0=(S.cur||S.fin).t,len=T*1000,f=()=>{const left=Math.max(0,len-(Date.now()-t0));
 $('tb').style.width=left/len*100+'%';$('tw').classList.toggle('low',left<5000);$('tl').textContent=left?Math.ceil(left/1000)+' seconds':"Time's up!";if(!left)clearInterval(tick)};tick=setInterval(f,200);f()};
const bet=()=>{const i=$('bet'),s=i.value.trim(),n=Number(s);if(s===''||!Number.isInteger(n)||n<+i.min||n>+i.max){$('err').textContent=`Enter a whole number from ${money(+i.min)} to ${money(+i.max)}.`;return null}return n};
const buzz=i=>{const S=D.game;if(D.view==='play'&&S.phase==='clue'&&!S.cur.dd&&S.players[i]&&(S.cur.who==null||S.cur.shown||S.cur.who===i))act(S=>{S.cur.who=S.cur.who===i&&S.players.length>1?null:i})};

/* Menu and player sheets */
const open=(d,h)=>{$(d).innerHTML=h;if(!$(d).open)$(d).showModal()};
const top=(t,d)=>`<div class="top"><h2>${t}</h2><button class="icon" data-close="${d}" aria-label="Close">${ico('x')}</button></div>`;
const menu=()=>{const S=D.game,b=S.phase==='board';open('menu',top('Menu','menu')+`<div class="list">${b?`<button data-a="people">${ico('people')}Players and scores</button>`:''}<button data-a="rules">${ico('help')}How to play</button>${b?`<button data-a="next">${ico('skip')}Skip to ${last(S)?'Final':'Double'} Jeopardy</button>`:''}<button data-a="home">${ico('home')}Save and go home</button></div><h2 class="q" style="margin-top:18px">Time to answer</h2>${seg('timer',[[0,'No limit'],[10,'10 sec'],[20,'20 sec'],[30,'30 sec']])}`)};
const sheet=()=>{const S=D.game,s=200*S.round;open('people',top('Players and scores','people')+S.players.map((p,i)=>`<div class="pl"><div><span class="av" style="--c:${p.c}" aria-hidden="true">${init(p.name)}</span><input id="e${i}" data-ren="${i}" value="${esc(p.name)}" maxlength="14" aria-label="Player name" autocomplete="off"></div><div><button class="icon" data-adj="${i}" data-v="${-s}" aria-label="Take ${money(s)} from ${esc(p.name)}">−</button><span class="n ${p.score<0?'neg':''}">${money(p.score)}</span><button class="icon" data-adj="${i}" data-v="${s}" aria-label="Give ${money(s)} to ${esc(p.name)}">+</button></div>${S.players.length>1?`<div><button style="flex:1" data-turn="${i}" aria-pressed="${S.pick===i}">${S.pick===i?'Picking now':'Give them the pick'}</button><button class="${sure===i?'bad':''}" data-del="${i}">${sure===i?'Tap again to remove':'Remove'}</button></div>`:''}</div>`).join('')+(S.players.length<MAX?'<button class="addp" style="margin:0 0 10px" data-a="join">+ Add player</button>':'')+'<button class="go" style="width:100%" data-close="people">Done</button>')};
const edit=f=>{act(f);sheet()};

const A={
 setup:()=>go('players'),rules:()=>{$('menu').close();go('rules')},resume:()=>go('play'),back:()=>{if(history.state?.v)history.back();else show(D.view==='cats'?'players':'home')},
 home:()=>{$('menu').close();if(D.game?.phase==='over'){D.game=null;D.hist=[]}go('home')},
 addp:()=>{people().push('');save();draw();$('p'+(people().length-1)).focus()},
 tocats:()=>go('cats'),fill,clear:()=>{D.setup.picked=[];save();draw()},begin,
 again:()=>{D.setup.people=D.game.players.map(p=>/^Player \d$/.test(p.name)?'':p.name);D.setup.len=D.game.rounds*6;D.setup.picked=[];go('cats')},
 undo:()=>{if(!D.hist.length)return;const S=D.game=JSON.parse(D.hist.pop()),x=S.cur||S.fin;if(x)x.t=Date.now();save();draw(true)},
 menu,people:()=>{$('menu').close();sure=-1;sheet()},
 join:()=>{const c=COLORS.find(c=>!D.game.players.some(p=>p.c===c));edit(S=>{let n=1;while(S.players.some(p=>p.name==='Player '+n))n++;S.players.push({name:'Player '+n,score:0,c})});const e=$('e'+(D.game.players.length-1));e.focus();e.select()},
 next:()=>{$('menu').close();act(nextRound)},
 bet:()=>{const n=bet();if(n!=null)act(S=>{S.cur.v=n;S.phase='clue';S.cur.t=Date.now()})},
 show:()=>act(S=>{S.cur.shown=true}),
 right:()=>act(S=>{S.players[S.cur.who].score+=S.cur.v;S.pick=S.cur.who;toBoard(S)}),
 wrong:()=>act(S=>{S.players[S.cur.who].score-=S.cur.v;toBoard(S)}),
 pass:()=>act(toBoard),
 finbet:()=>{const n=bet();if(n!=null)act(S=>{S.fin.w[S.fin.q[S.fin.i]]=n;if(++S.fin.i===S.fin.q.length){S.phase='finclue';S.fin.t=Date.now()}})},
 finshow:()=>act(S=>{S.phase='finjudge'}),
 finish:()=>act(S=>{S.fin.q.forEach(i=>{S.players[i].score+=S.fin.m[i]*S.fin.w[i]});S.phase='over'})};

document.addEventListener('click',e=>{if(e.target.matches('dialog'))return e.target.close();
 const b=e.target.closest('button');if(!b||b.disabled)return;const d=b.dataset;
 if(!('del' in d))sure=-1;
 if(d.a)A[d.a]();
 else if(d.close)$(d.close).close();
 else if(d.rm){people().splice(+d.rm,1);save();draw()}
 else if(d.set){D.setup[d.set]=+d.v;if(d.set==='len')D.setup.picked=D.setup.picked.slice(0,+d.v);const x=D.game&&(D.game.cur||D.game.fin);if(x&&d.set==='timer')x.t=Date.now();const v=$('bet')?.value;save();draw();if($('bet'))$('bet').value=v;if($('menu').open)menu()}
 else if(d.cat)toggle(d.cat);
 else if(d.pre){D.setup.picked=presetCats(+d.pre);save();draw()}
 else if(d.bet){$('bet').value=d.bet;$('err').textContent=''}
 else if(d.c){markUsed();act(S=>{const c=+d.c,r=+d.r,k=c+'-'+r,dd=S.dd[S.round-1].includes(k);S.marked=true;S.used.push(k);S.cur={c,r,dd,v:val(S,r),who:dd?S.pick:S.players.length===1?0:null,shown:false,t:Date.now()};S.phase=dd?'wager':'clue'})}
 else if(d.j)act(S=>{S.fin.m[d.j]=+d.v});
 else if(d.adj)edit(S=>{S.players[d.adj].score+=+d.v});
 else if(d.turn)edit(S=>{S.pick=+d.turn});
 else if(d.del){const i=+d.del;if(sure!==i){sure=i;sheet()}else{sure=-1;edit(S=>{S.players.splice(i,1);if(S.pick>i)S.pick--;S.pick=Math.min(S.pick,S.players.length-1)})}}
 else if(d.p){if(D.game.phase==='clue')buzz(+d.p);else{sure=-1;sheet()}}});
document.addEventListener('input',e=>{const i=e.target.dataset.name;if(i==null)return;people()[i]=e.target.value;$('av'+i).textContent=/^\s*$/.test(e.target.value)?+i+1:[...e.target.value.trim()][0];save()});
document.addEventListener('change',e=>{const i=e.target.dataset.ren;if(i==null||!D.game.players[i])return;const n=e.target.value.trim();if(n&&n!==D.game.players[i].name){act(S=>{S.players[i].name=n});const a=e.target.parentNode.querySelector('.av');if(a)a.textContent=[...n][0]}else e.target.value=D.game.players[i].name});
document.addEventListener('keydown',e=>{
 if(e.key==='Enter'&&e.target.id==='bet'){e.preventDefault();A[D.game.phase==='wager'?'bet':'finbet']()}
 else if(e.key==='Enter'&&e.target.dataset?.name){e.preventDefault();const n=$('p'+(+e.target.dataset.name+1));n?n.focus():e.target.blur()}
 else if(e.key==='Enter'&&e.target.dataset?.ren)e.target.blur();
 else if(!e.repeat&&!e.target.matches('input')&&!document.querySelector('dialog[open]')&&D.game&&/^[1-6]$/.test(e.key))buzz(e.key-1)});

/* Loading. Games saved by the first version of the app are converted so nobody loses their place. */
const fromV1=o=>{const S=o.S,at=i=>i<24?({'Outer space':{n:'Space',s:3},'Science class':{n:'Everyday science',s:3}}[V1MIX[i]]||{n:V1MIX[i],s:0}):{n:V1FAM[(i-24)%12],s:(i-24)/12|0};
 const mark=({n,s})=>{const u=D.used[n]=D.used[n]||[];if(!u.includes(s))u.push(s)};
 (S.played||[]).filter(g=>g<3).forEach(g=>{V1FAM.forEach(n=>mark({n,s:g}));D.finUsed.push(6+g)});
 if(S.game==null||S.game===3)(S.used.length||S.round>1?S.seen||[]:(S.seen||[]).slice(0,-12)).forEach(i=>mark(at(i)));
 D.setup.people=S.players.map(p=>/^Player \d$/.test(p.name)?'':p.name);if([0,10,20,30].includes(S.timer))D.setup.timer=S.timer;
 if(S.phase!=='over'&&(S.used.length||S.round>1)){const {timer,seen,finSeen,played,game,...g}=S;D.game={...g,rounds:2,marked:true,cats:S.cats.map(at),players:S.players.map((p,i)=>({...p,c:COLORS[i]}))};D.game.cats.forEach(mark);if(!D.finUsed.includes(S.final))D.finUsed.push(S.final)}};
let o;try{o=JSON.parse(localStorage.getItem(KEY));if(!o){const v1=JSON.parse(localStorage.getItem('jeopardy-v1'));if(v1?.S){fromV1(v1);save()}}}catch(e){console.warn(e)}
if(o&&V[o.view])D=o;
try{history.replaceState({v:'home'},'');if(D.view!=='home')history.pushState({v:D.view},'')}catch{}
draw();
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
}
