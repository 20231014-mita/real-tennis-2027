// ================================================================ motion: poses, kinetic-chain swings
// Channels (degrees unless noted):
// hy pelvis yaw · ty torso yaw over pelvis · tl lean · tr side bend · ay/ap/ar racket-arm yaw/pitch/roll · ae elbow · ev elbow vertical share
// wr/wy wrist pitch/yaw (racket lag) · lk left hand on racket (0..1) · lp/ly/le free left arm raise/yaw/elbow
// cr knee crouch 0..1 · st stance (+ left foot forward) · sw stance width · hl back heel lift · lift jump (m)
const CH=['hy','ty','tl','tr','ay','ap','ar','ae','ev','wr','wy','lk','lp','ly','le','cr','st','sw','hl','lift'];
const BASE={hy:0,ty:0,tl:5,tr:0,ay:-2,ap:52,ar:0,ae:70,ev:0,wr:-20,wy:55,lk:1,lp:10,ly:0,le:20,cr:.15,st:0,sw:.3,hl:0,lift:0};
const P_=o=>Object.assign({},BASE,o);
const POSE={idle:P_({}),ready:P_({tl:20,ap:43,ay:-2,ae:74,wr:-34,cr:.55,sw:.78}),
  serve:P_({tl:5,hy:38,ty:12,ay:14,ap:50,ae:52,wr:-26,wy:18,lk:0,lp:30,ly:0,le:50,cr:.12,st:.5,sw:.35}),
  tired:P_({tl:52,ty:0,ay:15,ap:72,ae:25,wr:-10,wy:20,lk:0,lp:-8,ly:-10,le:15,cr:.5,sw:.7}),
  cheer:P_({tl:2,ty:-10,ay:20,ap:66,ae:24,wr:0,wy:20,lk:0,lp:48,ly:-8,le:124,cr:.28,sw:.55})};
// Swing keyframes: t=0 backswing, .17 hips lead the forward swing, .3 contact, .5 early finish, .8 finish, 1 settle.
function keysFor(k,type){
  if(type==='volley'||type==='drop'){
    // compact punch: short take-back, firm contact, short finish
    const K=keysFor(k,'slice'),c=K[2].p,mix=(a,b,t)=>{const o={};for(const n of CH)o[n]=a[n]+(b[n]-a[n])*t;return o};
    const sh=type==='volley'?.32:.6;
    return K.map(kf=>({t:kf.t,p:kf===K[2]?Object.assign({},c,{cr:.6}):mix(c,kf.p,sh)}));
  }
  const sl=type==='slice',lob=type==='lob';
  if(k==='sv')return[
    {t:0,p:P_({hy:40,ty:38,tl:-18,tr:12,ay:90,ap:-5,ae:95,ev:1,wr:10,wy:0,lk:0,lp:172,ly:10,le:0,cr:.8,st:.45,sw:.4})},
    {t:.17,p:P_({hy:22,ty:25,tl:-8,tr:8,ay:70,ap:-25,ae:150,ev:1,wr:-40,wy:0,lk:0,lp:120,ly:-10,le:40,cr:.25,st:.45,lift:.12})},
    {t:.3,p:P_({hy:0,ty:0,tl:10,tr:-6,ay:5,ap:-96,ae:4,ev:1,wr:12,wy:0,lk:0,lp:55,ly:-25,le:70,cr:.05,st:.45,lift:.24})},
    {t:.5,p:P_({hy:-25,ty:-30,tl:30,ay:-30,ap:30,ae:30,ev:.3,wr:30,wy:10,lk:0,lp:20,ly:-45,le:90,cr:.25,st:.55,lift:.06})},
    {t:.8,p:P_({hy:-35,ty:-45,tl:28,ay:-42,ap:68,ae:30,ev:.3,wr:30,wy:10,lk:0,lp:15,ly:-30,le:60,cr:.5,st:.65,hl:.6})},
    {t:1,p:P_({hy:-20,ty:-20,tl:20,ay:-15,ap:45,ae:60,wy:30,lk:.3,cr:.45,st:.4})}];
  if(k==='fh'){const lo=sl?-38:lob?18:0,fin=sl?62:lob?-50:-16;return[
    {t:0,p:P_({hy:45,ty:52,tl:14,tr:-4,ay:100,ap:24+lo*.6,ae:40,wr:sl?5:-22,wy:10,lk:0,lp:72,ly:62,le:15,cr:.66,st:.35,sw:.8})},
    {t:.17,p:P_({hy:18,ty:42,tl:15,ay:112,ap:40+lo,ae:32,wr:sl?-5:-50,wy:20,lk:0,lp:55,ly:25,le:25,cr:.58,st:.38,sw:.8})},
    {t:.3,p:P_({hy:-6,ty:14,tl:17,tr:4,ay:80,ap:18,ar:sl?-25:0,ae:12,wr:0,wy:0,lk:0,lp:40,ly:-40,le:65,cr:.46,st:.38,sw:.8,lift:.02})},
    {t:.5,p:P_({hy:-26,ty:-24,tl:14,ay:16,ap:sl?44:lob?-22:2,ae:sl?22:52,wr:18,wy:0,lk:0,lp:30,ly:-62,le:95,cr:.42,st:.38,sw:.8,hl:.5})},
    {t:.8,p:P_({hy:-30,ty:sl?-15:-46,tl:12,ay:sl?-8:-46,ap:fin,ae:sl?36:112,ev:sl?0:.12,wr:24,wy:0,lk:sl?0:.35,lp:25,ly:-72,le:100,cr:.36,st:.35,sw:.8,hl:.8})},
    {t:1,p:P_({hy:-10,ty:-12,tl:15,ay:-8,ap:20,ae:85,wy:45,lk:.6,cr:.45,sw:.7,hl:.2})}]}
  // backhand: two-handed for drives and lobs, one-handed for the slice
  const two=!sl,lo=sl?-40:lob?18:0,fin=sl?58:lob?-48:-14;return[
    {t:0,p:P_({hy:-52,ty:-56,tl:14,tr:4,ay:-46,ap:28+lo*.6,ae:42,wr:sl?5:-20,wy:20,lk:two?1:0,lp:two?0:60,ly:two?0:-40,le:30,cr:.66,st:-.38,sw:.8})},
    {t:.17,p:P_({hy:-26,ty:-50,tl:15,ay:-58,ap:44+lo,ae:32,wr:sl?-5:-48,wy:25,lk:two?1:0,lp:two?0:45,ly:-70,le:20,cr:.58,st:-.4,sw:.8})},
    {t:.3,p:P_({hy:2,ty:-20,tl:17,tr:-4,ay:-50,ap:18,ar:sl?25:0,ae:14,wr:0,wy:10,lk:two?1:0,lp:two?0:30,ly:-125,le:10,cr:.46,st:-.4,sw:.8,lift:.02})},
    {t:.5,p:P_({hy:16,ty:18,tl:14,ay:-10,ap:sl?42:lob?-22:0,ae:sl?18:44,wr:18,wy:20,lk:two?1:0,lp:two?0:25,ly:-135,le:10,cr:.42,st:-.4,sw:.8,hl:.5})},
    {t:.8,p:P_({hy:22,ty:sl?10:58,tl:12,ay:sl?4:46,ap:fin,ae:sl?28:84,ev:sl?0:.2,wr:24,wy:20,lk:two?1:0,lp:two?0:20,ly:-140,le:15,cr:.36,st:-.38,sw:.8,hl:.8})},
    {t:1,p:P_({hy:8,ty:10,tl:15,ay:-10,ap:22,ae:85,wy:45,lk:.7,cr:.45,sw:.7,hl:.2})}];
}
// Catmull-Rom through the keyframes: continuous velocity through every key, so the swing never "snaps".
function sampleKeys(keys,s,o){
  let i=0;while(i<keys.length-2&&s>keys[i+1].t)i++;
  const a=keys[Math.max(0,i-1)].p,b=keys[i].p,c=keys[i+1].p,d=keys[Math.min(keys.length-1,i+2)].p;
  const u=clamp((s-keys[i].t)/(keys[i+1].t-keys[i].t),0,1),u2=u*u,u3=u2*u;
  for(const n of CH)o[n]=.5*((2*b[n])+(-a[n]+c[n])*u+(2*a[n]-5*b[n]+4*c[n]-d[n])*u2+(-a[n]+3*b[n]-3*c[n]+d[n])*u3);
  return o;
}
// called when the ball is struck: the running swing is at contact now and simply carries on into the follow-through
function swingHit(p,k,type='topspin'){
  const op=Math.hypot(p.vx,p.vz)>2.6||Math.hypot(ball.x-p.x,ball.z-p.z)>1.25,cp={x:ball.x,y:ball.y,z:ball.z};let w=p.sw;
  if(!w||w.hit||w.free||w.k!==k)w=newSwing(p,k,type,{s:.3});else if(w.type!==type&&(type==='volley'||type==='drop'||type==='slice')){w.type=type;w.keys=keysFor(k,type);p.swK=null}
  w.hit=true;w.free=false;w.s=.3;w.open=op;w.cp=cp}
