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
const P={menu:'<path d="M4 7h16M4 12h16M4 17h16"/>',x:'<path d="M6 6l12 12M18 6L6 18"/>',back:'<path d="M15 5l-7 7 7 7"/>',check:'<path d="M5 13l4 4L19 7"/>',undo:'<path d="M9 7L4 12l5 5M4 12h10a6 6 0 010 12"/>',people:'<path d="M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0"/>',help:'<path d="M9 9a3 3 0 114 3c-1 .6-1 1-1 2M12 18v.1"/>',home:'<path d="M4 11l8-7 8 7v9H4z"/>',chart:'<path d="M5 13l4 4L19 7"/>',redo:'<path d="M20 11a8 8 0 10-2 6M20 5v6h-6"/>',bin:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',skip:'<path d="M5 5l9 7-9 7zM19 5v14"/>'};
P.say='<path d="M4 9v6h4l5 4V5L8 9zM16.5 8.5a5 5 0 010 7M19 6a8.5 8.5 0 010 12"/>';
const ico=n=>`<svg viewBox="0 0 24 24" aria-hidden="true">${P[n]}</svg>`;
const KEY='jeopardy-v2';
// D is everything we save: the setup choices, which question sets were used and when, finished games, and the game in progress with its undo steps.
const blank=()=>({view:'home',setup:{people:['',''],len:12,timer:20,picked:[],only:0,pre:null},used:{},when:{},finUsed:[],log:[],game:null,hist:[]});
let D=blank(),tick,toastT,sure=-1;
// Players come from the list every game shares. Jeopardy uses the first six.
const rest=Night.people().slice(MAX);
const save=()=>{Night.setPeople([...D.setup.people,...rest]);try{localStorage.setItem(KEY,JSON.stringify(D))}catch{}};
const toast=t=>{$('toast').textContent=t;clearTimeout(toastT);toastT=setTimeout(()=>$('toast').textContent='',2600)};

/* Moving between screens. The phone's back button works too. */
const show=v=>{$('toast').textContent='';D.view=v;save();draw();scrollTo(0,0)};
const go=v=>{try{history.pushState({v},'')}catch{}show(v)};
addEventListener('popstate',e=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());const v=D.view==='play'?'home':e.state?.v||'home';show(v==='play'&&!D.game?'home':v)});

/* Setup */
const people=()=>D.setup.people,nameOf=(n,i)=>n.trim()||'Player '+(i+1);
const fresh=n=>CATS[n].length-(D.used[n]||[]).length;
const nextSet=n=>{const u=D.used[n]||[];const i=CATS[n].findIndex((_,k)=>!u.includes(k));return i<0?u[0]:i};
// The picker can show everything (0), only categories with unplayed questions (1), or only untouched categories (2).
const allowed=n=>D.setup.only===2?!done(n):D.setup.only===1?fresh(n)>0:true;
const toggle=n=>{D.setup.pre=null;const p=D.setup.picked,i=p.indexOf(n);if(i>=0)p.splice(i,1);else if(p.length>=D.setup.len)return toast(`You have ${D.setup.len}. Tap one to take it off first.`);else p.push(n);save();draw()};
const fill=()=>{const p=D.setup.picked,rest=mix(NAMES.filter(n=>!p.includes(n)&&allowed(n))).sort((a,b)=>(fresh(b)>0)-(fresh(a)>0));p.push(...rest.slice(0,D.setup.len-p.length));save();draw()};
const total=n=>CATS[n].length,done=n=>total(n)-fresh(n);
const pips=n=>`<span class="pips" aria-hidden="true">${CATS[n].map((_,i)=>`<i class="${i<done(n)?'on':''}"></i>`).join('')}</span>`;
const status=n=>!done(n)?'New':fresh(n)?`Played ${done(n)} of ${total(n)}`:'All played';
const day=t=>new Date(t).toLocaleDateString('en-US',{month:'short',day:'numeric'});
// Prefers categories with unplayed questions. If the picker is limited and the preset runs short, others that fit are added.
const loadPreset=i=>{const s=D.setup;s.pre=i;s.picked=PRESETS[i][2].filter(allowed).map((n,k)=>[n,k]).sort((a,b)=>(fresh(b[0])>0)-(fresh(a[0])>0)||a[1]-b[1]).slice(0,s.len).map(x=>x[0]);
 const had=s.picked.length;if(had<s.len){fill();const add=s.picked.length-had;if(add)toast(`Added ${add} other ${add===1?'category':'categories'} to replace ones you've played.`)}else{save();draw()}};
