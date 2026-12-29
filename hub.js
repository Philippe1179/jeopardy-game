{
const {esc,nameOf,colors,MAX,list}=Night,$=i=>document.getElementById(i),F=Night.F;
const title=id=>GAMES.find(g=>g.id===id)?.name||id;
const auto=n=>/^Player \d+$/.test(n);
// Wins are counted by name, ignoring capital letters.
const standings=()=>{const m={};F.log.forEach(e=>e.w.forEach(n=>{if(auto(n))return;const k=n.trim().toLowerCase();m[k]??={n:n.trim(),t:0,g:{}};m[k].t++;m[k].g[e.g]=(m[k].g[e.g]||0)+1}));
 F.people.forEach(p=>{const k=p.trim().toLowerCase();if(k)m[k]?m[k].n=p.trim():m[k]={n:p.trim(),t:0,g:{}}});return Object.values(m).sort((a,b)=>b.t-a.t)};
const color=n=>{const i=F.people.findIndex(p=>p.trim().toLowerCase()===n.toLowerCase());return i<0?'#d8e6df':colors[i]};
const init=(n,i)=>n.trim()?esc([...n.trim()][0]):i+1;
const wins=n=>n+(n===1?' win':' wins');
const bar=t=>`<header class="bar"><button data-a="back" aria-label="Back"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button><h1>${t}</h1></header>`;
const V={
'':()=>{const s=standings(),named=F.people.some(n=>n.trim());return`<header class="top"><h1>Game Night</h1><p>Pick a game and pass the phone.</p></header><main>
${GAMES.groups.map(([t,gs])=>`<h2 class="grp">${t}</h2><div class="games">${gs.map(g=>`<a class="game" style="--bg:${g.bg};--ac:${g.ac}" href="${g.href}">${g.art}<b>${g.name}</b><span>${g.line}</span><small>${g.live()?'<em>In progress</em>':g.min+' to '+g.max+' players'}</small></a>`).join('')}</div>`).join('')}
<section><div class="hd"><h2>Players</h2><a class="btn" href="#players">${named?'Edit':'Add names'}</a></div><ul class="who">${F.people.map((n,i)=>`<li><i style="--c:${colors[i]}" aria-hidden="true">${init(n,i)}</i>${esc(nameOf(n,i))}</li>`).join('')}</ul></section>
<section><div class="hd"><h2>Scoreboard</h2>${F.log.length?'<a class="btn" href="#scores">See all</a>':''}</div>${F.log.length&&s.length?rank(s.slice(0,4)):'<p class="note">Finish a game and the winner shows up here. Use real names so wins get counted.</p>'}</section>
${'<section><div class="hd"><h2>Voice</h2><a class="btn" href="#voice">Change</a></div><p class="note">'+(F.voice.on?'Questions are read out loud.':'Reading out loud is off.')+'</p></section>'}</main>`},
voice:()=>{const v=F.voice;return bar('Voice')+`<main><p class="note">An AI voice reads the questions, answers and rules out loud. When you turn it off, you can still tap the speaker in a game.</p><div class="pick">${[[1,'On'],[0,'Off']].map(([x,t])=>`<button data-on="${x}" aria-pressed="${+v.on===x}">${t}</button>`).join('')}</div><h2>Speed</h2><div class="pick">${[[.8,'Slow'],[1,'Normal'],[1.2,'Fast']].map(([x,t])=>`<button data-rate="${x}" aria-pressed="${v.rate===x}">${t}</button>`).join('')}</div><button class="go" data-a="try">Try it</button></main>`},
players:()=>bar('Players')+`<main><p class="note">Every game uses this list, so you only type names once.</p>${F.people.map((n,i)=>`<div class="prow"><i style="--c:${colors[i]}" id="av${i}" aria-hidden="true">${init(n,i)}</i><input id="p${i}" data-i="${i}" value="${esc(n)}" placeholder="Player ${i+1}" aria-label="Name of player ${i+1}" maxlength="14" autocomplete="off" autocapitalize="words" enterkeyhint="${i<F.people.length-1?'next':'done'}">${F.people.length>1?`<button data-rm="${i}" aria-label="Remove ${esc(nameOf(n,i))}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>`:''}</div>`).join('')}${F.people.length<MAX?'<button class="add" data-a="add">+ Add player</button>':'<p class="note">That\'s the most players the list can hold.</p>'}<p class="note">Each game says how many people it needs. Most work with 4.</p><button class="go" data-a="back">Done</button></main>`,
scores:()=>{const s=standings();return bar('Scoreboard')+`<main>${s.length?rank(s):'<p class="note">Nobody has won yet. Add names so wins get counted.</p>'}<p class="note">One win for each game won. When a team or a group wins, each person in it gets one.</p>
${F.log.length?`<h2>Recent games</h2><ul class="log">${F.log.slice(0,20).map(e=>`<li><span><b>${esc(list(e.w))} won ${title(e.g)}</b><small>${new Date(e.t).toLocaleDateString('en-US',{month:'short',day:'numeric'})}</small></span><button data-del="${esc(e.id)}" data-sure="Sure?" aria-label="Remove this result">Remove</button></li>`).join('')}</ul><button data-a="clear" data-sure="Tap again to clear all wins">Clear the scoreboard</button>`:''}</main>`}};
const rank=s=>`<ol class="rank">${s.map(p=>`<li><i style="--c:${color(p.n)}" aria-hidden="true">${esc([...p.n][0])}</i><span><b>${esc(p.n)}</b><small>${Object.entries(p.g).map(([g,n])=>title(g)+' '+n).join(', ')||'No wins yet'}</small></span><strong>${wins(p.t)}</strong></li>`).join('')}</ol>`;
window.hubLines=()=>['Welcome to Game Night! Pick a game, and I will read the questions for you.'];
let from=false;
const draw=()=>{$('app').innerHTML=(V[location.hash.slice(1)]||V[''])()};
addEventListener('hashchange',()=>{from=true;draw();scrollTo(0,0)});
const A={try:()=>Night.speak('Welcome to Game Night! Pick a game, and I will read the questions for you.'),back:()=>{if(from)history.back();else location.hash=''},add:()=>{F.people.push('');Night.save();draw();$('p'+(F.people.length-1)).focus()},clear:()=>{F.log=[];Night.save();draw()}};
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 // Buttons that delete results need a second tap.
 if(d.sure&&!('armed' in d)){d.armed='';const was=b.textContent;b.textContent=d.sure;b.classList.add('bad');setTimeout(()=>{delete d.armed;b.textContent=was;b.classList.remove('bad')},4000);return}
 if(d.a)A[d.a]();else if(d.on){F.voice.on=!!+d.on;Night.save();draw()}else if(d.rate){F.voice.rate=+d.rate;Night.save();draw()}else if(d.rm){F.people.splice(+d.rm,1);Night.save();draw()}else if(d.del){F.log=F.log.filter(x=>x.id!==d.del);Night.save();draw()}});
document.addEventListener('input',e=>{const i=e.target.dataset.i;if(i==null)return;F.people[i]=e.target.value;$('av'+i).textContent=[...e.target.value.trim()][0]||+i+1;Night.save()});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.dataset?.i){const n=$('p'+(+e.target.dataset.i+1));n?n.focus():e.target.blur()}});
draw();
}