// CPU players begin their swing so that it arrives together with the ball
function predictSwing(p){
  if(!p.ai||M.state!=='rally'||(p.sw&&!(p.sw.hit&&p.sw.s>.6)))return;
  if(p.brain.letGo||!p.brain.mine||!ball.live||ball.last!==-p.side)return;
  const m=meetBall(p);if(!m||m.t>.36)return;
  const type=m.b===0&&Math.abs(p.z)<7.5?'volley':'topspin';newSwing(p,swingKind(p,type,m),type,{tl:m.t,cp:m})}
const tmpPose={};
let PREP=null;
function targetPose(p){
  if(!PREP){PREP={};for(const k of['fh','bh']){const a=keysFor(k,'topspin')[0].p;PREP[k]={};for(const n of CH)PREP[k][n]=POSE.ready[n]+(a[n]-POSE.ready[n])*.72}}
  if(p.sw){const o=sampleKeys(p.sw.keys,p.sw.s,tmpPose);if(p.sw.open&&p.sw.k!=='sv'){o.st*=.15;o.sw=Math.max(o.sw,1);o.hy*=1.1}return o}
  if(M.state==='serve'&&M.server===p&&!M.toss)return POSE.serve;
  if(M.state==='serve'&&M.server===p&&M.toss){   // trophy pose, then the racket drops behind the back as the ball comes down
    const k=p.svK||(p.svK=keysFor('sv')),d=clamp((1.2-ball.vy)/3.2,0,.82);if(d<=0)return k[0].p;for(const n of CH)tmpPose[n]=k[0].p[n]+(k[1].p[n]-k[0].p[n])*d;tmpPose.lift=0;return tmpPose}
  if(M.state==='rally'&&ball.live&&ball.last===-p.side){
    // early unit turn towards the side the ball is coming to
    const f=fwd(p),c=-ball.vz*f,a=(ball.z-p.z)*f,tc=c>1?a/c:9;
    if(tc<.8&&ball.z*p.side>-3){const bx=ball.x+ball.vx*Math.max(0,tc);return PREP[(bx-p.x)*rightX(p)>=0?'fh':'bh']}
    return POSE.ready;
  }
  if(M.state==='over'||M.state==='change'){
    if(M.cheer===p&&now-M.overT<2.7)return POSE.cheer;
    if(M.cheer&&M.cheer.side!==p.side&&now-M.overT>.35&&now-M.overT<1.8)return POSE.tired;
    if((p.fat||0)>.45||(M.longRally&&now-M.overT>.5))return POSE.tired;
  }
  if(M.state==='serve'||M.state==='rally'||M.state==='feed')return POSE.ready;
  return POSE.idle;
}const RKC={black:[0x1a1a20,0xd8d8d8,0xf2f2f2],blue:[0x1f4fbf,0xf2f2f2,0x1d2f6b],red:[0xc4202c,0x18181d,0xf2f2f2],white:[0xececec,0x1aa0e0,0x1aa0e0]};
const _perm=new T.Matrix4().set(0,0,1,0, 1,0,0,0, 0,1,0,0, 0,0,0,1); // shape x->y (width), y->z (length), extrude z->x (face normal)
const strTex=canvasTex(256,336,(c,w,h)=>{c.save();c.beginPath();c.ellipse(w/2,h/2,w/2-1,h/2-1,0,0,7);c.clip();
  c.lineWidth=1.6;for(let i=1;i<=16;i++){const x=i*w/17;c.strokeStyle='rgba(240,240,225,.95)';c.beginPath();c.moveTo(x,0);c.lineTo(x,h);c.stroke()}
  for(let i=1;i<=19;i++){const y=i*h/20;c.strokeStyle='rgba(225,225,210,.9)';c.beginPath();c.moveTo(0,y);c.lineTo(w,y);c.stroke()}
  c.restore()});
