{
'use strict';
const M={A:'.-',B:'-...',C:'-.-.',D:'-..',E:'.',F:'..-.',G:'--.',H:'....',I:'..',J:'.---',K:'-.-',L:'.-..',M:'--',N:'-.',O:'---',P:'.--.',Q:'--.-',R:'.-.',S:'...',T:'-',U:'..-',V:'...-',W:'.--',X:'-..-',Y:'-.--',Z:'--..','0':'-----','1':'.----','2':'..---','3':'...--','4':'....-','5':'.....','6':'-....','7':'--...','8':'---..','9':'----.','.':'.-.-.-',',':'--..--','?':'..--..','/':'-..-.','=':'-...-'};
const REV=Object.fromEntries(Object.entries(M).map(([k,v])=>[v,k]));
const KOCH='KMURESNAPTLWI.JZ=FOY,VG5/Q92H38B?47C1D60X'.split('');
const ORDER=Object.keys(M);
const VIEWS=['intro','send','listen','free','practice','telegram'];
const KEY='morse-trainer.v1';
const $=id=>document.getElementById(id);

const st={view:'',wpm:15,gap:1.75,freq:620,vol:.6,level:2,auto:true,hint:true,stats:{},recent:[]};
try{Object.assign(st,JSON.parse(localStorage.getItem(KEY)||'{}'))}catch(e){}
// Amos became Dottie: carry over what the old character remembered.
if(st.amos){if(!st.dottie)st.dottie=st.amos;delete st.amos}
if(st.amosTale!=null){if(st.dottieTale==null)st.dottieTale=st.amosTale;delete st.amosTale}
const firstVisit=!st.view;

let target='K',wi=0,wmiss=false,lbuf='',heard=null,answered=false,freeText='',down=false,t0=0,cur='',gapT=0,wordT=0,live=null,raf=0,playing=false,ac=null,osc=null,gn=null,timers=[];

const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const unit=()=>1200/st.wpm;
const pat=p=>p.split('').map(c=>`<i class="${c=='.'?'d':'h'}"></i>`).join('');
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(st))}catch(e){}};
const lessonSet=()=>KOCH.slice(0,st.level);
const acc=c=>{const s=st.stats[c];return s&&s.n?s.ok/s.n:null};
// After all 41 characters the send lesson and listen drill move on to whole words, in speed rounds.
const words=()=>st.stage==='words';
function toast(t,ms=1800){const e=$('toast');e.textContent=t;e.classList.add('show');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('show'),ms)}

/* ---------- timing ---------- */
// Text -> one entry per unit of time (1 = tone, 0 = silence), plus labelled segments for diagrams.
function toUnits(text,sp=1){
  const u=[],seg=[],lg=Math.max(3,Math.round(3*sp)),wg=Math.max(7,Math.round(7*sp));
  const words=text.toUpperCase().trim().split(/\s+/);
  words.forEach((w,wi)=>{
    [...w].forEach((ch,ci)=>{
      const p=M[ch];if(!p)return;
      const s=u.length;
      [...p].forEach((sym,si)=>{if(si)u.push(0);const n=sym=='.'?1:3;for(let k=0;k<n;k++)u.push(1)});
      seg.push({type:'letter',ch,start:s,len:u.length-s});
      if(ci<w.length-1){seg.push({type:'gap',n:3,start:u.length,len:lg});for(let k=0;k<lg;k++)u.push(0)}
    });
    if(wi<words.length-1){seg.push({type:'gap',n:7,start:u.length,len:wg});for(let k=0;k<wg;k++)u.push(0)}
  });
  return {u,seg};
}

/* ---------- audio ---------- */
function audio(){
  try{
    if(!ac){
      ac=new(window.AudioContext||window.webkitAudioContext)();
      gn=ac.createGain();gn.gain.value=0;gn.connect(ac.destination);
      osc=ac.createOscillator();osc.type='sine';osc.connect(gn);osc.start();
    }
    osc.frequency.value=st.freq;
    if(ac.state!=='running')ac.resume().catch(()=>{});
    return true;
  }catch(e){return false}
}
const level=()=>st.vol*.35;
function toneOn(){if(!audio())return;const t=ac.currentTime;gn.gain.cancelScheduledValues(t);gn.gain.setTargetAtTime(level(),t,.004)}
function toneOff(){if(!ac)return;const t=ac.currentTime;gn.gain.cancelScheduledValues(t);gn.gain.setTargetAtTime(0,t,.004)}
let curCb=null;
function stopPlay(){timers.forEach(clearTimeout);timers=[];playing=false;if(ac){gn.gain.cancelScheduledValues(0);gn.gain.setValueAtTime(0,ac.currentTime)}const c=curCb;curCb=null;if(c&&c.stop)c.stop()}
// Plays text; cb.unit(i,on) fires per unit, cb.mark(m,on) per dot/dash, cb.done() at the end, cb.stop() if cut short.
function play(text,cb={},wpm,sp){
  if(!audio())return false;
  stopPlay();
  curCb=cb;
  const {u}=toUnits(text,sp),d=1200/(wpm||st.wpm)/1000,v=level(),start=ac.currentTime+.06,lead=60;
  let m=-1;
  u.forEach((on,i)=>{
    const t=start+i*d,prev=u[i-1]||0;
    if(on&&!prev){gn.gain.setTargetAtTime(v,t,.004);m++;const mi=m;timers.push(setTimeout(()=>cb.mark&&cb.mark(mi,true),lead+i*d*1000))}
    if(!on&&prev){gn.gain.setTargetAtTime(0,t,.004);const mi=m;timers.push(setTimeout(()=>cb.mark&&cb.mark(mi,false),lead+i*d*1000))}
    timers.push(setTimeout(()=>cb.unit&&cb.unit(i,on),lead+i*d*1000));
  });
  const end=start+u.length*d;
  gn.gain.setTargetAtTime(0,end,.004);
  playing=true;
  timers.push(setTimeout(()=>{if(u[u.length-1]&&cb.mark)cb.mark(m,false);playing=false;curCb=null;cb.done&&cb.done()},lead+u.length*d*1000));
  return true;
}

/* ---------- introduction ---------- */
function tapeGroups(text){return [...text].map(c=>c===' '?'<div class="grp sp"></div>':`<div class="grp"><div class="marks">${pat(M[c])}</div><b>${esc(c)}</b></div>`).join('')}
function lightMarks(root){const marks=[...root.querySelectorAll('i')];return (m,on)=>{if(marks[m])marks[m].classList.toggle('lit',on)}}
$('heroTape').innerHTML=tapeGroups('HELLO');
$('heroPlay').addEventListener('click',()=>I.hello());
for(const b of document.querySelectorAll('[data-say]'))b.addEventListener('click',()=>play(b.dataset.say,{},12));

const COMBO=['A','N','S','O'];
function showCombo(c){$('combo').innerHTML=pat(M[c])+`<b>${esc(c)} = ${esc(M[c].replace(/\./g,'di').replace(/-/g,'dah').replace(/(di|dah)(?=d)/g,'$1-').replace(/di$/,'dit'))}</b>`}
$('comboBtns').innerHTML=COMBO.map(c=>`<button class="tbtn" data-c="${c}">Hear ${c}</button>`).join('');
$('comboBtns').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;showCombo(b.dataset.c);play(b.dataset.c,{mark:lightMarks($('combo'))},12)});
showCombo('A');

