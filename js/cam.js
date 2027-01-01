// ================================================================ cameras
let camPos=new T.Vector3(),camLook=new T.Vector3(0,0,2),snapCam=true,shake=0,hitStop=0,FOCUS=null;
const _cv=new T.Vector3();
function handheld(a){const t=now;cam.position.x+=a*(Math.sin(t*1.9)*.6+Math.sin(t*4.7+1)*.25);cam.position.y+=a*(Math.sin(t*2.3+2)*.5+Math.sin(t*5.9)*.2)}
function camUpdate(dt){
  const a=innerWidth/innerHeight;FOCUS=null;cam.up.set(0,1,0);
  cam.aspect=a;const portrait=a<1;
  if(M.state==='title'||M.state==='end'){
    // hero shot: the chosen player (or the winner) in the empty-handed calm before the match
    const p=M.state==='end'&&M.winner>0&&!isChal()?C:H,m2=$('ov').classList.contains('m2'),t=now*.16,an=Math.sin(t)*.5+.35,f=p.side<0?0:Math.PI;
    const D=portrait?(m2?2.5:3.5):2.9,tx=-p.x,tz=p.z,dir=f+an;
    const sx=portrait?0:-.62;   // leave room for the menu on wide screens
    camPos.set(tx+Math.sin(dir)*D,1.32+Math.sin(now*.21)*.1,tz+Math.cos(dir)*D);
    const rx=Math.cos(dir),rz=-Math.sin(dir);camLook.set(tx+rx*sx,portrait?(m2?1.0:.62):1.22,tz+rz*sx);
    cam.fov=portrait?44:34;cam.updateProjectionMatrix();cam.position.copy(camPos);cam.lookAt(camLook);handheld(.008);FOCUS={d:D,a:.9};snapCam=true;return}
  cam.fov=44;
  if(M.state==='replay'&&M.rpl&&M.rpl.cuts[M.rpl.ci]){
    const R2=M.rpl,c=R2.cuts[R2.ci],bx=-ball.x,by=ball.y,bz=ball.z;let px,py,pz,lx=bx,ly=Math.max(.5,by*.8),lz=bz,fov=44,k=1-Math.exp(-dt*5);
    const hp=PL.find(p=>p.side===R2.hs)||H;
    if(c.cam==='side'){px=R2.side*9.2;py=1.7;pz=clamp(bz*.8,-13,13);fov=30}
    else if(c.cam==='chase'){if(!R2.pb)R2.pb={x:bx,z:bz+R2.hs};const dx=bx-R2.pb.x,dz=bz-R2.pb.z,dl=Math.hypot(dx,dz);if(dl>.02)R2.dir={x:dx/dl,z:dz/dl};const d=R2.dir||{x:0,z:-R2.hs};R2.pb={x:bx,z:bz};px=bx-d.x*3.2;py=by+.6;pz=bz-d.z*3.2;fov=50;k=1-Math.exp(-dt*8);ly=by}
    else if(c.cam==='orbit'){const u=clamp((R2.rt-c.t0)/(c.t1-c.t0),0,1),a0=R2.hs<0?Math.PI:0,ang=a0+(-1.7+3.1*u),wx=-hp.x;px=wx+Math.sin(ang)*3.7;pz=hp.z+Math.cos(ang)*3.7;py=1.25;lx=wx;ly=1.12;lz=hp.z;fov=40;k=1}
    else if(c.cam==='hero'){const f=-R2.hs;px=-hp.x+(R2.side)*1.5;pz=hp.z+f*4.6;py=.75;lx=-hp.x;ly=1.15;lz=hp.z;fov=27;k=1-Math.exp(-dt*4)}
    else{const wx=-c.bx,tr=-R2.hs;px=wx+(wx>0?-1.5:1.5);py=.22;pz=c.bz+tr*1.9;fov=38;ly=Math.max(.12,by*.9);k=1-Math.exp(-dt*10)}
    if(R2.snap){camPos.set(px,py,pz);camLook.set(lx,ly,lz);R2.snap=false}
    else{camPos.x+=(px-camPos.x)*k;camPos.y+=(py-camPos.y)*k;camPos.z+=(pz-camPos.z)*k;const kl=Math.min(1,k*1.6);camLook.x+=(lx-camLook.x)*kl;camLook.y+=(ly-camLook.y)*kl;camLook.z+=(lz-camLook.z)*kl}
    cam.fov=portrait?Math.min(75,fov*1.45):fov;cam.updateProjectionMatrix();cam.position.copy(camPos);cam.lookAt(camLook);if(c.cam!=='orbit')handheld(.02);
    const fx=c.cam==='side'||c.cam==='orbit'||c.cam==='hero'?_cv.set(-hp.x,1.1,hp.z):_cv.set(bx,by,bz);FOCUS={d:cam.position.distanceTo(fx),a:c.cam==='side'?.5:c.cam==='chase'?.35:.85};snapCam=true;return}
  if(M.state==='over'&&M.closeup&&M.cheer&&now-M.overT>.5){
    const p=M.cheer,f=fwd(p),k=1-Math.exp(-dt*2.2),el=now-M.overT,D=3.3-el*.16,L=portrait?.25:.7;
    const want=new T.Vector3(-(p.x+rightX(p)*L*1.5),1.3,p.z+f*D);if(!M.cuCut){M.cuCut=true;camPos.copy(want);camLook.set(-p.x,1.32,p.z)}camPos.lerp(want,k);camLook.lerp(_cv.set(-p.x,1.34,p.z),k*1.8);
    cam.fov=portrait?42:27;cam.updateProjectionMatrix();cam.position.copy(camPos);cam.lookAt(camLook);handheld(.012);FOCUS={d:cam.position.distanceTo(_cv.set(-p.x,1.3,p.z)),a:1};CS1.snap=true;return}
  M.cuCut=false;
  if(M.state==='hawk'){
    const h=M.hawk,k=M.hk,t=k?now-k.t0:9,u=clamp((t-.3)/2.1,0,1),e=u*u*(3-2*u),sz=Math.sign(h.z)||1,wx=-h.x;
    const A=new T.Vector3(wx*.3,6.5,h.z-sz*20),B=new T.Vector3(wx+(wx>0?-1.1:1.1),.62,h.z-sz*2.3);camPos.copy(A).lerp(B,e);camLook.set(wx*(.5+.5*e),Math.max(0,ball.y*.5*(1-e)),h.z*(.4+.6*e));
    let fov=(a<1.3?Math.min(80,2*Math.atan(Math.tan(35.5*D2R)/a)/D2R):44)-12*e;
    if(k&&t>2.5){const v=clamp((t-2.5)/.9,0,1),f=v*v*(3-2*v),C2p=new T.Vector3(wx+k.nx*.35,2.1,h.z-k.nz*.35-sz*.2);camPos.lerp(C2p,f);camLook.lerp(new T.Vector3(wx,0,h.z),f);fov=fov+(40-fov)*f}
    cam.fov=Math.max(28,fov);cam.updateProjectionMatrix();cam.position.copy(camPos);cam.lookAt(camLook);snapCam=true;return}
  if(splitOn())return;
  broadcastCam(cam,CS1,H,dt,a,false);
  if(shake>0){cam.position.x+=Math.sin(now*90)*shake*.2;cam.position.y+=Math.cos(now*77)*shake*.2;shake=Math.max(0,shake-dt*.8);cam.lookAt(camLook)}
}
// TV camera behind a player's baseline (or a low chase view). Works for either end of the court.
const cam2=new T.PerspectiveCamera(44,1,.2,420),CS1={pos:camPos,look:camLook,snap:true},CS2={pos:new T.Vector3(),look:new T.Vector3(),snap:true};
function broadcastCam(c,st,p,dt,aspect,flip,split){
  const s=p.side,portrait=aspect<1,wide=M.dbl?1:0,low=OPT.cam==='low'&&!split;let gx,gz,ty,lzg,ly,fov,lk=.35,kp=6.5;
  const back=clamp(Math.abs(p.z)-HL+.5,0,2.4);
  if(low){gx=clamp(p.x*.86+ball.x*.05,-7,7);const pz=Math.max(6.5,Math.abs(p.z));gz=s*(Math.min(pz+(portrait?6.2:5.4),19.1));ty=portrait?3.5:2.75;lzg=-s*(portrait?5:7);ly=portrait?.1:.55;fov=portrait?66:50;lk=.55;kp=7.5}
  else if(split){gx=clamp(p.x*.45+ball.x*.15,-3.5,3.5);gz=s*(18.6+back*.5+wide);ty=8.6+wide*.6;ly=-1.4;lzg=-s*2;fov=aspect<1.3?Math.min(80,2*Math.atan(Math.tan(35.5*D2R)/aspect)/D2R):44}
  else if(portrait){gx=clamp(p.x*.5+ball.x*.12,-3.5,3.5);gz=s*(20.4+back*.8+wide*1.5);ty=8.8+wide*.8;ly=-2.3;lzg=-s*2.2;fov=clamp(2*Math.atan(Math.tan(27*D2R)/aspect)/D2R,50,77)}
  else{gx=clamp(p.x*.42+ball.x*.14,-3.2,3.2);gz=s*(25.4+back*.7+wide*1.6);ty=8.3+wide*.9;ly=.55;lzg=-s*1.1;fov=aspect<1.5?clamp(2*Math.atan(Math.tan(28*D2R)/aspect)/D2R,35,60):35.5}
  c.aspect=aspect;c.fov=fov;c.updateProjectionMatrix();
  lzg+=-s*clamp(ball.live?-s*ball.z*.05:0,-.7,.7);
  const tx=-gx,tlx=tx*lk;if(snapCam){CS1.snap=CS2.snap=true;snapCam=false}
  if(st.snap){st.pos.set(tx,ty,gz);st.look.set(tlx,ly,lzg);st.snap=false}
  else{const k=1-Math.exp(-dt*kp),kl=1-Math.exp(-dt*5);st.pos.x+=(tx-st.pos.x)*k;st.pos.y+=(ty-st.pos.y)*k;st.pos.z+=(gz-st.pos.z)*k;st.look.x+=(st.pos.x*lk-st.look.x)*kl;st.look.y+=(ly-st.look.y)*kl;st.look.z+=(lzg-st.look.z)*kl}
  c.position.set(st.pos.x+Math.sin(now*.53)*.03,st.pos.y+Math.sin(now*.71)*.022,st.pos.z);c.up.set(0,flip?-1:1,0);c.lookAt(st.look);
  if(split)c.setViewOffset(1000,1000,0,flip?-170:170,1000,1000);else if(c.view&&c.view.enabled)c.clearViewOffset();
}
const splitOn=()=>M.mode==='2p'&&['serve','rally','over','walk','change'].includes(M.state);
function phantomHidden(){if(ball.sp!=='phantom'||!ball.live||ball.bounces>0)return false;const d=ball.phZ1-ball.phZ0;if(Math.abs(d)<.5)return false;const u=(ball.z-ball.phZ0)/d;return u>.07&&u<.95}
let ballSquash=-9;
// true size up close; from the TV camera it is drawn a little larger so it reads on any screen
function ballVisFor(c){const b=ballW,hk=M.state==='hawk';ballG.visible=!phantomHidden()&&M.state!=='title'&&M.state!=='end'&&!(hk&&M.hk&&M.hk.hideBall);
  const d=Math.hypot(-b.x-c.position.x,b.y-c.position.y,b.z-c.position.z),vis=hk?1:clamp(d*Math.tan(c.fov*D2R/2)/3.1,1,2.6);
  ballG.position.set(b.x,Math.max(BV*Math.min(vis,1.5),b.y),b.z);const sp=Math.hypot(ball.vx,ball.vy,ball.vz);
  let st=1;if(ball.live&&sp>8&&M.state!=='replay'){_vd.set(ball.vx,ball.vy,ball.vz).normalize();ballG.quaternion.setFromUnitVectors(_vz,_vd);st=1+clamp(sp*.0042/(2*BV*vis),0,1.5)}
  ballG.scale.set(vis,vis,vis*st);const sq=hk?0:Math.max(0,1-(now-ballSquash)/.07);if(sq>0&&ball.y<.25){ballG.quaternion.identity();ballG.scale.set(vis*(1+.22*sq),vis*(1-.3*sq),vis*(1+.22*sq))}
  return vis}