const rkGeo=(()=>{const hw=.128,hl=.166,th=.0125,egg=(rx,ry,ccw)=>{const pts=[];for(let i=0;i<=64;i++){const a=(ccw?1:-1)*i/64*Math.PI*2,cs=Math.cos(a);pts.push(new T.Vector2(Math.sin(a)*rx*(1+.05*cs),cs*ry))}return pts};
  const sh=new T.Shape(egg(hw,hl,true));sh.holes.push(new T.Path(egg(hw-th,hl-th,false)));
  const g=new T.ExtrudeGeometry(sh,{depth:.019,bevelEnabled:true,bevelThickness:.002,bevelSize:.002,bevelSegments:2,curveSegments:48});
  g.translate(0,0,-.0095);g.applyMatrix4(_perm);g.translate(0,0,.452);g.computeVertexNormals();
  const sg=new T.PlaneGeometry(2*(hw-th)*1.02,2*(hl-th));sg.applyMatrix4(_perm);sg.translate(0,0,.452);return{frame:g,str:sg}})();
function buildRacket(){
  const g=new T.Group(),fr=new T.MeshPhysicalMaterial({color:0x1a1a20,roughness:.32,metalness:.25,clearcoat:1,clearcoatRoughness:.12}),acc=new T.MeshPhysicalMaterial({color:0xd8d8d8,roughness:.3,metalness:.3,clearcoat:.8,clearcoatRoughness:.15});
  const ring=new T.Mesh(rkGeo.frame,fr);ring.castShadow=true;g.add(ring);
  const st=new T.Mesh(rkGeo.str,new T.MeshStandardMaterial({map:strTex,transparent:true,side:T.DoubleSide,roughness:.55,depthWrite:false,alphaTest:.04}));g.add(st);
  // throat: two beams from the shaft into the head
  for(const sd of[-1,1]){const p0=[sd*.014,.135],p1=[sd*.07,.30],L=Math.hypot(p1[0]-p0[0],p1[1]-p0[1]);
    const b=new T.Mesh(new T.CylinderGeometry(.0085,.0085,L,8),acc);b.scale.x=1.7;b.rotation.x=Math.atan2(p1[1]-p0[1],p1[0]-p0[0])-Math.PI/2;
    b.rotation.order='XYZ';b.position.set(0,(p0[0]+p1[0])/2,(p0[1]+p1[1])/2);b.rotation.x=-Math.atan2(p1[0]-p0[0],p1[1]-p0[1])+Math.PI/2;b.castShadow=true;g.add(b)}
  const shaft=new T.Mesh(new T.CylinderGeometry(.013,.016,.04,8),fr);shaft.rotation.x=Math.PI/2;shaft.position.z=.13;g.add(shaft);
  // octagonal handle wrapped in overgrip, butt cap
  const ogT=canvasTex(32,128,(c,w,h)=>{c.fillStyle='#fff';c.fillRect(0,0,w,h);c.strokeStyle='rgba(0,0,0,.18)';c.lineWidth=2;for(let y=-40;y<h+40;y+=11){c.beginPath();c.moveTo(0,y);c.lineTo(w,y+9);c.stroke()}});
  const grip=new T.Mesh(new T.CylinderGeometry(.0165,.0155,.19,8),new T.MeshStandardMaterial({color:0xf2f2f2,roughness:.85,map:ogT}));grip.rotation.x=Math.PI/2;grip.position.z=.025;g.add(grip);
  const cap=new T.Mesh(new T.CylinderGeometry(.019,.019,.014,8),fr);cap.rotation.x=Math.PI/2;cap.position.z=-.072;g.add(cap);
  g.userData={fr,acc,grip:grip.material};return g;
}
// ================================================================ players: control rig, footwork, contact IK
// The pose channels drive a small invisible rig; the visible body is solved from it every frame.
function buildPlayer(p,proto,ch){
  const hu=new Human(proto,ch),R=hu.R,G=()=>new T.Group();
  const root=G();W.add(root);
  const pelvis=G();root.add(pelvis);
  const spine=G();spine.position.set(0,R.sp0-R.hc.y,0);spine.rotation.order='YXZ';pelvis.add(spine);
  const shR=G();shR.position.set(R.shX,R.shY,0);shR.rotation.order='YXZ';spine.add(shR);
  const elR=G();elR.position.z=R.arms[0].L1;elR.rotation.order='YXZ';shR.add(elR);
  const hand=G();hand.position.z=R.arms[0].L2;hand.rotation.order='YXZ';elR.add(hand);
  const shL=G();shL.position.set(-R.shX,R.shY,0);shL.rotation.order='YXZ';spine.add(shL);
  const elL=G();elL.position.y=-R.arms[1].L1;shL.add(elL);
  const rk=buildRacket();rk.matrixAutoUpdate=false;hu.g.add(rk);scene.add(hu.g);
  const cs=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:contactTex,transparent:true,depthWrite:false,opacity:.75}));cs.rotation.x=-Math.PI/2;cs.renderOrder=1;W.add(cs);
  const cs2=new T.Mesh(cs.geometry,cs.material);cs2.rotation.x=-Math.PI/2;cs2.renderOrder=1;W.add(cs2);
  Object.assign(p,{g:root,pelvis,spine,shR,elR,hand,shL,elL,hu,rk,cs:[cs,cs2],shirtM:hu.shirtM,head:{rotation:{x:0,y:0}}});
  p.pose=Object.assign({},POSE.idle);p.pv={};for(const c of CH)p.pv[c]=0;
  p.ft=[0,1].map(i=>({x:0,z:0,yaw:0,y:0,pitch:0,sw:false,u:0,dur:.2,fx:0,fz:0,fy:0,init:false}));
  p.gp=0;p.ox=p.oz=p.oy=0;p.ovx=p.ovz=0;p.pelY=R.hc.y;p.look={y:0,x:0};p.wc=0;
}
function disposePlayer(p){if(!p.hu)return;W.remove(p.g);p.cs.forEach(c=>W.remove(c));p.cs[0].material.dispose();p.hu.dispose();p.hu=null}
function showPlayer(p,v){if(p.hu){p.hu.g.visible=v;p.g.visible=v;p.cs.forEach(c=>c.visible=v)}}
const sm01=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)},angD=a=>Math.atan2(Math.sin(a),Math.cos(a));
// where the racket meets the ball: predicted while the swing is under way, the real spot once it was hit
const contactPoint=p=>p.sw?p.sw.cp:null;
function footStep(p,F,i,tx,tz,tyaw,dur){F.sw=true;F.u=0;F.dur=dur;F.fx=F.x;F.fz=F.z;F.fy=F.yaw;F.p0=F.sp||0;F.y0=F.y;F.tx=undefined}
// ---- feet: each foot stays planted on the court until it steps; steps are timed by speed and stance changes
function updFeet(p,dt,th,pose,sp,air,stX,stZ){
  const co=Math.cos(th),si=Math.sin(th),run=clamp((sp-1.2)/4.5,0,1),moving=sp>.45&&air<.02;
  const hw=(.1+.19*pose.sw)*(1-run*.55),st=pose.st*.62*(1-run),f=.8+.46*Math.pow(sp,.7),Tc=1/f,beta=.6-.28*run;
  const mvYaw=sp>.5?Math.atan2(p.vx,p.vz):th;let dy=angD(mvYaw-th);if(Math.abs(dy)>1.9)dy=angD(dy+Math.PI);   // feet point along the run (or straight back)
  const fy=th+clamp(dy,-1.1,1.1)*run+pose.hy*D2R*.45*(1-run);
  const want=i=>{const s=i?-1:1,lx=s*hw,lz=(i?1:-1)*st;return[p.x+stX+lx*co+lz*si,p.z+stZ-lx*si+lz*co,fy+s*.16*(1-run)]};
  const Fs=p.ft;
  if(moving){
    if(!p.mvg){p.mvg=true;const d=[0,1].map(i=>{const F=Fs[i];return(F.x-p.x)*p.vx+(F.z-p.z)*p.vz});p.gp=(d[0]<d[1]?beta:beta+.5)%1}
    p.gp=(p.gp+dt*f)%1;
  }else p.mvg=false;
  Fs.forEach((F,i)=>{
    const w=want(i);
    if(!F.init||Math.hypot(F.x-p.x,F.z-p.z)>1.9){F.x=w[0];F.z=w[1];F.yaw=w[2];F.y=0;F.sw=false;F.init=true}
    if(air>.02){const k=1-Math.exp(-dt*12);F.x+=(w[0]-F.x)*k;F.z+=(w[1]-F.z)*k;F.yaw+=angD(w[2]-F.yaw)*k;F.y*=Math.exp(-dt*9);F.pitch+=(.7-F.pitch)*k;F.sw=false;F.air=true;return}
    if(F.air){F.air=false;F.pitch=.2}
    const o=Fs[1-i],ph=(p.gp+i*.5)%1,d=Math.hypot(F.x-w[0],F.z-w[1]);
    if(!F.sw){
      if(moving){if(ph>=beta&&ph<beta+.35)footStep(p,F,i,0,0,0,(1-beta)*Tc*clamp((1-ph)/(1-beta),.45,1));
        else if(d>.68&&!o.sw)footStep(p,F,i,0,0,0,.18)}
      else{const tol=p.sw?.13:.07;
        if((d>tol||Math.abs(angD(F.yaw-w[2]))>.5)&&(!o.sw||o.u>.55)&&(d>=Math.hypot(o.x-want(1-i)[0],o.z-want(1-i)[1])-.02||o.sw))footStep(p,F,i,0,0,0,p.sw?.13:clamp(.15+d*.14,.15,.26));
        else if(p.adj>.4&&!o.sw&&now-(p.lastTap||0)>.17&&p.tapN!==i){p.lastTap=now;p.tapN=i;footStep(p,F,i,0,0,0,.14)}}
      F.pitch+=(0-F.pitch)*(1-Math.exp(-dt*25));F.y*=Math.exp(-dt*22);if(F.y<.001)F.y=0;
    }
    if(F.sw){
      F.u=Math.min(1,F.u+dt/F.dur);const u=F.u,rem=(1-u)*F.dur,lead=moving?rem+beta*Tc*.46:rem;
      const gx=w[0]+p.vx*lead,gz=w[1]+p.vz*lead,e=u*u*u*(u*(6*u-15)+10);
      if(F.tx===undefined){F.tx=gx;F.tz=gz}else{const k=1-Math.exp(-dt*26*(1-u)*(1-u));F.tx+=(gx-F.tx)*k;F.tz+=(gz-F.tz)*k}const tx=F.tx,tz=F.tz;
      F.x=F.fx+(tx-F.fx)*e;F.z=F.fz+(tz-F.fz)*e;F.yaw=F.fy+angD(w[2]-F.fy)*e;
      const fore=dy<1.9&&moving?1:0;
      F.y=Math.sin(Math.PI*u)*(.035+.05*clamp(sp/5,0,1))+run*fore*.26*Math.pow(Math.sin(Math.PI*Math.pow(u,.6)),2)*(1-.85*sm01(.42,.78,u));
      F.y+=(F.y0||0)*Math.pow(1-u,3);
      F.pitch=run*fore*(1.15*sm01(0,.28,u)*(1-sm01(.3,.85,u))-.28*sm01(.6,.95,u))+(1-run)*.28*Math.sin(Math.PI*u);F.pitch+=((F.p0||0)-F.pitch)*(1-sm01(0,.38,u));
      if(u>=1){F.sw=false;F.y=0;if(CUR_SURF==='clay'&&sp>2.5)footPrint(F.x,F.z,F.yaw);if(p.ctrl&&sp>2)sfxAt(F.x,F.z,()=>sfx.step(.3+run*.5))}
    }
  });
}
const _r=i=>V3(),_S=V3(),_E=V3(),_Wr=V3(),_Er=V3(),_h=V3(),_n=V3(),_hc=V3(),_nc=V3(),_d1=V3(),_d2=V3(),_pol=V3(),_hp=V3(),_ank=V3(),_kn=V3(),_hx=V3(),_an=V3(),_G=V3(),_t=V3(),_o=V3(),_fw=V3(),_rt=V3(),_qT=new T.Quaternion(),_qP=new T.Quaternion(),_qS=new T.Quaternion(),_qL=new T.Quaternion(),_HX=V3(1,0,0),_cr=V3();
const wq=(o,out)=>{_mA.copy(o.matrixWorld).multiply(SX);return out.setFromRotationMatrix(_mA)};
const axis=(o,k,out)=>out.setFromMatrixColumn(o.matrixWorld,k).normalize();
function animPlayer(p,dt){
  if(!p.hu||!p.hu.g.visible)return;
  driveSwing(p,dt);
  const tgt=targetPose(p),pose=p.pose,vel=p.pv,h0=Math.min(dt,.05);
  if(p.sw){
    // the pose sits exactly on the swing curve; whatever the body was doing before melts away as a smooth offset
    const key=p.sw.keys;if(p.swK!==key){p.swK=key;p.of=p.of||{};p.ov=p.ov||{};for(const n of CH){p.of[n]=pose[n]-tgt[n];p.ov[n]=vel[n]}}
    const om=p.sw.hit||p.sw.free?19:clamp(4.6/Math.max(.05,p.sw.tl===null?.3:p.sw.tl+p.sw.el),17,42),n_=Math.max(1,Math.ceil(h0*om/.3)),h=h0/n_;
    for(const n of CH){let o=p.of[n],v=p.ov[n];for(let k=0;k<n_;k++){v+=(-om*om*o-2*om*v)*h;o+=v*h}p.of[n]=o;p.ov[n]=v;const q=tgt[n]+o;if(h0>0)vel[n]=clamp((q-pose[n])/h0,-1400,1400);pose[n]=q}
  }else{
    p.swK=null;const om=p.ctrl?15:12.5,ze=.95,n_=Math.max(1,Math.ceil(h0*om/.25)),h=h0/n_;
    for(let k=0;k<n_;k++)for(const n of CH){vel[n]+=(om*om*(tgt[n]-pose[n])-2*ze*om*vel[n])*h;pose[n]+=vel[n]*h}
  }
  const hu=p.hu,R_=hu.R,sp=Math.hypot(p.vx,p.vz),f=fwd(p),rx=rightX(p),run=clamp((sp-1.2)/4.5,0,1);
  if(p.hop>0)p.hop=Math.max(0,p.hop-dt);
  const vF=p.vz*f,vS=p.vx*rx;
  const adj=!p.sw&&M.state==='rally'&&ball.live&&ball.last===-p.side&&sp<1.2&&ball.z*p.side>-5?1:0;
  p.adj=(p.adj||0)+(adj-(p.adj||0))*Math.min(1,dt*10);
  const walkTurn=(M.state==='walk'||M.state==='intro')&&sp>.5?Math.atan2(p.vx*rx,p.vz*f):null;
  // run side-on when sprinting wide, otherwise shuffle facing the net; turn back for the stroke
  const wantOff=walkTurn!==null?walkTurn:(!p.sw&&sp>3)?clamp(vS/p.max,-1,1)*(.5+.75*sm01(3,5.5,sp))*Math.min(1,Math.abs(vS)/(Math.abs(vF)+.01)):0;
  p.yawOff+=angD(wantOff-p.yawOff)*(1-Math.exp(-dt*(p.ctrl?10:6.5)));
  const th=(p.side<0?0:Math.PI)+p.yawOff;
  // ---- body offset: lunge / lean so the racket really reaches the ball
  const cp=contactPoint(p),s=p.sw?p.sw.s:0;let wOff=0,wCon=0;
  if(cp&&Math.hypot(cp.x-p.x,cp.z-p.z)<2.9){wOff=sm01(-.08,.2,s)*(1-sm01(.36,.9,s));wCon=sm01(.07,.285,s)*(1-sm01(.32,.6,s))}
  if(!p.sw)wOff=0;
  const tx=(p.wx0||0)*wOff,tz=(p.wz0||0)*wOff,ty=(p.wy0||0)*wOff,oo=p.sw&&p.sw.s<.34?26:9;
  for(const[a,v,t]of[['ox','ovx',tx],['oz','ovz',tz]]){const ac=oo*oo*(t-p[a])-2*oo*p[v];p[v]+=ac*Math.min(dt,.03);p[a]+=p[v]*Math.min(dt,.03)}
  p.oy+=(ty-p.oy)*(1-Math.exp(-dt*18));
  const lowBall=cp&&p.sw?clamp(.75-cp.y,0,.6)*wOff:0;
  // ---- airborne: split step, jump smash, serve drive
  const hopY=p.hop>0?Math.sin(Math.PI*(1-p.hop/.28))*.1:0,jump=(p.jy||0)+Math.max(0,pose.lift-.05)+Math.max(0,p.oy);
  const air=Math.max(hopY,jump);
  const sl=p.slide||0,cr=clamp(pose.cr+sl*.3+lowBall*.9+Math.hypot(p.ox,p.oz)*.35,0,1.15);
  updFeet(p,dt,th,Object.assign(_ps,pose,{sw:pose.sw+sl*.5+Math.hypot(p.ox,p.oz)*.5}),sp,air,p.ox*.55,p.oz*.55);
  // ---- pelvis: height from crouch, lowered until both planted feet are in reach (heels lift first)
  const co=Math.cos(th),si=Math.sin(th);
  const lean0=pose.tl+run*9*Math.sign(vF*Math.cos(p.yawOff)+vS*Math.sin(p.yawOff)||1);
  const back=Math.sin(lean0*D2R)*.2+cr*.05,px=p.x+p.ox-si*back,pz=p.z+p.oz-co*back;
  const waiting=!p.sw&&sp<.4&&(M.state==='rally'||(M.state==='serve'&&M.server!==p));
  const bob=(p.aS||0)*.035*Math.cos((p.aph||0)*4*Math.PI+.6)+(waiting?.013*Math.sin(now*7+p.side):0)+Math.sin(now*1.7+p.side)*.003;
  let H=R_.hc.y-.012-cr*.25*(1-.7*run*(p.sw?.3:1))-run*.035+bob;
  const hy=(pose.hy+7*(p.aS||0)*Math.sin((p.aph||0)*2*Math.PI))*D2R,pyaw=th+hy,pc=Math.cos(pyaw),ps=Math.sin(pyaw);
  p.ft.forEach((F,i)=>{const L=R_.legs[i],hx=-L.hip.x,hpx=px+hx*pc,hpz=pz-hx*ps,d=Math.hypot(F.x-hpx,F.z-hpz),mx=(L.L1+L.L2)*.992;F.allow=Math.sqrt(Math.max(.16,mx*mx-d*d))+L.ah;if(!F.sw&&air<.02)H=Math.min(H,F.allow+.1)});
  p.pelY+=(H-p.pelY)*(1-Math.exp(-dt*(H<p.pelY?30:15)));if(dt===0)p.pelY=H;
  const pelY=p.pelY+air;
  // ---- control rig
  p.g.position.set(px,0,pz);p.g.rotation.y=th;
  p.pelvis.position.set(0,pelY,0);
  p.pelvis.rotation.set(cr*.12,hy,clamp(-vS*1.1,-6,6)*D2R*(1-run*.5)+(p.aS||0)*.05*Math.sin((p.aph||0)*2*Math.PI));
  const accF=dt>0?((p.vz-(p.pvz||0))*f)/Math.max(dt,1e-3):0;if(dt>0){p.pvz=p.vz;p.leanA=(p.leanA||0)+(clamp(accF*.8,-9,9)-(p.leanA||0))*(1-Math.exp(-dt*5))}
  const breath=(p.fat||0)>.3||M.longRally?Math.sin(now*4.2)*(1.2+2.4*(p.fat||0)):Math.sin(now*1.6)*.6;
  const reachLean=clamp(((p.ox*rx)*Math.cos(0))*34,-26,26),reachF=clamp(p.oz*f*26,-10,24)+lowBall*34;
  p.spine.rotation.set((lean0+breath+(p.leanA||0)+reachF)*D2R,(pose.ty-12*(p.aS||0)*Math.sin((p.aph||0)*2*Math.PI))*D2R,(pose.tr-clamp(vS*1.3,-9,9)-reachLean)*D2R);
  // arm swing: fades in and out, and its phase glides to the legs' phase instead of jumping when a run starts
  const aS=p.sw?0:run;p.aS=(p.aS||0)+(aS-(p.aS||0))*(1-Math.exp(-dt*9));{const d=((p.gp-(p.aph||0))%1+1.5)%1-.5;p.aph=(p.aph||0)+d*(1-Math.exp(-dt*14))+(p.mvg?dt*(.8+.42*Math.pow(sp,.7))*Math.exp(-dt*14):0)}
  const carry=p.aS,ap=Math.sin(p.aph*2*Math.PI);
  p.shR.rotation.set((pose.ap+carry*(24-22*ap))*D2R,(pose.ay+carry*6)*D2R,pose.ar*D2R);
  p.elR.rotation.set(-pose.ae*pose.ev*D2R,-pose.ae*(1-pose.ev)*D2R,0);
  p.hand.rotation.set(pose.wr*D2R,pose.wy*D2R,0);
  p.shL.rotation.set((-pose.lp+ap*44*p.aS)*D2R,pose.ly*D2R,-.14);p.elL.rotation.x=-(pose.le+62*p.aS)*D2R;
  p.g.updateMatrixWorld(true);
  solveBody(p,dt,{cp,wCon,th,f,rx,run,air,pelY,pyaw});
}
const _ps={},_cT=V3(),_cH=V3(),_cN=V3(),_cq=new T.Quaternion();
// how the racket must be held when it meets the ball (_cH along the racket, _cN out of the palm) and where the wrist has to be (_cT)
function contactFrame(p,c,A,k,typ){const cy=c.cp.y,R_=p.hu.R,sl=typ==='slice'||typ==='drop'||typ==='volley';
  if(k==='sv'){_cH.set(0,.97,0).addScaledVector(_fw,.22).addScaledVector(_rt,.1);_cN.copy(_fw).addScaledVector(_UP,-.12)}
  else{const sd=k==='fh'?1:-1,ht=clamp((cy-1.02)*.85+(sl?.28:.02),-.78,.75);_cH.copy(_rt).multiplyScalar(sd*.95).addScaledVector(_UP,ht).addScaledVector(_fw,.16);_cN.copy(_fw).addScaledVector(_UP,sl?.25:-.06).multiplyScalar(sd)}
  _cH.normalize();_cN.addScaledVector(_cH,-_cN.dot(_cH)).normalize();frameRot(_cq,A.h0,A.pn,_cH,_cN);
  _cT.set(-c.cp.x,c.cp.y,c.cp.z).addScaledVector(_cH,-.427).sub(_t.copy(A.palm).applyQuaternion(_cq));
  // how far the whole body has to move so that arm + racket reach comfortably (from where the shoulder will be at contact)
  const low=clamp(.8-cy,0,.7),sx=k==='bh'?.02:k==='sv'?.12:.2;_t.set(-p.x,k==='sv'?R_.shY+R_.sp0+.06:R_.shY+R_.sp0-.16-low*.62,p.z).addScaledVector(_rt,sx).addScaledVector(_fw,.16+low*.1);
  _o.subVectors(_cT,_t);const l=_o.length(),mx=(A.L1+A.L2)*(k==='sv'?.985:.94),mn=(A.L1+A.L2)*.5,ex=l>mx?l-mx:l<mn?l-mn:0;_o.multiplyScalar(ex/Math.max(l,1e-4));
  p.wx0=clamp(-_o.x,-.85,.85);p.wz0=clamp(_o.z,-.6,.6);p.wy0=k==='sv'?clamp(_o.y,0,.3):0}
