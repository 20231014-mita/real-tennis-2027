// ================================================================ renderer, light, sky, court surfaces
const T=THREE,D2R=Math.PI/180;if(T.ColorManagement)T.ColorManagement.legacyMode=false;
const COARSE=matchMedia('(pointer:coarse)').matches;
const ren=new T.WebGLRenderer({canvas:$('c'),antialias:false,powerPreference:'high-performance'});
ren.setPixelRatio(1);ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFSoftShadowMap;
ren.toneMapping=T.NoToneMapping;ren.outputEncoding=T.LinearEncoding;   // the film look is applied in fx.js
const scene=new T.Scene(),cam=new T.PerspectiveCamera(44,1,.2,420);
// World group mirrored on x so game coordinates read x = screen-right from the TV camera.
const W=new T.Group();W.scale.x=-1;scene.add(W);

// ---- stadium light model shared by every lit material: the roof's shadow line, its ring of trusses, and how
// much sky each spot can see (rows under the roof are darker)
const ROOF={y:19,hx:13,hz:21.5,r:6.5};
const LU={uSunOn:{value:1},uSunK:{value:1},uAO:{value:1}};
const ROOF_GLSL=`
uniform float uSunOn,uSunK,uAO;
float rrD(vec2 p,vec2 h,float r){vec2 q=abs(p)-h+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
float roofSun(vec3 P,vec3 L){
  if(uSunOn<.5)return mix(1.,.16,smoothstep(-.5,7.,rrD(P.xz,vec2(10.4,19.4),6.5)+P.y*.25));   // floodlights are aimed at the court
  if(P.y>${ROOF.y.toFixed(1)})return 1.;
  float t=(${ROOF.y.toFixed(1)}-P.y)/max(L.y,.05)*uSunK;vec2 q=P.xz+L.xz*t;float w=.05+t*.012;
  float v=1.-smoothstep(-w,w,rrD(q,vec2(${ROOF.hx.toFixed(1)},${ROOF.hz.toFixed(1)}),${ROOF.r.toFixed(1)}));
  v*=mix(1.,smoothstep(.3-w,.3+w,abs(abs(q.y)-13.)),.85);
  return v;}
float skyVis(vec3 P){float d=max(rrD(P.xz,vec2(${ROOF.hx.toFixed(1)},${ROOF.hz.toFixed(1)}),${ROOF.r.toFixed(1)})+5.,0.),h=max(${(ROOF.y+1).toFixed(1)}-P.y,.5);return mix(1.,.28+.72*h/sqrt(h*h+d*d*1.5),uAO);}
vec3 wPos(vec3 vp){return cameraPosition+(vec4(-vp,0.)*viewMatrix).xyz;}
`;
const LFB=T.ShaderChunk.lights_fragment_begin.replace(/getDirectionalLightInfo\(\s*directionalLight,\s*geometry,\s*directLight\s*\);/,m=>m+'\n if(UNROLLED_LOOP_INDEX==0)directLight.color*=rSun;');
function lit(m){
  if(!m||m.__lit||!(m.isMeshStandardMaterial))return m;m.__lit=true;
  const ob=m.onBeforeCompile,ok=m.customProgramCacheKey;
  m.onBeforeCompile=function(sh,r){if(ob)ob.call(this,sh,r);Object.assign(sh.uniforms,LU);
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\n'+ROOF_GLSL)
      .replace('#include <lights_fragment_begin>','vec3 wp_=wPos(vViewPosition);float rSun=1.;\n#if NUM_DIR_LIGHTS>0\n rSun=roofSun(wp_,normalize((vec4(directionalLights[0].direction,0.)*viewMatrix).xyz));\n#endif\n'+LFB)
      .replace('#include <aomap_fragment>','#include <aomap_fragment>\n{float sv=skyVis(wp_);reflectedLight.indirectDiffuse*=sv;reflectedLight.indirectSpecular*=sv*sv;}')};
  m.customProgramCacheKey=function(){return'L'+(ok&&ok!==T.Material.prototype.customProgramCacheKey?ok.call(this):(ob||'').toString().length)};
  return m}
