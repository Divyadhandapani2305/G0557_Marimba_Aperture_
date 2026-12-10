/* Combined JavaScript: audio engine + effects + game logic */
/* AUDIO ENGINE */
/* audio.js — marimba-style sound engine (WebAudio, no asset files) */
const Snd=(()=>{
 let ac=null,master=null,muted=false,ear=null,aT=0;
 const PENT=[0,2,4,7,9];
 const pf=v=>{const s=Math.round(v*9);return 196*Math.pow(2,PENT[s%5]/12+Math.floor(s/5));}; // pentatonic mallet pitch
 const cf=v=>220*Math.pow(2,v*1.2);                                                          // continuous pitch for "tune by ear"
 function init(){if(ac)return;try{ac=new(window.AudioContext||window.webkitAudioContext)();master=ac.createGain();master.connect(ac.destination);}catch(e){}}
 function note(f,d,type,vol,delay){if(!ac||muted)return;const t=ac.currentTime+(delay||0),o=ac.createOscillator(),g=ac.createGain();
  o.type=type||'sine';o.frequency.value=f;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.01);
  g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(master);o.start(t);o.stop(t+d+.05);}
 function mal(f,vol,delay){note(f,.55,'sine',vol,delay);note(f*4,.14,'sine',vol*.3,delay);note(f*10,.05,'sine',vol*.1,delay);} // wooden bar strike
 function ensureEar(){if(ear||!ac)return;const mk=()=>{const o=ac.createOscillator(),g=ac.createGain();o.type='sine';g.gain.value=0;o.connect(g);g.connect(master);o.start();return{o,g};};ear={t:mk(),y:mk()};}
 return{
  resume(){init();if(ac&&ac.state==='suspended')ac.resume();ensureEar();},
  toggle(){muted=!muted;if(master)master.gain.value=muted?0:1;},
  muted(){return muted;},
  tune(v){mal(pf(v),.1);},
  beat(i,off,dmp){mal(110*Math.pow(2,PENT[[0,0,3,2][i%4]]/12),.06);
   if(dmp&&off)note(900,.05,'square',.02);else if(i%4===0&&Math.random()<.6)mal(pf(Math.random())*2,.03);},
  capture(){[523,659,784,1047].forEach((f,i)=>mal(f,.1,i*.07));},
  win(){this.ear(0);[523,587,659,784,880,1047,1319,1568].forEach((f,i)=>mal(f,.1,i*.09));[523,659,784].forEach(f=>note(f,1.2,'triangle',.05,.8));},
  lose(){this.ear(0);[330,277,220,165].forEach((f,i)=>note(f,.5,'triangle',.08,i*.16));},
  miss(){note(150,.25,'sawtooth',.05);note(110,.3,'sawtooth',.05,.08);},
  thud(){note(70,.35,'sine',.2);note(140,.15,'sawtooth',.06);},
  lock(){mal(1047,.09);mal(1568,.07,.08);},
  hurry(){note(880,.1,'square',.03);note(880,.1,'square',.03,.15);},
  warn(){note(300,.2,'sawtooth',.04);note(240,.25,'sawtooth',.04,.15);},
  alertTick(a,dt){if(a<.2){aT=0;return;}aT-=dt;if(aT<=0){aT=.8-a*.65;note(600+a*600,.06,'square',.03);}},
  // Two hums: the target pitch and your Node A pitch. They "beat" until you match — tune by ear!
  ear(act,A){if(!ear)return;const t=ac.currentTime;
   if(!act){ear.t.g.gain.setTargetAtTime(0,t,.05);ear.y.g.gain.setTargetAtTime(0,t,.05);return;}
   const v=muted?0:.035;ear.t.o.frequency.setTargetAtTime(cf(act.a),t,.02);ear.y.o.frequency.setTargetAtTime(cf(A),t,.02);
   ear.t.g.gain.setTargetAtTime(v,t,.05);ear.y.g.gain.setTargetAtTime(v,t,.05);}
 };})();

