// ================================================================ realistic humans
// Skinned people built from CC0 MakeHuman data. Every bone keeps a world-space rotation relative to the
// rest pose (H.q[i]); positions follow from the hips, so a pose is just 52 quaternions + one point.
const V3=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const b64u8=s=>{const b=atob(s),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a};
const TEXL=new T.TextureLoader(),TEXC={};
function tex(url,srgb=true,rep){
  if(TEXC[url])return TEXC[url];
  const t=TEXC[url]=TEXL.load(url,()=>{LOADN.done++},undefined,()=>{LOADN.done++});LOADN.all++;
  t.flipY=false;if(srgb)t.encoding=T.sRGBEncoding;t.anisotropy=8;if(rep)t.wrapS=t.wrapT=T.RepeatWrapping;return t}
const LOADN={all:0,done:0};
const PROTO={};
function loadHuman(id){
  if(PROTO[id])return PROTO[id];
  LOADN.all++;
  return PROTO[id]=fetch('models/'+id+'.json').then(r=>{if(!r.ok)throw new Error('model '+id+' '+r.status);return r.json()}).then(js=>{LOADN.done++;
    const P={id,height:js.height,names:js.bones.map(b=>b[0]),parent:js.bones.map(b=>b[1]),head:js.joints.map(j=>V3(...j[0])),tail:js.joints.map(j=>V3(...j[1])),look:js.look,geo:{},mat:{}};
    P.bi={};P.names.forEach((n,i)=>P.bi[n]=i);
    for(const p of js.parts){
      const g=new T.BufferGeometry(),n=p.nv,q=new Uint16Array(b64u8(p.pos).buffer),pos=new Float32Array(n*3),qu=new Uint16Array(b64u8(p.uv).buffer),uv=new Float32Array(n*2);
      for(let i=0;i<n;i++){for(let k=0;k<3;k++)pos[i*3+k]=p.lo[k]+q[i*3+k]/65535*p.rg[k];for(let k=0;k<2;k++)uv[i*2+k]=p.ul[k]+qu[i*2+k]/65535*p.ur[k]}
      g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(new Int8Array(b64u8(p.nor).buffer),3,true));g.setAttribute('uv',new T.BufferAttribute(uv,2));
      g.setAttribute('skinIndex',new T.BufferAttribute(b64u8(p.ji),4));g.setAttribute('skinWeight',new T.BufferAttribute(b64u8(p.jw),4,true));
      g.setIndex(new T.BufferAttribute(new Uint16Array(b64u8(p.idx).buffer),1));
      // loose cloth and hair: how freely each vertex swings (0 = fixed)
      const sway=new Float32Array(n);
      if(p.name==='skirt'||p.name==='dress'){const hy=P.head[P.bi.LeftUpLeg].y+.06;for(let i=0;i<n;i++)sway[i]=Math.pow(Math.max(0,Math.min(1,(hy-pos[i*3+1])/.24)),1.3)*.5}
      if(p.name==='hair'){const h=P.head[P.bi.Head];for(let i=0;i<n;i++){const d=Math.max(0,h.y+.02-pos[i*3+1])*1.6+Math.max(0,-pos[i*3+2]-.11)*2.2;sway[i]=Math.min(1.1,d*3)}}
      if(p.name==='shirt'){const hy=P.head[P.bi.Spine].y;for(let i=0;i<n;i++)sway[i]=Math.pow(Math.max(0,Math.min(1,(hy+.12-pos[i*3+1])/.26)),1.5)*.16}
      if(p.name==='shorts'){const hy=P.head[P.bi.LeftUpLeg].y-.1;for(let i=0;i<n;i++)sway[i]=Math.max(0,Math.min(1,(hy-pos[i*3+1])/.3))*.22}
      g.setAttribute('aSway',new T.BufferAttribute(sway,1));
      if(p.morph){const names=['blink','smile','effort'];g.morphAttributes.position=names.map(nm=>{const a=new Float32Array(n*3),m=p.morph[nm];
          if(m){const ix=new Uint16Array(b64u8(m.i).buffer),d=new Int16Array(b64u8(m.d).buffer);for(let i=0;i<ix.length;i++)for(let k=0;k<3;k++)a[ix[i]*3+k]=d[i*3+k]*.0000025}return new T.BufferAttribute(a,3)});g.morphTargetsRelative=true}
      P.geo[p.name]=g;P.mat[p.name]=p.mat;
    }
    return P});
}
// --- materials
const CH_PHYS=T.ShaderChunk.lights_physical_pars_fragment;
function rxRep(src,re,to,tag){const r=src.replace(re,to);if(r===src)console.warn('shader patch missed: '+tag);return r}
const SWAYV='attribute float aSway;uniform vec3 uSway;\n';
function addSway(sh,u){sh.uniforms.uSway=u;sh.vertexShader=SWAYV+sh.vertexShader.replace('#include <skinning_vertex>','#include <skinning_vertex>\n transformed+=uSway*aSway;')}
// skin: light wraps round the edge of the shadow and comes back red, like blood under the surface; fine pores
function skinMat(map,uS){const m=new T.MeshStandardMaterial({map,roughness:.52,metalness:0});
  m.onBeforeCompile=sh=>{addSway(sh,uS);
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nfloat hN(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float vN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hN(i),hN(i+vec2(1,0)),f.x),mix(hN(i+vec2(0,1)),hN(i+vec2(1,1)),f.x),f.y);}')
     .replace('#include <roughnessmap_fragment>','float roughnessFactor=roughness;{float n=vN(vUv*620.),n2=vN(vUv*36.);roughnessFactor=clamp(roughness+(n-.5)*.2-(n2-.5)*.16,.25,1.);diffuseColor.rgb*=.96+.08*n;}')
     .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n{vec2 q=vUv*620.;float a=vN(q),bx=vN(q+vec2(.35,0.))-a,by=vN(q+vec2(0.,.35))-a;float fd=clamp(1.-length(fwidth(q))*.9,0.,1.);normal=normalize(normal+vec3(bx,by,0.)*.15*fd);}')
     .replace('#include <lights_physical_pars_fragment>',rxRep(CH_PHYS,/float dotNL\s*=\s*saturate\(\s*dot\(\s*geometry\.normal,\s*directLight\.direction\s*\)\s*\);\s*vec3 irradiance\s*=\s*dotNL\s*\*\s*directLight\.color;/,
       'float dNL=dot(geometry.normal,directLight.direction);float dotNL=saturate(dNL);vec3 wr=vec3(.22,.085,.05);vec3 irradiance=dotNL*directLight.color;vec3 sss=(max((vec3(dNL)+wr)/(1.+wr),0.)-dotNL)*directLight.color;reflectedLight.directDiffuse+=max(sss,0.)*BRDF_Lambert(material.diffuseColor)*.75;','skin'))};
  m.customProgramCacheKey=()=>'skin3';return m}