const litAll=o=>o.traverse(c=>{if(c.material)(Array.isArray(c.material)?c.material:[c.material]).forEach(lit)});

// ---- sky: gradient, sun glow, drifting clouds, stars and city glow at night
const SUN=new T.Vector3(-.3,.86,-.4).normalize();
const SKYU={sun:{value:SUN.clone()},top:{value:new T.Color(.1,.27,.62)},hor:{value:new T.Color(.62,.76,.9)},sunAmt:{value:1},stars:{value:0},cloud:{value:.5},t:{value:0},env:{value:0},floorC:{value:new T.Color(.05,.1,.16)},standC:{value:new T.Color(.16,.16,.19)},lamp:{value:0}};
const SKYF=`uniform vec3 sun,top,hor,floorC,standC;uniform float sunAmt,stars,cloud,t,env,lamp;varying vec3 d;
float h3(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n2(p);p=p*2.03+7.1;a*=.5;}return s;}
vec3 skyC(vec3 v){float h=clamp(v.y,0.,1.);vec3 c=mix(hor,top,pow(h,.5));float s=max(dot(v,sun),0.);
  c+=vec3(1.,.86,.62)*(pow(s,900.)*40.+pow(s,60.)*.45+pow(s,8.)*.16)*sunAmt;
  if(cloud>0.&&v.y>.03){vec2 q=v.xz/(v.y+.12)*1.15+vec2(t*.004,0.);float f=fbm(q),g=fbm(q+sun.xz*.22);float m=smoothstep(.62-cloud*.3,.86-cloud*.22,f)*smoothstep(.03,.2,v.y);
    vec3 cc=mix(hor*.95,vec3(1.)*(.35+.75*max(sunAmt,.15)),clamp(.55+(f-g)*2.6,0.,1.));c=mix(c,cc,m*.9);}
  if(stars>0.&&v.y>.05){vec3 q=floor(v*300.);c+=vec3(step(.9975,h3(q)))*stars*(.3+.7*h3(q+1.))*.6;}
  return c;}
void main(){vec3 v=normalize(d);vec3 c;
  if(env>.5){ // what a player standing on the court sees: floor, stands full of people, dark roof ring, sky
    vec3 st=standC*1.5*(.75+.5*n2(vec2(atan(v.x,v.z)*26.,v.y*40.)));
    c=mix(floorC*1.7,st,smoothstep(-.03,.03,v.y));c=mix(c,standC*.28,smoothstep(.42,.5,v.y));
    vec3 s=skyC(v)*1.9;float a=max(abs(v.x)/v.y*19./13.,abs(v.z)/v.y*19./21.5);c=mix(c,s,(1.-smoothstep(.92,1.02,a))*step(.01,v.y));
    c+=vec3(1.,.97,.9)*lamp*smoothstep(.06,.0,abs(a-1.06))*step(.05,v.y)*step(.35,fract(atan(v.x,v.z)*5.));
  }else c=v.y>0.?skyC(v):mix(hor,vec3(.1,.11,.12)*(.3+.7*sunAmt),clamp(-v.y*6.,0.,1.));
  gl_FragColor=vec4(c,1.);}`;
const skyMat=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:SKYU,vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:SKYF});
const sky=new T.Mesh(new T.SphereGeometry(300,32,20),skyMat);sky.frustumCulled=false;scene.add(sky);
const pmrem=new T.PMREMGenerator(ren),envScene=new T.Scene();
{const em=skyMat.clone();em.uniforms=Object.assign({},SKYU,{env:{value:1}});envScene.add(new T.Mesh(new T.SphereGeometry(10,48,32),em))}
let envRT=null;
function bakeEnv(){const o=envRT;envRT=pmrem.fromScene(envScene,.015);scene.environment=envRT.texture;if(o)o.dispose()}
scene.fog=new T.Fog(0xb4c7dc,70,420);
const hemi=new T.HemisphereLight(0xd6e6ff,0x6a7078,.28);scene.add(hemi);
const sun=new T.DirectionalLight(0xfff0d8,3);sun.castShadow=true;sun.shadow.mapSize.set(COARSE?2048:4096,COARSE?2048:4096);
Object.assign(sun.shadow.camera,{left:-12.5,right:12.5,top:20,bottom:-20,near:5,far:95});sun.shadow.bias=-.00025;sun.shadow.normalBias=.018;sun.shadow.radius=2.2;scene.add(sun);
const fill=new T.DirectionalLight(0xffffff,0);fill.position.set(20,24,18);scene.add(fill);