/* VISUAL EFFECTS AND COACH */
/* fx.js — particles, confetti, screen shake, floating pops, and the "Coach" encouragement system */
const FX=(()=>{
 let P=[],T=[],sh=0;const R=Math.random,COL=['#ffd98a','#f5c84a','#ff8a70','#7be07b','#8fd0ff','#e6a0ff'];
 return{
  reset(){P=[];T=[];sh=0;},
  burst(x,y,n){for(let i=0;i<n;i++){const a=R()*6.28,s=80+R()*240;P.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-60,l:0,life:.7+R()*.6,c:COL[i%6],r:2+R()*3,g:300});}},
  confetti(){for(let i=0;i<160;i++)P.push({x:R()*960,y:-10-R()*200,vx:(R()-.5)*120,vy:60+R()*160,l:0,life:2.6+R()*1.5,c:COL[i%6],r:3+R()*3,g:60,rect:1,rot:R()*6});},
  pop(t,x,y,c){T.push({t,x:Math.max(90,Math.min(870,x)),y,l:0,c:c||'#ffe9b0'});},
  shake(a){sh=Math.max(sh,a);},
  applyShake(g){if(sh>.3)g.translate((R()-.5)*sh,(R()-.5)*sh);},
  update(dt){sh=Math.max(0,sh-dt*40);
   P.forEach(p=>{p.l+=dt;p.vy+=p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;});P=P.filter(p=>p.l<p.life);
   T.forEach(p=>{p.l+=dt;p.y-=32*dt;});T=T.filter(p=>p.l<1.5);},
  draw(g){P.forEach(p=>{g.globalAlpha=Math.max(0,1-p.l/p.life);g.fillStyle=p.c;
    if(p.rect){g.save();g.translate(p.x,p.y);g.rotate(p.rot+p.l*5);g.fillRect(-p.r,-p.r/2,p.r*2,p.r);g.restore();}
    else{g.beginPath();g.arc(p.x,p.y,p.r,0,7);g.fill();}});
   g.globalAlpha=1;g.textAlign='center';g.font='bold 18px Georgia';
   T.forEach(p=>{g.globalAlpha=Math.max(0,Math.min(1,(1.5-p.l)*2));g.lineWidth=4;g.strokeStyle='rgba(0,0,0,.7)';g.strokeText(p.t,p.x,p.y);g.fillStyle=p.c;g.fillText(p.t,p.x,p.y);});
   g.globalAlpha=1;g.textAlign='left';}
 };})();