const repeats=()=>D.setup.picked.filter(n=>!fresh(n));
const swap=()=>{const p=D.setup.picked,pool=mix(NAMES.filter(n=>fresh(n)&&allowed(n)&&!p.includes(n)));let left=0;D.setup.pre=null;p.forEach((n,i)=>{if(!fresh(n)){if(pool.length)p[i]=pool.pop();else left++}});save();draw();if(left)toast('You have played almost everything, so some will repeat.')};
const spots=()=>{const spot=()=>(Math.random()*6|0)+'-'+(1+(Math.random()*4|0)),a=spot();let b=spot();while(b[0]===a[0])b=spot();return[[spot()],[a,b]]};
const begin=()=>{const s=D.setup,cats=mix(s.picked).map(n=>({n,s:nextSet(n)}));
 let f=FINALS.map((_,i)=>i).filter(i=>!D.finUsed.includes(i));if(!f.length)f=[D.finUsed[0]];
 D.game={id:Date.now(),phase:'board',round:1,rounds:s.len/6,cats,final:mix(f)[0],dd:spots(),used:[],pick:0,cur:null,fin:null,
  players:people().map((n,i)=>({name:nameOf(n,i),score:0,c:COLORS[i]}))};
 D.hist=[];s.picked=[];s.pre=null;
 try{history.replaceState({v:'play'},'')}catch{}show('play')};
// A category's set counts as played once any of its clues is opened. A final counts once its clue is shown.
const mark=({n,s},t=Date.now())=>{D.used[n]=[...(D.used[n]||[]).filter(k=>k!==s),s];D.when[n]=t};
const markFinal=S=>{D.finUsed=[...D.finUsed.filter(k=>k!==S.final),S.final]};
const logGame=S=>{const top=Math.max(...S.players.map(p=>p.score)),id=S.id||S.cats.map(c=>c.n+c.s).join();
 D.log=[{id,t:Date.now(),w:S.players.filter(p=>p.score===top).map(p=>p.name),top,solo:S.players.length===1,c:S.cats.map(c=>c.n)},...D.log.filter(g=>g.id!==id)].slice(0,30);if(S.players.length>1)Night.record('jeopardy',id,D.log[0].w)};