// ---- small helpers
const mats={};
const mat=(c,r=.75,m=0)=>mats[c+'_'+r+'_'+m]||(mats[c+'_'+r+'_'+m]=lit(new T.MeshStandardMaterial({color:c,roughness:r,metalness:m})));
function box(w,h,d,c,x,y,z,parent=W,shadow=true,r){const m=new T.Mesh(new T.BoxGeometry(w,h,d),typeof c==='object'?c:mat(c,r));m.position.set(x,y,z);m.castShadow=shadow;m.receiveShadow=true;parent.add(m);return m}
function canvasTex(w,h,draw,rep){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=Math.min(8,ren.capabilities.getMaxAnisotropy());if(rep){t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rep[0],rep[1])}return t}
function capsule(r,len,m){const c=new T.Mesh(new T.CapsuleGeometry(r,Math.max(.01,len-2*r),6,14),m);c.castShadow=true;c.receiveShadow=true;return c}
const contactTex=canvasTex(64,64,(g)=>{const r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(0,0,0,.8)');r.addColorStop(.45,'rgba(0,0,0,.36)');r.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=r;g.fillRect(0,0,64,64)});

// ---- court: one surface, everything computed per pixel in metres (paint, lines, grit, wear, mowing)
const COURT_GLSL=`
uniform sampler2D tCol,tNrm,tWear;uniform vec3 cIn,cOut,cWear,cMark;uniform float uHawk;
float cv(vec2 d,vec2 f){vec2 a=clamp(d/f+.5,0.,1.);return a.x*a.y;}
float linesAt(vec2 P,vec2 f){vec2 p=abs(P);float l=0.;
  l=max(l,cv(vec2(5.485-p.x,.05-abs(p.y-11.835)),f));
  l=max(l,cv(vec2(.025-abs(p.x-5.46),11.885-p.y),f));l=max(l,cv(vec2(.025-abs(p.x-4.09),11.885-p.y),f));
  l=max(l,cv(vec2(4.115-p.x,.025-abs(p.y-6.375)),f));l=max(l,cv(vec2(.025-p.x,6.4-p.y),f));l=max(l,cv(vec2(.025-p.x,.05-abs(p.y-11.735)),f));return l;}
vec3 tnS(vec2 u){vec3 a=texture2D(tNrm,u).xyz*2.-1.;return a;}
`;
function courtMat(kind){
  const S={hard:{t:'hard',s:1/.62,r:.62,ns:.55,cIn:0x1d4680,cOut:0x23574a,cW:0x8fa6bd,cM:0x0a0d14},
    clay:{t:'clay',s:1/.9,r:.94,ns:.8,cIn:0x9a4c30,cOut:0x8f452b,cW:0xb87a5a,cM:0x6b2f1b},
    grass:{t:'grass',s:1/.78,r:.8,ns:.9,cIn:0xffffff,cOut:0xf0f4ea,cW:0xa88f5e,cM:0x6d5a34}}[kind];
  const m=new T.MeshStandardMaterial({color:0xffffff,roughness:S.r,metalness:0});
  m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,{tCol:{value:tex('tex/'+S.t+'.webp',true,true)},tNrm:{value:tex('tex/'+S.t+'_n.webp',false,true)},tWear:{value:tex('tex/wear.webp',false)},cIn:{value:new T.Color(S.cIn)},cOut:{value:new T.Color(S.cOut)},cWear:{value:new T.Color(S.cW)},cMark:{value:new T.Color(S.cM)}});
    sh.fragmentShader='#define SURF_'+kind.toUpperCase()+'\n'+sh.fragmentShader.replace('#include <common>','#include <common>\n'+COURT_GLSL)
     .replace('#include <map_fragment>',`
      vec3 wc=cameraPosition+(vec4(-vViewPosition,0.)*viewMatrix).xyz;vec2 P=wc.xz;vec2 fw=max(fwidth(P),vec2(1e-5));
      vec2 uA=P*${S.s.toFixed(4)},uB=mat2(.8,.6,-.6,.8)*P*${(S.s*.37).toFixed(4)};
      vec3 tA=texture2D(tCol,uA).rgb,tB=texture2D(tCol,uB).rgb;vec3 wr=texture2D(tWear,vec2(P.x/20.8+.5,.5-P.y/38.8)).rgb;
      float inC=cv(vec2(5.485+.25*0.+.0,11.885)+vec2(.0)-abs(P)+vec2(.0),fw);
      float ln=linesAt(P,fw);vec3 col;float rg=${S.r.toFixed(2)};
      #ifdef SURF_HARD
        float apron=cv(vec2(5.485,11.885)+.0-abs(P),fw);col=mix(cOut,cIn,apron);
        col*=.62+.76*mix(tA.r,tB.r,.45);col*=.93+.14*wr.b;col=mix(col,cWear*(.5+tA.r*.5),wr.g*.17);
        col=mix(col,cMark,wr.r*.34*(1.-ln*.55));rg+=(.5-tA.r)*.35-wr.g*.05+(wr.b-.5)*.12;
        float lw=smoothstep(.06,.3,tA.r+.26-wr.g*.34);vec3 lc=vec3(.80,.81,.79)*(.86+.28*tA.r)*(1.-wr.r*.35);col=mix(col,lc,ln*lw);rg=mix(rg,.5,ln*lw);
      #endif
      #ifdef SURF_CLAY
        col=mix(cOut,cIn,cv(vec2(5.485,11.885)-abs(P),fw*40.));col*=.5+mix(tA,tB,.45)*1.0;col*=.86+.28*wr.b;
        col=mix(col,cWear*(.6+.6*tA.r),wr.g*.4);col=mix(col,cMark*(.7+.6*tA.r),wr.r*.4);
        float lw=smoothstep(.12,.34,tB.r*.6+tA.r*.5-wr.g*.24);col=mix(col,vec3(.84,.81,.76)*(.8+.35*tA.r),ln*lw*.94);
      #endif
      #ifdef SURF_GRASS
        vec3 v=normalize(cameraPosition-wc);float stripe=P.x/1.371;float sg=(mod(floor(stripe+40.),2.)*2.-1.);float ed=smoothstep(.0,.06+fw.x/1.371,abs(fract(stripe+.5)-.5)*2.*.5);
        float sh_=sg*v.z*ed;col=mix(tA,tB,.35);col=mix(col,vec3(dot(col,vec3(.33))),.12);col*=vec3(.66,.83,.58)*(1.+.24*sh_);col*=mix(.9,1.,cv(vec2(5.6,12.)-abs(P),fw*30.));
        col*=.84+.32*wr.b;float bare=smoothstep(.18,.85,wr.g+(tA.g-.3)*-.9+wr.g*.3);col=mix(col,cWear*(.45+tB.g*1.1)*(.85+.3*wr.b),bare*.82);rg=.78-.12*sh_;
        float lw=smoothstep(.03,.2,tA.g+.05-wr.g*.16);col=mix(col,vec3(.86,.88,.84)*(.62+tA.g*.9),ln*lw*.95);
      #endif
      diffuseColor.rgb=col;`)
     .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(rg,.2,1.);')
     .replace('#include <normal_fragment_maps>',`{vec3 a=tnS(uA),b=tnS(uB);vec2 n=(a.xy+b.xy*.55)*${S.ns.toFixed(2)}*(1.-ln*${kind==='hard'?'.35':'.15'});vec3 wn=normalize(vec3(n.x,1.,-n.y));normal=normalize((viewMatrix*vec4(wn,0.)).xyz);}`)};
  m.customProgramCacheKey=()=>'court'+kind;return lit(m)}