const Coach=(()=>{
 let ban=null,f={};const pick=a=>a[Math.floor(Math.random()*a.length)];
 function banner(t,c,sz){ban={t,c:c||'#ffe9b0',sz:sz||26,l:0};}
 return{
  start(l){f={cur:null,lock:false,alm:false,low:false,quiet:0,qcd:0,wcd:0};
   banner(l===0?'Find the silhouettes — tune the iris!':'Stay quiet… the sentries are listening','#ffe9b0',24);},
  tick(dt){if(ban){ban.l+=dt;if(ban.l>2.2)ban=null;}},
  update(dt,S,L){
   if(S.act!==f.cur){f.cur=S.act;f.lock=false;f.alm=false;if(S.act)FX.pop('Frame found! Tune the nodes',S.x,300,'#ffe9b0');}
   if(S.act){
    if(S.sharp>=.8&&!f.lock){f.lock=true;Snd.lock();FX.pop('SHARP! Press SPACE',S.x,300,'#7be07b');}
    else if(S.sharp<.7)f.lock=false;
    if(!f.alm&&S.sharp>.5&&S.sharp<.8){f.alm=true;FX.pop('Almost in tune…',S.x,320,'#ffd98a');}}
   Snd.ear(S.act,S.A);Snd.alertTick(S.alert,dt);
   f.qcd-=dt;f.wcd-=dt;
   if(!f.low&&S.time<L.time*.25){f.low=true;banner('Hurry — the light is fading!','#ffb070');Snd.hurry();}
   const near=S.s.some(s=>Math.abs(s.x-S.x)<200);
   if(near&&S.noise<.15&&Math.abs(S.v)>40)f.quiet+=dt;else if(!near)f.quiet=0;
   if(f.quiet>2&&f.qcd<=0){FX.pop('Smooth and silent 🤫',S.x,300,'#8fd0ff');f.quiet=0;f.qcd=8;}
   if(S.alert>.5&&f.wcd<=0){banner('Shh! Slow down!','#ff7a60');Snd.warn();f.wcd=3;}},
  hit(){FX.pop('Off-beat! Wait for the green beat',480,330,'#ff8a70');},
  miss(inFrame){FX.pop(inFrame?pick(['So close — fine-tune!','Match the green ticks!']):'Drive into a frame first!',480,330,'#ffb0a0');},
  capture(sharp,left,total){
   banner(sharp>=.95?'PERFECT FOCUS! ✨':pick(['Great shot!','Sharp as a bell! 🔔','Beautiful capture!','Nice one!']),'#ffd98a',32);
   if(left===1)FX.pop('Just one more!',480,330,'#7be07b');
   else if(left>0&&left===Math.floor(total/2))FX.pop('Halfway there!',480,330,'#7be07b');},
  win(l){banner(l===LV.length-1?'All five levels complete! You are a maestro! 🏆':'Level '+(l+1)+' clear! 🎉','#ffd98a',36);},
  draw(g){if(!ban)return;const a=Math.min(1,ban.l*6)*Math.min(1,(2.2-ban.l)*2),sc=1+Math.max(0,.25-ban.l)*1.2;
   g.save();g.globalAlpha=Math.max(0,a);g.translate(480,150);g.scale(sc,sc);g.textAlign='center';g.font='bold '+ban.sz+'px Georgia';
   g.lineWidth=6;g.strokeStyle='rgba(0,0,0,.75)';g.strokeText(ban.t,0,0);g.fillStyle=ban.c;g.fillText(ban.t,0,0);g.restore();}
 };})();

/* MAIN GAME */
/* game.js — Marimba Aperture core: levels, input, update loop, drawing */
const c=document.getElementById('c'),g=c.getContext('2d');
const TY=400,WY=255,PI=Math.PI;
// targets [x, nodeA, nodeB]; dampeners [base, amp, speed, phase]; sentries [x, speed]
const LV=[
 {name:'Level 1 · Warm-Up Lawn',time:55,t:[[250,.25,.7],[520,.75,.3],[800,.4,.85]],d:[],s:[]},
 {name:'Level 2 · Midnight Rotunda',time:62,t:[[170,.2,.8],[340,.8,.25],[520,.35,.15],[690,.65,.9],[880,.9,.5]],
  d:[[260,60,.9,0],[480,80,1.3,2],[780,70,1.1,4]],s:[[300,70],[700,-90]]},
 {name:'Level 3 · Echo Gallery',time:68,t:[[140,.15,.35],[310,.8,.75],[500,.35,.9],[690,.65,.2],[850,.9,.55]],
  d:[[220,75,1.15,1],[470,95,1.45,3],[730,70,1.25,5]],s:[[230,95],[520,-105],[810,80]]},
 {name:'Level 4 · Whispering Bridge',time:72,t:[[130,.85,.15],[300,.25,.8],[470,.7,.45],[640,.15,.6],[820,.9,.9],[900,.4,.2]],
  d:[[180,90,1.5,0],[360,85,1.7,2],[560,100,1.4,4],[790,85,1.6,1]],s:[[180,115],[430,-120],[700,105],[870,-95]]},
 {name:'Level 5 · Grand Marimba Amphitheater',time:82,t:[[120,.2,.9],[260,.9,.15],[400,.45,.55],[540,.75,.85],[680,.15,.25],[810,.85,.6],[900,.35,.95]],
  d:[[160,95,1.8,0],[330,105,1.65,2],[500,110,1.9,4],[690,100,1.7,1],[850,90,1.85,3]],s:[[140,125],[340,-130],[550,120],[760,-115],[900,100]]}
];
let lvl=0,mode='menu',keys={},S={},AC=null,lastTone=0,msg='',msgT=0;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function start(l){lvl=l;const L=LV[l];
 S={x:80,v:0,A:.5,B:.5,time:L.time,tm:0,noise:0,spike:0,alert:0,hitCD:0,flash:0,flashC:'#fff',lastBeat:-1,
  t:L.t.map(a=>({x:a[0],a:a[1],b:a[2],done:false})),
  d:L.d.map(a=>({base:a[0],amp:a[1],w:a[2],ph:a[3],x:a[0],on:false,drop:0})),
  s:L.s.map(a=>({x:a[0],v:a[1]})),sharp:0,act:null,prevA:.5,prevB:.5};
 mode='play';msg='';Snd.resume();FX.reset();Coach.start(l);}
