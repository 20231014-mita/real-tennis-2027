// ================================================================ main loop
let FT=0,sdt=1/60,now=0,last=performance.now(),seenHits=0,cheer=0,tut1=store.get('tut1',false);const perf={t:0,n:0,lv:0};
const prevB={x:0,y:0,z:0},spinQ=new T.Quaternion(),spinAx=new T.Vector3();
function clearPresses(){for(const c of[1,2])for(const b of['T','S','L','M','X'])PR[c][b]=0;anyPress=false;pressR=false}
let FERR=0,FERRT=0;window.__errs=[];
function frame(t,manual){
  if(!manual)requestAnimationFrame(frame);
  try{frameBody(t)}catch(e){onFrameError(e)}
}
// If something goes wrong, log it and get the game moving again instead of freezing on one frame.
function onFrameError(e){
  if(window.__errs.length<20)window.__errs.push(String(e&&e.stack||e).slice(0,300));console.error(e);
  FERR++;const tnow=performance.now();if(tnow-FERRT>3000){FERR=1;FERRT=tnow}
  try{clearPresses()}catch(_){}
  if(FERR>=8){FERR=0;try{clearFx();M.paused=false;
      if(M.state==='title'||M.state==='end'){$('ov').classList.remove('off')}
      else if(M.winner)endMatch();else{ball.live=false;setupPoint()}}catch(e2){try{toMenu()}catch(_){}}}
  
}
function frameBody(t){
  const raw=Math.max(0,Math.min(.05,(t-last)/1000));last=t;
  // smooth out timer jitter so motion stays even from frame to frame
  sdt+=(raw-sdt)*.3;const real=Math.abs(raw-sdt)>.02?raw:sdt;
  qualityTick((t-FT)/1000);FT=t;
  // the chosen players are still on their way: wait under the loading screen
  const rdy=charsReady()&&VREADY;if(!rdy){if(M.state!=='title'||!VREADY){loadVeil(true);clearPresses();return}}else loadVeil(false);
  if(pressPause){pressPause=false;togglePause()}
  if(pressR&&M.state!=='title'&&M.state!=='end'){pressR=false;startMatch()}
  if(M.paused){clearPresses();renderViews(0);return}
  if((M.state==='title'||M.state==='end')&&PR[1].T&&!$('ov').classList.contains('off')&&!touch){
    if($('ov').classList.contains('m1')){showStep(2);clearPresses();return}
    const n=M.next;M.next=null;clearPresses();(n||newGame)();return}
  if(M.state==='replay'){updateReplay(real);if(anyPress&&M.state==='replay')endReplay();clearPresses();renderWorld(real,0);return}
  if(M.state==='hawk'){M.timer-=real;now+=real;updateHawk();if(M.timer<=0||(anyPress&&M.hk&&now-M.hk.t0>3.7))endHawk();clearPresses();renderWorld(real,0);return}
  let dt=real;if(hitStop>0){hitStop-=real;dt*=.05}
  now+=dt;
  // ball physics, fixed 240 Hz; rendering interpolates between the last two steps
  prevB.x=ball.x;prevB.y=ball.y;prevB.z=ball.z;
  if(ball.live){
    if(ball.k<1&&!(PL.some(p=>p.sw&&p.sw.pressed&&!p.sw.hit&&!p.sw.free)))ball.k=1;
    ball.acc+=dt*(ball.k||1);let n=0;
    while(ball.acc>=DT&&n++<60){ball.acc-=DT;prevB.x=ball.x;prevB.y=ball.y;prevB.z=ball.z;
      const e=step(ball,DT,true);
      if(e===1){ball.bounces++;onBounce(ev.x,ev.z,ball.bounces)}else if(e===2||e===3){ball.net=true;sfxAt(ball.x,0,()=>e===3?sfx.cord():sfx.net());netHit(ball.x,Math.hypot(ball.vx,ball.vz)+4,e===3?.5:1)}
      if(!ball.live)break}
  }
  if(M.state==='serve')updateServe(dt);
  if(M.state==='feed'){M.timer-=dt;if(M.timer<.26&&!C.sw)newSwing(C,'fh','topspin',{s0:0,fixed:true,tl:M.timer,T:.26});if(M.timer<=0)feedBall()}
  FDT=dt;for(const p of PL){if(p.ctrl)humanUpdate(p,dt);else aiUpdate(p)}
  if(M.state==='rally'&&now-M.lastHit>9&&ball.last)award(-ball.last,'');
  if(M.state==='over'){M.timer-=dt;if(M.timer<=0){
    if(M.chOffer&&M.chOffer.cpu)takeChallenge();
    else{$('chbtn').classList.remove('on');M.chOffer=null;if(M.replay)startReplay();else if(M.hawk&&!isChal())startHawk();else afterPoint()}}}
  if(M.state==='change'){M.timer-=dt;if(M.timer<=0||anyPress){$('bc').classList.remove('on');setupPoint()}}
  if(M.state==='walk'){M.timer-=dt;hold(M.server);const done=PL.every(p=>Math.hypot(p.wx-p.x,p.wz-p.z)<.12);if(done||M.timer<=0||anyPress)setupPoint()}
  for(const p of PL)movePlayer(p,dt);
  // first-time coaching
  if(!tut1&&M.state==='rally'&&ball.live&&ball.last===1&&H.ctrl){tut1=true;store.set('tut1',true);toast(touch?'ボールの横へ動いて「打つ」':'ボールの横へ動いて J / Space',2.2)}
  // (picture quality is fixed at the maximum: nothing is switched while playing)

  // split-step when the opponent strikes
  if(M.hits!==seenHits){seenHits=M.hits;if(ball.last)for(const p of PL)if(p.side===-ball.last)p.hop=.28}
  for(const p of PL)predictSwing(p);
  for(const p of PL)animPlayer(p,dt);
  if(M.state==='serve'||M.state==='rally'||M.state==='over'||M.state==='feed')record();
  clearPresses();
  renderWorld(real,dt);
}
function renderWorld(real,dt){
  // ball
  const al=ball.live?clamp(ball.acc/DT,0,1):1;
  const bx=prevB.x+(ball.x-prevB.x)*al,by=prevB.y+(ball.y-prevB.y)*al,bz=prevB.z+(ball.z-prevB.z)*al;ballW={x:bx,y:by,z:bz};
  const vis=ballVisFor(cam);
  if(ball.live&&dt>0)ballM.rotateX(ball.w*dt);
  updLand(real);updNet();
  // special-shot trail and player auras
  {const col=ball.sp==='star'?0xffd23a:ball.sp==='meteor'?0xff4a14:ball.sp==='mirage'?0x3dff9c:null;
   if(col&&ball.live&&!phantomHidden()){spTr.unshift([ball.x,ball.y,ball.z]);if(spTr.length>20)spTr.pop()}else if(spTr.length)spTr.pop();
   ballMt.emissive.setHex(col||0x3c4a08);ballMt.emissiveIntensity=col?1.4:.35;
   spS.forEach((g,i)=>{const h=spTr[i];g.visible=!!h&&!!col;if(h){g.position.set(h[0],h[1],h[2]);g.material.color.setHex(col||0xffffff);g.material.opacity=.9*(1-i/20);g.scale.setScalar((ball.sp==='meteor'?.85:.6)*(1-i/26))}})}
  for(const p of[H,HP,C,C2]){if(p.aura)p.aura.visible=false;if(!p.shirtM||!p.ch)continue;
    const on=PL.includes(p)&&(p.armed||(p.boost&&now<p.boost.until))&&['rally','serve','over','walk'].includes(M.state);
    if(on){p.shirtM.emissive.set(p.ch.col);p.shirtM.emissiveIntensity=.35+.25*Math.sin(now*10);p._glow=true}
    else if(p._glow){p.shirtM.emissive.setHex(0);p.shirtM.emissiveIntensity=0;p._glow=false}}
  if(spcT>0){spcT-=real;if(spcT<=0)$('spc').classList.remove('on')}
  if(((now*10)|0)!==(M._spq||0)){M._spq=(now*10)|0;spHud()}
  const hgt=Math.min(1,by/4);blob.scale.set(.1+.08*hgt,.1+.08*hgt,1);blob.position.set(bx,.005,bz);blob.material.opacity=.45-.25*hgt;blob.visible=M.state!=='hawk';
  const bsp=Math.hypot(ball.vx,ball.vy,ball.vz);
  if(trailReset||!ball.live||bsp<7){trailReset=false}
  for(let i=marks.length-1;i>=0;i--){const m=marks[i];m.t-=dt;m.m.material.opacity=(m.o||.4)*Math.min(1,m.t);if(m.t<=0){W.remove(m.m);m.m.material.dispose();marks.splice(i,1)}}
  document.body.classList.toggle('ovl',!$('ov').classList.contains('off'));
  document.body.classList.toggle('play',M.state==='rally'||M.state==='serve'||M.state==='feed');
  updateDust(real);
  // challenge targets pulse when hit
  for(const g of CHL.targets){g.flash=Math.max(0,g.flash-real*1.2);g.c.material.opacity=.55+.45*g.flash;g.g.scale.setScalar(1+.25*g.flash)}
  // change of ends: the stadium swings round (court and players stay)
  // crowd: hushed for the serve, building through a long rally
  if(CROWD&&AC){const tg=(M.state==='replay'||M.state==='hawk'?.035:M.state==='serve'?(M.toss?.012:.04):M.state==='rally'?.03+.006*Math.min(M.rally,12):.075);CROWD.gain.setTargetAtTime(tg,AC.currentTime,.35)}
  if(ltT>0){ltT-=real;if(ltT<=0)$('lt').classList.remove('on')}
  // retractable roof slides open / closed
  for(const l of leaves){const tz=l.userData.s*(roofClosed?11.1:33);l.position.z+=(tz-l.position.z)*(1-Math.exp(-real*1.2))}
  // crowd stands up and claps after a point
  if(M.state==='over')cheer=Math.min(1,cheer+real*3);else cheer=Math.max(0,cheer-real*1.5);
  CROWDU.uCheer.value=cheer;CROWDU.uT.value=now;ledTex.offset.x=(ledTex.offset.x+real*.012)%1;SKYU.t.value=now;
  updOfficials(real);
  // HUD: stamina and power meters
  const sA=M.dbl?(H.stam+HP.stam)/2:H.stam,sB=M.dbl?(C.stam+C2.stam)/2:C.stam;
  $('sb0').style.width=(sA*100).toFixed(0)+'%';$('sb1').style.width=(sB*100).toFixed(0)+'%';
  $('sb0').style.background=sA<.35?'#ff7a5a':'#7ee08a';$('sb1').style.background=sB<.35?'#ff7a5a':'#7ee08a';
  $('pw1').classList.toggle('on',H.charge>.05);$('pw1').firstChild.style.width=(H.charge*100)+'%';
  $('pw2').classList.toggle('on',C.ctrl===2&&C.charge>.05);$('pw2').firstChild.style.width=(C.charge*100)+'%';
  if(msgT>0){msgT-=real;if(msgT<=0)$('msg').classList.remove('on')}
  if((fitCheck.t=(fitCheck.t||0)+real)>.5){fitCheck.t=0;fitCheck()}
  if(toastT>0){toastT-=real;if(toastT<=0)$('toast').classList.remove('on')}
  renderViews(real);
}
// ---- start-up: load what the first picture needs, show progress, then open the title
let VREADY=false,VEIL=true;
function loadVeil(on){const e=$('load');if(on){const k=LOADN.all?LOADN.done/LOADN.all:0;$('loadB').style.width=Math.round(k*100)+'%'}if(on!==VEIL){VEIL=on;e.classList.toggle('off',!on)}}
if((OPT.q||'auto')!=='auto')setLevel(OPT.q==='max'?0:OPT.q==='mid'?2:3);else setLevel(QL.lv);
applySurface(OPT.mode==='daily'?'hard':OPT.surf);applyAmbience(OPT.time);
placeForServe();scoreHud();showTitle();assignOppChars();
HP.wantVis=C2.wantVis=false;
Promise.all([setChar(H,OPT.c1),setChar(C,(+OPT.c1+3)%6),loadHuman('judge'),loadHuman('kid'),loadHuman('umpire')]).then(r=>{buildOfficials(r[2],r[3],r[4]);litAll(scene);
  const t0=performance.now(),go=()=>{if(LOADN.done<LOADN.all&&performance.now()-t0<9000)return setTimeout(go,60);VREADY=true;
    // the other players load quietly while the menu is open
    let i=0;const nx=()=>{if(i<CHARS.length)loadHuman(CHARS[i++].id).catch(()=>{}).then(()=>setTimeout(nx,250))};setTimeout(nx,1500)};go()}).catch(e=>{console.error(e);$('loadT').textContent='読み込みに失敗しました。通信状態を確認して、ページを開き直してください。'});
requestAnimationFrame(frame);
window.__tennis={get hawkMesh(){return hawkMesh},VEN,showMsg,spBanner,phantom:()=>phantomHidden(),snapshot,sim(n){window.__norender=true;for(let i=0;i<n;i++)frame(last+1000/60,true);window.__norender=false;last=performance.now()},PR,HD,get REC(){return REC},startReplay,startHawk,land,landG,applyLook,applyAmbience,applySurface,OFFICIALS,setChar,FX,QL,now:()=>now,renderOnce:()=>renderViews(0),startServe:()=>{M.second=false;setupPoint()},pose:(p,s)=>poseFromSnap(p,s,s,0),setBall:b=>{ballW={x:b[0],y:b[1],z:b[2]}},VW,splitOn,takeChallenge,M,ball,H,C,HP,C2,OPT,CHL,startMatch,newGame,award,endMatch,solve,step,animPlayer,cam,ren,scene,POSE,keysFor,get PL(){return PL},frame};