function renderViews(dt){
  camUpdate(dt);if(window.__dbgCam){const f=window.__dbgCam(cam);if(f)FOCUS=f}const split=splitOn(),Wd=innerWidth,Ht=innerHeight,portrait=Ht>Wd,B=document.body.classList;
  B.toggle('split',split);B.toggle('cu',M.state==='over'&&!!M.closeup&&!!M.cuCut);B.toggle('land',!portrait);B.toggle('p2flip',split&&portrait&&touch);if(split)mirrorHud();
  const duo=M.mode==='2p'&&(M.state==='replay'||M.state==='hawk');B.toggle('duo',duo);B.toggle('flip2',duo&&portrait&&touch);
  if(!split){for(const c of[cam,cam2])if(c.view&&c.view.enabled)c.clearViewOffset()}
  const r1=portrait?[0,0,1,.5]:[0,0,.5,1],r2=portrait?[0,.5,1,.5]:[.5,0,.5,1],as=portrait?Wd/(Ht/2):(Wd/2)/Ht;
  if(duo){cam.aspect=as;cam.updateProjectionMatrix();cam2.fov=cam.fov;cam2.aspect=as;cam2.position.set(clamp(2*camLook.x-cam.position.x,-9.4,9.4),cam.position.y,clamp(2*camLook.z-cam.position.z,-19.2,19.2));cam2.up.set(0,portrait&&touch?-1:1,0);cam2.lookAt(camLook.x,camLook.y,camLook.z);cam2.updateProjectionMatrix();
    if(!window.__norender)FX.render([{cam,rect:r1},{cam:cam2,rect:r2}],null,ballVisFor);cam2.up.set(0,1,0);return}
  if(split){broadcastCam(cam,CS1,H,dt,as,false,true);broadcastCam(cam2,CS2,C,dt,as,portrait&&touch,true);if(!window.__norender)FX.render([{cam,rect:r1},{cam:cam2,rect:r2}],null,ballVisFor);return}
  ballVisFor(cam);if(!window.__norender)FX.render([{cam,rect:[0,0,1,1]}],FOCUS,ballVisFor);
}
if(window.visualViewport)visualViewport.addEventListener('resize',resize);
addEventListener('orientationchange',()=>setTimeout(resize,250));
for(const e of['gesturestart','gesturechange','gestureend'])document.addEventListener(e,e=>e.preventDefault(),{passive:false});
document.addEventListener('touchmove',e=>{if(e.touches.length>1||!e.target.closest('#ov'))e.preventDefault()},{passive:false});
document.addEventListener('dblclick',e=>e.preventDefault(),{passive:false});
ren.domElement.addEventListener('webglcontextlost',e=>e.preventDefault(),false);
addEventListener('resize',resize);resize();