function clothMat(opt,uS,key='cloth'){const weave=opt.weave||'420.';opt=Object.assign({},opt);delete opt.weave;const m=new T.MeshPhysicalMaterial(Object.assign({roughness:.86,sheen:.5,sheenRoughness:.55,sheenColor:new T.Color(.18,.18,.2)},opt));
  m.onBeforeCompile=sh=>{addSway(sh,uS);
    sh.fragmentShader=sh.fragmentShader.replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n#ifdef USE_UV\n{vec2 q=vUv*'+weave+';float fd=clamp(1.-length(fwidth(q))*.55,0.,1.);normal=normalize(normal+vec3(sin(q.x*6.2831)*cos(q.y*3.1416),sin(q.y*6.2831)*cos(q.x*3.1416),0.)*.055*fd);}\n#endif')};
  m.customProgramCacheKey=()=>key+weave;return m}
function hairMats(map,color,uS){
  const mk=soft=>{const m=new T.MeshStandardMaterial({map,color,roughness:.5,side:T.DoubleSide,alphaTest:soft?.05:.5,transparent:soft,depthWrite:!soft});if(!soft)m.alphaToCoverage=true;
    m.onBeforeCompile=sh=>{addSway(sh,uS);sh.fragmentShader=sh.fragmentShader
      .replace('#include <map_fragment>','#include <map_fragment>\n diffuseColor.rgb*=mix(.35,1.,smoothstep(.05,.85,diffuseColor.a));')
      // two shifted highlights along the strands instead of a plastic round one
      .replace('#include <lights_physical_pars_fragment>',rxRep(CH_PHYS,/reflectedLight\.directSpecular\s*\+=\s*irradiance\s*\*\s*BRDF_GGX\(\s*directLight\.direction,\s*geometry\.viewDir,\s*geometry\.normal,[^;]*;/,
        'vec3 tg=normalize(cross(geometry.normal,cross(normalize((viewMatrix*vec4(0.,1.,0.25,0.)).xyz),geometry.normal))+1e-4);vec3 hv=normalize(directLight.direction+geometry.viewDir);float s1=sqrt(max(0.,1.-pow(dot(normalize(tg+geometry.normal*.1),hv),2.))),s2=sqrt(max(0.,1.-pow(dot(normalize(tg-geometry.normal*.12),hv),2.)));reflectedLight.directSpecular+=irradiance*(pow(s1,70.)*.012+pow(s2,28.)*.5*material.diffuseColor);','hair'))};
    m.customProgramCacheKey=()=>'hair3'+soft;return m};
  return[mk(false),mk(true)]}
// Team kit painted straight into the garment's texture space
function kitTex(ch,female){const t=canvasTex(1024,1024,(g,w,h)=>{
  const K=ch.kit;g.fillStyle=K.base;g.fillRect(0,0,w,h);
  const f=(x,y,ww,hh,c)=>{g.fillStyle=c;g.fillRect(x*w,y*h,ww*w,hh*h)};
  K.paint(g,w,h,f,female)});t.flipY=false;return t}
// ---------------------------------------------------------------- one person
const SX=new T.Matrix4().makeScale(-1,1,1),_mA=new T.Matrix4(),_q1=new T.Quaternion(),_q2=new T.Quaternion(),_vA=V3(),_vB=V3(),_vC=V3(),_vD=V3(),_ZERO=V3(),_UP=V3(0,1,0);
// rotation taking the bind frame (d0,a0) to (d,a): d = exact direction, a = hinge axis (made perpendicular)
const _b0=new T.Matrix4(),_b1=new T.Matrix4(),_fx=V3(),_fy=V3(),_fz=V3();
function basis(m,d,a){_fy.copy(d).normalize();_fx.copy(a).addScaledVector(_fy,-a.dot(_fy));if(_fx.lengthSq()<1e-8){_fx.set(_fy.y,-_fy.x,0);if(_fx.lengthSq()<1e-6)_fx.set(1,0,0)}_fx.normalize();_fz.crossVectors(_fx,_fy);return m.makeBasis(_fx,_fy,_fz)}
function frameRot(out,d0,a0,d,a){basis(_b0,d0,a0).transpose();basis(_b1,d,a).multiply(_b0);return out.setFromRotationMatrix(_b1)}
class Human{
  constructor(P,ch,opt={}){
    this.P=P;this.ch=ch;const n=P.names.length,bi=P.bi;
    this.q=Array.from({length:n},()=>new T.Quaternion());this.hips=P.head[0].clone();this.pos=P.head.map(h=>h.clone());
    this.bones=P.names.map(()=>{const b=new T.Bone();b.matrixAutoUpdate=false;b.matrixWorldAutoUpdate=false;return b});
    this.skel=new T.Skeleton(this.bones,P.head.map(h=>new T.Matrix4().makeTranslation(-h.x,-h.y,-h.z)));
    this.g=new T.Group();this.uS={value:V3()};this.sv=V3();this.face={blink:0,smile:0,effort:0,nb:2+Math.random()*3};this.morphs=[];
    this.mats(opt);this.measure()}
  add(name,m,cast=true,order=0){const g=this.P.geo[name];if(!g)return null;const s=new T.SkinnedMesh(g,m);s.bindMode='detached';s.bind(this.skel,new T.Matrix4());s.frustumCulled=false;s.castShadow=cast;s.receiveShadow=true;s.renderOrder=order;s.name=name;
    if(g.morphAttributes.position){s.updateMorphTargets();this.morphs.push(s)}this.g.add(s);return s}
  mats(opt){const P=this.P,L=P.look,ch=this.ch,K=ch.kit,u=this.uS,female=!!P.geo.skirt||!!P.geo.dress;
    this.add('body',this.skin=skinMat(tex('tex/'+L.skin+'.webp'),u));if(K.tan)this.skin.color.set(K.tan);if(K.gain)this.skin.color.multiplyScalar(K.gain);
    const fab=tex('tex/fabric_n.webp',false,true),cn=tex('tex/cloth_n.webp',false);
    this.shirtM=clothMat({map:kitTex(ch,female),normalMap:female?null:cn,normalScale:new T.Vector2(.85,.85),side:T.DoubleSide},u);
    this.add('shirt',this.shirtM);this.add('collar',clothMat({color:K.collar||K.shorts,roughness:.9},u,'band0'),false);
    this.add('shorts',clothMat({color:K.shorts,normalMap:cn,normalScale:new T.Vector2(1.3,1.3),side:T.DoubleSide},u));
    const fm=()=>clothMat({color:P.geo.dress?K.dress:K.shorts,normalMap:fab,normalScale:new T.Vector2(.5,.5),side:T.DoubleSide,weave:'14.'},u,'fab');
    if(P.geo.dress)this.add('dress',this.shirtM=fm());if(P.geo.skirt)this.add('skirt',fm());
    this.add('under',clothMat({color:K.under||0x15171c,roughness:.7,side:T.DoubleSide},u),false);
    this.add('socks',clothMat({color:K.socks||0xf3f3f1,side:T.DoubleSide},u),true);
    const shoe=new T.MeshStandardMaterial({map:tex('tex/shoe.webp'),color:K.shoe||0xffffff,roughness:.55});this.add('shoes',shoe);
    const bm=clothMat({color:K.band||0xf4f4f4,roughness:.95,weave:'40.'},u,'band');if(K.headband!==false)this.add('headband',bm,false);if(K.wrist!==false){this.add('wristRight',bm,false);this.add('wristLeft',bm,false)}
    const[h1,h2]=hairMats(tex('tex/hair_'+L.hair+'.webp'),new T.Color('#'+L.hairc),u);this.add('hair',h1);this.add('hair',h2,false,3);
    const al={transparent:true,depthWrite:false,roughness:.8,side:T.DoubleSide};
    this.add('brows',new T.MeshStandardMaterial(Object.assign({map:tex('tex/'+L.brow+'.webp'),color:new T.Color('#'+L.browc)},al)),false,2);
    this.add('lashes',new T.MeshStandardMaterial(Object.assign({map:tex('tex/lash.webp'),color:0x120c0a},al)),false,2.1);
    this.add('eyes',new T.MeshStandardMaterial({map:tex('tex/eye_'+L.eyes+'.webp'),color:0xcfcfcf,roughness:.08,alphaTest:.5,side:T.DoubleSide}),false,1);
    this.add('teeth',new T.MeshStandardMaterial({map:tex('tex/teeth.webp'),color:0xbdb6ac,roughness:.3}),false);
  }
  measure(){const P=this.P,b=P.bi,h=n=>P.head[b[n]];
    const R=this.R={};
    R.hc=h('LeftUpLeg').clone().add(h('RightUpLeg')).multiplyScalar(.5);
    R.legs=['Right','Left'].map(s=>{const H0=h(s+'UpLeg'),K=h(s+'Leg'),A=h(s+'Foot'),B=h(s+'ToeBase');
      return{up:b[s+'UpLeg'],lo:b[s+'Leg'],ft:b[s+'Foot'],toe:b[s+'ToeBase'],hip:H0.clone().sub(R.hc),d1:K.clone().sub(H0),d2:A.clone().sub(K),L1:K.distanceTo(H0),L2:A.distanceTo(K),ah:A.y,ball:V3(0,0,Math.hypot(B.z-A.z,B.x-A.x)),bh:B.y,yaw0:Math.atan2(B.x-A.x,B.z-A.z)}});
    R.legL=Math.min(R.legs[0].L1+R.legs[0].L2,R.legs[1].L1+R.legs[1].L2);
    R.arms=['Right','Left'].map((s,k)=>{const S=h(s+'Arm'),E=h(s+'ForeArm'),W=h(s+'Hand'),ix=h(s+'HandIndex1'),pk=h(s+'HandPinky1'),md=h(s+'HandMiddle1'),f0=md.clone().sub(W).normalize();
      const d1=E.clone().sub(S),d2=W.clone().sub(E),n0=V3().crossVectors(d1,d2).normalize();
      // palm normal: fingers already curl slightly towards the palm
      let pn=V3().crossVectors(ix.clone().sub(W),pk.clone().sub(W)).normalize();const tip=h(s+'HandMiddle3').clone().sub(md);if(tip.dot(pn)<tip.clone().normalize().dot(f0)*0)pn.negate();if(tip.dot(pn)<0)pn.negate();
      const heel=W.clone().lerp(pk,.42),h0=ix.clone().sub(heel);h0.addScaledVector(pn,-h0.dot(pn)).normalize();
      const palm=W.clone().lerp(ix.clone().add(pk).multiplyScalar(.5),.72).addScaledVector(pn,.024);
      const ca=V3().crossVectors(f0,pn).normalize();
      const fingers=[];for(const f of['Index','Middle','Ring','Pinky'])for(let j=1;j<4;j++)fingers.push([b[s+'Hand'+f+j],j]);
      const th=[1,2,3].map(j=>b[s+'HandThumb'+j]);
      return{s,cl:b[s+'Shoulder'],up:b[s+'Arm'],lo:b[s+'ForeArm'],hd:b[s+'Hand'],d1,d2,n0,L1:d1.length(),L2:d2.length(),h0,pn,palm:palm.sub(W),f0,ca,fingers,th,n:n0.clone(),cl0:S.clone().sub(h(s+'Shoulder')),sg:k?1:-1}});
    R.sp0=h('Spine').y*.55+h('Spine1').y*.45;
    R.shY=h('RightArm').y-R.sp0;R.shX=Math.abs(h('RightArm').x);R.shZ=h('RightArm').z-R.hc.z;
  }
  // forward kinematics: positions from the hips along the rest offsets
  fk(from=0){const P=this.P;this.pos[0].copy(this.hips);for(let i=1;i<P.names.length;i++){const p=P.parent[i];this.pos[i].copy(P.head[i]).sub(P.head[p]).applyQuaternion(this.q[p]).add(this.pos[p])}}
  fkOne(i){const P=this.P,p=P.parent[i];return this.pos[i].copy(P.head[i]).sub(P.head[p]).applyQuaternion(this.q[p]).add(this.pos[p])}
  apply(){this.fk();const B=this.bones;for(let i=0;i<B.length;i++)B[i].matrixWorld.makeRotationFromQuaternion(this.q[i]).setPosition(this.pos[i]);
    const f=this.face;for(const m of this.morphs){const t=m.morphTargetInfluences;t[0]=f.blink;t[1]=f.smile;t[2]=f.effort}}
  // two-bone limb: aims bone a (length L1) and b (L2) from S to target T, bending towards pole e
  static ik(S,Tg,L1,L2,pole,outE,outT){const d=_vA.subVectors(Tg,S);let l=d.length();const mx=(L1+L2)*.9985;if(l<1e-5){d.set(0,-1,0);l=1e-5}d.multiplyScalar(1/l);const over=Math.max(0,l-mx);l=Math.min(mx,Math.max(l,Math.abs(L1-L2)+.02));
    const e=_vB.copy(pole).addScaledVector(d,-pole.dot(d));if(e.lengthSq()<1e-8)e.set(d.y,-d.x,.01);e.normalize();
    const c=(L1*L1+l*l-L2*L2)/(2*L1*l),s=Math.sqrt(Math.max(0,1-c*c));outE.copy(S).addScaledVector(d,L1*c).addScaledVector(e,L1*s);outT.copy(S).addScaledVector(d,l);return over}
  snap(){const a=new Float32Array(3+this.q.length*4+3);this.hips.toArray(a,0);this.q.forEach((q,i)=>q.toArray(a,3+i*4));a.set([this.face.smile,this.face.effort,this.face.blink],3+this.q.length*4);return a}
  unsnap(a,b,u){this.hips.set(a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,a[2]+(b[2]-a[2])*u);
    this.q.forEach((q,i)=>{const o=3+i*4;let d=0;for(let k=0;k<4;k++)d+=a[o+k]*b[o+k];const s=d<0?-1:1;q.set(a[o]+(s*b[o]-a[o])*u,a[o+1]+(s*b[o+1]-a[o+1])*u,a[o+2]+(s*b[o+2]-a[o+2])*u,a[o+3]+(s*b[o+3]-a[o+3])*u).normalize()});
    const o=3+this.q.length*4;this.face.smile=a[o];this.face.effort=a[o+1];this.face.blink=a[o+2];this.apply()}
  dispose(){this.g.removeFromParent();this.skel.dispose();this.g.traverse(o=>{if(o.material){if(o.material.map&&o.material.map.isCanvasTexture)o.material.map.dispose();o.material.dispose()}})}
}