function solveBody(p,dt,c){
  const hu=p.hu,R_=hu.R,q=hu.q,P=hu.P,b=P.bi,pose=p.pose,inst=dt===0;
  // ---- trunk
  wq(p.pelvis,_qP);wq(p.spine,_qS);
  q[0].copy(_qP);q[b.Spine].copy(_qP).slerp(_qS,.34);q[b.Spine1].copy(_qP).slerp(_qS,.7);q[b.Spine2].copy(_qS);
  _hc.setFromMatrixPosition(p.pelvis.matrixWorld);
  hu.hips.copy(P.head[0]).sub(R_.hc).applyQuaternion(_qP).add(_hc);hu.pos[0].copy(hu.hips);
  for(const n of['Spine','Spine1','Spine2','Neck'])hu.fkOne(b[n]);
  // ---- head: eyes on the ball (or on the opponent / score between points)
  {const hp=hu.pos[b.Neck],foc=(M.state==='over'||M.state==='walk'||M.state==='title'||M.state==='intro')?(p.lookAt||null):ballW;
   _t.set(0,0,1).applyQuaternion(_qS);const ty=Math.atan2(_t.x,_t.z);let yw=0,pt=.06;
   if(foc){const dx=-foc.x-hp.x,dz=foc.z-hp.z,dy=foc.y-hp.y-.12,d=Math.hypot(dx,dz);yw=d>.15?clamp(angD(Math.atan2(dx,dz)-ty),-1.25,1.25):0;pt=clamp(-Math.atan2(dy,Math.max(.4,d)),-.95,.62)}
   const k=inst?1:1-Math.exp(-dt*11);p.look.y+=(yw-p.look.y)*k;p.look.x+=(pt-p.look.x)*k;
   _qL.setFromEuler(_eu.set(p.look.x,ty+p.look.y,0,'YXZ'));
   const sr=_qT.copy(_qS).slerp(_qL,.9);q[b.Head].copy(sr);q[b.Neck].copy(_qS).slerp(_qL,.45)}
  // ---- contact frame and the last centimetres: the whole body shifts so the strings really touch the ball
  const A=R_.arms[0],B=R_.arms[1];_fw.set(0,0,c.f);_rt.set(-c.rx,0,0);
  const clav=(Ar,d)=>{const e=clamp((d.y+.3)*.42,0,.55),pr=clamp(_t.set(0,0,1).applyQuaternion(_qS).dot(d)*.3,-.18,.3);
    _qT.setFromEuler(_eu.set(0,-Ar.sg*pr,Ar.sg*e,'YXZ'));q[Ar.cl].copy(_qS).multiply(_qT);hu.fkOne(Ar.cl);return hu.fkOne(Ar.up)};
  const k=p.sw?p.sw.k:'fh',typ=p.sw?p.sw.type:'',w=c.wCon;
  if(c.cp){contactFrame(p,c,A,k,typ);axis(p.shR,2,_d1);_S.copy(clav(A,_d1));
    if(w>0){_t.subVectors(_cT,_S);const l=_t.length(),ex=Math.min(.45,l-(A.L1+A.L2)*.99);if(ex>0){_t.multiplyScalar(ex/l*w);hu.hips.add(_t);_hc.add(_t);hu.pos[0].copy(hu.hips);for(const n of['Spine','Spine1','Spine2','Neck'])hu.fkOne(b[n])}}}
  // ---- legs
  p.ft.forEach((F,i)=>{const L=R_.legs[i];
    _hp.copy(L.hip).applyQuaternion(_qP).add(_hc);
    const yawW=-F.yaw,cy=Math.cos(yawW),sy=Math.sin(yawW),bl=L.ball.z,dv=L.ah-L.bh;
    let pitch=F.pitch,by=F.y+c.air;
    // heel comes up when the leg would be too short, and when pushing off the back foot
    const wantA=c.pelY-(F.allow-L.ah)-L.ah-by;if(wantA>0)pitch=Math.max(pitch,Math.asin(clamp(wantA/bl,0,.9)));
    const front=(i?pose.st:-pose.st);if(front<-.12&&!F.sw)pitch=Math.max(pitch,pose.hl*.85);
    F.sp=pitch;
    // ankle = ball of the foot + rotated offset
    const cpf=Math.cos(pitch),spf=Math.sin(pitch),fwdA=-bl*cpf+dv*spf,upA=bl*spf+dv*cpf,base=pitch>0?L.bh:L.bh-bl*spf*.0;
    const bx=-F.x+sy*bl,bz=F.z+cy*bl;
    if(pitch>=0)_ank.set(bx+sy*fwdA,by+base+upA,bz+cy*fwdA);else _ank.set(-F.x,by+L.ah+.0,F.z);
    const kyaw=yawW*.55+(-c.pyaw)*.45+angD(yawW+c.pyaw)*0;const mid=-c.pyaw+angD(yawW+c.pyaw)*.55+(i?-1:1)*-.1;
    _pol.set(Math.sin(mid),.12,Math.cos(mid));_hx.set(Math.cos(mid),0,-Math.sin(mid));
    Human.ik(_hp,_ank,L.L1,L.L2,_pol,_kn,_an);
    _d1.subVectors(_kn,_hp);_d2.subVectors(_an,_kn);
    frameRot(q[L.up],L.d1,_HX,_d1,_hx);frameRot(q[L.lo],L.d2,_HX,_d2,_hx);
    q[L.ft].setFromEuler(_eu.set(pitch,yawW-L.yaw0,0,'YXZ'));
    q[L.toe].setFromEuler(_eu.set(F.sw||c.air>.03?pitch*.7:Math.min(0,pitch),yawW-L.yaw0,0,'YXZ'));
    const sh=p.cs[i],hh=clamp(1-(by+Math.max(0,F.y))*3,0,1);sh.visible=hu.g.visible;sh.position.set(F.x+Math.sin(F.yaw)*.07,.006+i*.0008,F.z+Math.cos(F.yaw)*.07);sh.rotation.z=F.yaw;sh.scale.set(.3*(1.3-.3*hh),.52*(1.3-.3*hh),1);sh.visible=sh.visible&&hh>.15;
  });
  // ---- racket arm
  axis(p.shR,2,_d1);axis(p.elR,2,_d2);
  _S.copy(clav(A,_d1));
  _Er.copy(_S).addScaledVector(_d1,A.L1);_Wr.copy(_Er).addScaledVector(_d2,A.L2);
  const tau=.5;axis(p.hand,2,_t);axis(p.hand,1,_o);_h.copy(_t).multiplyScalar(Math.cos(tau)).addScaledVector(_o,Math.sin(tau));axis(p.hand,0,_n).negate();
  _pol.copy(_Er).sub(_t.copy(_S).add(_Wr).multiplyScalar(.5));if(_pol.lengthSq()>1e-6)_pol.normalize();
  if(c.cp){_hc.copy(_cH);_nc.copy(_cN);const target=_cT;
    _Wr.lerp(target,w);_h.lerp(_hc,w).normalize();
    if(_n.dot(_nc)<-.2&&w<.5)_n.lerp(_nc,w*1.2);else _n.lerp(_nc,w);
    _t.copy(_UP).multiplyScalar(k==='sv'?-.1:-.75).addScaledVector(_fw,k==='bh'?.2:-.45).addScaledVector(_rt,k==='sv'?.8:k==='fh'?.25:.15);_pol.lerp(_t.normalize(),w)
  }else{p.wx0=p.wz0=p.wy0=0}
  if(!p.sw){p.wx0=p.wz0=p.wy0=0}
  _n.addScaledVector(_h,-_n.dot(_h));if(_n.lengthSq()<1e-5)_n.set(0,0,1);_n.normalize();
  Human.ik(_S,_Wr,A.L1,A.L2,_pol,_E,_an);_Wr.copy(_an);
  const limb=(Ar,S,E,Wp,qh,ease)=>{_d1.subVectors(E,S);_d2.subVectors(Wp,E);_cr.crossVectors(_d1,_d2).multiplyScalar(1/(Ar.L1*Ar.L2));const m=_cr.length();
    if(m>1e-4){_cr.multiplyScalar(1/m);const kk=inst?1:clamp(m*5,.02,1)*ease;Ar.n.lerp(_cr,kk).normalize()}
    frameRot(q[Ar.up],Ar.d1,Ar.n0,_d1,Ar.n);frameRot(q[Ar.lo],Ar.d2,Ar.n0,_d2,Ar.n);
    // share the wrist's twist with the forearm
    _qL.copy(q[Ar.lo]).invert().premultiply(qh);_d2.normalize();const pr=_qL.x*_d2.x+_qL.y*_d2.y+_qL.z*_d2.z;let tw=2*Math.atan2(pr,_qL.w);tw=angD(tw);
    _qL.setFromAxisAngle(_d2,tw*.5);q[Ar.lo].premultiply(_qL);q[Ar.hd].copy(qh)};
  frameRot(_qH,A.h0,A.pn,_h,_n);
  limb(A,_S,_E,_Wr,_qH,1);
  _G.copy(A.palm).applyQuaternion(_qH).add(_Wr);          // centre of the grip
  curl(hu,A,1);
  // racket follows the hand
  setRacket(p,_h,_n,_G);
  // ---- left arm: free, on the racket throat / handle, or holding the ball before the toss
  _hx.copy(_h);_nc.copy(_n).negate();
  _d1.setFromMatrixColumn(p.shL.matrixWorld,1).negate().normalize();_d2.setFromMatrixColumn(p.elL.matrixWorld,1).negate().normalize();
  const S2=clav(B,_d1);_S.copy(S2);_Er.copy(_S).addScaledVector(_d1,B.L1);_Wr.copy(_Er).addScaledVector(_d2,B.L2);
  let gw=clamp(pose.lk*(1-(p.aS||0)*.95),0,1);const serveHold=M.state==='serve'&&M.server===p&&!M.toss;if(serveHold)gw=0;
  _pol.copy(_Er).sub(_t.copy(_S).add(_Wr).multiplyScalar(.5));if(_pol.lengthSq()>1e-6)_pol.normalize();
  // relaxed hand continues the forearm
  limb0(B,_d1,_d2,q,_qH);
  if(gw>.01){const gt=p.sw&&p.sw.k==='bh'&&p.sw.s<.9?.115:.2;p.gz=(p.gz===undefined?gt:p.gz)+(gt-(p.gz===undefined?gt:p.gz))*(inst?1:1-Math.exp(-dt*16));const gz=p.gz;frameRot(_qT,B.h0,B.pn,_hx,_nc);_qH.slerp(_qT,gw);
    _t.copy(_G).addScaledVector(_hx,gz).sub(_o.copy(B.palm).applyQuaternion(_qT));_Wr.lerp(_t,gw);_pol.lerp(_t.copy(_UP).multiplyScalar(-.8).addScaledVector(_rt,-.55),gw)}
  p.hb=(p.hb||0)+((serveHold?1:0)-(p.hb||0))*(inst?1:1-Math.exp(-dt*10));
  if(p.hb>.01&&M.server===p){_d2.set(-.15*c.rx*-1,-.25,c.f).normalize();_hc.set(0,1,0);   // palm up under the ball
    frameRot(_qT,B.f0,B.pn,_d2,_hc);p.hy=!(p.hy>0)||p.hb<.05||inst?Math.max(.98,ballW.y):p.hy+(Math.max(.98,Math.min(1.42,ballW.y))-p.hy)*(1-Math.exp(-dt*26));_t.set(-ballW.x,p.hy,ballW.z).sub(_o.copy(B.palm).applyQuaternion(_qT)).addScaledVector(_UP,-.02);_Wr.lerp(_t,p.hb);_qH.slerp(_qT,p.hb)}
  Human.ik(_S,_Wr,B.L1,B.L2,_pol,_E,_an);_Wr.copy(_an);
  limb(B,_S,_E,_Wr,_qH,.6);curl(hu,B,Math.max(gw,M.cheer===p&&M.state==='over'&&now-M.overT<2.7?1.4:0),p.hb);
  // ---- loose cloth and hair lag behind the body
  {_t.set(-p.vx-( p.ovx||0)*.6,0,p.vz+(p.ovz||0)*.6);const wv=_t.multiplyScalar(-.034);wv.y=clamp(Math.hypot(p.vx,p.vz)*.006+c.air*.25+Math.sin(p.gp*12.566)*.012*c.run,0,.1);
   const spin=(pose.hy-(p.phy||0))/Math.max(dt,.004);p.phy=pose.hy;wv.x+=clamp(-spin*.00006,-.05,.05)*Math.cos(now*9);
   if(wv.length()>.15)wv.setLength(.15);const kk=1-Math.exp(-dt*9);hu.sv.lerp(wv,kk);hu.uS.value.copy(hu.sv).applyQuaternion(_qT.copy(q[0]).invert())}
  // ---- face
  {const F=hu.face,e=p.sw&&p.sw.s>.12&&p.sw.s<.55?1:0,win=M.cheer===p&&(M.state==='over')?1:(M.state==='end'&&M.winner===p.side?1:0);
   F.effort+=((e?.9:(p.fat||0)*.25)-F.effort)*(1-Math.exp(-dt*(e?22:6)));F.smile+=((win?1:M.state==='title'?.3:.06)-F.smile)*(1-Math.exp(-dt*5));
   F.nb-=dt;if(F.nb<0)F.nb=1.5+Math.random()*3.5;F.blink=F.nb<.14?Math.sin(F.nb/.14*Math.PI):Math.max(0,F.blink-dt*12)}
  hu.apply();
}
function setRacket(p,h,n,g){_fx.copy(n).negate();_fy.crossVectors(h,_fx);p.rk.matrix.makeBasis(_fx,_fy,h).setPosition(g.x-h.x*.025,g.y-h.y*.025,g.z-h.z*.025);p.rk.matrixWorldNeedsUpdate=true}
// put a recorded pose back on a player (replays)
function poseFromSnap(p,a,b,u){const hu=p.hu;if(!hu||a.length!==b.length)return;hu.unsnap(a,b,u);const A=hu.R.arms[0],q=hu.q[A.hd];_h.copy(A.h0).applyQuaternion(q);_n.copy(A.pn).applyQuaternion(q);_G.copy(A.palm).applyQuaternion(q).add(hu.pos[A.hd]);setRacket(p,_h,_n,_G);
  hu.R.legs.forEach((L,i)=>{const s=p.cs[i],f=hu.pos[L.toe],an=hu.pos[L.ft],hh=clamp(1-(f.y-.03)*3,0,1),yw=Math.atan2(-(f.x-an.x),f.z-an.z);s.position.set(-(f.x*.6+an.x*.4),.006+i*.0008,f.z*.6+an.z*.4);s.rotation.z=yw;s.scale.set(.3*(1.3-.3*hh),.52*(1.3-.3*hh),1);s.visible=hh>.15})}