function say(m){msg=m;msgT=1.6}
function shutter(){if(mode!=='play')return;
 if(S.act&&S.sharp>=.8){S.act.done=true;S.flash=1;S.flashC='#fff';FX.burst(S.act.x,TY-60,46);FX.shake(5);Coach.capture(S.sharp,S.t.filter(t=>!t.done).length,S.t.length);Snd.capture();S.spike=Math.max(S.spike,.3);
  if(S.t.every(t=>t.done)){mode='win';Snd.win();FX.confetti();Coach.win(lvl);}}
 else{S.time-=4;S.spike=.6;S.flash=.5;S.flashC='#c33';Snd.miss();FX.shake(6);Coach.miss(!!S.act);say(S.act?'Out of focus! −4s of light':'No silhouette in frame! −4s');}}
function update(dt){
 if(mode!=='play'){return}
 const L=LV[lvl];S.tm+=dt;S.time-=dt;S.hitCD-=dt;S.flash=Math.max(0,S.flash-dt*3);msgT-=dt;
 const dir=(keys.ArrowRight||keys.d?1:0)-(keys.ArrowLeft||keys.a?1:0),mx=keys.Shift?420:250;
 S.v+=(dir*mx-S.v)*Math.min(1,dt*5);
 const aD=((keys.ArrowUp||keys.w)?1:0)-((keys.ArrowDown||keys.s)?1:0),bD=(keys.e?1:0)-(keys.q?1:0);
 S.A=clamp(S.A+aD*.6*dt,0,1);S.B=clamp(S.B+bD*.6*dt,0,1);
 const adj=(Math.abs(S.A-S.prevA)+Math.abs(S.B-S.prevB))/dt;S.prevA=S.A;S.prevB=S.B;
 if(adj>.1&&S.tm-lastTone>.12){lastTone=S.tm;Snd.tune(aD?S.A:S.B);}
 // beat
 const bi=Math.floor(S.tm*1.5),off=bi%2===1;
 if(bi!==S.lastBeat){S.lastBeat=bi;Snd.beat(bi,off,L.d.length>0);}
 S.d.forEach(d=>{d.x=d.base+Math.sin(S.tm*d.w+d.ph)*d.amp;d.on=off;d.drop+=((off?1:0)-d.drop)*Math.min(1,dt*14);
  if(d.on&&S.hitCD<=0&&Math.abs(S.x-d.x)<36){S.hitCD=1;S.v*=.15;S.A=clamp(S.A+(Math.random()-.5)*.5,0,1);S.B=clamp(S.B+(Math.random()-.5)*.5,0,1);
   S.spike=.9;S.flash=.6;S.flashC='#c33';Snd.thud();FX.shake(14);Coach.hit();say('Dampener hit! Aperture scrambled');}});
 S.x=clamp(S.x+S.v*dt,40,920);
 S.spike=Math.max(0,S.spike-dt*1.2);
 const nt=Math.min(1,Math.abs(S.v)/420*.65+Math.min(adj,1.5)*.4+S.spike);
 S.noise+=(nt-S.noise)*Math.min(1,dt*6);
 let hear=false;
 S.s.forEach(s=>{s.x+=s.v*dt;if(s.x<60||s.x>900)s.v*=-1,s.x=clamp(s.x,60,900);
  const dist=Math.abs(s.x-S.x),R=260;
  if(dist<R&&S.noise>.22){S.alert+=(S.noise-.2)*(1-dist/R)*dt*3.2;hear=true}});
 if(!hear)S.alert=Math.max(0,S.alert-.18*dt);
 // active target
 S.act=S.t.find(t=>!t.done&&Math.abs(t.x-S.x)<46)||null;
 S.sharp=S.act?clamp(1-(Math.abs(S.A-S.act.a)+Math.abs(S.B-S.act.b))/.5,0,1):0;
 Coach.update(dt,S,L);
 if(S.alert>=1){mode='lose';S.why='A sentry woke up!';Snd.lose();FX.shake(10);}
 else if(S.time<=0){mode='lose';S.why='The light faded.';S.time=0;Snd.lose();}
}
function rr(x,y,w,h,r){g.beginPath();g.roundRect?g.roundRect(x,y,w,h,r):g.rect(x,y,w,h);}
function draw(){g.save();FX.applyShake(g);drawScene();g.restore();FX.draw(g);Coach.draw(g);
 if(Snd.muted()){g.fillStyle='#e8d8b8';g.font='12px Georgia';g.fillText('Sound OFF (M)',850,26);}}
