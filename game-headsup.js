{
const {ui,run,go,deal,pool,sound,byScore,draw,save,G,esc,set}=Party,{btn,big}=ui;
const word=()=>deal('main',pool())[0].w;let flat=true;
const mark=ok=>{const g=G();if(g.phase!=='play'||g.flash||!g.end)return;g.got.push([g.word,ok]);g.flash=ok?'yes':'no';sound(ok?880:300,.25);navigator.vibrate?.(60);save();draw()};
// Tilting works in either direction the phone is held: n is 1 with the screen facing the ceiling and -1 facing the floor.
addEventListener('deviceorientation',e=>{if(e.beta==null||G()?.phase!=='play')return;const r=Math.PI/180,n=Math.cos(e.beta*r)*Math.cos(e.gamma*r);
 if(Math.abs(n)<.4)flat=true;else if(flat&&Math.abs(n)>.72&&!G().flash){flat=false;mark(n<0)}});
Party.game({
short:'Hold the phone to your forehead. Everyone else gives you clues, and you guess as many words as you can before time runs out.',
rules:[['Hold it up.','Put the phone sideways on your forehead with the screen facing out, so everyone can see the word except you.'],['Give clues.','Everyone else describes the word or acts it out. They can\'t say the word itself, or rhyme with it.'],['Got it?','Tilt the screen down to the floor. To skip a word, tilt it up to the ceiling. Then hold it upright again for the next word.'],['No tilt?','Someone can tap "Got it" or "Skip" on the screen instead.'],['Switch.','When time is up, check the list and pass the phone on.']],
win:'one point for each word you guess. The most points after everyone\'s turns wins.',tip:'An iPhone may ask to use motion. Tap Allow so tilting works.',
soft:['mark'],noun:'words',decks:WORDS,settings:[['secs','Time for each turn',[[45,'45 sec'],[60,'60 sec'],[90,'90 sec']],60],['rounds','Turns for each player',[[1,'1'],[2,'2'],[3,'3']],2]],
start:g=>{g.turn=0;go('ready')},
timeup:g=>{if(g.phase==='count'){g.word=word();g.got=[];g.flash='';flat=true;run(set().secs);sound(880,.4);go('play')}else{if(!g.flash)g.got.push([g.word,false]);g.flash='';sound(220,1,'square');navigator.vibrate?.([200,80,200]);go('check')}},
tick:g=>{if(g.phase==='play'&&g.end-Date.now()<5000&&(g.beep||0)!==Party.secs()){g.beep=Party.secs();sound(520,.08)}},
views:{
 ready:g=>`<p>Round ${1+(g.turn/g.names.length|0)} of ${set().rounds}</p><h2 class="big">${esc(g.names[g.turn%g.names.length])}, you're up</h2><p>Hold the phone sideways on your forehead, screen facing out. Tilt down when you get it, or up to skip.</p>${big('Start','count')}${g.turn?ui.scores():''}`,
 count:()=>`<div class="fore"><div>${btn('Stop','_back','','class="stop"')}<p style="grid-column:1/-1">Put it on your forehead</p><span></span><div id="clock" style="font-size:120px">3</div></div></div>`,
 play:g=>{if(g.flash){const id=g.got.length;setTimeout(()=>{const g=G();if(g?.phase==='play'&&g.flash&&g.got.length===id){g.flash='';g.word=word();save();draw()}},650);return`<div class="fore ${g.flash}"><div><b class="w" style="grid-row:1/-1">${g.flash==='yes'?'Got it!':'Skip'}</b></div></div>`}
  return`<div class="fore"><div>${btn('Stop','_back','','class="stop"')}<div id="clock"></div><b class="w">${esc(g.word)}</b>${btn('Skip','mark',0)}${btn('Got it','mark',1)}</div></div>`},
 check:g=>`<h2 class="big">${g.got.filter(x=>x[1]).length} right!</h2><p>Tap a word to fix a mistake.</p><div class="opts">${g.got.map(([w,ok],i)=>`<button data-a="flip" data-v="${i}" aria-pressed="${ok}">${esc(w)}<small>${ok?'Got it':'Missed'}</small></button>`).join('')}</div>${big(g.turn+1<g.names.length*set().rounds?'Next player':'See who won','next')}`},
acts:{count:()=>{try{DeviceOrientationEvent.requestPermission?.().catch(()=>{})}catch{}run(3);go('count')},mark:v=>mark(!!v),flip:(v,g)=>{g.got[v][1]=!g.got[v][1];save();draw()},
 next:(v,g)=>{g.score[g.turn%g.names.length]+=g.got.filter(x=>x[1]).length;g.turn++;g.turn<g.names.length*set().rounds?go('ready'):byScore()}}});
}