(function timeline(){
  const {u,seg}=toUnits('HI MA'),tl=$('timeline');
  tl.style.gridTemplateColumns=`repeat(${u.length},minmax(0,1fr))`;
  tl.innerHTML=u.map(on=>`<span class="u${on?' on':''}"></span>`).join('')+
    seg.map(s=>`<span class="${s.type=='letter'?'tl':'tg'}" style="grid-row:2;grid-column:${s.start+1}/span ${s.len}">${s.type=='letter'?esc(s.ch):s.n}</span>`).join('');
  const cells=[...tl.querySelectorAll('.u')];
  $('tlPlay').addEventListener('click',()=>{cells.forEach(c=>c.classList.remove('lit'));play('HI MA',{unit:(i,on)=>{cells.forEach(c=>c.classList.remove('lit'));if(cells[i])cells[i].classList.add('lit')},done:()=>cells.forEach(c=>c.classList.remove('lit'))},10)});
})();

/* ---------- paper tape ---------- */
const strip=$('strip');
let tapeEl=strip,grp=null;
function newGroup(){const g=document.createElement('div');g.className='grp';g.innerHTML='<div class="marks"></div><b></b>';tapeEl.appendChild(g);while(tapeEl.children.length>60)tapeEl.firstChild.remove();return g}
function closeGroup(ch,cls){if(!grp)return;grp.querySelector('b').textContent=ch;if(cls)grp.classList.add(cls);grp=null}
function wordGap(){const g=document.createElement('div');g.className='grp sp';tapeEl.appendChild(g)}
function printChar(c,cls){const g=newGroup();g.querySelector('.marks').innerHTML=pat(M[c]);g.querySelector('b').textContent=c;if(cls)g.classList.add(cls)}
for(const w of['CQ','HI']){for(const c of w)printChar(c,'ex');wordGap()}

/* ---------- keying ---------- */
function press(){
  if(down)return;
  if(playing)stopPlay();
  down=true;t0=performance.now();clearTimeout(gapT);clearTimeout(wordT);
  toneOn();$('key').classList.add('on');$('spacebar').classList.add('on');if(st.view==='practice')P.keying();
  if(!grp)grp=newGroup();
  live=document.createElement('i');live.className='d live';grp.querySelector('.marks').appendChild(live);
  const tick=()=>{if(!down)return;live.className=(performance.now()-t0<unit()*2?'d':'h')+' live';raf=requestAnimationFrame(tick)};tick();
}
function release(){
  if(!down)return;down=false;cancelAnimationFrame(raf);toneOff();$('key').classList.remove('on');$('spacebar').classList.remove('on');
  const s=performance.now()-t0<unit()*2?'.':'-';
  if(live){live.className=s=='.'?'d':'h';live=null}
  cur+=s;
  gapT=setTimeout(endLetter,unit()*3*st.gap);
}
function endLetter(){
  const ch=REV[cur]||'?',sent=cur;cur='';
  if(st.view==='send')judge(ch,sent);
  else if(st.view==='practice'){closeGroup(ch,ch=='?'?'x':'');P.addChar(REV[sent]?ch:'*');wordT=setTimeout(()=>{P.addChar(' ');wordGap()},unit()*4*st.gap)}
  else if(st.view==='free'){
    closeGroup(ch,ch=='?'?'x':'');freeText+=ch;renderFree();
    const said={SOS:'Dottie heard that. She says hang in there, hon.','73':'73 to you too, from Dottie.',BARNABY:'Barnaby says “quite right”. He didn’t read it.',DOTTIE:'Dottie looks up from her coffee.'}[freeText.split(' ').pop()];
    if(said)toast(said);
    wordT=setTimeout(()=>{freeText+=' ';wordGap();renderFree()},unit()*4*st.gap);
  }else closeGroup(ch,ch=='?'?'x':'');
}

/* ---------- send lesson ---------- */
const stat=(c,ok)=>{const s=st.stats[c]||(st.stats[c]={ok:0,n:0});s.n++;if(ok)s.ok++};
const tried=ok=>{st.recent.push(ok);if(st.recent.length>20)st.recent.shift()};
function record(c,ok){stat(c,ok);tried(ok)}
function pickChar(avoid){
  const pool=lessonSet();if(pool.length<2)return pool[0];
  const w=pool.map((c,i)=>{const a=acc(c);return c===avoid?0:(a==null?3:1+3*(1-a))+(i===pool.length-1?1.5:0)});
  let r=Math.random()*w.reduce((a,b)=>a+b,0);
  for(let i=0;i<pool.length;i++){r-=w[i];if(r<=0&&w[i])return pool[i]}
  return pool.find(c=>c!==avoid);
}
// Common words (plus a few that Dottie uses), only letters. Round 1 sticks to short ones; each round allows one more letter.
const WORDS=('AN AS AT BE BY DO GO HE HI IF IN IS IT ME MY NO OF OK ON OR SO TO UP US WE '+
  'ALL AND ANY ARE ASK BIG BOX BUT CAN CAT CQ DAY DE DOG EAT END ES FAR FB FEW FOR FUN GET GOT HAS HAT HER HIM HIS HOT HOW JOB KEY LET LOT MAN MAP MAY NEW NOT NOW OLD ONE OUR OUT OWN PUT RED RIG RUN SAY SEA SEE SET SHE SKY SUN TEA TEN THE TNX TOO TOP TRY TWO USE WAY WHO WHY WX YES YET YOU '+
  'ALSO BACK BEST BOOK CALL CAME COLD COME DOOR DOWN EACH EVEN FAST FIND FISH FIVE FOUR FROM GAVE GIVE GOOD HAND HAVE HEAR HELP HERE HOME HOPE JUST KEEP KIND KNOW LAMP LAST LATE LIKE LINE LONG LOOK MADE MAKE MANY MORE MOST MUCH NAME NEAR NEXT NICE NOTE ONLY OPEN OVER PART PLAY RAIN READ REST ROAD SAID SAME SEND SHIP SLOW SOON STOP SUCH SURE TAKE TALK TELL THAN THAT THEM THEN THEY THIS TIME TOWN TREE VERY WAIT WALK WANT WARM WELL WENT WERE WHAT WHEN WIND WIRE WITH WORD WORK YEAR YOUR ZERO '+
  'ABOUT AFTER AGAIN ALONG BEGIN BLACK BREAD CLOCK COULD EARLY EVERY FIRST FOUND GREAT GREEN HAPPY HEARD HOUSE LARGE LATER LEARN LIGHT MIGHT MONEY MUSIC NEVER NIGHT OFTEN ORDER OTHER PAPER PLACE PLANT QUICK QUIET RADIO RIGHT RIVER ROUND SMALL SOUND SPELL STAND START STILL STORY TABLE THEIR THERE THESE THING THINK THREE TODAY TRAIN UNDER UNTIL WATCH WATER WHERE WHICH WHILE WHITE WORLD WOULD WRITE YOUNG '+
  'ALWAYS ANSWER BEFORE CALLED CHANGE COFFEE FRIEND LETTER LISTEN MOTHER NUMBER PEOPLE SIGNAL SUMMER STATION').split(' ');