function drawScene(){
 const L=LV[lvl],light=mode==='menu'?1:clamp(S.time/L.time,0,1);
 // sky / amphitheater
 const gr=g.createLinearGradient(0,0,0,TY);gr.addColorStop(0,`rgb(${20+light*70|0},${14+light*40|0},${28+light*20|0})`);gr.addColorStop(1,`rgb(${50+light*150|0},${30+light*70|0},${20+light*30|0})`);
 g.fillStyle=gr;g.fillRect(0,0,960,540);
 g.strokeStyle='rgba(255,230,190,.12)';g.lineWidth=2;
 for(let i=0;i<6;i++){g.beginPath();g.ellipse(480,TY+40,160+i*95,70+i*38,0,PI,2*PI);g.stroke();}
 // walkway
 g.fillStyle='#2a2018';g.fillRect(0,WY-8,960,46);g.fillStyle='rgba(255,220,160,.08)';g.fillRect(0,WY-8,960,4);
 g.fillStyle='rgba(255,230,190,.35)';g.font='11px Georgia';g.fillText('CENTRAL WALKWAY',14,WY+30);
 // marimba track
 g.fillStyle='#1d140e';g.fillRect(0,TY-12,960,64);
 for(let i=0;i<22;i++){const bx=34+i*41,h=52-i*1.3;g.fillStyle=`hsl(${28+i*1.2},55%,${30+light*14}%)`;rr(bx,TY-8,36,h,5);g.fill();
  g.fillStyle='rgba(0,0,0,.4)';g.fillRect(bx+6,TY+2,3,3);g.fillRect(bx+27,TY+2,3,3);}
 if(mode==='menu'){overlay('MARIMBA APERTURE',['Race your lens-car along the marimba, tune the iris, capture every silhouette before the light fades.','','←/→ or A/D  drive      Shift  boost (loud)','↑/↓  tune Node A      Q/E  tune Node B','Space / click  shutter      R  restart      M  sound on/off','','Level 2: stay quiet near sentries; dodge dampeners on the off-beat.','','Press Enter or click to begin']);return;}
 // dampeners
 S.d.forEach(d=>{g.strokeStyle='rgba(200,120,90,.3)';g.beginPath();g.moveTo(d.x,WY+40);g.lineTo(d.x,TY-14);g.stroke();
  const y=WY+50+d.drop*(TY-WY-86);g.fillStyle=d.on?'#c8503c':'#7a5a4a';rr(d.x-26,y,52,16,5);g.fill();
  g.fillStyle='rgba(255,255,255,.4)';g.fillRect(d.x-20,y+4,40,2);});
 // silhouettes
 S.t.forEach(t=>{const act=t===S.act,bl=t.done?0:act?(1-S.sharp)*16:14;
  if(t.done){g.fillStyle='#f5c84a';g.beginPath();g.arc(t.x,TY-92,7,0,7);g.fill();}
  const n=bl>1?6:1;for(let i=0;i<n;i++){const a=i*1.05,ox=Math.cos(a)*bl*.6,oy=Math.sin(a)*bl*.6;
   g.fillStyle=t.done?'rgba(245,200,74,.9)':`rgba(10,6,4,${n>1?.3:.95})`;
   g.beginPath();g.arc(t.x+ox,TY-62+oy,9,0,7);g.fill();g.beginPath();g.ellipse(t.x+ox,TY-36+oy,13,22,0,0,7);g.fill();}
  if(!t.done){g.strokeStyle=act?'rgba(255,230,160,.8)':'rgba(255,230,160,.18)';g.setLineDash([4,5]);g.strokeRect(t.x-46,TY-90,92,84);g.setLineDash([]);}});
 // sentries
 S.s.forEach(s=>{const hot=S.noise>.22&&Math.abs(s.x-S.x)<260;
  g.fillStyle=hot?`rgba(255,80,60,${.08+S.alert*.2})`:'rgba(255,255,255,.04)';g.beginPath();g.arc(s.x,WY+10,260*.5,0,7);g.fill();
  g.fillStyle='#0c0907';g.beginPath();g.arc(s.x,WY-28,9,0,7);g.fill();g.fillRect(s.x-9,WY-20,18,34);
  g.fillStyle=hot?'#ff5a40':'#8fd0ff';g.fillRect(s.x+(s.v>0?2:-6),WY-30,4,3);
  g.fillStyle='#e8d8b8';g.font='bold 12px Georgia';g.fillText(S.alert>.5?'!':'z',s.x-3,WY-42);});
 // camera car
 const cx=S.x,cy=TY-24;g.fillStyle='#d9b26a';rr(cx-26,cy-6,52,30,8);g.fill();
 g.fillStyle='#3a2a1a';g.beginPath();g.arc(cx-14,cy+25,7,0,7);g.arc(cx+14,cy+25,7,0,7);g.fill();
 g.fillStyle='#111';g.beginPath();g.arc(cx,cy-12,23,0,7);g.fill();
 const open=5+S.A*14,rot=S.B*PI;g.fillStyle='#7d8fa0';
 for(let i=0;i<6;i++){const a=rot+i*PI/3;g.beginPath();g.moveTo(Math.cos(a)*open+cx,Math.sin(a)*open+cy-12);
  g.lineTo(Math.cos(a+.55)*22+cx,Math.sin(a+.55)*22+cy-12);g.lineTo(Math.cos(a-.35)*22+cx,Math.sin(a-.35)*22+cy-12);g.closePath();g.fill();}
 g.strokeStyle='#ffd98a';g.lineWidth=2;g.beginPath();g.arc(cx,cy-12,23,0,7);g.stroke();
 if(S.flash>0){g.fillStyle=S.flashC==='#fff'?`rgba(255,255,255,${S.flash*.7})`:`rgba(200,40,30,${S.flash*.35})`;g.fillRect(0,0,960,540);}
 // HUD top
 g.fillStyle='#f3e6cf';g.font='bold 16px Georgia';g.fillText(L.name,16,26);
 g.font='14px Georgia';g.fillText(`Captured ${S.t.filter(t=>t.done).length}/${S.t.length}`,16,46);
 bar(300,14,300,12,light,'#f5c84a','Light');
 if(msgT>0){g.textAlign='center';g.font='bold 18px Georgia';g.fillStyle='#fff';g.fillText(msg,480,100);g.textAlign='left';}
 // bottom HUD
 g.fillStyle='rgba(10,6,4,.85)';g.fillRect(0,460,960,80);
 node(20,'Node A ↑↓',S.A,S.act&&S.act.a);node2(20,'Node B Q/E',S.B,S.act&&S.act.b);
 bar(330,474,160,12,S.sharp,S.sharp>=.8?'#7be07b':'#e0a050','Focus');
 bar(330,512,160,12,S.noise,'#8fb8e0','Noise');
 if(LV[lvl].s.length)bar(540,474,180,12,S.alert,'#e0503c','Alert');
 const bi=Math.floor(S.tm*1.5);for(let i=0;i<4;i++){g.fillStyle=(bi%4===i)?(i%2?'#e0503c':'#7be07b'):'#3a2a20';g.beginPath();g.arc(560+i*28,515,8,0,7);g.fill();}
 g.fillStyle='#bba98a';g.font='11px Georgia';g.fillText(L.d.length?'Beat: green = safe · red = dampeners drop':'',730,519);
 g.fillStyle=S.act?'#ffe9b0':'#8a7a60';g.font='13px Georgia';g.fillText(S.act?'In frame — tune to the tick marks, press Space':'Drive into a silhouette frame',740,490);
 if(mode==='win')overlay(lvl===LV.length-1?'GAME COMPLETE!':'LEVEL '+(lvl+1)+' CLEAR',['Rating: '+stars(),'',lvl<LV.length-1?'Enter / click: next level':'You completed all 5 levels!','R: replay this level']);
 if(mode==='lose')overlay('FRAME LOST',[S.why,"Don't give up — every shot gets sharper!",'R / Enter / click: instant restart']);}