const COURTM={};
const courtMesh=new T.Mesh(new T.PlaneGeometry(20.84,38.84),null);courtMesh.rotation.x=-Math.PI/2;courtMesh.receiveShadow=true;scene.add(courtMesh);
let CUR_SURF='hard';
const FLOORC={hard:[.06,.1,.13],clay:[.3,.12,.06],grass:[.1,.16,.05]};
function applySurface(k){CUR_SURF=k;courtMesh.material=COURTM[k]||(COURTM[k]=courtMat(k));SKYU.floorC.value.setRGB(...FLOORC[k]);
  if(typeof LOGOS!=='undefined')LOGOS.forEach(m=>{m.visible=k!=='grass';m.material.opacity=k==='clay'?.5:.8});if(typeof AMBK!=='undefined'&&AMBK)applyAmbience(AMBK)}
// ground outside
box(260,.1,260,0x1b1d20,0,-.12,0,W,false);

// ================================================================ time of day / weather
const AMB={
  day:{sun:[-.31,.9,-.16],col:0xfff0da,int:3.7,k:1,on:1,top:[.09,.25,.6],hor:[.6,.75,.92],sunAmt:1,stars:0,cloud:.55,hemi:.55,hc:0xcfe2ff,exp:1.0,fog:0xa9c0da,lights:.5,env:1,fill:.12,roof:false,sat:1.04,tint:[1,1,1]},
  eve:{sun:[-.72,.42,-.5],col:0xff9a52,int:4.6,k:.34,on:1,top:[.12,.17,.42],hor:[1.05,.52,.27],sunAmt:1.1,stars:0,cloud:.75,hemi:.55,hc:0xd8c4d8,exp:1.05,fog:0xc98a66,lights:1.6,env:1,fill:.25,roof:false,sat:.98,tint:[1.02,1,.97]},
  night:{sun:[-.34,.88,-.3],col:0xf2f5ff,int:3.1,k:1,on:0,top:[.004,.007,.02],hor:[.03,.035,.06],sunAmt:0,stars:1,cloud:0,hemi:.4,hc:0xd5deff,exp:1.0,fog:0x080b14,lights:9,env:1,fill:1.35,lamp:5,stand:[.11,.11,.13],roof:false,sat:1.06,tint:[.99,1,1.02]},
  rain:{sun:[-.2,.93,-.26],col:0xf3f5ff,int:2.3,k:1,on:0,top:[.2,.22,.25],hor:[.34,.36,.39],sunAmt:0,stars:0,cloud:0,hemi:.7,hc:0xe8eef8,exp:1.05,fog:0x4b5058,lights:7,env:1,fill:1.0,lamp:4,roof:true,sat:.98,tint:[.99,1,1.01]}};