const lastWords=[];
function pickWord(){
  const cap=Math.min(7,(st.round||1)+2),pool=WORDS.filter(x=>x.length<=cap&&!lastWords.includes(x));
  // Words with your weaker letters come up more often.
  const w=pool.map(x=>1+3*Math.max(...[...x].map(c=>{const a=acc(c);return a==null?0:1-a})));
  let r=Math.random()*w.reduce((a,b)=>a+b,0),i=0;
  for(;i<pool.length-1;i++){r-=w[i];if(r<=0)break}
  lastWords.push(pool[i]);if(lastWords.length>10)lastWords.shift();
  return pool[i];
}
const pick=avoid=>words()?pickWord():pickChar(avoid);
function nextTarget(){target=pick(target);wi=0;wmiss=false}
const curChar=()=>words()?target[wi]:target;
const hearTarget=()=>words()?play(target,{},st.wpm,st.gap):play(target);
function flash(cls){const p=$('prompt');p.classList.remove('ok','bad');void p.offsetWidth;p.classList.add(cls);clearTimeout(flash.t);flash.t=setTimeout(()=>p.classList.remove(cls),700)}
// Dots and dashes spelled out with spaces between, so two dashes never run together into one long line.
const spoken=p=>[...p].map(s=>s=='.'?'·':'–').join(' ');
const sentAs=(ch,sent)=>`You sent <b>${esc(spoken(sent))}</b>${ch!='?'?', which is <b>'+esc(ch)+'</b>':', which is not a character'}`;
function judge(ch,sent){
  if(words())return judgeWord(ch,sent);
  const ok=ch===target;closeGroup(ch,ok?'ok':'x');record(target,ok);flash(ok?'ok':'bad');
  if(ok){$('lmsg').textContent='Correct.';const moved=levelCheck();setTimeout(()=>{if(st.view==='send'){if(!moved)nextTarget();renderSend()}},moved?600:550)}
  else{$('lmsg').innerHTML=sentAs(ch,sent)+'. Listen and try again.';setTimeout(()=>play(target),300)}
  save();renderChart();renderLesson();
}
// Words are sent one letter at a time; a slip is pointed out and you carry on from the same letter.
function judgeWord(ch,sent){
  const want=target[wi],ok=ch===want;
  closeGroup(ch,ok?'ok':'x');stat(want,ok);
  if(!ok){wmiss=true;flash('bad');$('lmsg').innerHTML=`${sentAs(ch,sent)}. The next letter is <b>${esc(want)}</b>.`;setTimeout(()=>play(want),300)}
  else if(++wi<target.length)$('lmsg').textContent='Good. Keep going.';
  else{
    tried(!wmiss);flash(wmiss?'bad':'ok');wordGap();
    $('lmsg').textContent=wmiss?`${target} sent, with a slip. Next word.`:'Correct.';
    const moved=levelCheck();
    setTimeout(()=>{if(st.view==='send'){if(!moved)nextTarget();renderSend()}},moved?900:700);
  }
  save();renderSend();
}
// 90% over 15 or more tries moves you on: a new character, then words, then a faster round.
function levelCheck(){
  const r=st.recent,ok=r.filter(Boolean).length;
  if(!st.auto||r.length<15||ok/r.length<.9)return false;
  if(words())speedUp();
  else if(st.level<KOCH.length){st.level++;st.recent=[];target=KOCH[st.level-1];toast('New character unlocked: '+target)}
  else startWords(true);
  return true;
}
function startWords(cheer){
  st.stage='words';st.round=1;st.recent=[];lastWords.length=0;nextTarget();
  if(cheer){
    toast('Every character learned! Dottie says FB. Now for whole words.',4500);
    $('lmsg').textContent=$('smsg').textContent='All 41 characters learned. From here on it’s whole words.';
  }
  renderSet();
}
function speedUp(){
  st.recent=[];st.round++;
  const longer=st.round<=5?' and longer words':'';
  let t;
  if(st.gap>1){st.gap=Math.max(1,st.gap-.25);t=`Round ${st.round}: shorter pauses (${st.gap}×)${longer}`}
  else if(st.wpm<30){st.wpm=Math.min(30,st.wpm+2);t=`Round ${st.round}: faster, ${st.wpm} wpm${longer}`}
  else t=`Round ${st.round}: top speed${longer}. Dottie is impressed.`;
  renderSet();toast(t,3500);
}
function renderSend(){
  const w=words();
  document.querySelector('#v-send .lbl').textContent=w?'Send this word':'Send this character';
  $('target').classList.toggle('word',w);$('tpat').classList.toggle('w',w);
  if(w){
    $('target').innerHTML=[...target].map((c,i)=>`<span class="${i<wi?'done':i===wi?'now':''}">${esc(c)}</span>`).join('');
    $('target').setAttribute('aria-label',`${target}, letter ${wi+1} of ${target.length}`);
    $('tpat').innerHTML=[...target].map((c,i)=>`<span class="wp${i<wi?' done':''}">${pat(M[c])}</span>`).join('');
  }else{$('target').textContent=target;$('target').removeAttribute('aria-label');$('tpat').innerHTML=pat(M[target])}
  $('tpat').classList.toggle('hide',!st.hint);
  $('hintb').textContent=st.hint?'Hide pattern':'Show pattern';$('hintb').setAttribute('aria-pressed',String(st.hint));
  renderLesson();renderChart();
}
function renderLesson(){
  const r=st.recent,ok=r.filter(Boolean).length,pct=r.length?Math.round(ok/r.length*100):0;
  const fill=st.auto?Math.min(100,Math.round(pct/.9*Math.min(1,r.length/15))):pct;
  const meter=`<div class="meter"><span style="width:${fill}%"></span></div>`;
  if(words()){
    $('lesson').innerHTML=`Words, round ${st.round}: <b>${st.wpm} wpm, pauses ${st.gap}×</b><br>Last ${r.length} words: ${pct}% right${st.auto?'. The next round starts at 90% over 15 or more words.':''}${meter}<span class="why">Each round shortens the pauses or adds speed, and brings longer words. For real messages, <a href="#practice">chat with Dottie</a> or decode <a href="#telegram">today’s telegram</a>.</span>`;
    return;
  }
  const next=!st.auto?'':st.level<KOCH.length?'. The next character unlocks at 90% over 15 or more tries.':'. Reach 90% over 15 or more tries and words unlock.';
  $('lesson').innerHTML=`Lesson ${st.level} of ${KOCH.length}: <b>${esc(lessonSet().join(' '))}</b><br>Last ${r.length} tries: ${pct}% right${next}${meter}${st.level<KOCH.length?`<span class="why">${st.level===2?'Why K and M first? They sound nothing alike':'Why not A to Z? Each new letter is picked to sound different from the ones you know'}, so your ear learns each one as a sound instead of counting dots and dashes. More letters join as you improve.</span>`:''}`;
}