/* Playing */
const act=f=>{const S=D.game;D.hist.push(JSON.stringify(S));D.hist=D.hist.slice(-40);f(S);if(S.phase==='over')logGame(S);if(S.phase==='finclue')markFinal(S);save();draw(true)};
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
break:S=>last(S)?finalHelp(S):`<div class="panel"><h2 class="huge">Double Jeopardy!</h2><p>New categories, and every clue is worth twice as much. The player in last place picks first.</p><button class="go big" data-a="next">Start round two</button></div>`,
wager:S=>`<div class="panel"><h2 class="huge">Daily Double!</h2><p class="meta">${cat(S,S.cur.c).n}</p><p>${esc(S.players[S.cur.who].name)}, only you can answer. How much will you bet?</p>${betBox(5,maxBet(S),Math.min(val(S,S.cur.r),maxBet(S)))}<button class="go big" data-a="bet">Show the clue</button></div>`,
clue:S=>{const q=clue(S),w=S.players[S.cur.who];return`<div class="panel"><p class="meta">${cat(S,S.cur.c).n} for ${money(S.cur.v)}</p><p class="clue">${q[0]}</p>${S.cur.shown?`<p class="ans">${q[1]}</p>${w?`<p>Did ${esc(w.name)} get it?</p>`:''}<div class="row">${w?`<button class="good" data-a="right">Right, +${money(S.cur.v)}</button><button class="bad" data-a="wrong">Wrong, −${money(S.cur.v)}</button>`:''}${S.cur.dd?'':'<button data-a="pass">No one got it</button>'}</div>`:timer()+'<button class="go" data-a="show">Show the answer</button>'}</div>`},
finbet:S=>{const p=S.players[S.fin.q[S.fin.i]];return`<div class="panel"><p class="meta">The final category is</p><h2 class="huge">${FINALS[S.final][0]}</h2><p>Hand the screen to <b>${esc(p.name)}</b>. Everyone else, look away! You have ${money(p.score)}.</p>${betBox(0,p.score,'')}<button class="go big" data-a="finbet">Lock it in</button></div>`},
finclue:S=>`<div class="panel"><p class="meta">${FINALS[S.final][0]}</p><p class="clue">${FINALS[S.final][1]}</p><p>Everyone who bet, write your answer down in secret.</p>${timer()}<button class="go" data-a="finshow">Show the answer</button></div>`,
finjudge:S=>`<div class="panel"><p class="clue">${FINALS[S.final][1]}</p><p class="ans">${FINALS[S.final][2]}</p><div class="judge">${S.fin.q.map(i=>`<div><span><b>${esc(S.players[i].name)}</b>bet ${money(S.fin.w[i])}</span><button class="r" data-j="${i}" data-v="1" aria-pressed="${S.fin.m[i]===1}">Right</button><button class="w" data-j="${i}" data-v="-1" aria-pressed="${S.fin.m[i]===-1}">Wrong</button></div>`).join('')}</div><button class="go big" data-a="finish" ${S.fin.q.every(i=>S.fin.m[i])?'':'disabled'}>See who won</button></div>`,
over:S=>{const r=[...S.players].sort((a,b)=>b.score-a.score),w=r.filter(p=>p.score===r[0].score);return`<div class="conf" aria-hidden="true">${Array.from({length:36},(_,i)=>`<i style="left:${i*2.8}%;background:${COLORS[i%6]};animation-duration:${2.2+i%5*.5}s;animation-delay:${i%7*.18}s"></i>`).join('')}</div><div class="panel"><h2 class="huge">${r.length===1?money(r[0].score):esc(names(w.map(p=>p.name)))+(w.length>1?' tie!':' wins!')}</h2>${r.length===1?'<p>That is your final score.</p>':`<ol class="ranks">${r.map(p=>`<li><span class="av" style="--c:${p.c}">${init(p.name)}</span><span>${esc(p.name)}</span><span class="n ${p.score<0?'neg':''}">${money(p.score)}</span></li>`).join('')}</ol>`}${S.fin&&!S.fin.q.length?'<p>No one had money left to bet, so there was no final clue.</p>':''}<div class="row"><button class="go big" data-a="again">Play again</button><button class="big" data-a="home">Home</button></div></div>`}};
const FINAL=[['Bet in secret.','You\'ll see only the category. Pass the screen around, and each player bets anything from $0 up to all their money.'],['Write your answer.','The clue comes up for everyone at once. No buzzing in and no talking. Write it as a question, like "What is Saturn?"'],['Reveal together.','Tap "Show the answer", then mark each player right or wrong. Right adds your bet to your score. Wrong takes it away.'],['Highest score wins.','That\'s the game!']];
const finalSteps=()=>`<ol class="steps">${FINAL.map(([b,t])=>`<li><b>${b}</b> ${t}</li>`).join('')}</ol>`;
const finalHelp=S=>{const out=S.players.filter(p=>p.score<=0).map(p=>p.name),all=out.length===S.players.length;return`<div class="panel help"><h2 class="huge">Final Jeopardy!</h2>${all?'<p>Nobody has more than $0, so there is no final this time.</p>':`<p>One last clue. <b>Grab paper and a pen for everyone</b>, then:</p>${finalSteps()}<p class="tip">Betting tip: if you're ahead, bet small to protect your lead. If you're behind, bet big to catch up.</p>${out.length?`<p>${esc(names(out))} ${out.length>1?'sit':'sits'} this one out. You need more than $0 to play.</p>`:''}`}<button class="go big" data-a="next">${all?'See the final scores':'We\'re ready'}</button></div>`};
const betBox=(min,max,v)=>`<div class="row"><input class="bet" id="bet" type="number" inputmode="numeric" min="${min}" max="${max}" value="${v}" aria-label="Your bet"></div><div class="row">${[[.25,'A quarter'],[.5,'Half'],[1,'Everything']].map(([f,t])=>`<button data-bet="${Math.max(min,Math.round(max*f))}">${t}</button>`).join('')}</div><p id="err" role="alert"></p>`;
const hint=S=>{const c=S.cur,p=S.players;
 if(S.phase==='board')return p.length===1?'Pick a clue':esc(p[S.pick].name)+', pick a clue';
 if(S.phase==='clue')return c.dd?'Only '+esc(p[c.who].name)+' can answer':c.who!=null?(c.shown?'':esc(p[c.who].name)+' is answering'):c.shown?'Did someone get it? Tap their name':'Know it? Tap your name to buzz in';
 return''};
const bar=(t,back,x='')=>`<header class="bar">${back?`<button class="icon" data-a="back" aria-label="Back">${ico('back')}</button>`:''}<h1 tabindex="-1">${t}</h1>${x}</header>`;
const seg=(k,o)=>`<div class="seg">${o.map(([v,t])=>`<button data-set="${k}" data-v="${v}" aria-pressed="${D.setup[k]===v}">${t}</button>`).join('')}</div>`;
const busy=()=>D.game&&D.game.phase!=='over';