function bar(x,y,w,h,v,col,label){g.fillStyle='#2b211a';g.fillRect(x,y,w,h);g.fillStyle=col;g.fillRect(x,y,w*clamp(v,0,1),h);
 g.fillStyle='#e8d8b8';g.font='11px Georgia';g.fillText(label,x+w+6,y+10);}
function node(y0,label,v,tgt){slider(y0+14,label,v,tgt)}
function node2(y0,label,v,tgt){slider(y0+52,label,v,tgt)}
function slider(y,label,v,tgt){const x=20,w=260;g.fillStyle='#e8d8b8';g.font='12px Georgia';g.fillText(label,x,y+456-446);
 const yy=y+450-446+4;for(let i=0;i<10;i++){g.fillStyle=`hsl(${28+i*3},50%,${28}%)`;rr(x+i*26,yy,23,14,3);g.fill();}
 if(tgt!=null&&tgt!==false){g.fillStyle='#7be07b';g.fillRect(x+tgt*(w-3)-1,yy-5,3,24);}
 g.fillStyle='#ffd98a';g.beginPath();g.moveTo(x+v*(w-3),yy-2);g.lineTo(x+v*(w-3)-6,yy-10);g.lineTo(x+v*(w-3)+6,yy-10);g.fill();}
function overlay(title,lines){g.fillStyle='rgba(8,5,3,.82)';g.fillRect(180,90,600,300);g.textAlign='center';
 g.fillStyle='#ffd98a';g.font='bold 30px Georgia';g.fillText(title,480,140);g.fillStyle='#f3e6cf';g.font='15px Georgia';
 lines.forEach((l,i)=>g.fillText(l,480,180+i*24));g.textAlign='left';}