/* ---------- listen drill ---------- */
const ABC='ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
function resetListen(){
  heard=null;answered=false;lbuf='';
  const w=words();
  document.querySelector('#v-listen .lbl').textContent=w?'Which word did you hear?':'Which character did you hear?';
  $('ltarget').textContent='?';$('ltarget').classList.toggle('word',w);
  $('smsg').textContent=w?'Press Play to hear the first word.':'Press Play to hear the first character.';
  $('replay').firstChild.textContent='Play';
  renderListenGrid();renderChart();
}
const playHeard=()=>words()?play(heard,{},st.wpm,st.gap):play(heard);
function renderSlots(){$('ltarget').innerHTML=[...heard].map((c,i)=>lbuf[i]?esc(lbuf[i]):'<span class="slot">&nbsp;</span>').join('')}
function nextListen(){
  const w=words();
  if(w&&!$('ltarget').classList.contains('word')||!w&&$('ltarget').classList.contains('word'))resetListen();
  heard=pick(heard);answered=false;lbuf='';
  if(w)renderSlots();else $('ltarget').textContent='?';
  $('smsg').textContent=w?`Type the ${heard.length}-letter word on your keyboard, or tap the letters below.`:'Press the character on your keyboard, or tap it below.';
  $('replay').firstChild.textContent='Play again';
  setTimeout(playHeard,150);
}
function renderListenGrid(){
  $('lgrid').innerHTML=words()?ABC.map(c=>`<button data-c="${c}" aria-label="Type ${c}">${c}</button>`).join('')+'<button data-c="del" class="wide" aria-label="Delete">⌫</button>'
    :lessonSet().map(c=>`<button data-c="${esc(c)}" aria-label="Answer ${esc(c)}">${esc(c)}</button>`).join('');
}
function answer(c){
  if(!heard||answered)return;
  if(words())return typeWord(c);
  answered=true;
  const ok=c===heard;record(heard,ok);flash(ok?'ok':'bad');$('ltarget').textContent=heard;
  printChar(heard,ok?'ok':'x');
  $('smsg').innerHTML=ok?'Correct.':`It was <b>${esc(heard)}</b> (${esc(spoken(M[heard]))}). You chose <b>${esc(c)}</b>.`;
  const moved=ok&&levelCheck();
  save();renderChart();renderListenGrid();
  setTimeout(()=>{if(st.view==='listen')nextListen()},moved?2600:ok?900:2000);
}
function typeWord(c){
  if(c==='del'){lbuf=lbuf.slice(0,-1);return renderSlots()}
  if(!ABC.includes(c))return;
  lbuf+=c;renderSlots();
  if(lbuf.length<heard.length)return;
  answered=true;
  const ok=lbuf===heard;
  [...heard].forEach((h,i)=>{stat(h,lbuf[i]===h);printChar(h,lbuf[i]===h?'ok':'x')});wordGap();
  tried(ok);flash(ok?'ok':'bad');
  $('ltarget').innerHTML=[...heard].map((h,i)=>lbuf[i]===h?esc(h):`<span class="miss">${esc(h)}</span>`).join('');
  $('smsg').innerHTML=ok?'Correct.':`It was <b>${esc(heard)}</b>. You typed <b>${esc(lbuf)}</b>.`;
  const moved=levelCheck();
  save();renderChart();
  setTimeout(()=>{if(st.view==='listen')nextListen()},moved?2600:ok?1100:2600);
}
function listenAction(){if(!heard||answered)nextListen();else playHeard()}

/* ---------- free key ---------- */
function renderFree(){$('out').innerHTML=esc(freeText)+'<span class="cur"></span>';$('out').scrollTop=1e6}

/* ---------- chart ---------- */
function renderChart(){
  const s=new Set(lessonSet());
  $('chart').innerHTML=ORDER.map(c=>{
    const a=acc(c),n=st.stats[c]?.n||0;
    return `<button class="cell${s.has(c)?'':' lock'}${st.view==='send'&&c===curChar()?' cur':''}" data-c="${esc(c)}" aria-label="${esc(c)}: ${n?Math.round(a*100)+'% right over '+n+' tries':'no tries yet'}. Play."><span class="ch">${esc(c)}</span><span class="mk">${pat(M[c])}</span><span class="acc"><span style="width:${a==null?0:Math.round(a*100)}%"></span></span></button>`;
  }).join('');
}

/* ---------- settings ---------- */
function renderSet(){
  for(const k of['wpm','gap','freq','vol'])$(k).value=st[k];
  $('o-wpm').textContent=st.wpm+' wpm';$('dit').textContent='One dit lasts '+Math.round(unit())+' ms.';
  $('o-gap').textContent=st.gap+'×';$('o-freq').textContent=st.freq+' Hz';$('o-vol').textContent=Math.round(st.vol*100)+'%';
  $('auto').checked=st.auto;
  $('lvup').textContent=st.level<KOCH.length?'More letters':'Go to words';$('lvup').disabled=words();
  $('lvdown').textContent=words()?'Back to letters':'Fewer letters';
  $('pwpm').textContent=st.wpm+' wpm';$('pshow').checked=st.pshow!==false;
}
for(const k of['wpm','gap','freq','vol'])$(k).addEventListener('input',e=>{st[k]=+e.target.value;if(k==='freq'&&osc)osc.frequency.value=st.freq;renderSet();save()});
$('freq').addEventListener('change',()=>play('E'));
$('auto').addEventListener('change',e=>{st.auto=e.target.checked;save();renderLesson()});
function levelChanged(){
  st.recent=[];wi=0;wmiss=false;
  if(words()||!lessonSet().includes(target))nextTarget();
  if(st.view==='listen')resetListen();
  if(st.view==='send')renderSend();else renderChart();
  renderSet();save();
}
$('lvup').addEventListener('click',()=>{if(words())return;if(st.level<KOCH.length){st.level++;target=KOCH[st.level-1];levelChanged()}else{startWords(false);levelChanged()}});
$('lvdown').addEventListener('click',()=>{if(words()){st.stage='letters';levelChanged()}else if(st.level>2){st.level--;levelChanged()}});
$('reset').addEventListener('click',()=>{
  const q=$('resetq');
  if(q.hidden){q.hidden=false;clearTimeout(q.t);q.t=setTimeout(()=>q.hidden=true,4000);return}
  q.hidden=true;st.stats={};st.recent=[];st.level=2;st.stage='letters';st.round=1;target='K';levelChanged();toast('Progress cleared');
});

