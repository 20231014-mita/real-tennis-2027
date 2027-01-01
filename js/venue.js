// ================================================================ stadium (Ariake-style centre court)
const concrete=canvasTex(512,512,(g,w,h)=>{g.fillStyle='#8d9096';g.fillRect(0,0,w,h);for(let i=0;i<2600;i++){const v=Math.random();g.fillStyle=`rgba(${v<.5?'20,22,26':'235,238,242'},${.02+.05*Math.random()})`;const r=1+Math.random()*26*Math.random();g.beginPath();g.ellipse(Math.random()*w,Math.random()*h,r*2.5,r,Math.random()*3,0,7);g.fill()}
  for(let i=0;i<14000;i++){g.fillStyle=Math.random()<.5?'rgba(0,0,0,.09)':'rgba(255,255,255,.08)';g.fillRect(Math.random()*w,Math.random()*h,1.5,1.5)}for(let i=0;i<40;i++){g.fillStyle='rgba(20,20,24,.06)';g.fillRect(Math.random()*w,0,2+Math.random()*7,h*Math.random())}});
concrete.wrapS=concrete.wrapT=T.RepeatWrapping;
const logoTex=canvasTex(1024,256,(g,w,h)=>{g.clearRect(0,0,w,h);g.font='900 168px "Arial Black","Noto Sans JP",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle='#fff';g.fillText('ARIAKE',w/2,h/2+8);
  const im=g.getImageData(0,0,w,h),d=im.data;for(let i=3;i<d.length;i+=4)if(d[i])d[i]*=.72+.28*Math.random();g.putImageData(im,0,0)});
const LOGOS=[];for(const sd of[-1,1]){const m=new T.Mesh(new T.PlaneGeometry(5.2,1.3),lit(new T.MeshStandardMaterial({map:logoTex,color:0xdfe6ea,transparent:true,opacity:.8,roughness:.6,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2})));m.rotation.x=-Math.PI/2;m.rotation.z=sd>0?0:Math.PI;m.scale.x=-1;m.position.set(0,.002,sd*(HL+3.5));W.add(m);LOGOS.push(m)}
const venueStart=W.children.length;
const BOWL={ax:10.4,az:19.4,r:6.5,tiers:24,dep:.85,rise:.42,y0:1.3};
// Points around a rounded rectangle (offset d outward), with outward normals.
function rr(ax,az,r,d,n=10){const out=[];
  for(const[sx,sz,a0]of[[1,1,90],[1,-1,0],[-1,-1,-90],[-1,1,-180]])for(let i=0;i<=n;i++){const a=(a0-90/n*i)*D2R,c=Math.cos(a),s=Math.sin(a);out.push({x:sx*(ax-r)+(r+d)*c,z:sz*(az-r)+(r+d)*s,c,s})}
  out.push(out[0]);return out}