function advance(){if(mode==='menu')start(0);else if(mode==='win')start(lvl<LV.length-1?lvl+1:0);else if(mode==='lose')start(lvl);else shutter();}
addEventListener('keydown',e=>{Snd.resume();const k=e.key.length===1?e.key.toLowerCase():e.key;keys[k]=true;
 if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key))e.preventDefault();
 if(k==='m')Snd.toggle();
 else if(k==='r'&&mode!=='menu')start(lvl);
 else if(e.key==='Enter')advance();
 else if(e.key===' '){mode==='play'?shutter():advance();}});
addEventListener('keyup',e=>{keys[e.key.length===1?e.key.toLowerCase():e.key]=false;keys.Shift=e.shiftKey;});
c.addEventListener('mousedown',()=>{Snd.resume();advance();});
c.addEventListener('wheel',e=>{if(mode!=='play')return;e.preventDefault();const d=-Math.sign(e.deltaY)*.05;
 if(e.shiftKey)S.B=clamp(S.B+d,0,1);else S.A=clamp(S.A+d,0,1);},{passive:false});
let last=performance.now();
function loop(n){const dt=Math.min(.05,(n-last)/1000);last=n;update(dt);FX.update(dt);Coach.tick(dt);draw();requestAnimationFrame(loop);}
requestAnimationFrame(loop);
function stars(){const r=S.time/LV[lvl].time,n=r>.5?3:r>.25?2:1;return '★'.repeat(n)+'☆'.repeat(3-n);}
