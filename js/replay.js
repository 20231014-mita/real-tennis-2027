// ================================================================ replay recording / Hawk-Eye
const REC=[];
function record(){
  REC.push({t:now,h:M.hits,bn:ball.bounces,b:[ball.x,ball.y,ball.z],ps:PL.map(p=>({x:p.x,z:p.z,vx:p.vx,vz:p.vz,s:p.hu?p.hu.snap():null}))});
  while(REC.length&&REC[0].t<now-7)REC.shift();
}
function applySnap(a,b,u){
  const L=(x,y)=>x+(y-x)*u;
  ball.x=L(a.b[0],b.b[0]);ball.y=L(a.b[1],b.b[1]);ball.z=L(a.b[2],b.b[2]);prevB.x=ball.x;prevB.y=ball.y;prevB.z=ball.z;
  PL.forEach((p,i)=>{const A=a.ps[i],Q=b.ps[i];if(!A||!Q)return;p.x=L(A.x,Q.x);p.z=L(A.z,Q.z);p.vx=L(A.vx,Q.vx);p.vz=L(A.vz,Q.vz);if(A.s&&Q.s)poseFromSnap(p,A.s,Q.s,u)});
}
// Broadcast replay: wipe in, telephoto side angle with a slow-motion ramp on the decisive shot,
// a chase camera following the ball, and (for big points) a court-level angle at the bounce. Any button skips.
const HYPE=['素晴らしいショット！','これは取れません！','見事なウィナーです！','会場が沸いています！','完璧なコースでした！'];
function wipe(label){VW('wipe',w=>{w.innerHTML='<i class="s1"></i><i class="s2"></i><i class="s3"></i><i class="s4"></i><div class="emb"><div class="eb"></div><div class="et"><b>'+label+'</b><span>ARIAKE TENNIS ・ REPLAY</span></div></div>';w.classList.remove('on');void w.offsetWidth;w.classList.add('on')});sfx.whoosh();tone(392,.25,.1,'triangle',.6);tone(587,.3,.09,'triangle',.6,.1)}
function startReplay(){
  const r=M.replay,fr=REC.filter(f=>f.t>=now-6.8);
  const hits=[],bnc=[];for(let i=1;i<fr.length;i++){if(fr[i].h>fr[i-1].h)hits.push(fr[i].t);if(fr[i].bn>fr[i-1].bn)bnc.push({t:fr[i].t,b:fr[i].b})}
  if(fr.length<20||!hits.length){M.replay=null;return M.hawk?startHawk():afterPoint()}
  const tH=hits[hits.length-1],tEnd=Math.min(fr[fr.length-1].t,r.to),t0=Math.max(fr[0].t+.05,r.from,hits[Math.max(0,hits.length-2)]-.45);
  const fb=bnc.find(b=>b.t>tH),cuts=[];
  cuts.push({cam:'side',t0,t1:tEnd,slow:[tH-.3,tH+.45],sp:1});
  const hf=fr.find(f=>f.t>=tH)||fr[fr.length-1];
  if(r.big)cuts.push({cam:'orbit',t0:tH-.1,t1:tH+.1,sp:.075,cx:hf.b[0],cy:hf.b[1],cz:hf.b[2]});
  else cuts.push({cam:'chase',t0:Math.max(t0,tH-.45),t1:Math.min(tEnd,(fb?fb.t:tH+.8)+.35),sp:.5});
  if(r.big)cuts.push({cam:'hero',t0:Math.max(t0,tH-.5),t1:Math.min(tEnd,tH+.75),sp:.3});
  if(fb&&r.big)cuts.push({cam:'low',t0:Math.max(t0,fb.t-.6),t1:Math.min(tEnd,fb.t+.4),sp:.33,bx:fb.b[0],bz:fb.b[2]});
  M.rpl={fr,cuts:cuts.filter(c=>c.t1-c.t0>(c.cam==='orbit'?.1:.35)),ci:-1,rt:0,side:Math.random()<.5?1:-1,hs:M.lastShot?M.lastShot.side:-1,label:r.label||'REPLAY',lastH:0,lastBn:0,pb:null};
  {const ls=M.lastShot,nm=ls?M.names[ls.side<0?0:1]:'';const ty=ls?(ls.type==='flat'||ls.type==='slice'||ls.type==='kick'?SERVEN[ls.type]:(SHOTN[ls.type]||'ショット')):'';
   VW('rpI',e=>e.innerHTML=(ls?'<small>'+nm+'</small>'+ty+'　'+Math.round(ls.kmh)+' km/h':''))}
  M.state='replay';ball.vx=ball.vy=ball.vz=0;document.body.classList.add('rpl');VW('rpL',e=>e.textContent=M.rpl.label);VW('rp',e=>e.classList.add('on'));
  nextCut();
}
function nextCut(){
  const R2=M.rpl;R2.ci++;if(R2.ci>=R2.cuts.length)return endReplay();
  const c=R2.cuts[R2.ci];R2.rt=c.t0;R2.snap=true;R2.whoosh=false;R2.pb=null;R2.cheer=false;
  const f=R2.fr.find(x=>x.t>=c.t0)||R2.fr[0];R2.lastH=f.h;R2.lastBn=f.bn;
  wipe(R2.ci===0?R2.label:c.cam==='chase'?'ANOTHER ANGLE':c.cam==='orbit'?'360° VIEW':'SUPER SLOW');
}
function updateReplay(real){
  const R2=M.rpl;if(!R2)return endReplay();const c=R2.cuts[R2.ci];let sp=c.sp;
  if(c.slow){const a=c.slow[0]-.15,b=c.slow[1]+.15,k=Math.min(clamp((R2.rt-a)/.15,0,1),clamp((b-R2.rt)/.15,0,1));sp=1-.72*k;if(k>.5&&!R2.whoosh){R2.whoosh=true;sfx.whoosh()}}
  R2.rt+=real*sp;const fr=R2.fr;
  let i=0;while(i<fr.length-2&&fr[i+1].t<R2.rt)i++;
  const a=fr[i],b=fr[i+1],u=clamp((R2.rt-a.t)/Math.max(1e-4,b.t-a.t),0,1);applySnap(a,b,u);
  if(a.h>R2.lastH){sfx.hit(.85);R2.lastH=a.h}
  if(a.bn!==R2.lastBn){if(a.bn>R2.lastBn)sfx.bounce(.55);R2.lastBn=a.bn}
  if(R2.ci===R2.cuts.length-1&&!R2.cheer&&R2.rt>c.t1-.5){R2.cheer=true;crowdRoar();if(Math.random()<.7)sayJa(HYPE[Math.random()*HYPE.length|0],150)}
  if(R2.rt>=c.t1)nextCut();
}
function endReplay(){
  VW('rp',e=>e.classList.remove('on'));document.body.classList.remove('rpl');VW('wipe',e=>e.classList.remove('on'));
  const ls=M.lastShot;if(M.rpl&&ls)showLT(M.rpl.label==='ACE'?'サービスエース':'ハイライト',M.names[ls.side<0?0:1]+'　'+Math.round(ls.kmh)+' km/h',2.2);
  M.rpl=null;M.replay=null;if(M.hawk)startHawk();else afterPoint()}