// Strip mesh between two rings (pa at height ya, pb at height yb); u runs along the ring in metres / uLen.
function band(pa,pb,ya,yb,m,uLen,shadow,vLen){const pos=[],uv=[],idx=[];let s=0;const vh=vLen?Math.hypot(yb-ya,pa[0].x-pb[0].x,pa[0].z-pb[0].z)/vLen:1;
  for(let i=0;i<pa.length;i++){if(i)s+=Math.hypot(pa[i].x-pa[i-1].x,pa[i].z-pa[i-1].z);pos.push(pa[i].x,ya,pa[i].z,pb[i].x,yb,pb[i].z);uv.push(s/uLen,0,s/uLen,vh);if(i){const a=(i-1)*2;idx.push(a,a+2,a+1,a+1,a+2,a+3)}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
  const me=new T.Mesh(g,m);me.receiveShadow=true;me.castShadow=!!shadow;W.add(me);return me}
const stdM=(o)=>lit(new T.MeshStandardMaterial(Object.assign({side:T.DoubleSide},o)));
const riserM=stdM({map:concrete,color:0x8a8e96,roughness:.92}),treadM=stdM({map:concrete,color:0xa2a6ad,roughness:.9});
for(let t=0;t<BOWL.tiers;t++){const y=BOWL.y0+t*BOWL.rise,p0=rr(BOWL.ax,BOWL.az,BOWL.r,t*BOWL.dep),p1=rr(BOWL.ax,BOWL.az,BOWL.r,(t+1)*BOWL.dep);band(p0,p0,y,y+BOWL.rise,riserM,4,false,4);band(p0,p1,y+BOWL.rise,y+BOWL.rise,treadM,4,false,4)}
// ---- seats, stairways and ten thousand people
const CROWDU={tA:{value:tex('tex/crowd.webp')},uCheer:{value:0},uT:{value:0},uSunC:{value:new T.Color()},uAmb:{value:new T.Color()},uSunD:{value:new T.Vector3()},uNight:{value:0},fogC:{value:scene.fog.color}};
let NCROWD=0;
{const seats=[],ppl=[],steps=[];const AIS=11.2;
  for(let t=0;t<BOWL.tiers;t++){const ring=rr(BOWL.ax,BOWL.az,BOWL.r,(t+.5)*BOWL.dep,14),y=BOWL.y0+(t+1)*BOWL.rise;let base=0,tot=0;for(let i=1;i<ring.length;i++)tot+=Math.hypot(ring[i].x-ring[i-1].x,ring[i].z-ring[i-1].z);
    const na=Math.round(tot/AIS),sp=tot/na;let u=.25;
    for(let i=1;i<ring.length;i++){const a=ring[i-1],b=ring[i],L=Math.hypot(b.x-a.x,b.z-a.z);
      while(u<L){const k=u/L,x=a.x+(b.x-a.x)*k,z=a.z+(b.z-a.z)*k,nc=a.c+(b.c-a.c)*k,ns=a.s+(b.s-a.s)*k,sd=(base+u)%sp,yaw=Math.atan2(-nc,-ns);
        if(sd>1.25){seats.push([x,y,z,yaw]);if(Math.random()<(t<14?.95:.86))ppl.push([x,y,z,yaw])}else if(sd<.56)steps.push([x+nc*-.2*0+(b.x-a.x)/L*.35,y,z+(b.z-a.z)/L*.35,yaw]);
        u+=.55}
      u-=L;base+=L}}
  const o=new T.Object3D();
  // seat shell: back + folded pan, curved a little
  const sg=new T.BufferGeometry();{const P=[],I=[];const q=(a,b,c,d)=>{const n=P.length/3;P.push(...a,...b,...c,...d);I.push(n,n+1,n+2,n,n+2,n+3)};
    const w=.23;q([-w,.36,-.16],[w,.36,-.16],[w,.82,-.26],[-w,.82,-.26]);q([w,.36,-.2],[-w,.36,-.2],[-w,.82,-.3],[w,.82,-.3]);q([-w,.82,-.26],[w,.82,-.26],[w,.82,-.3],[-w,.82,-.3]);q([-w,.42,.24],[w,.42,.24],[w,.4,-.16],[-w,.4,-.16]);q([-w,.34,.24],[w,.34,.24],[w,.42,.24],[-w,.42,.24]);
    sg.setAttribute('position',new T.Float32BufferAttribute(P,3));sg.setIndex(I);sg.computeVertexNormals()}
  const sm=new T.InstancedMesh(sg,lit(new T.MeshStandardMaterial({color:0xffffff,roughness:.42,side:T.DoubleSide})),seats.length),c=new T.Color();
  seats.forEach((s,i)=>{o.position.set(s[0],s[1],s[2]);o.rotation.set(0,s[3],0);o.updateMatrix();sm.setMatrixAt(i,o.matrix);c.setHex(0x1b3f7a).multiplyScalar(.85+.3*Math.random());sm.setColorAt(i,c)});sm.frustumCulled=false;W.add(sm);
  const st=new T.InstancedMesh(new T.BoxGeometry(1.05,.21,.42),stdM({map:concrete,color:0xb4b7bd,roughness:.9}),steps.length);steps.forEach((s,i)=>{o.position.set(s[0],s[1]+.1,s[2]);o.rotation.set(0,s[3],0);o.translateZ(-.2);o.updateMatrix();st.setMatrixAt(i,o.matrix)});st.frustumCulled=false;W.add(st);
  const nose=new T.InstancedMesh(new T.BoxGeometry(1.05,.02,.05),mat(0xd8b92c,.7),steps.length);steps.forEach((s,i)=>{o.position.set(s[0],s[1]+.215,s[2]);o.rotation.set(0,s[3],0);o.translateZ(.0);o.updateMatrix();nose.setMatrixAt(i,o.matrix)});nose.frustumCulled=false;W.add(nose);
  // people: photographed from the real 3D bodies at three angles and three poses
  NCROWD=ppl.length;const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-.57,0,0,.57,0,0,.57,1.9,0,-.57,1.9,0],3));g.setIndex([0,1,2,0,2,3]);
  const A=new Float32Array(NCROWD*4),B=new Float32Array(NCROWD*4);ppl.forEach((p,i)=>{A.set(p,i*4);B.set([Math.floor(Math.random()*24),Math.random(),Math.random(),.72+.4*Math.random()],i*4)});
  g.setAttribute('iA',new T.InstancedBufferAttribute(A,4));g.setAttribute('iB',new T.InstancedBufferAttribute(B,4));g.instanceCount=NCROWD;
  const cm=new T.ShaderMaterial({uniforms:Object.assign({},CROWDU,LU),side:T.DoubleSide,
    vertexShader:`attribute vec4 iA,iB;uniform float uCheer,uT;varying vec2 vU;varying vec3 wp;varying float vR,vY;varying vec2 vQ;
      void main(){vec4 b=modelMatrix*vec4(iA.xyz,1.);vec3 F=normalize((modelMatrix*vec4(sin(iA.w),0.,cos(iA.w),0.)).xyz);vec2 V=normalize(cameraPosition.xz-b.xz);
        float cr=F.z*V.x-F.x*V.y,dt=F.x*V.x+F.z*V.y,an=abs(atan(cr,dt));float ai=an<.37?0.:an<1.08?1.:2.;
        float on=step(iB.y*.92+.04,uCheer);float stand=on*step(.62,iB.z);float cl=on*(1.-stand)*step(.5,fract(uT*(3.4+iB.z)+iB.y*7.));float po=stand>.5?2.:cl>.5?1.:0.;
        float id=iB.x*9.+po*3.+ai,cx=mod(id,20.),cy=floor(id/20.);vec2 uv=vec2(position.x/1.14+.5,position.y/1.9);if(cr<0.)uv.x=1.-uv.x;
        vU=vec2((cx+.01+uv.x*.98)*102./2048.,((cy+1.)-.005-uv.y*.99)*170./2048.);
        vec3 R=vec3(V.y,0.,-V.x);float s=.94+.12*iB.z;wp=b.xyz+R*position.x*s+vec3(0.,.2+position.y*s+stand*.04*abs(sin(uT*(5.+iB.y*3.)+iB.y*20.))+sin(uT*.7+iB.y*40.)*.004,0.)+F*.05;
        vR=iB.y;vY=iB.w;vQ=position.xy;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
    fragmentShader:`uniform sampler2D tA;uniform vec3 uSunC,uAmb,uSunD,fogC;uniform float uT,uNight;varying vec2 vU,vQ;varying vec3 wp;varying float vR,vY;\n`+ROOF_GLSL+`
      float hh(float x){return fract(sin(x*91.17)*4375.85);}
      void main(){vec4 c=texture2D(tA,vU,-.6);if(c.a<.5)discard;float l=dot(c.rgb,vec3(.33));vec3 a=mix(vec3(l),c.rgb,.78)*vY;
        {float mx=max(c.r,max(c.g,c.b)),mn=min(c.r,min(c.g,c.b)),wh=smoothstep(.38,.7,mn)*(1.-smoothstep(.12,.3,(mx-mn)/max(mx,.01)));float k=floor(fract(vR*57.3)*8.);
          vec3 tc=k<2.?vec3(.95):k<3.?vec3(.35,.5,.75):k<4.?vec3(.8,.35,.3):k<5.?vec3(.3,.33,.4):k<6.?vec3(.85,.72,.4):k<7.?vec3(.45,.62,.5):vec3(.75,.6,.68);a*=mix(vec3(1.),tc,wh*.9);}
        float rs=roofSun(wp,uSunD);vec3 col=a*(uAmb*skyVis(wp)*(.72+.28*smoothstep(.2,1.3,vQ.y))+uSunC*rs);
        if(uNight>.5){float k=floor(uT*9.);if(hh(vR*311.+k)>.99985)col+=vec3(9.)*exp(-dot(vQ-vec2(.05,.95),vQ-vec2(.05,.95))*130.);}
        float d=length(cameraPosition-wp);col=mix(col,fogC,smoothstep(70.,420.,d)*.6);gl_FragColor=vec4(col,1.);}`});
  const me=new T.Mesh(g,cm);me.frustumCulled=false;W.add(me);window.CROWDM=me}
function crowdLight(){const a=AMBC;CROWDU.uSunC.value.setHex(a.col).multiplyScalar(a.int*.21);CROWDU.uSunD.value.copy(SUN);CROWDU.uNight.value=AMBK==='night'?1:0;
  CROWDU.uAmb.value.setRGB(...(AMBK==='day'?[.52,.6,.72]:AMBK==='eve'?[.5,.43,.5]:AMBK==='night'?[.085,.09,.11]:[.2,.21,.23]))}
// ---- front wall, rails, ribbon board
const topY=BOWL.y0+BOWL.tiers*BOWL.rise,outD=BOWL.tiers*BOWL.dep;
band(rr(BOWL.ax,BOWL.az,BOWL.r,outD),rr(BOWL.ax,BOWL.az,BOWL.r,outD),topY,topY+3.4,stdM({map:concrete,color:0x50545c,roughness:.9}),6,false,6);
const F_='"Arial Black","Helvetica Neue","Noto Sans JP",sans-serif';
const adTex=canvasTex(4096,256,(g,w,h)=>{g.fillStyle='#0c2347';g.fillRect(0,0,w,h);const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'rgba(255,255,255,.05)');gr.addColorStop(1,'rgba(0,0,0,.25)');g.fillStyle=gr;g.fillRect(0,0,w,h);
  g.textBaseline='middle';const ws=[['ARIAKE',118],['有明テニスの森',104],['CENTER COURT',92],['TOKYO',118]];let x=60;const gap=(w-ws.reduce((s,[t,z])=>{g.font='900 '+z+'px '+F_;return s+g.measureText(t).width},0))/ws.length;for(const[t,z]of ws){g.font='900 '+z+'px '+F_;g.fillStyle='#eef2f5';g.fillText(t,x,h/2-6);x+=g.measureText(t).width+gap}
  for(let i=0;i<w;i+=512){g.fillStyle='rgba(0,0,0,.35)';g.fillRect(i,0,3,h)}g.fillStyle='#d9dde2';g.fillRect(0,0,w,5);for(let i=0;i<500;i++){g.fillStyle='rgba(0,0,0,.08)';g.fillRect(Math.random()*w,h-Math.random()*60,3+Math.random()*16,2)}});
adTex.wrapS=T.RepeatWrapping;
const pw=rr(BOWL.ax,BOWL.az,BOWL.r,-.02);
const adMat=stdM({map:adTex,roughness:.5});band(pw,pw,0,BOWL.y0,adMat,20.6);
band(rr(BOWL.ax,BOWL.az,BOWL.r,-.06),rr(BOWL.ax,BOWL.az,BOWL.r,.12),BOWL.y0,BOWL.y0,mat(0xc9ccd1,.5,.3),4);
{const rail=(d,y,r=.018)=>{const p=rr(BOWL.ax,BOWL.az,BOWL.r,d,8).slice(0,-1).map(q=>new T.Vector3(q.x,y,q.z));const m=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(p,true,'catmullrom',0),160,r,5,true),mat(0xd4d7db,.3,.8));W.add(m)};
 rail(.05,BOWL.y0+.95);rail(.05,BOWL.y0+.6,.011);const ps=rr(BOWL.ax,BOWL.az,BOWL.r,.05,8);let acc=0;for(let i=1;i<ps.length;i++){const a=ps[i-1],b=ps[i],L=Math.hypot(b.x-a.x,b.z-a.z);while(acc<L){const k=acc/L,m=new T.Mesh(new T.CylinderGeometry(.016,.016,.95,6),mat(0xd4d7db,.3,.8));m.position.set(a.x+(b.x-a.x)*k,BOWL.y0+.475,a.z+(b.z-a.z)*k);W.add(m);acc+=1.9}acc-=L}}
const ledTex=canvasTex(2048,64,(g,w,h)=>{g.fillStyle='#03060d';g.fillRect(0,0,w,h);g.font='900 40px '+F_;g.textBaseline='middle';let x=10;const ws=['ARIAKE CENTER COURT','有明テニスの森','GAME, SET, MATCH','TOKYO'];for(let i=0;x<w-300;i++){g.fillStyle=['#e9f2ff','#dff14a','#8fc6ff','#e9f2ff'][i%4];g.fillText(ws[i%4],x,h/2+2);x+=g.measureText(ws[i%4]).width+90}
  g.fillStyle='rgba(0,0,0,.35)';for(let y=0;y<h;y+=3)g.fillRect(0,y,w,1);for(let q=0;q<w;q+=3)g.fillRect(q,0,1,h)});ledTex.wrapS=T.RepeatWrapping;
const ledM=new T.MeshBasicMaterial({map:ledTex,side:T.DoubleSide});ledM.color.setScalar(1.2);
{const q=rr(ROOF.hx,ROOF.hz,ROOF.r,.02);const L=band(q,q,ROOF.y-.95,ROOF.y-.15,ledM,22);L.receiveShadow=false}
// ---- roof: dark ribbed soffit, white ring, arches, parked leaves, floodlight banks
const roofY=ROOF.y,roofIn=rr(ROOF.hx,ROOF.hz,ROOF.r,0),roofOut=rr(BOWL.ax,BOWL.az,BOWL.r,outD+1.5);
const roofTex=canvasTex(512,512,(g,w,h)=>{g.fillStyle='#565c66';g.fillRect(0,0,w,h);for(let y=0;y<h;y+=32){g.fillStyle=y%64?'#4a505a':'#616874';g.fillRect(0,y,w,29)}g.fillStyle='#8b929d';for(let x=0;x<w;x+=128){g.fillRect(x,0,9,h)}g.strokeStyle='#a5acb6';g.lineWidth=5;for(let x=0;x<w;x+=128){g.beginPath();g.moveTo(x,0);g.lineTo(x+64,h/2);g.lineTo(x+128,0);g.moveTo(x,h);g.lineTo(x+64,h/2);g.lineTo(x+128,h);g.stroke()}});
roofTex.wrapS=roofTex.wrapT=T.RepeatWrapping;
band(roofIn,roofOut,roofY,roofY+.9,stdM({map:roofTex,roughness:.7,metalness:.2}),9,false,9);
band(roofIn,roofIn,roofY-.15,roofY+1.1,mat(0xe4e8ec,.4,.2),10);
const lampM=new T.MeshBasicMaterial({color:0xffffff}),lampGlow=canvasTex(128,128,(g)=>{const r=g.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.12,'rgba(255,255,255,.55)');r.addColorStop(.4,'rgba(255,255,255,.1)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,128,128)});
const glowM=new T.SpriteMaterial({map:lampGlow,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.5});
{const q=rr(ROOF.hx,ROOF.hz,ROOF.r,.5,6);const hm=mat(0x24272d,.5,.4);const pts=[];let acc=1.5;for(let i=1;i<q.length;i++){const a=q[i-1],b=q[i],L=Math.hypot(b.x-a.x,b.z-a.z);while(acc<L){const k=acc/L;pts.push([a.x+(b.x-a.x)*k,a.z+(b.z-a.z)*k]);acc+=3.1}acc-=L}
  const im=new T.InstancedMesh(new T.BoxGeometry(.52,.3,.05),lampM,pts.length*3),hs=new T.InstancedMesh(new T.BoxGeometry(1.9,.42,.3),hm,pts.length),o=new T.Object3D();
  pts.forEach((p,i)=>{o.position.set(p[0]*1.03,roofY-.35,p[1]*1.02);o.lookAt(0,0,p[1]*.25);o.translateZ(-.17);o.updateMatrix();hs.setMatrixAt(i,o.matrix);for(let k=0;k<3;k++){o.position.set(p[0]*1.03,roofY-.35,p[1]*1.02);o.lookAt(0,0,p[1]*.25);o.translateX((k-1)*.6);o.updateMatrix();im.setMatrixAt(i*3+k,o.matrix)}
    const s=new T.Sprite(glowM);s.position.set(p[0]*1.02,roofY-.4,p[1]*1.01);s.scale.setScalar(4.2);W.add(s)});im.frustumCulled=hs.frustumCulled=false;W.add(im);W.add(hs)}
function setLamps(v){lampM.color.setRGB(v,v*.985,v*.94);glowM.opacity=clamp((v-1)*.055,0,.45);glowM.visible=v>1.2;ledM.color.setScalar(AMBK==='night'||AMBK==='rain'?1.5:1.9);crowdLight()}
const leafM=stdM({color:0xe6eaee,roughness:.4,metalness:.25}),leaves=[];
for(const s of[-1,1]){const leaf=new T.Group();leaf.position.set(0,roofY+1.9,s*33);leaf.userData.s=s;const pl=new T.Mesh(new T.BoxGeometry(28,.5,22.2),leafM);leaf.add(pl);for(let i=-4;i<=4;i++){const rb=new T.Mesh(new T.BoxGeometry(.18,.55,22.2),mat(0x8b929d,.5,.4));rb.position.set(i*3.1,-.45,0);leaf.add(rb)}W.add(leaf);leaves.push(leaf);
  const truss=(pts,r)=>{const m=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),40,r,8),mat(0xf0f2f4,.35,.35));W.add(m)};
  const A=[],B=[];for(let i=0;i<=12;i++){const x=-14+28*i/12,y=roofY+.3+4.2*Math.sin(Math.PI*i/12);A.push(new T.Vector3(x,y,s*13));B.push(new T.Vector3(x,roofY+.3+2.7*Math.sin(Math.PI*i/12),s*13))}truss(A,.24);truss(B,.15);
  for(let i=0;i<12;i++){const a=i%2?A[i]:B[i],b=i%2?B[i+1]:A[i+1];truss([a,a.clone().lerp(b,.5),b],.07)}
  const rail=new T.Mesh(new T.BoxGeometry(.5,.5,64),mat(0xc3c9cf,.4,.4));rail.position.set(s*14,roofY+1.35,0);W.add(rail)}
rr(BOWL.ax,BOWL.az,BOWL.r,outD+.6).forEach((p,i)=>{if(i%4)return;const c=new T.Mesh(new T.CylinderGeometry(.35,.4,roofY-topY,12),mat(0x9aa0a8,.6,.2));c.position.set(p.x,(roofY+topY)/2,p.z);W.add(c)});
// ---- video boards at both ends (live score)
const vbCanvas=document.createElement('canvas');vbCanvas.width=1280;vbCanvas.height=512;const vbTex=new T.CanvasTexture(vbCanvas);vbTex.encoding=T.sRGBEncoding;
function drawBoard(){const g=vbCanvas.getContext('2d'),w=1280,h=512,F='"Helvetica Neue",Arial,"Noto Sans JP",sans-serif';g.setTransform(1,0,0,1,0,0);
  g.fillStyle='#050b18';g.fillRect(0,0,w,h);g.fillStyle='#12315e';g.fillRect(0,0,w,84);g.textBaseline='middle';g.textAlign='left';g.fillStyle='#fff';g.font='700 40px '+F;g.fillText('ARIAKE CENTER COURT',36,44);
  g.textAlign='right';g.fillStyle='#dff14a';g.fillText(ball.kmh?Math.round(ball.kmh)+' km/h':'',w-36,44);
  const ms=M.fmt&&M.fmt.sets>1;[0,1].forEach(i=>{const y=188+i*164;g.fillStyle=i?'#0a1830':'#0d1f3d';g.fillRect(24,y-70,w-48,144);g.textAlign='left';g.fillStyle='#fff';g.font='800 '+(String(M.names[i]).length>5?64:84)+'px '+F;g.fillText(M.names[i],112,y);
    if((M.serving<0?0:1)===i){g.fillStyle='#dff14a';g.beginPath();g.arc(72,y,17,0,7);g.fill()}
    g.textAlign='center';g.fillStyle='#fff';g.font='800 92px '+F;if(ms)g.fillText(M.sets[i],700,y);g.fillText(M.gms[i],850,y);g.fillStyle='#dff14a';g.fillRect(970,y-62,250,124);g.fillStyle='#071022';g.fillText($(i?'p1':'p0').textContent,1095,y+2)});
  vbTex.needsUpdate=true}
const vbM=new T.MeshBasicMaterial({map:vbTex});vbM.color.setScalar(1.35);const VBG=[];
for(const s of[-1,1]){const vg=new T.Group();W.add(vg);VBG.push(vg);const fr=new T.Mesh(new T.BoxGeometry(11.4,4.9,.6),mat(0x15171b,.5,.3));fr.position.set(0,13.9,s*35.2);vg.add(fr);const sc=new T.Mesh(new T.PlaneGeometry(10.9,4.36),vbM);sc.position.set(0,13.9,s*34.86);sc.rotation.y=s>0?Math.PI:0;sc.scale.x=-1;vg.add(sc);
  for(const k of[-1,1]){const st=new T.Mesh(new T.CylinderGeometry(.09,.09,4,8),mat(0xb0b5bc,.4,.5));st.position.set(k*4.6,17.6,s*35.2);vg.add(st)}}
// ---- courtside furniture
const tube=(a,b,r,c,m=.6)=>{const d=new T.Vector3().subVectors(b,a),t=new T.Mesh(new T.CylinderGeometry(r,r,d.length(),8),mat(c,.35,m));t.position.copy(a).addScaledVector(d,.5);t.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());t.castShadow=true;t.receiveShadow=true;W.add(t);return t};
const v3=(x,y,z)=>new T.Vector3(x,y,z);
{const x=-7.35;for(const z of[-.38,.38]){tube(v3(x-.5,0,z*1.25),v3(x-.22,1.72,z),.024,0xdfe3e7);tube(v3(x+.55,0,z*1.25),v3(x+.22,1.72,z),.024,0xdfe3e7);tube(v3(x-.28,1.75,z*1.02),v3(x-.34,2.72,z*1.02),.02,0xdfe3e7);tube(v3(x+.3,2.06,z*1.02),v3(x-.3,2.06,z*1.02),.022,0xdfe3e7)}
 for(let i=0;i<5;i++)tube(v3(x+.5-i*.062,.28+i*.3,-.42),v3(x+.5-i*.062,.28+i*.3,.42),.018,0xdfe3e7);
 box(.6,.06,.72,0x12315e,x,1.78,0,W,true,.6);const bk=box(.06,.62,.7,0x12315e,x-.33,2.4,0,W,true,.6);bk.rotation.z=.07;box(.78,.03,.86,0x2b2e34,x+.02,1.72,0);box(.3,.02,.34,0x2b2e34,x+.42,2.28,0);
 const cv_=new T.Mesh(new T.SphereGeometry(1.05,20,8,0,6.3,0,.62),stdM({color:0xf2f4f5,roughness:.8}));cv_.position.set(x-.1,2.62,0);cv_.scale.y=.9;cv_.castShadow=true;W.add(cv_);tube(v3(x-.36,2.6,0),v3(x-.2,3.5,0),.018,0xdfe3e7)}
for(const s of[-1,1]){const x=-8.55,z=s*3.2;
  box(.5,.05,1.9,0xe9ecef,x,.46,z,W,true,.5);const b=box(.04,.42,1.9,0xe9ecef,x-.26,.76,z,W,true,.5);b.rotation.z=.12;for(const k of[-.8,.8]){tube(v3(x+.2,0,z+k),v3(x+.2,.45,z+k),.02,0x9aa0a8);tube(v3(x-.22,0,z+k),v3(x-.3,.95,z+k),.02,0x9aa0a8)}
  const um=new T.Mesh(new T.ConeGeometry(1.3,.42,8,1,true),stdM({color:0x17407c,roughness:.75}));um.position.set(x-.1,2.5,z);um.castShadow=true;W.add(um);tube(v3(x-.3,0,z),v3(x-.1,2.7,z),.02,0xdfe3e7);
  // towels, bag, cooler, bottles
  box(.42,.035,.5,0xf4f4f2,x+.02,.5,z+s*.55,W,true,.95);box(.3,.3,.02,0xf4f4f2,x+.27,.36,z+s*.55,W,true,.95);
  const bag=new T.Mesh(new T.CapsuleGeometry(.17,.55,6,12),mat(s<0?0xb3222c:0x22252c,.6));bag.rotation.x=Math.PI/2;bag.scale.set(.8,1,1.05);bag.position.set(x+.15,.16,z-s*.72);bag.castShadow=true;W.add(bag);
  box(.46,.42,.6,0x1c5fa8,x-.02,.21,z+s*1.45,W,true,.4);box(.48,.07,.62,0xf2f4f5,x-.02,.455,z+s*1.45,W,true,.4);
  for(const k of[0,1,2]){const bt=new T.Mesh(new T.CylinderGeometry(.032,.032,.2,10),mat([0xbfe3f5,0xf08c2a,0xbfe3f5][k],.15));bt.position.set(x+.42,.1,z-.12+k*.1);bt.castShadow=true;W.add(bt)}
  // line judges' low chairs, speed display, TV cameras
  for(const sx of[-1,1]){const cx=sx*7.6,cz=s*18.5;box(.42,.04,.42,0x12315e,cx,.44,cz,W,true,.6);box(.42,.4,.04,0x12315e,cx,.7,cz+s*.2,W,true,.6);for(const a of[-.17,.17])for(const c of[-.17,.17])tube(v3(cx+a,0,cz+c),v3(cx+a,.43,cz+c),.012,0xb8bec6)}
  const px=s*6.1,pz=s*18.75;tube(v3(px,0,pz),v3(px,1.35,pz),.03,0x2b2e34);for(const a of[0,2.1,4.2])tube(v3(px,.7,pz),v3(px+Math.cos(a)*.42,0,pz+Math.sin(a)*.42),.018,0x2b2e34);
  box(.2,.24,.5,0x24272d,px,1.5,pz,W,true,.5);box(.12,.12,.3,0x111318,px,1.5,pz-s*.38,W,true,.3);box(.22,.16,.16,0x111318,px,1.66,pz+s*.12,W,true,.5)}
// ---- people on court
const OFFICIALS=[];
function addOfficial(P,o,kind,x,y,z,face,sc,seed,lj){const h=new Extra(P,o);h.pose(kind,seed);h.g.position.set(-x,y,z);h.g.rotation.y=-face;h.g.scale.setScalar(sc);h.g.traverse(m=>{if(m.isSkinnedMesh){m.bindMode='attached';m.frustumCulled=true}});scene.add(h.g);
  // pose is fixed in the person's own space; only head and arm move
  h.kind=kind;h.seed=seed;h.lj=lj;h.face0=face;h.home={x,y,z};h.hy=0;h.callT=-9;h.base=h.q.map(q=>q.clone());h.place=()=>{h.g.updateMatrixWorld(true);h.apply();for(const b of h.bones)b.matrixWorld.premultiply(h.g.matrixWorld)};h.place();OFFICIALS.push(h);return h}
function buildOfficials(J,K,U){const a={shirt:0x20345c,pants:0xd2c6a8},k={shirt:0x1d6a4a,pants:0x16233c,shoes:0xe8e8e8};
  addOfficial(U,{suit:'suit.webp'},'chair',-7.38,1.3,0,Math.PI/2,1,1);
  for(const s of[-1,1]){const f=s>0?Math.PI:0;addOfficial(J,a,'judge',-4.1,0,s*18.7,f,1.05,2+s,true);addOfficial(J,a,'judge',4.1,0,s*18.7,f,1.03,5+s,true);addOfficial(J,a,'judge',9.7,0,s*11.9,-Math.PI/2,1.05,8+s,true);
    addOfficial(K,k,'kneel',s>0?7.1:-7.05,0,s*.55,s>0?-Math.PI/2:Math.PI/2,1.14,3+s);addOfficial(K,k,'stand',s*6.9,0,s*18.9,f,1.14,11+s)}}
function lineCall(x,z){const ca=Math.cos(-VEN.rotation.y),sa=Math.sin(-VEN.rotation.y),lx=x*ca+z*sa,lz=-x*sa+z*ca;let best=null,bd=1e9;for(const o of OFFICIALS){if(!o.lj)continue;const d=Math.hypot(o.home.x-lx,o.home.z-lz);if(d<bd){bd=d;best=o}}if(best){best.callT=now;best.callSide=((lx-best.home.x)*Math.cos(best.face0)-(lz-best.home.z)*Math.sin(best.face0))>0?0:1}}
let offAcc=0,offI=0;
function updOfficials(real){offAcc+=real;if(offAcc<.033||!OFFICIALS.length)return;const dt=offAcc*2;offAcc=0;offI^=1;const e=VEN.rotation.y>.5?-1:1;
  OFFICIALS.forEach((h,i)=>{if(i%2!==offI&&now-h.callT>1.6)return;const H0=h.home,x=H0.x*e,z=H0.z*e,f=h.face0+(e<0?Math.PI:0);h.g.position.set(-x,H0.y,z);h.g.rotation.y=-f;h.g.visible=VEN.visible;
    let hy=-(Math.atan2(ballW.x-x,ballW.z-z)-f);hy=clamp(Math.atan2(Math.sin(hy),Math.cos(hy)),-1.2,1.2);h.hy+=(hy-h.hy)*(1-Math.exp(-dt*7));
    const b=h.P.bi;_qT.setFromEuler(_eu.set(0,h.hy*.9,0));h.q[b.Head].copy(h.base[b.Head]).premultiply(_qT);_qT.setFromEuler(_eu.set(0,h.hy*.45,0));h.q[b.Neck].copy(h.base[b.Neck]).premultiply(_qT);
    if(h.lj){const u=now-h.callT,w=sm01(0,.16,u)*(1-sm01(1.25,1.6,u));if(w>0||h.wasCall){h.wasCall=w>0;h.q.forEach((q,j)=>{if(j!==b.Head&&j!==b.Neck)q.copy(h.base[j])});if(w>0){const s=h.callSide?1:-1,up=V3(s*.98,.12,.1),sv=[...h.base];const t=h.q.map(q=>q.clone());h.arm(h.callSide||0,up,V3(s*.97,.2,.16),0);h.q.forEach((q,j)=>{if(j!==b.Head&&j!==b.Neck){const n=q.clone();q.copy(t[j]).slerp(n,w)}})}}}
    h.place()})}
// everything that isn't the court itself turns 180° at a change of ends
const VEN=new T.Group();W.children.slice(venueStart).forEach(c=>VEN.add(c));W.add(VEN);
// ---- net: knotted cord, headband with stitching, strap, posts
const ntex=canvasTex(128,128,(g)=>{g.clearRect(0,0,128,128);g.strokeStyle='#15171b';g.lineWidth=9;g.lineCap='round';g.strokeRect(0,0,128,128);g.fillStyle='#22252b';g.beginPath();g.arc(0,0,13,0,7);g.arc(128,0,13,0,7);g.arc(0,128,13,0,7);g.arc(128,128,13,0,7);g.fill()});ntex.wrapS=ntex.wrapT=T.RepeatWrapping;
function strip(bottom,top,m,th=0){const seg=64,pos=[],uv=[],idx=[];for(const q of th?[th,-th]:[0]){const o0=pos.length/3;for(let i=0;i<=seg;i++){const x=-NX+2*NX*i/seg,y0=bottom(x),y1=top(x);pos.push(x,y0,q,x,y1,q);uv.push(x/.045,y0/.045,x/.045,y1/.045)}for(let i=0;i<seg;i++){const a=o0+i*2;idx.push(a,a+2,a+1,a+2,a+3,a+1)}}
  if(th){const n=(seg+1)*2;for(let i=0;i<seg;i++){const a=i*2+1,b=n+i*2+1;idx.push(a,a+2,b,b,a+2,b+2)}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();const me=new T.Mesh(g,lit(m));W.add(me);return me}
const NETM=[strip(()=>.015,x=>netH(x)-.06,new T.MeshStandardMaterial({map:ntex,transparent:true,side:T.DoubleSide,roughness:1,depthWrite:false})),
  strip(x=>netH(x)-.062,x=>netH(x),new T.MeshStandardMaterial({color:0xf3f3ef,side:T.DoubleSide,roughness:.75}),.009)];
NETM[0].renderOrder=1;NETM[0].castShadow=true;NETM[0].customDepthMaterial=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:ntex,alphaTest:.5});NETM[1].castShadow=true;
NETM.forEach(m=>{m.userData.base=Float32Array.from(m.geometry.attributes.position.array);m.frustumCulled=false});
const NETW={t:-9,x:0,a:0,dirty:false};
function netHit(x,speed,k){NETW.t=now;NETW.x=x;NETW.a=Math.min(.19,.02+speed*.006)*k}
function updNet(){const t=now-NETW.t;if(t>1.8||t<0){if(NETW.dirty){NETM.forEach(m=>{m.geometry.attributes.position.array.set(m.userData.base);m.geometry.attributes.position.needsUpdate=true});NETW.dirty=false}return}
  NETW.dirty=true;const env=Math.exp(-t*3.6)*Math.sin(t*24+1.3)*NETW.a;
  for(const m of NETM){const P=m.geometry.attributes.position.array,B=m.userData.base;for(let i=0;i<P.length;i+=3){const w=Math.exp(-((B[i]-NETW.x)**2)/1.4)*Math.min(1,B[i+1]/.9);P[i+2]=B[i+2]+env*w}m.geometry.attributes.position.needsUpdate=true}}
for(const s of[-1,1]){const p=new T.Mesh(new T.CylinderGeometry(.038,.042,1.1,20),mat(0x1c4a38,.35,.3));p.position.set(s*(NX+.04),.55,0);p.castShadow=true;W.add(p);const c=new T.Mesh(new T.SphereGeometry(.04,14,8),mat(0xc9ccd1,.25,.9));c.position.set(s*(NX+.04),1.1,0);W.add(c)}
box(.05,.914,.02,0xf3f3ef,0,.457,0,W,true,.8);

// ---- ball
const ballTex=canvasTex(1024,512,(g,w,h)=>{g.fillStyle='#cfe24a';g.fillRect(0,0,w,h);for(let i=0;i<42000;i++){const x=Math.random()*w,y=Math.random()*h,a=Math.random()*6.3,l=3+Math.random()*7,v=Math.random();g.strokeStyle=v<.5?`rgba(245,255,150,${.1+.25*Math.random()})`:`rgba(120,140,20,${.08+.2*Math.random()})`;g.lineWidth=1;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);g.stroke()}
  // seam: the real space curve, mapped to the sphere
  const a=.44,pts=[];for(let i=0;i<=720;i++){const t=i/720*Math.PI*2,A=Math.PI/2-(Math.PI/2-a)*Math.cos(t),B=t/2+a*Math.sin(2*t),x=Math.sin(A)*Math.cos(B),y=Math.sin(A)*Math.sin(B),z=Math.cos(A);pts.push([(Math.atan2(z,-x)/(2*Math.PI)+1)%1*w,Math.acos(clamp(y,-1,1))/Math.PI*h]);}
  for(let i=0;i<=720;i++){const t=i/720*Math.PI*2+Math.PI*2,A=Math.PI/2-(Math.PI/2-a)*Math.cos(t),B=t/2+a*Math.sin(2*t),x=Math.sin(A)*Math.cos(B),y=Math.sin(A)*Math.sin(B),z=Math.cos(A);pts.push([(Math.atan2(z,-x)/(2*Math.PI)+1)%1*w,Math.acos(clamp(y,-1,1))/Math.PI*h])}
  for(const[c,r]of[['rgba(90,100,20,.5)',12],['#f1f2e6',8.5]]){g.fillStyle=c;for(const[x,y]of pts){const k=1/Math.max(.25,Math.sin(y/h*Math.PI));g.beginPath();g.ellipse(x,y,r*k,r,0,0,7);g.fill()}}});
const BV=R,ballMt=lit(new T.MeshPhysicalMaterial({map:ballTex,bumpMap:ballTex,bumpScale:.0012,roughness:.95,sheen:1,sheenRoughness:.4,sheenColor:new T.Color(.5,.56,.2),emissive:0x3c4a08,emissiveIntensity:.35}));
const ballM=new T.Mesh(new T.SphereGeometry(BV,40,28),ballMt);ballM.castShadow=true;const ballG=new T.Group();ballG.add(ballM);W.add(ballG);const _vz=new T.Vector3(0,0,1),_vd=new T.Vector3();
let ballW={x:0,y:1,z:-12};
const blob=new T.Mesh(new T.CircleGeometry(.5,24),new T.MeshBasicMaterial({map:contactTex,color:0,transparent:true,opacity:.4,depthWrite:false}));blob.rotation.x=-Math.PI/2;blob.renderOrder=1;W.add(blob);
// predicted bounce spot: a faint ring where the incoming ball will land (toggle in settings)
const landMat=new T.MeshBasicMaterial({color:0xf3ffb0,transparent:true,opacity:0,depthWrite:false}),landDotMat=landMat.clone();
const landG=new T.Group();landG.position.y=.012;W.add(landG);{const r=new T.Mesh(new T.RingGeometry(.215,.24,56),landMat);r.rotation.x=-Math.PI/2;landG.add(r);const d=new T.Mesh(new T.CircleGeometry(.035,20),landDotMat);d.rotation.x=-Math.PI/2;landG.add(d)}
const land={key:-1,on:false,x:0,z:0,a:0,t0:0,eta:1};
function updLand(real){const key=M.hits*10+ball.bounces+(M.state==='rally'?0:5);
  if(key!==land.key){land.key=key;land.on=false;const toHuman=PL.some(p=>p.ctrl&&p.side===-ball.last)&&ball.sp!=='phantom';
    if(OPT.land!=='off'&&M.state==='rally'&&ball.live&&ball.bounces===0&&toHuman){const sv={x:ball.x,y:ball.y,z:ball.z,vx:ball.vx,vy:ball.vy,vz:ball.vz,w:ball.w,ws:ball.ws},e0={x:ev.x,y:ev.y,z:ev.z};for(let i=0;i<1200;i++){const r=step(sv,DT,true);if(r===1){land.on=true;land.x=ev.x;land.z=ev.z;land.eta=i*DT;land.t0=now;break}if(r===2)break}ev.x=e0.x;ev.y=e0.y;ev.z=e0.z}}
  if(land.on&&ball.bounces>0)land.on=false;land.a+=((land.on?1:0)-land.a)*(1-Math.exp(-real*(land.on?10:7)));const k=land.on?clamp((now-land.t0)/Math.max(.2,land.eta),0,1):1;
  landG.position.x=land.x;landG.position.z=land.z;landG.scale.setScalar(1.5-.5*k);landMat.opacity=.55*land.a;landDotMat.opacity=.45*land.a;landG.visible=land.a>.01&&M.state==='rally'}
// special-shot trail
const spS=[],spTr=[];{const wg=canvasTex(64,64,(g)=>{const r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.4,'rgba(255,255,255,.5)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64)});for(let i=0;i<20;i++){const s=new T.Sprite(new T.SpriteMaterial({map:wg,transparent:true,depthWrite:false,opacity:0,blending:T.AdditiveBlending}));s.visible=false;W.add(s);spS.push(s)}}
let trailReset=true;
// ball marks, shoe prints and slides left on the court
const markTex=canvasTex(64,64,(g)=>{const r=g.createRadialGradient(32,32,6,32,32,31);r.addColorStop(0,'rgba(255,255,255,.9)');r.addColorStop(.6,'rgba(255,255,255,.7)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64);const im=g.getImageData(0,0,64,64),d=im.data;for(let i=3;i<d.length;i+=4)d[i]*=.45+.55*Math.random();g.putImageData(im,0,0)});
const markM=new T.MeshBasicMaterial({map:markTex,color:0xd8e6ff,transparent:true,opacity:.35,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}),marks=[],markGeo=new T.PlaneGeometry(1,1);
function decal(x,z,w,l,ang,col,op,life){if(marks.length>90){const o=marks.shift();W.remove(o.m);o.m.material.dispose()}const m=new T.Mesh(markGeo,markM.clone());m.material.color.set(col);m.material.opacity=op;m.rotation.x=-Math.PI/2;m.rotation.z=ang;m.scale.set(w,l,1);m.position.set(x,.004,z);W.add(m);marks.push({m,t:life,o:op,b:w<.08})}
function addMark(x,z){const a=Math.atan2(ball.vx,ball.vz),sp=Math.hypot(ball.vx,ball.vz);if(CUR_SURF==='clay')decal(x,z,.055,.06+sp*.0022,a,0x5d2410,.75,60);else if(CUR_SURF==='hard')decal(x,z,.05,.06+sp*.001,a,0xc9d8ea,.34,6);else decal(x,z,.05,.07,a,0x24350f,.3,4)}
function footPrint(x,z,yaw){decal(x+Math.sin(yaw)*.06,z+Math.cos(yaw)*.06,.13,.32,yaw,0x6c2c14,.3,40)}
// Hawk-Eye "virtual" world: stadium hidden, deep-blue space and floor around the court
const hkFloor=new T.Mesh(new T.PlaneGeometry(160,160),new T.MeshBasicMaterial({color:0x08182e}));hkFloor.rotation.x=-Math.PI/2;hkFloor.position.y=-.03;hkFloor.visible=false;W.add(hkFloor);
const hkBG=new T.Color(0x040d1b);let hkSaved=null;const ghostGeo=new T.SphereGeometry(1,14,10);
function hkVirtual(on){for(const o of marks)o.m.visible=!on;
  if(on&&!hkSaved){hkSaved={on:LU.uSunOn.value};LU.uSunOn.value=0;VEN.visible=false;sky.visible=false;hkFloor.visible=true;scene.background=hkBG;OFFICIALS.forEach(o=>o.g.visible=false)}
  else if(!on&&hkSaved){LU.uSunOn.value=hkSaved.on;VEN.visible=true;sky.visible=true;hkFloor.visible=false;scene.background=null;hkSaved=null;OFFICIALS.forEach(o=>o.g.visible=true)}}
// dust / clay spray particles
const dustTex=canvasTex(64,64,(g)=>{for(let i=0;i<26;i++){const x=32+(Math.random()-.5)*30,y=32+(Math.random()-.5)*30,q=6+Math.random()*12,r=g.createRadialGradient(x,y,0,x,y,q);r.addColorStop(0,'rgba(255,255,255,.22)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64)}});
const DUST=[];for(let i=0;i<70;i++){const sp=new T.Sprite(new T.SpriteMaterial({map:dustTex,transparent:true,depthWrite:false,opacity:0}));sp.visible=false;W.add(sp);DUST.push({sp,life:0,vx:0,vy:0,vz:0,s:.2})}
function dust(x,z,n,col,size){for(let k=0;k<n;k++){const d=DUST.find(q=>q.life<=0);if(!d)return;d.life=.9;d.s=size*rnd(.7,1.4);d.vx=rnd(-.6,.6);d.vy=rnd(.15,.75);d.vz=rnd(-.6,.6);d.sp.material.color.set(col);d.sp.material.rotation=rnd(0,6);d.sp.position.set(x+rnd(-.12,.12),.05,z+rnd(-.12,.12));d.sp.visible=true}}
function updateDust(dt){for(const d of DUST){if(d.life<=0)continue;d.life-=dt;d.sp.position.x+=d.vx*dt;d.sp.position.y+=d.vy*dt;d.sp.position.z+=d.vz*dt;d.vy-=.5*dt;d.vx*=.96;d.vz*=.96;const k=Math.max(0,d.life/.9);d.sp.scale.setScalar(d.s*(2-k));d.sp.material.opacity=.55*k;if(d.life<=0)d.sp.visible=false}}
// challenge targets on the CPU half
const tgtM=new T.MeshBasicMaterial({color:0xffd23a,transparent:true,opacity:.9,depthWrite:false}),tgtIn=new T.MeshBasicMaterial({color:0xff4d3a,transparent:true,opacity:.55,depthWrite:false});
function addTarget(x,z,r){const g=new T.Group();g.position.set(x,.01,z);g.rotation.x=-Math.PI/2;g.add(new T.Mesh(new T.RingGeometry(r*.9,r,48),tgtM));const c=new T.Mesh(new T.CircleGeometry(r*.4,32),tgtIn.clone());g.add(c);
  for(const a of[0,1,2,3]){const k=new T.Mesh(new T.ConeGeometry(.09,.2,14),lit(new T.MeshStandardMaterial({color:0xff6a1a,roughness:.5})));k.rotation.x=Math.PI/2;k.position.set(Math.cos(a*1.571+.785)*r,Math.sin(a*1.571+.785)*r,.1);k.castShadow=true;g.add(k)}W.add(g);CHL.targets.push({x,z,r,g,c,flash:0})}
function clearTargets(){for(const t of CHL.targets){W.remove(t.g);t.g.traverse(o=>{if(o.geometry)o.geometry.dispose()});t.c.material.dispose()}CHL.targets.length=0}
VEN.traverse(o=>{if(o.isMesh&&o.material&&o.material.isMeshStandardMaterial)lit(o.material)});
// merge non-moving pieces that share a material (hundreds of draw calls become a few dozen)
function batchStatic(root,skip){root.updateMatrixWorld(true);const inv=new T.Matrix4().copy(root.matrixWorld).invert(),groups=new Map();
  root.traverse(o=>{if(!o.isMesh||o.isInstancedMesh||o.geometry.isInstancedBufferGeometry||o.material.transparent)return;for(let a=o;a&&a!==root;a=a.parent)if(skip.has(a))return;const g=o.geometry;if(!g.attributes.normal)return;const m=new T.Matrix4().multiplyMatrices(inv,o.matrixWorld);if(m.determinant()<=0)return;
    const sig=o.material.uuid+(o.castShadow?1:0)+(g.attributes.uv?1:0);let G=groups.get(sig);if(!G){G={mat:o.material,cast:o.castShadow,recv:o.receiveShadow,uv:!!g.attributes.uv,list:[]};groups.set(sig,G)}G.list.push({o,g,m})});
  for(const G of groups.values()){if(G.list.length<2)continue;const parts=G.list.map(({g,m})=>{const ng=g.index?g.toNonIndexed():g.clone();ng.applyMatrix4(m);return ng});let n=0;parts.forEach(p=>n+=p.attributes.position.count);const bg=new T.BufferGeometry();
    for(const[nm,sz]of[['position',3],['normal',3],...(G.uv?[['uv',2]]:[])]){const a=new Float32Array(n*sz);let k=0;for(const p of parts){a.set(p.attributes[nm].array,k);k+=p.attributes[nm].array.length}bg.setAttribute(nm,new T.BufferAttribute(a,sz))}
    parts.forEach(p=>p.dispose());const me=new T.Mesh(bg,G.mat);me.castShadow=G.cast;me.receiveShadow=G.recv;root.add(me);for(const{o}of G.list)o.parent.remove(o)}}
batchStatic(VEN,new Set([...VBG,...leaves]));
function applyWear(){}