/* ---------- practice with Dottie ---------- */
const P=(()=>{
  const el=$('dottie'),log=$('log'),who=document.querySelector('.bwho');
  let mem=null,started=false,ended=false,busy=false,reply='',lastText='',moodT=0,nodT=0;
  if(!st.dottie)st.dottie={};
  if(st.pshow===undefined)st.pshow=true;

  const setState=s=>{for(const c of['send','listen','think'])el.classList.toggle(c,c===s)};
  function mood(m){el.classList.remove('happy','puzzled','concern');if(m&&m!=='neutral')el.classList.add(m);clearTimeout(moodT);moodT=setTimeout(()=>el.classList.remove('happy','puzzled','concern'),1800)}
  (function blink(){el.classList.add('blink');setTimeout(()=>el.classList.remove('blink'),130);setTimeout(blink,2200+Math.random()*4000)})();
  (function clock(){const d=new Date(),h=d.getHours()%12,m=d.getMinutes();$('dt-hr').setAttribute('transform',`rotate(${h*30+m/2})`);$('dt-min').setAttribute('transform',`rotate(${m*6})`);setTimeout(clock,30000)})();

  const glossFor=t=>{const seen=new Set();return t.split(' ').filter(w=>Dottie.GLOSS[w]&&!seen.has(w)&&seen.add(w)).map(w=>`<b>${esc(w)}</b> ${esc(Dottie.GLOSS[w])}`).join(' · ')};
  function addMsg(kind,text){
    const d=document.createElement('div');d.className='msgc '+kind;
    d.innerHTML=kind==='me'?`<span class="who">You</span>${esc(text)}`:'<span class="who">Dottie</span><span class="tx"><span class="hid">· · ·</span></span><span class="gl" hidden></span>';
    log.appendChild(d);log.scrollTop=log.scrollHeight;return d;
  }
  function fillAm(d,text,show){
    const tx=d.querySelector('.tx'),gl=d.querySelector('.gl');
    if(show){tx.textContent=text;gl.innerHTML=glossFor(text);gl.hidden=!gl.innerHTML}
    else{tx.innerHTML='<span class="hid">'+'·'.repeat(Math.min(text.length,18))+'</span><br><button class="rev">Show what she sent</button>';gl.hidden=true;tx.querySelector('.rev').addEventListener('click',()=>fillAm(d,text,true))}
    log.scrollTop=log.scrollHeight;
  }
  function bubble(text,n){
    const b=$('btext');if(n<0)n=text.length;
    if(st.pshow)b.textContent=text.slice(0,n);
    else b.innerHTML=`<span class="ghost">${n>=text.length?'Message over. Reveal it in the chat if you missed some.':'Listen closely…'}</span>`;
  }
  function renderReply(){$('rtext').innerHTML=esc(reply).replace(/\*/g,'<span class="bad">?</span>')+'<span class="cur"></span>'}
  function renderHints(){
    const h=$('hints');
    if(!started){h.innerHTML='';return}
    if(ended){h.innerHTML='Conversation over. Send anything to start a new one.';return}
    if(busy){h.innerHTML='';return}
    h.innerHTML='Try: '+Dottie.hints(mem).map(x=>{const [fixed,ph]=x.split(' + ');const say=/^[A-Z0-9 ?]+$/.test(fixed)?` data-say="${esc(fixed)}"`:'';return `<button${say} title="Tap to hear it">${esc(fixed)}${ph?` <i>+ ${esc(ph)}</i>`:''}</button>`}).join('');
  }

  function say(text){
    lastText=text;busy=true;setState('send');renderHints();
    who.textContent='Dottie is sending';
    const d=addMsg('am');
    const {seg}=toUnits(text,st.gap),ends=seg.filter(s=>s.type==='letter').map(s=>s.start+s.len),pos=[...text].map((c,i)=>c===' '?-1:i).filter(i=>i>=0);
    let shown=0,done=false;
    bubble(text,0);
    const finish=()=>{if(done)return;done=true;busy=false;el.classList.remove('tap');setState('listen');who.textContent=ended?'Dottie signed off':'Dottie is listening';bubble(text,-1);fillAm(d,text,st.pshow);renderHints()};
    const ok=play(text,{
      mark:(m,on)=>el.classList.toggle('tap',on),
      unit:i=>{while(shown<ends.length&&ends[shown]<=i+1)shown++;bubble(text,shown?pos[shown-1]+1:0)},
      done:finish,stop:finish
    },st.wpm,st.gap);
    if(!ok)finish();
  }
  // What Dottie remembers about you between visits (Dottie.KEEP lists it).
  const keep=()=>{st.dottie=Object.fromEntries(Dottie.KEEP.filter(k=>mem[k]!=null).map(k=>[k,mem[k]]));save()};
  function fresh(){mem=Object.assign({},st.dottie);ended=false;started=true;$('pstart').hidden=true;log.innerHTML='';const t=Dottie.start(mem);keep();return t}
  function begin(){stopPlay();reply='';renderReply();tapeEl.innerHTML='';grp=null;const text=fresh();setTimeout(()=>say(text),200)}

  function send(){
    if(cur){clearTimeout(gapT);endLetter()}
    clearTimeout(wordT);
    const text=reply.replace(/\s+/g,' ').trim();
    if(!text){toast('Key a reply first, then press Enter');return}
    if(!started||ended)fresh();
    stopPlay();
    addMsg('me',text.replace(/\*/g,'?'));reply='';renderReply();wordGap();grp=null;
    const r=Dottie.reply(text,mem);
    keep();
    if(!r)return;
    busy=true;renderHints();setState('think');who.textContent='Dottie is thinking';
    setTimeout(()=>{
      mood(r.mood);
      if(r.wpm){st.wpm=Math.min(30,Math.max(5,st.wpm+r.wpm));renderSet();save()}
      if(r.end)ended=true;
      setTimeout(()=>say(r.repeat?lastText:r.text),550);
    },650);
  }
  function addChar(c){
    if(c===' '&&(!reply||reply.endsWith(' ')))return;
    reply+=c;renderReply();
    if(c!==' '){el.classList.add('nod');clearTimeout(nodT);nodT=setTimeout(()=>el.classList.remove('nod'),170)}
  }
  function del(){reply=reply.replace(/\s+$/,'').slice(0,-1);renderReply()}
  function keying(){if(!busy)setState('listen')}
  function enter(){
    renderSet();renderReply();renderHints();
    if(!started){$('pstart').hidden=false;who.textContent='Dottie is at her desk';$('btext').textContent=st.dottie.name?`She remembers you, ${st.dottie.name}. Say hello to start.`:'She has a fresh coffee and time to chat. Say hello to start.';setState('listen')}
    else{$('pstart').hidden=true;who.textContent=ended?'Dottie signed off':'Dottie is listening';bubble(lastText,-1);setState('listen')}
  }

  // Easter egg: click Dottie when she isn't busy.
  const TALES=[
    'Dottie taps the DEPOT sign. Same sign since 1956, on the same nail.',
    'She blows on her coffee. It has been too hot to drink for forty years.',
    'Dottie straightens her eyeshade. “Keeps the lamp out of my eyes, hon. And green is my colour.”',
    'A postcard from Barnaby is tucked behind the clock. It says “Wish you were here.” Dottie never did find out where “here” was.',
    'She checks the wall clock, then checks it again. The 6:15 is late.',
    'Dottie leans in. “Barnaby thinks I don’t know about the nodding. I know about the nodding.”'
  ];
  el.addEventListener('click',()=>{
    if(busy||playing)return;
    const n=(st.dottieTale||0)%TALES.length;st.dottieTale=n+1;save();
    who.textContent='Dottie';$('btext').textContent=TALES[n];mood('happy');
  });

  $('gloss').innerHTML=Object.entries(Dottie.GLOSS).map(([k,v])=>`<div><b>${esc(k)}</b><span>${esc(v)}</span></div>`).join('');
  $('pstart').addEventListener('click',begin);
  $('psend').addEventListener('click',send);
  $('pdel').addEventListener('click',del);
  $('pagn').addEventListener('click',()=>{if(lastText&&!busy)say(lastText)});
  $('pnew').addEventListener('click',()=>{begin();window.scrollTo({top:0,behavior:'smooth'})});
  $('pforget').addEventListener('click',()=>{st.dottie={};if(mem)for(const k of Dottie.KEEP)delete mem[k];save();toast('Dottie has forgotten you')});
  $('pslow').addEventListener('click',()=>{st.wpm=Math.max(5,st.wpm-2);renderSet();save()});
  $('pfast').addEventListener('click',()=>{st.wpm=Math.min(30,st.wpm+2);renderSet();save()});
  $('pshow').addEventListener('change',e=>{st.pshow=e.target.checked;save()});
  $('hints').addEventListener('click',e=>{const b=e.target.closest('button[data-say]');if(b&&!busy)play(b.dataset.say)});
  // The telegram page borrows Dottie: same character, same face.
  const face={state:setState,mood,tap:on=>el.classList.toggle('tap',on)};
  return {send,addChar,del,keying,enter,face};
})();