const V={
home:()=>{const S=D.game,vals=[200,400,600,800,1000];return`<main class="home"><div class="art" aria-hidden="true"><div>${Array.from({length:36},(_,i)=>`<b class="${[3,8,16,21,29].includes(i)?'x':i===14?'on':''}">$${vals[(i/6|0)%5]}</b>`).join('')}</div></div><a class="hub" href="./">${ico('back')}All games</a><div class="start"><h1>Jeopardy!</h1><p>Trivia for 1 to 6 players on one screen</p>${busy()?`<button class="go big" data-a="resume">Continue game<small>${S.players.map(p=>esc(p.name)+' '+money(p.score)).join(', ')}</small></button>`:''}<button class="big ${busy()?'':'go'}" data-a="setup">New game</button><div class="two"><button class="big" data-a="played">What you've played</button><button class="big" data-a="rules">How to play</button></div>${busy()?'<button class="link" data-a="discard" data-sure="Tap again to delete it">Delete the game in progress</button>':''}</div></main>`},
players:()=>bar("Who's playing?",1)+`<main class="wrap"><p class="sub">Add up to six players. ${rest.length?"Jeopardy uses the first six people on your list.":"Every game uses this same list."}</p>${people().map((n,i)=>`<div class="prow"><span class="av" style="--c:${COLORS[i]}" aria-hidden="true" id="av${i}">${init(nameOf(n,i))}</span><input id="p${i}" data-name="${i}" value="${esc(n)}" placeholder="Player ${i+1}" aria-label="Name of player ${i+1}" maxlength="14" autocomplete="off" autocapitalize="words" enterkeyhint="${i<people().length-1?'next':'done'}">${people().length>1?`<button class="icon" data-rm="${i}" aria-label="Remove ${esc(nameOf(n,i))}">${ico('x')}</button>`:''}</div>`).join('')}${people().length<MAX?'<button class="addp" data-a="addp">+ Add player</button>':'<p class="note">That\'s the most players a game can have.</p>'}
<h2 class="q">Game length</h2>${seg('len',[[12,'Full game'],[6,'Quick game']])}<p class="note">${D.setup.len===12?'Two rounds with 12 categories, then the final.':'One round with 6 categories, then the final.'}</p>
<h2 class="q">Time to answer</h2>${seg('timer',[[0,'No limit'],[10,'10 sec'],[20,'20 sec'],[30,'30 sec']])}${busy()?'<p class="note">Starting a new game replaces the one in progress.</p>':''}</main><div class="foot"><div><button class="go big" data-a="tocats">Choose categories</button></div></div>`,
cats:()=>{const p=D.setup.picked,n=D.setup.len,only=D.setup.only,ok=NAMES.filter(allowed).length;return bar('Pick your categories',1)+`<main class="wrap wide"><p class="sub">Start with a ready-made mix, then tap any category to swap it. You need ${n}. Dots show the question sets in each category, and filled dots are ones you've played.</p><h2 class="q">Which categories?</h2>${seg('only',[[0,'All'],[1,'No repeats'],[2,'Never played']])}<p class="note" role="status">${only?`${ok} of ${NAMES.length} categories. ${only===1?'Every question will be new to you.':'Only categories you have never opened.'}${ok<n?` That isn't enough for this game, which needs ${n}. ${n===12&&ok>=6?'Go back and pick Quick game, or choose ':'Choose '}${only===2?'"No repeats" or ':''}"All".`:''}`:'Includes ones you have already played.'}</p><h2 class="q">Ready-made mixes</h2><div class="pre">${PRESETS.map(([t,d],i)=>`<button data-pre="${i}" aria-pressed="${D.setup.pre===i&&p.length===n}">${t}<small>${d}</small></button>`).join('')}</div><div class="quick"><button data-a="fill" ${p.length>=Math.min(n,ok)?'disabled':''}>${p.length?'Fill the rest for me':'Surprise me'}</button><button data-a="clear" ${p.length?'':'disabled'}>Clear all</button></div>${GROUPS.map(([g,cs])=>[g,Object.keys(cs).filter(allowed)]).filter(g=>g[1].length).map(([g,cs])=>`<h2 class="q">${g}</h2><div class="cats">${cs.map(c=>{const f=fresh(c);return`<button data-cat="${c}" aria-pressed="${p.includes(c)}">${c}<small>${pips(c)}${status(c)}</small>${ico('check')}</button>`}).join('')}</div>`).join('')}</main><div class="foot">${repeats().length?`<div class="warn"><span>${repeats().length===1?'1 category':repeats().length+' categories'} will repeat old questions</span><button data-a="swap">Swap for new</button></div>`:''}<div><span class="count" aria-live="polite">${p.length} of ${n}</span><button class="go big" data-a="begin" ${p.length===n?'':'disabled'}>Start game</button></div></div>`},
play:()=>{const S=D.game,on=S.phase==='board'?S.pick:S.cur?S.cur.who:S.phase==='finbet'?S.fin.q[S.fin.i]:-1,live=S.phase==='board'||S.phase==='clue'&&!S.cur.dd,n=S.players.length;
 return`<header class="bar"><h1>${rname(S)}</h1>${said()?`<button class="icon" data-a="say" aria-label="Read it again">${ico('say')}</button>`:''}<button class="icon" data-a="undo" aria-label="Undo" ${D.hist.length?'':'disabled'}>${ico('undo')}</button><button class="icon" data-a="menu" aria-label="Menu">${ico('menu')}</button></header><main class="stagearea">${G[S.phase](S)}<p class="hint" role="status">${hint(S)}</p>${S.phase==='over'?'':`<div class="pods ${n>4?'many':S.phase==='clue'?'buzz':''}" style="--n:${n};--m:${n>4?3:n}">${S.players.map((p,i)=>`<button class="pod ${i===on?'on':''}" style="--c:${p.c}" data-p="${i}" ${live?'':'disabled'} aria-label="${esc(p.name)}, ${money(p.score)}"><span class="sc ${p.score<0?'neg':''}">${money(p.score)}</span><span class="nm">${esc(p.name)}</span></button>`).join('')}</div>`}</main>`},
played:()=>{const all=NAMES.length,seen=NAMES.filter(done),sets=NAMES.reduce((a,n)=>a+total(n),0),got=NAMES.reduce((a,n)=>a+done(n),0);return bar("What you've played",1)+`<main class="wrap wide"><div class="stats"><p><b>${seen.length}</b>of ${all} categories tried</p><p><b>${sets-got}</b>of ${sets} question sets still new</p><p><b>${D.log.length}</b>${D.log.length===1?'game':'games'} finished</p></div><p class="sub">Each dot is a set of five questions, and filled dots are played. New games always use sets you haven't played first.</p>
${D.log.length?`<h2 class="q">Finished games</h2><div class="log">${D.log.slice(0,10).map(g=>`<details><summary><span>${day(g.t)}</span><b>${g.solo?'Solo game':esc(names(g.w))+(g.w.length>1?' tied':' won')}</b><span>${money(g.top)}</span></summary><p>${g.c.join(', ')}</p></details>`).join('')}</div>`:''}
${GROUPS.map(([g,cs])=>`<h2 class="q">${g}</h2><div class="track">${Object.keys(cs).map(n=>`<div class="${fresh(n)?'':'full'}"><b>${n}</b><small>${pips(n)}${status(n)}${done(n)&&D.when[n]?', '+day(D.when[n]):''}</small>${done(n)?`<button data-new="${n}" aria-label="Mark ${n} as new">Mark new</button>`:''}</div>`).join('')}</div>`).join('')}
<h2 class="q">Start fresh</h2><p class="note" style="margin-bottom:12px">This is saved only on this device. It doesn't change your players or the Game Night scoreboard.</p><div class="quick"><button data-a="forget" data-sure="Tap again to clear it">Clear what I've played</button><button data-a="wipe" data-sure="Tap again to erase everything">Reset Jeopardy</button></div></main>`},
rules:()=>bar('How to play',1)+`<main class="wrap wide"><button style="width:100%;margin-bottom:24px" data-a="readRules">Read the rules to me</button><div class="rules">
<section><h2>The goal</h2><p>Answer trivia clues to win money. Whoever has the most at the end wins.</p></section>
<section><h2>The twist: answer with a question</h2><p style="margin-bottom:10px">The board gives you the answer, and you reply with the question. Start with "What is" or "Who is".</p><div class="demo"><p>This planet is famous for its wide, bright rings</p><div><p class="y">Say: "What is Saturn?"</p><p class="z">Not just: "Saturn"</p></div></div><p style="margin-top:10px">Playing casually? Agree before you start whether you'll be strict about it.</p></section>
<section><h2>How a turn works</h2><ol class="steps"><li><b>Pick a clue.</b> The highlighted player chooses a category and a dollar amount. Bigger amounts are harder.</li><li><b>Read it out loud</b> so everyone can hear.</li><li><b>Buzz in.</b> The first person to tap their own name gets to answer.</li><li><b>Check it.</b> Tap "Show the answer", then mark it right or wrong.</li></ol></section>
<section><h2>Keeping score</h2><ul><li>Right: you win the clue's amount and pick the next clue.</li><li>Wrong: you lose that amount. Scores can go below zero.</li><li>Not sure? You don't have to buzz in, and it costs nothing.</li></ul></section>
<section><h2>Daily Doubles</h2><p>These are hidden on the board: one in round one, two in round two. Whoever finds one answers alone and chooses how much to bet, up to everything they have. If you're low on money, you can still bet up to $1,000 in round one or $2,000 in round two.</p></section>
<section><h2>Round two</h2><p>In a full game, Double Jeopardy brings six new categories, and every clue is worth twice as much. The player in last place picks first. A quick game skips this round.</p></section>
<section><h2>Final Jeopardy</h2><p style="margin-bottom:10px">One last clue for everyone with more than $0. These steps also show up right before it starts.</p>${finalSteps()}</section>
<section><h2>Handy to know</h2><ul><li>Made a mistake? The undo arrow takes back the last step.</li><li>On the board, tap any player's name to rename them, fix a score, or add or remove someone.</li><li>On a computer, players can buzz in with number keys 1 to 6.</li><li>Clues are read out loud, and the timer waits. Tap the speaker to hear one again, or turn it off in the menu.</li><li>Your game saves itself on this device, so you can close it and come back.</li></ul></section>
</div><p style="margin-top:28px"><button class="go big" style="width:100%" data-a="${busy()?'resume':'setup'}">${busy()?'Back to the game':"Let's play"}</button></p></main>`};