let hawkMesh=null,hawkTube=null;const HKX=[];
function hkAdd(o){W.add(o);HKX.push(o);return o}
function hkClear(){HKX.forEach(o=>{W.remove(o);o.traverse(c=>{if(c.geometry)c.geometry.dispose();if(c.material){if(c.material.map)c.material.map.dispose();c.material.dispose()}})});HKX.length=0;hawkMesh=hawkTube=null;ballM.scale.set(1,1,1)}
function textSprite(txt,col){const t=canvasTex(512,128,(g,w,h)=>{g.fillStyle='rgba(8,16,36,.9)';g.beginPath();g.roundRect?g.roundRect(4,14,w-8,h-28,18):g.rect(4,14,w-8,h-28);g.fill();
  g.fillStyle=col;g.fillRect(4,14,16,h-28);g.font='900 64px "Noto Sans JP",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle='#fff';g.fillText(txt,w/2+8,h/2+2)});
  const sp=new T.Sprite(new T.SpriteMaterial({map:t,transparent:true,depthTest:false,toneMapped:false}));sp.scale.set(.3,.075,1);sp.renderOrder=10;return sp}
const clap=()=>{noise(.035,rnd(.18,.3),rnd(1300,2100),1.4);noise(.03,rnd(.1,.2),rnd(1800,2600),1.6,rnd(.005,.03))};
// Hawk-Eye: ball flight re-created as a glowing track with its ground trace, camera swoop to the line,
// overhead close-up of the ball mark with the gap measured to the line, then the verdict panel.
function startHawk(){
  const h=M.hawk;M.state='hawk';M.timer=5.6;ball.live=false;$('chbtn').classList.remove('on');hkClear();
  document.body.classList.add('hawk');VW('hkV',e=>e.className='hkV');
  const who=h.verdict!==undefined?(M.names[h.ti]+' のチャレンジ　残り '+M.chLeft[h.ti]):'判定の確認';VW('hkInfo',e=>e.textContent=who);
  let pts=[];const dx=h.x-(h.ax??h.x),dz=h.z-(h.az??h.z);
  if(h.t){const fr=REC.filter(f=>f.t>=h.t-1.05&&f.t<=h.t+.3);
    fr.forEach(f=>{const u=f.t<h.t?Math.pow(clamp((f.t-(h.t-1.05))/1.05,0,1),2):1;pts.push(new T.Vector3(f.b[0]+dx*u,Math.max(R,f.b[1]),f.b[2]+dz*u))})}
  if(pts.length<6){pts=[];const sz=Math.sign(h.z)||1;for(let i=0;i<=20;i++){const u=i/20;pts.push(new T.Vector3(h.x,R+Math.max(0,1.6*(1-u*1.25)*(u<.8?1:0))+(u>.8?(u-.8)*2:0),h.z-sz*(1-u)*6+(u>.8?sz*(u-.8)*4:0)))}}
  let bi=0;pts.forEach((p,i)=>{if(Math.hypot(p.x-h.x,p.z-h.z)<Math.hypot(pts[bi].x-h.x,pts[bi].z-h.z))bi=i});pts[bi].set(h.x,R,h.z);
  let L=0,Lb=0;for(let i=1;i<pts.length;i++){L+=pts[i].distanceTo(pts[i-1]);if(i===bi)Lb=L}
  const curve=new T.CatmullRomCurve3(pts,false,'centripetal');
  // glowing flight path (core + soft halo) and its shadow on the court
  hawkTube=hkAdd(new T.Mesh(new T.TubeGeometry(curve,180,.006,8,false),new T.MeshBasicMaterial({color:0xfff6a0,transparent:true,opacity:.7,toneMapped:false})));
  // ghost balls left along the flight, like the broadcast graphic
  const GBN=28,gballs=[];for(let i=0;i<GBN;i++){const u=i/(GBN-1),gp=curve.getPointAt(u),m=hkAdd(new T.Mesh(ghostGeo,new T.MeshBasicMaterial({color:0xe4ff3a,transparent:true,opacity:0,toneMapped:false,depthWrite:false})));
    m.scale.setScalar(R);m.position.copy(gp);m.userData.u=u;gballs.push(m)}/* true ball size */
  const halo=hkAdd(new T.Mesh(new T.TubeGeometry(curve,180,.03,10,false),new T.MeshBasicMaterial({color:0x9fd0ff,transparent:true,opacity:.28,toneMapped:false,depthWrite:false})));
  const gp=pts.map(p=>new T.Vector3(p.x,.006,p.z)),gcurve=new T.CatmullRomCurve3(gp);
  const trace=hkAdd(new T.Mesh(new T.TubeGeometry(gcurve,180,.012,4,false),new T.MeshBasicMaterial({color:0x0a1c40,transparent:true,opacity:.45,depthWrite:false})));
  [hawkTube,halo,trace].forEach(m=>m.geometry.setDrawRange(0,0));
  // geometry of the nearest line: n = inward normal, tangent along the line
  const rs=Math.sign(h.z)||1,bx=h.kind==='fault'||h.kind==='ace'?M.box:0,e=1e-3;
  let nx=(margin(h.x+e,h.z,rs,bx)-margin(h.x-e,h.z,rs,bx))/(2*e),nz=(margin(h.x,h.z+e,rs,bx)-margin(h.x,h.z-e,rs,bx))/(2*e);const nl=Math.hypot(nx,nz)||1;nx/=nl;nz/=nl;
  const edge={x:h.x-nx*h.m,z:h.z-nz*h.m},lc={x:edge.x+nx*(TOL+.025),z:edge.z+nz*(TOL+.025)},ang=Math.atan2(nx,nz);
  const strip=hkAdd(new T.Mesh(new T.PlaneGeometry(.05,2.6),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0,toneMapped:false,depthWrite:false})));
  strip.rotation.set(-Math.PI/2,0,ang+Math.PI/2);strip.renderOrder=2;strip.position.set(lc.x,.0032,lc.z);
  // ball mark (elongated along the flight), ripple, gap bar and label
  const IN=h.m>=0,col=IN?0x2fe070:0xff4a4a;
  hawkMesh=hkAdd(new T.Mesh(new T.CircleGeometry(.5,40),new T.MeshBasicMaterial({color:col,transparent:true,opacity:0,depthWrite:false,toneMapped:false})));
  const pv=pts[Math.max(0,bi-3)];void pv;hawkMesh.rotation.set(-Math.PI/2,0,ang);hawkMesh.scale.set(.08,TOL*2,1);hawkMesh.renderOrder=9;/* across the line the mark is exactly the contact patch used for the call */hawkMesh.position.set(h.x,.0034,h.z);hawkMesh.material.depthTest=false;
  const ripple=hkAdd(new T.Mesh(new T.RingGeometry(.45,.5,48),new T.MeshBasicMaterial({color:col,transparent:true,opacity:0,depthWrite:false,toneMapped:false})));
  ripple.rotation.x=-Math.PI/2;ripple.position.set(h.x,.0036,h.z);
  const onLine=h.m>=0&&h.m<TOL+.05,a=Math.abs(h.m),dtxt=a<.01?Math.max(1,Math.round(a*1000))+' mm':(a*100).toFixed(a<.1?1:0)+' cm';
  let gap=null;if(!IN){const g0={x:h.x+nx*TOL,z:h.z+nz*TOL},g1={x:edge.x+nx*TOL,z:edge.z+nz*TOL},gl=Math.max(.004,Math.hypot(g1.x-g0.x,g1.z-g0.z));
    gap=hkAdd(new T.Mesh(new T.PlaneGeometry(.012,gl),new T.MeshBasicMaterial({color:0xffd23a,transparent:true,opacity:0,toneMapped:false,depthWrite:false})));
    gap.rotation.set(-Math.PI/2,0,ang);gap.position.set((g0.x+g1.x)/2,.0038,(g0.z+g1.z)/2);gap.renderOrder=10;gap.material.depthTest=false}
  const label=hkAdd(textSprite(IN?(onLine?'IN  ON LINE':'IN'):'OUT  '+dtxt,IN?'#2fe070':'#ff4a4a'));label.position.set(h.x-nx*.3,.06,h.z-nz*.3);label.material.opacity=0;
  for(const p of PL)showPlayer(p,false);
  hkVirtual(true);
  M.hk={gballs,h,t0:now,curve,sb:L>0?Lb/L:.75,mark:false,said:false,nextClap:1.1,halo,trace,strip,ripple,gap,label,nx,nz,IN,dtxt,onLine};
  const sz=Math.sign(h.z)||1;camPos.set(-h.x*.5,9,h.z-sz*12);camLook.set(-h.x*.5,0,h.z*.4);
  noise(2.6,.08,420,.6);sfx.whoosh();
}
function updateHawk(){
  const h=M.hawk,k=M.hk;if(!k||!hawkTube)return;const u=now-k.t0;
  const s=clamp((u-.4)/2,0,1),e=1-Math.pow(1-s,2.2);
  k.gballs.forEach(m=>{const v=e-m.userData.u;m.material.opacity=v<0?0:Math.max(.18,.6-v*.9)});
  const dr=g=>Math.floor(g.index.count*e/6)*6;[hawkTube,k.halo,k.trace].forEach(m=>m.geometry.setDrawRange(0,dr(m.geometry)));
  const p=k.curve.getPointAt(e);Object.assign(ball,{x:p.x,y:p.y,z:p.z});prevB.x=p.x;prevB.y=p.y;prevB.z=p.z;
  // squash at impact
  const sq=Math.max(0,1-Math.abs(e-k.sb)*14);ballM.scale.set(1+.25*sq,1-.38*sq,1+.25*sq);
  if(e>=k.sb&&!k.mark){k.mark=true;k.markT=u;sfx.bounce(.8)}
  if(k.mark){const v=u-k.markT;hawkMesh.material.opacity=Math.min(.92,v*4);k.ripple.material.opacity=Math.max(0,.8-v*.9);k.ripple.scale.setScalar(.12+v*.55)}
  // line highlight + gap + label in the overhead close-up
  if(u>2.35&&!k.hideBall){k.hideBall=true;for(const g of k.gballs||[])if(Math.hypot(g.position.x-h.x,g.position.z-h.z)<.15)g.visible=false}   // close-up: only the ball's contact mark is judged, so the round ball is taken away
  if(u>2.5){const v=u-2.5,fo=Math.max(.25,1-v*1.2);hawkTube.material.opacity=fo;k.halo.material.opacity=0;k.trace.material.opacity=.45*fo;k.strip.material.opacity=.35+.25*Math.sin(v*7);if(k.gap)k.gap.material.opacity=Math.min(1,v*3);k.label.material.opacity=Math.min(1,(v-.3)*3)}
  // crowd claps along, faster and faster, until the verdict
  if(u>k.nextClap&&u<3.55){clap();k.nextClap=u+Math.max(.11,.5-(u-1.1)*.17)}
  if(u>3.6&&!k.said){k.said=true;const IN=k.IN;
    VW('hkVa',e=>e.textContent=IN?'IN':'OUT');VW('hkVb',e=>e.textContent=IN?(k.onLine?'ラインにかかっています':'コートの内側です'):'ラインまで '+k.dtxt+' 足りません');VW('hkV',e=>e.className='hkV '+(IN?'in':'out')+' on');
    if(h.verdict!==undefined){if(h.verdict){crowdRoar();sfx.applause(1.4)}else{sfx.ooh();sfx.applause(.5)}}else sfx.murmur()}
}
function endHawk(){hkClear();hkVirtual(false);for(const p of PL)showPlayer(p,true);document.body.classList.remove('hawk');VW('hkV',e=>e.className='hkV');M.hk=null;
  const h=M.hawk;M.hawk=null;
  if(h&&h.verdict!==undefined){const r=challengeResult(h);if(r==='serve'){M.replay=null;setupPoint();return}if(r==='award')return}
  afterPoint()}