/* ---------- today's telegram ---------- */
// One short message a day from Dottie, the same for everyone (js/telegram.js picks it and scores it).
const T=(()=>{
  // Share the address this copy is served from, so it follows the site to a new domain; a file copy shares the online app.
  const TG=window.Telegram,SHARE_URL=(/^https?:$/.test(location.protocol)?new URL('./',location.href).href:'https://abhinayv10.github.io/tapdah/')+'#telegram';
  const who=document.querySelector('.bwho');
  if(!st.tg||typeof st.tg!=='object')st.tg={};
  if(!st.tg.hist)st.tg.hist={};
  let g=null,msg=null,bad=new Set(),badT=0,heardIt=false;

  const persist=()=>{if(!g.practice){st.tg.cur=g;save()}};
  function load(){
    const n=TG.number();msg=TG.byNumber(n);heardIt=false;
    const c=st.tg.cur;
    g=c&&c.n===n&&c.text===msg.text&&Array.isArray(c.got)?c:TG.fresh(msg);
    persist();
  }
  const say=(w,t,ghost)=>{who.textContent=w;$('btext').innerHTML=ghost?`<span class="ghost">${esc(t)}</span>`:esc(t)};
  function note(){
    say(g.practice?'Dottie, about that one':'Dottie, about today’s telegram',msg.note);
    if(msg.link)$('btext').insertAdjacentHTML('beforeend',` <a class="blink-link" href="${esc(msg.link)}" target="_blank" rel="noopener">Visit Barnaby →</a>`);
  }
  const cursor=()=>g.got.findIndex((c,i)=>!g.lock[i]&&!c);
  const until=()=>{const d=new Date(),m=new Date(d);m.setHours(24,0,0,0);const s=Math.max(60,Math.round((m-d)/1000)),h=Math.floor(s/3600),mm=Math.floor(s%3600/60);return h?`${h}h ${mm}m`:`${mm}m`};
  const dateLabel=()=>new Date().toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'});

  function render(){
    const cur=g.done?-1:cursor();
    $('tgno').textContent=g.practice?'Practice telegram':`No. ${g.n} · ${dateLabel()}`;
    $('tgcells').innerHTML=[...g.text].map((c,i)=>{
      if(c===' ')return '<span class="tgsp"></span>';
      const cls=g.lock[i]?(g.rev[i]?' rev':' ok'):bad.has(i)?' bad':i===cur?' cur':'';
      return `<span class="tgc${cls}"><b>${esc(g.lock[i]?c:g.got[i])}</b><span class="mk">${g.pat[i]&&!g.done?pat(M[c]):''}</span></span>`;
    }).join('');
    $('tgcells').setAttribute('aria-label',g.done?`Decoded: ${g.text}`:`${g.lock.filter((l,i)=>l&&g.text[i]!==' ').length} of ${g.text.replace(/ /g,'').length} letters decoded`);
    $('tgpts').textContent=g.done?g.score:TG.points(g);
    $('tgform').classList.toggle('done',g.done);
    $('tgstamp').hidden=!g.done;
    $('tgplay').hidden=g.done;$('tgdone').hidden=!g.done;
    $('tgslow').disabled=g.slow;$('tgslow').classList.toggle('used',g.slow);
    $('tgslow').firstChild.textContent=g.slow?'Sending slower ':'Send it slower ';
    $('tgpat').disabled=!g.text.split('').some((c,i)=>!g.lock[i]&&!g.pat[i]);
    $('tgrev').disabled=cur<0&&!g.lock.some(l=>!l);
    $('tgstrip').innerHTML=[...g.text].map((c,i)=>c===' '?'<div class="grp sp"></div>':
      `<div class="grp${g.lock[i]?' ok':''}"><div class="marks">${g.lock[i]||g.pat[i]?pat(M[c]):''}</div><b>${g.lock[i]?esc(c):'·'}</b></div>`).join('');
    if(g.done){
      const s=st.tg.hist[TG.number()];
      $('tgnext').textContent=g.practice?(s?`Practice telegram decoded: ${g.score} points. Today’s scored ${s.score}.`:`Practice telegram decoded: ${g.score} points. Today’s telegram is still waiting.`)
        :`Telegram #${g.n} decoded with ${TG.hints(g)===1?'1 hint':TG.hints(g)+' hints'}: ${g.score} points. A new one arrives in ${until()}.`;
    }
  }
  function renderStats(){
    const h=st.tg.hist,ns=Object.keys(h).map(Number).sort((a,b)=>b-a),today=TG.number();
    let streak=0;for(let n=h[today]?today:today-1;h[n];n--)streak++;
    const sc=ns.map(n=>h[n].score);
    const tile=(v,l)=>`<div><b>${v}</b><span>${l}</span></div>`;
    $('tgstats').innerHTML=`<div class="tiles">${tile(ns.length,'decoded')}${tile(streak,'day streak')}${tile(sc.length?Math.max(...sc):'–','best')}${tile(sc.length?Math.round(sc.reduce((a,b)=>a+b,0)/sc.length):'–','average')}</div>`+
      (ns.length?`<ul class="tglog">${ns.slice(0,7).map(n=>`<li><span>#${n}</span><span class="g">${esc(h[n].grid)}</span><b>${h[n].score}</b></li>`).join('')}</ul>`:'<p class="note">Decoded telegrams will be listed here.</p>');
  }

  function listen(){
    const finish=()=>{P.face.tap(false);P.face.state('listen');heardIt=true;if(g.done)note();else say('Dottie is listening','That’s the lot. Type what you heard, then press Check. I’ll send it again as often as you like.')};
    const ok=play(g.text,{mark:(m,on)=>P.face.tap(on),done:finish,stop:finish},g.slow?Math.max(5,st.wpm-5):st.wpm,g.slow?st.gap+1:st.gap);
    if(!ok){finish();toast('Sound is blocked in this browser');return}
    P.face.state('send');say('Dottie is sending','Listen closely…',true);
    $('tglisten').firstChild.textContent='Play it again';
  }
  function type(c){if(g.done)return;const i=cursor();if(i<0)return;g.got[i]=c;persist();render()}
  function back(){if(g.done)return;for(let i=g.text.length-1;i>=0;i--)if(!g.lock[i]&&g.got[i]){g.got[i]='';bad.delete(i);break}persist();render()}
  function check(){
    if(g.done)return;
    if(!g.got.some((c,i)=>c&&!g.lock[i])){toast('Type what you heard first');return}
    const wrong=TG.check(g);
    if(g.done)return solved();
    clearTimeout(badT);bad=new Set(wrong);
    if(wrong.length){
      P.face.mood('puzzled');
      $('tgmsg').textContent=`${wrong.length===1?'One letter':wrong.length+' letters'} not quite right: −${wrong.length*TG.COST.wrong}`;
      badT=setTimeout(()=>{bad.forEach(i=>{if(!g.lock[i])g.got[i]=''});bad.clear();persist();render()},900);
    }else{P.face.mood('happy');$('tgmsg').textContent='All right so far. Keep going.'}
    persist();render();
  }
  function solved(){
    clearTimeout(badT);bad.clear();
    if(!g.practice)st.tg.hist[g.n]={score:g.score,grid:TG.grid(g)};
    $('tgmsg').textContent='Decoded.';
    P.face.mood('happy');note();persist();save();render();renderStats();
    setTimeout(()=>{if(st.view==='telegram'&&g.done)play(g.text,{mark:(m,on)=>P.face.tap(on),done:()=>P.face.tap(false),stop:()=>P.face.tap(false)},st.wpm,st.gap)},500);
  }
  function hint(kind){
    if(g.done)return;
    $('tgcells').focus({preventScroll:true}); // so the next Enter checks instead of buying the same hint again
    if(kind==='slow'){if(g.slow)return;g.slow=true;persist();render();listen();return}
    const i=g.text.split('').findIndex((c,j)=>!g.lock[j]&&(kind==='rev'||!g.pat[j]));
    if(i<0)return;
    if(kind==='pat')g.pat[i]=true;
    else{g.rev[i]=true;g.lock[i]=true;g.got[i]=g.text[i];if(g.lock.every(Boolean)){g.done=true;g.score=TG.points(g);return solved()}}
    persist();render();
  }
  function practice(){
    stopPlay();msg=TG.random(TG.byNumber(TG.number()).text);g=TG.fresh(msg,true);bad.clear();
    $('tgmsg').textContent='Practice: this one doesn’t count.';render();setTimeout(listen,250);
  }
  function enter(){
    if(!g||(!g.practice&&g.n!==TG.number()))load();
    $('tgslot').appendChild($('scene'));$('pstart').hidden=true;
    P.face.state('listen');
    if(g.done)note();
    else if(heardIt)say('Dottie is listening','Type what you heard, then press Check. Press Play to hear it again.');
    else say('Dottie has today’s telegram',g.got.some(Boolean)?'Back for another listen? Press Play and I’ll send it again.':'One came in on the wire this morning. Press Play and I’ll send it to you.');
    if(!heardIt)$('tglisten').firstChild.textContent='Play the telegram';
    if(!g.done)$('tgmsg').textContent=g.practice?'Practice: this one doesn’t count.':`${g.text.replace(/ /g,'').length} letters`;
    render();renderStats();
  }

  $('tgkeys').innerHTML='ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'.split('').map(c=>`<button data-c="${c}" aria-label="Type ${c}">${c}</button>`).join('')+'<button data-c="del" class="wide" aria-label="Delete">⌫</button>';
  $('tgkeys').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;b.dataset.c==='del'?back():type(b.dataset.c)});
  $('tglisten').addEventListener('click',listen);
  $('tgagain').addEventListener('click',listen);
  $('tgcheck').addEventListener('click',check);
  $('tgslow').addEventListener('click',()=>hint('slow'));
  $('tgpat').addEventListener('click',()=>hint('pat'));
  $('tgrev').addEventListener('click',()=>hint('rev'));
  $('tgpractice').addEventListener('click',practice);
  $('tgshare').addEventListener('click',async()=>{
    const today=st.tg.hist[TG.number()]&&st.tg.cur;
    const src=g.practice?today:g;
    if(!src||!src.done){toast('Decode today’s telegram to share it');return}
    try{await navigator.clipboard.writeText(TG.share(src,SHARE_URL));toast('Result copied')}catch(e){toast('Copy was blocked')}
  });
  return {enter,listen,type,back,check};
})();