const draw=focus=>{clearInterval(tick);if(D.view==='play'&&!D.game)D.view='home';$('app').innerHTML=V[D.view]();
 read();const S=D.game;if(D.view!=='play')return;
 if(S.phase==='clue'&&!S.cur.shown||S.phase==='finclue')run(S);
 if(focus){const f=$('app').querySelector('.clue,.panel .huge');if(f){f.tabIndex=-1;f.focus({preventScroll:true});scrollTo(0,0)}}};
const FINAL_SAID='Final Jeopardy! Grab paper and a pen for everyone. '+FINAL.map(x=>x.join(' ')).join(' ');
const RULES_SAID=`Here's how to play Jeopardy. Answer trivia clues to win money. Whoever has the most at the end wins. There's a twist. The board gives you the answer, and you reply with the question. So if the clue is about the planet with bright rings, you say: What is Saturn? On your turn, pick a category and a dollar amount. Bigger amounts are harder. Read the clue out loud. The first person to tap their own name gets to answer. If you're right, you win that money and pick the next clue. If you're wrong, you lose it. You don't have to buzz in, and staying quiet costs nothing. Daily Doubles are hidden on the board. If you find one, only you can answer, and you choose how much to bet. In a full game, round two has new categories, and every clue is worth twice as much. The last clue is Final Jeopardy. Everyone with money bets in secret, then writes down an answer. Whoever has the most money at the end wins!`;
// Everything Jeopardy can say, for making the recordings.
window.jeopardyLines=()=>[...NAMES.flatMap(n=>CATS[n].flat(2)),...FINALS.flatMap(f=>[f[1],f[2]]),'Daily Double!',FINAL_SAID,RULES_SAID];
// Reads the clue when it first appears, and holds the timer until it's done.
let spoken=null;
const said=()=>{const S=D.game;return D.view!=='play'||!S?'':S.phase==='clue'?clue(S)[+S.cur.shown]:S.phase==='wager'?'Daily Double!':S.phase==='finclue'?FINALS[S.final][1]:S.phase==='finjudge'?FINALS[S.final][2]:S.phase==='break'&&last(S)&&S.players.some(p=>p.score>0)?FINAL_SAID:''};
const say=t=>Night.speak(t,()=>{const S=D.game,x=S&&(S.cur||S.fin);if(x&&said()===t){x.t=Date.now();save()}});
const read=()=>{const t=said();if(t===spoken)return;const first=spoken===null;spoken=t;if(!t)Night.hush();else if(!first&&Night.F.voice.on)say(t)};
const run=S=>{const T=D.setup.timer;if(!T)return;const len=T*1000,f=()=>{const left=Night.speaking()?len:Math.max(0,len-(Date.now()-((S.cur||S.fin).t)));
 $('tb').style.width=left/len*100+'%';$('tw').classList.toggle('low',left<5000);$('tl').textContent=left?Math.ceil(left/1000)+' seconds':"Time's up!";if(!left)clearInterval(tick)};tick=setInterval(f,200);f()};