const _qH=new T.Quaternion(),_eu=new T.Euler();
function limb0(Ar,d1,d2,q,out){_cr.crossVectors(d1,d2);if(_cr.lengthSq()<1e-4)_cr.copy(Ar.n);_cr.normalize();frameRot(out,Ar.d2,Ar.n0,d2,_cr)}
// fingers: g = 0 relaxed … 1 wrapped round the handle; o = open, holding the ball
function curl(hu,Ar,g,o=0){const qh=hu.q[Ar.hd],sg=Math.sign(Ar.h0.dot(Ar.ca))||1;_cr.copy(Ar.ca).lerp(_t.copy(Ar.h0).multiplyScalar(sg),Math.min(1,g)*(g>1.1?.15:.6)).normalize();
  const fist=g>1.1,a=fist?[0,82,172,236]:[0,(8+44*g)*(1-o*.3),(22+92*g)*(1-o*.2),(34+122*g)*(1-o*.2)];
  for(const[i,j]of Ar.fingers){_qL.setFromAxisAngle(_cr,a[j]*D2R);hu.q[i].copy(qh).multiply(_qL)}
  if(fist)_t.copy(Ar.ca);else _t.copy(Ar.f0).negate().lerp(Ar.ca,.3).normalize();Ar.th.forEach((i,j)=>{_qL.setFromAxisAngle(_t,fist?(30+j*34)*D2R:Ar.sg*(6+g*(20+j*16))*D2R);hu.q[i].copy(qh).multiply(_qL)})}