/* ---------- Dottie on the introduction ---------- */
// The same Dottie as Practice and the telegram: she greets you and keys HELLO when you ask to hear it.
const I=(()=>{
  const who=document.querySelector('.bwho'),pop=$('ipop');
  let busy=false;
  const say=(w,t)=>{who.textContent=w;$('btext').textContent=t;pop.classList.remove('quiet')};
  const here=()=>st.view==='intro';
  // × folds the bubble away and leaves her portrait; she speaks up again when you play HELLO or tap her.
  $('ipopx').addEventListener('click',()=>pop.classList.add('quiet'));
  pop.addEventListener('click',e=>{if(e.target.closest('.dottie'))pop.classList.remove('quiet')});
  // Once you scroll down to read, the bubble folds away so it doesn't cover the page.
  window.addEventListener('scroll',()=>{if(here()&&!busy&&scrollY>$('page-intro').querySelector('.hero').offsetHeight)pop.classList.add('quiet')},{passive:true});
  function enter(){
    $('islot').appendChild($('scene'));$('pstart').hidden=true;P.face.state('listen');
    if(!busy)say('Dottie',st.dottie.name?`Welcome back, ${st.dottie.name}! Press Hear “HELLO” and I’ll send it on my key.`:'Hello, hon. I’m Dottie. Press Hear “HELLO” and I’ll send it on my key.');
  }
  function hello(){
    const root=$('heroTape'),text='HELLO',light=lightMarks(root);
    root.querySelectorAll('.lit').forEach(e=>e.classList.remove('lit'));
    const owner=[];[...text].forEach((c,i)=>{for(const _ of M[c])owner.push(i)}); // which letter each mark belongs to
    const finish=()=>{
      busy=false;P.face.tap(false);if(!here())return;
      P.face.state('listen');P.face.mood('happy');
      say('Dottie','That’s HELLO: five letters, all dits and dahs. Ready for your first lesson? We start with K and M.');
    };
    busy=true;
    if(here()){P.face.state('send');say('Dottie is sending','')}
    const ok=play(text,{mark:(m,on)=>{light(m,on);P.face.tap(on);if(on&&here())$('btext').textContent=text.slice(0,owner[m]+1)},done:finish,stop:finish},12);
    if(!ok)finish();
  }
  return {enter,hello};
})();