const bet=()=>{const i=$('bet'),s=i.value.trim(),n=Number(s);if(s===''||!Number.isInteger(n)||n<+i.min||n>+i.max){$('err').textContent=`Enter a whole number from ${money(+i.min)} to ${money(+i.max)}.`;return null}return n};
const buzz=i=>{const S=D.game,cut=Night.speaking();if(D.view==='play'&&S.phase==='clue'&&!S.cur.dd&&S.players[i]&&(S.cur.who==null||S.cur.shown||S.cur.who===i)){if(!S.cur.shown)Night.hush();act(S=>{S.cur.who=S.cur.who===i&&S.players.length>1?null:i;if(cut&&!S.cur.shown)S.cur.t=Date.now()})}};

/* Menu and player sheets */
const open=(d,h)=>{$(d).innerHTML=h;if(!$(d).open)$(d).showModal()};
const top=(t,d)=>`<div class="top"><h2>${t}</h2><button class="icon" data-close="${d}" aria-label="Close">${ico('x')}</button></div>`;
const menu=()=>{const S=D.game,b=S.phase==='board';open('menu',top('Menu','menu')+`<div class="list">${b?`<button data-a="people">${ico('people')}Players and scores</button>`:''}<button data-a="rules">${ico('help')}How to play</button><button data-a="voice">${ico('say')}Read out loud: ${Night.F.voice.on?'on':'off'}</button>${b?`<button data-a="next">${ico('skip')}Skip to ${last(S)?'Final':'Double'} Jeopardy</button>`:''}<button data-a="home">${ico('home')}Save and go to Jeopardy home</button><button data-a="hub">${ico('back')}Save and see all games</button>${S.phase==='over'?'':`<button data-a="over" data-sure="Tap again to start over">${ico('redo')}<span>Start over at $0, same questions</span></button><button data-a="discard" data-sure="Tap again to delete this game">${ico('bin')}<span>Delete this game</span></button>`}</div><h2 class="q" style="margin-top:18px">Time to answer</h2>${seg('timer',[[0,'No limit'],[10,'10 sec'],[20,'20 sec'],[30,'30 sec']])}`)};
const sheet=()=>{const S=D.game,s=200*S.round;open('people',top('Players and scores','people')+S.players.map((p,i)=>`<div class="pl"><div><span class="av" style="--c:${p.c}" aria-hidden="true">${init(p.name)}</span><input id="e${i}" data-ren="${i}" value="${esc(p.name)}" maxlength="14" aria-label="Player name" autocomplete="off"></div><div><button class="icon" data-adj="${i}" data-v="${-s}" aria-label="Take ${money(s)} from ${esc(p.name)}">−</button><span class="n ${p.score<0?'neg':''}">${money(p.score)}</span><button class="icon" data-adj="${i}" data-v="${s}" aria-label="Give ${money(s)} to ${esc(p.name)}">+</button></div>${S.players.length>1?`<div><button style="flex:1" data-turn="${i}" aria-pressed="${S.pick===i}">${S.pick===i?'Picking now':'Give them the pick'}</button><button class="${sure===i?'bad':''}" data-del="${i}">${sure===i?'Tap again to remove':'Remove'}</button></div>`:''}</div>`).join('')+(S.players.length<MAX?'<button class="addp" style="margin:0 0 10px" data-a="join">+ Add player</button>':'')+'<button class="go" style="width:100%" data-close="people">Done</button>')};
const edit=f=>{act(f);sheet()};