let AMBK=null,AMBC=AMB.day;
function applyAmbience(k){
  const a=AMBC=AMB[k]||AMB.day;AMBK=k;
  SUN.set(...a.sun).normalize();SKYU.sun.value.copy(SUN);SKYU.top.value.setRGB(...a.top);SKYU.hor.value.setRGB(...a.hor);SKYU.sunAmt.value=a.sunAmt;SKYU.stars.value=a.stars;SKYU.cloud.value=a.cloud;SKYU.lamp.value=a.lamp||0;
  SKYU.standC.value.setRGB(...(a.stand||[.17,.17,.2]));
  sun.position.copy(SUN).multiplyScalar(48);sun.color.setHex(a.col);sun.intensity=a.int;fill.intensity=a.fill;fill.color.setHex(k==='eve'?0x9db4ff:0xf4f7ff);
  LU.uSunOn.value=a.on;LU.uSunK.value=a.k;LU.uAO.value=a.on?1:.55;
  hemi.intensity=a.hemi;hemi.color.setHex(a.hc);scene.fog.color.setHex(a.fog);
  if(typeof setLamps==='function')setLamps(a.lights);roofClosed=a.roof;bakeEnv();
  if(typeof FXU!=='undefined'){FXU.exp.value=a.exp;FXU.sat.value=a.sat;FXU.tint.value.setRGB(...a.tint)}
  if(AC)rainSound(k==='rain');
}
let roofClosed=false;