/* ---------- views ---------- */
function show(v){
  if(!VIEWS.includes(v))v='intro';
  if(down)release();
  stopPlay();clearTimeout(gapT);clearTimeout(wordT);cur='';grp=null;
  st.view=v;save();
  for(const a of document.querySelectorAll('.tabs a')){if(a.dataset.v===v)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')}
  const curTab=document.querySelector('.tabs a[aria-current]');if(curTab&&curTab.scrollIntoView)curTab.scrollIntoView({block:'nearest',inline:'nearest'}); // phones scroll the tab row
  $('page-intro').hidden=v!=='intro';$('ipop').hidden=v!=='intro';$('page-trainer').hidden=!['send','listen','free'].includes(v);$('page-practice').hidden=v!=='practice';$('page-telegram').hidden=v!=='telegram';
  tapeEl=v==='practice'?$('pstrip'):strip;
  document.body.classList.toggle('keyable',v!=='intro');
  const replay=v==='listen'||v==='telegram';
  $('sbsub').textContent=replay?'tap to play again':'tap = dit · hold = dah';
  $('spacebar').setAttribute('aria-label',v==='telegram'?'Spacebar: play the telegram again':v==='listen'?'Spacebar: play the character again':'Spacebar: tap for a dit, hold for a dah');
  for(const m of['send','listen','free'])$('v-'+m).hidden=m!==v;
  if(v==='send')renderSend();
  else if(v==='listen')resetListen();
  else if(v==='free'){renderFree();renderChart()}
  else if(v==='practice'){$('pslot').appendChild($('scene'));P.enter()}
  else if(v==='telegram')T.enter();
  else if(v==='intro')I.enter();
  document.title=v==='intro'?'Tapdah · Learn Morse code with a telegraph key':{send:'Send lesson',listen:'Listen drill',free:'Free key',practice:'Practice with Dottie',telegram:'Today’s telegram'}[v]+' · Tapdah';
}
window.addEventListener('hashchange',()=>{show(location.hash.slice(1));window.scrollTo(0,0)});

$('hear').addEventListener('click',hearTarget);
$('skip').addEventListener('click',()=>{nextTarget();$('lmsg').textContent='Tap the spacebar for a dit, hold it for a dah.';renderSend()});
$('hintb').addEventListener('click',()=>{st.hint=!st.hint;renderSend();save()});
$('replay').addEventListener('click',listenAction);
$('lnext').addEventListener('click',nextListen);
$('lgrid').addEventListener('click',e=>{const b=e.target.closest('button');if(b)answer(b.dataset.c)});
$('copy').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(freeText.trim());toast('Copied')}catch(e){toast('Copy was blocked')}});
$('bksp').addEventListener('click',()=>{freeText=freeText.replace(/.$/,'');renderFree()});
$('clear').addEventListener('click',()=>{freeText='';strip.innerHTML='';grp=null;renderFree()});
$('chart').addEventListener('click',e=>{const b=e.target.closest('.cell');if(b)play(b.dataset.c)});

/* ---------- input ---------- */
const onControl=e=>!!(e.target&&e.target.closest&&e.target.closest('button,a'));
const typing=e=>/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)&&!['range','checkbox'].includes(e.target.type);
document.addEventListener('keydown',e=>{
  if(typing(e)||st.view==='intro'||e.ctrlKey||e.metaKey||e.altKey)return;
  if(e.code==='Space'){e.preventDefault();if(e.repeat)return;if(st.view==='listen')listenAction();else if(st.view==='telegram')T.listen();else press();return}
  if(st.view==='telegram'){
    // Enter means Check, even right after clicking Play or a letter; hint buttons and links keep their own Enter.
    if(e.key==='Enter'&&!e.target.closest('a,.tghints button,#tgdone button')){e.preventDefault();T.check();return}
    if(e.key==='Backspace'){e.preventDefault();T.back();return}
    if(e.key.length===1&&/^[a-z0-9]$/i.test(e.key)){e.preventDefault();T.type(e.key.toUpperCase())}
    return;
  }
  if(st.view==='practice'){
    if(e.key==='Enter'&&!onControl(e)){e.preventDefault();P.send();return}
    if(e.key==='Backspace'){e.preventDefault();P.del();return}
    return;
  }
  if(e.key==='Enter'&&!onControl(e)){e.preventDefault();if(st.view==='send')hearTarget();else if(st.view==='listen')listenAction();return}
  if(st.view==='listen'&&e.key==='Backspace'&&words()){e.preventDefault();answer('del');return}
  if(st.view==='listen'&&e.key.length===1){const c=e.key.toUpperCase();if(M[c]){e.preventDefault();answer(c)}}
});
document.addEventListener('keyup',e=>{if(e.code==='Space'&&st.view!=='intro'&&!typing(e)){e.preventDefault();release()}});
// The brass key and the on-screen spacebar. Fingers are read from touch events, which iPhones deliver at once;
// pointer events there can arrive late or be cancelled (double-tap zoom, long-press), which split letters apart.
function holdable(el,down,up){
  let touching=false;
  el.addEventListener('touchstart',e=>{e.preventDefault();if(touching)return;touching=true;down()},{passive:false});
  const lift=e=>{if(e.cancelable)e.preventDefault();if(!touching||e.touches.length)return;touching=false;up()};
  el.addEventListener('touchend',lift,{passive:false});
  el.addEventListener('touchcancel',lift,{passive:false});
  el.addEventListener('pointerdown',e=>{if(e.pointerType==='touch')return;e.preventDefault();try{el.setPointerCapture(e.pointerId)}catch(x){}down()});
  el.addEventListener('pointerup',e=>{if(e.pointerType!=='touch')up()});
  el.addEventListener('pointercancel',e=>{if(e.pointerType!=='touch')up()});
  el.addEventListener('contextmenu',e=>e.preventDefault());
  el.addEventListener('click',e=>e.preventDefault());
}
holdable($('key'),press,release);
// On-screen spacebar (shown on touch screens): same as the real spacebar in every mode.
const sb=$('spacebar');
holdable(sb,
  ()=>{if(st.view==='listen'){sb.classList.add('on');listenAction()}else if(st.view==='telegram'){sb.classList.add('on');T.listen()}else press()},
  ()=>{if(st.view==='listen'||st.view==='telegram')sb.classList.remove('on');else release()});
// iPhones start sound only from a finished tap, and mute web audio with the silent switch unless asked to play anyway.
try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch(e){}
function unlockAudio(){if(audio()&&ac.state==='running'){document.removeEventListener('touchend',unlockAudio,true);document.removeEventListener('click',unlockAudio,true)}}
document.addEventListener('touchend',unlockAudio,true);
document.addEventListener('click',unlockAudio,true);
window.addEventListener('blur',release);
document.addEventListener('visibilitychange',()=>{if(document.hidden)release()});

/* ---------- install + offline ---------- */
let deferred=null;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferred=e;$('install').hidden=false});
$('install').addEventListener('click',async()=>{if(!deferred)return;deferred.prompt();try{await deferred.userChoice}catch(e){}deferred=null;$('install').hidden=true});
window.addEventListener('appinstalled',()=>{$('install').hidden=true;toast('Installed')});
if('serviceWorker' in navigator&&location.protocol!=='file:')window.addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));

/* ---------- boot ---------- */
if(words())nextTarget();else target=lessonSet()[lessonSet().length-1];
renderSet();
const h=location.hash.slice(1);
show(VIEWS.includes(h)?h:(firstVisit?'intro':st.view));
}