const A={
 setup:()=>go('players'),hub:()=>{location.href='./'},rules:()=>{$('menu').close();go('rules')},resume:()=>go('play'),back:()=>{if(history.state?.v)history.back();else show(D.view==='cats'?'players':'home')},
 home:()=>{$('menu').close();if(D.game?.phase==='over'){D.game=null;D.hist=[]}go('home')},
 readRules:()=>{const b=document.querySelector('[data-a=readRules]'),t='Read the rules to me';if(Night.speaking()){Night.hush();b.textContent=t}else{b.textContent='Stop reading';Night.speak(RULES_SAID,()=>b.textContent=t)}},
 say:()=>say(said()),voice:()=>{const v=Night.F.voice;v.on=!v.on;Night.save();if(v.on&&said())say(said());else Night.hush();menu()},
 played:()=>go('played'),swap,
 over:()=>{$('menu').close();act(S=>{S.players.forEach(p=>p.score=0);Object.assign(S,{phase:'board',round:1,used:[],pick:0,cur:null,fin:null,dd:spots(),id:Date.now()})});toast('Started over. Undo brings the old game back.')},
 discard:()=>{$('menu').close();D.game=null;D.hist=[];if(D.view==='home'){save();draw()}else go('home');toast('Game deleted')},
 forget:()=>{D.used={};D.when={};D.finUsed=[];D.log=[];save();draw();toast('Cleared. Everything is new again.')},
 wipe:()=>{D=blank();D.setup.people=Night.people().slice(0,MAX);try{localStorage.removeItem('jeopardy-v1')}catch{}show('home');toast('Jeopardy is reset')},
 addp:()=>{people().push('');save();draw();$('p'+(people().length-1)).focus()},
 tocats:()=>go('cats'),fill,clear:()=>{D.setup.picked=[];D.setup.pre=null;save();draw()},begin,
 again:()=>{D.setup.people=D.game.players.map(p=>/^Player \d$/.test(p.name)?'':p.name);D.setup.len=D.game.rounds*6;D.setup.picked=[];D.setup.pre=null;go('cats')},
 undo:()=>{if(!D.hist.length)return;const S=D.game=JSON.parse(D.hist.pop()),x=S.cur||S.fin;if(x)x.t=Date.now();save();draw(true)},
 menu,people:()=>{$('menu').close();sure=-1;sheet()},
 join:()=>{const c=COLORS.find(c=>!D.game.players.some(p=>p.c===c));edit(S=>{let n=1;while(S.players.some(p=>p.name==='Player '+n))n++;S.players.push({name:'Player '+n,score:0,c})});const e=$('e'+(D.game.players.length-1));e.focus();e.select()},
 next:()=>{$('menu').close();act(S=>{if(S.phase==='board'&&last(S)){S.cur=null;S.phase='break'}else nextRound(S)})},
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
 // Buttons that delete something need a second tap.
 if(d.sure&&!('armed' in d)){d.armed='';const t=b.querySelector('span')||b,was=t.textContent;t.textContent=d.sure;b.classList.add('bad');setTimeout(()=>{delete d.armed;t.textContent=was;b.classList.remove('bad')},4000);return}
 if(d.a)A[d.a]();
 else if(d.new){delete D.used[d.new];delete D.when[d.new];const y=scrollY;save();draw();scrollTo(0,y)}
 else if(d.close)$(d.close).close();
 else if(d.rm){people().splice(+d.rm,1);save();draw()}
 else if(d.set){D.setup[d.set]=+d.v;if(d.set==='len'){D.setup.picked=D.setup.picked.slice(0,+d.v);D.setup.pre=null}if(d.set==='only'){const k=D.setup.picked.filter(allowed);if(k.length<D.setup.picked.length)D.setup.pre=null;D.setup.picked=k}const x=D.game&&(D.game.cur||D.game.fin);if(x&&d.set==='timer')x.t=Date.now();const v=$('bet')?.value;save();draw();if($('bet'))$('bet').value=v;if($('menu').open)menu()}
 else if(d.cat)toggle(d.cat);
 else if(d.pre)loadPreset(+d.pre)
 else if(d.bet){$('bet').value=d.bet;$('err').textContent=''}
 else if(d.c){mark(cat(D.game,+d.c));act(S=>{const c=+d.c,r=+d.r,k=c+'-'+r,dd=S.dd[S.round-1].includes(k);S.used.push(k);S.cur={c,r,dd,v:val(S,r),who:dd?S.pick:S.players.length===1?0:null,shown:false,t:Date.now()};S.phase=dd?'wager':'clue'})}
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
 const seen=c=>mark(c,0);
 (S.played||[]).filter(g=>g<3).forEach(g=>{V1FAM.forEach(n=>seen({n,s:g}));D.finUsed.push(6+g)});
 if(S.game==null||S.game===3)(S.used.length||S.round>1?S.seen||[]:(S.seen||[]).slice(0,-12)).forEach(i=>seen(at(i)));
 D.setup.people=S.players.map(p=>/^Player \d$/.test(p.name)?'':p.name);if([0,10,20,30].includes(S.timer))D.setup.timer=S.timer;
 if(S.phase!=='over'&&(S.used.length||S.round>1)){const {timer,seen:_a,finSeen,played,game,...g}=S;D.game={...g,rounds:2,cats:S.cats.map(at),players:S.players.map((p,i)=>({...p,c:COLORS[i]}))};D.game.cats.forEach(seen);if(!D.finUsed.includes(S.final))D.finUsed.push(S.final)}};
let o;try{o=JSON.parse(localStorage.getItem(KEY));if(!o){const v1=JSON.parse(localStorage.getItem('jeopardy-v1'));if(v1?.S){fromV1(v1);if(Night.people().some(n=>n.trim()))D.setup.people=Night.people().slice(0,MAX);save()}else D.setup.people=Night.people().slice(0,MAX)}}catch(e){console.warn(e)}
if(o&&V[o.view])D={...blank(),...o,setup:{...blank().setup,...o.setup,people:Night.people().slice(0,MAX)}};
try{history.replaceState({v:'home'},'');if(D.view!=='home')history.pushState({v:D.view},'')}catch{}
draw();
}
