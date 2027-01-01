// ================================================================ film pipeline: HDR → depth of field → bloom → tone curve, grade, grain
const FXU={tC:{value:null},tB:{value:null},exp:{value:1},sat:{value:1},tint:{value:new T.Color(1,1,1)},bloom:{value:.055},vig:{value:.32},grain:{value:.018},t:{value:0},px:{value:new T.Vector2()},sharp:{value:.22},blurA:{value:0},rect:{value:new T.Vector4(0,0,1,1)}};
const FX=(()=>{
  const gl=ren.getContext(),half=!!(gl.getExtension('EXT_color_buffer_float')||gl.getExtension('EXT_color_buffer_half_float'));
  const q=new T.Mesh(new T.PlaneGeometry(2,2)),qs=new T.Scene(),qc=new T.OrthographicCamera(-1,1,1,-1,0,1);q.frustumCulled=false;qs.add(q);
  const vs='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
  const sh=(u,f)=>new T.ShaderMaterial({uniforms:u,vertexShader:vs,fragmentShader:'varying vec2 v;\n'+f,depthTest:false,depthWrite:false});
  const down=sh({t:{value:null},p:{value:new T.Vector2()},th:{value:0}},`uniform sampler2D t;uniform vec2 p;uniform float th;
    vec3 s(vec2 o){vec3 c=min(texture2D(t,v+o*p).rgb,vec3(24.));if(th>0.){float l=max(c.r,max(c.g,c.b));c*=max(0.,l-th)/max(l,1e-3);c/=1.+dot(c,vec3(.04));}return c;}
    void main(){vec3 c=s(vec2(0.))*.25+(s(vec2(-1.,-1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.))+s(vec2(1.,1.)))*.125+(s(vec2(-2.,0.))+s(vec2(2.,0.))+s(vec2(0.,-2.))+s(vec2(0.,2.)))*.0625;gl_FragColor=vec4(c,1.);}`);
  const up=sh({t:{value:null},b:{value:null},p:{value:new T.Vector2()},k:{value:1}},`uniform sampler2D t,b;uniform vec2 p;uniform float k;
    void main(){vec3 c=texture2D(t,v).rgb*.25;for(int i=0;i<4;i++){float a=float(i)*1.5708;c+=texture2D(t,v+vec2(cos(a),sin(a))*p).rgb*.125;c+=texture2D(t,v+vec2(cos(a+.785),sin(a+.785))*p*1.2).rgb*.0625;}gl_FragColor=vec4(texture2D(b,v).rgb+c*k,1.);}`);
  // depth of field: gathers a disc whose radius follows the distance from the focus plane
  const dof=sh({t:{value:null},d:{value:null},p:{value:new T.Vector2()},nf:{value:new T.Vector2()},foc:{value:5},amt:{value:1}},`#define TAPS ${COARSE?24:42}
    uniform sampler2D t,d;uniform vec2 p,nf;uniform float foc,amt;
    float z(vec2 u){float q=texture2D(d,u).x*2.-1.;return 2.*nf.x*nf.y/(nf.y+nf.x-q*(nf.y-nf.x));}
    float coc(float x){return clamp(amt*abs(x-foc)/x*foc*.16,0.,1.);}
    void main(){float z0=z(v),c0=coc(z0);vec3 s=texture2D(t,v).rgb;float w=1.;s*=w;
      for(int i=1;i<TAPS;i++){float fi=float(i),r=sqrt(fi/float(TAPS))*16.,a=fi*2.39996;vec2 u=v+vec2(cos(a),sin(a))*r*p;float zs=z(u),cs=coc(zs);if(zs>z0)cs=min(cs,c0*1.6);float k=smoothstep(r-2.,r+1.,cs*16.);vec3 c=min(texture2D(t,u).rgb,vec3(14.));k*=1.+.25*max(0.,max(c.r,c.g)-1.5);s+=c*k;w+=k;}
      gl_FragColor=vec4(s/w,1.);}`);
  const fin=sh(FXU,`uniform sampler2D tC,tB;uniform float exp,sat,bloom,vig,grain,t,sharp;uniform vec3 tint;uniform vec2 px;uniform vec4 rect;
    vec3 aces(vec3 c){const mat3 A=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777);const mat3 B=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);c=A*c;c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.432951)+.238081);return clamp(B*c,0.,1.);}
    float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+t*7.13)*43758.5453);}
    vec3 tc(vec2 u){vec3 c=texture2D(tC,u).rgb;return c/(1.+max(c.r,max(c.g,c.b)));}
    void main(){vec2 u=rect.xy+v*rect.zw;vec3 c=texture2D(tC,u).rgb;
      if(sharp>0.){vec3 m=tc(u),n=(tc(u+vec2(px.x,0.))+tc(u-vec2(px.x,0.))+tc(u+vec2(0.,px.y))+tc(u-vec2(0.,px.y)))*.25;vec3 r=max(m+(m-n)*sharp*2.,0.);r=min(r,vec3(.995));c=r/(1.-max(r.r,max(r.g,r.b))*.9999);}
      c+=texture2D(tB,u).rgb*bloom;c*=exp*tint;vec2 q=v-.5;c*=1.-vig*smoothstep(.18,.95,dot(q,q)*2.);
      c=aces(c*.92);float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,sat);
      c=mix(c,c*c*(3.-2.*c),.16);c=pow(max(c,0.),vec3(1./2.2));c+=(h(gl_FragCoord.xy)-.5)*grain*(1.-.6*l);gl_FragColor=vec4(c,1.);}`);
  let A=null,D=null,F=null,B=[],BU=[],w=0,hh=0,ok=half,msaa=4,dofOK=half;
  const mk=(x,y,o={})=>new T.WebGLRenderTarget(Math.max(1,x|0),Math.max(1,y|0),Object.assign({type:half?T.HalfFloatType:T.UnsignedByteType,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:false,stencilBuffer:false,generateMipmaps:false},o));
  function size(x,y){if(x===w&&y===hh&&A)return;w=x;hh=y;[A,D,F,...B,...BU].forEach(r=>{if(r){if(r.depthTexture)r.depthTexture.dispose();r.dispose()}});D=F=null;
    A=mk(w,hh,{depthBuffer:true,stencilBuffer:true,samples:msaa});B=[];BU=[];let a=w/2,b=hh/2;for(let i=0;i<6&&b>6;i++){B.push(mk(a,b));BU.push(mk(a,b));a/=2;b/=2}FXU.px.value.set(1/w,1/hh)}
  const run=(m,rt)=>{q.material=m;ren.setRenderTarget(rt);ren.render(qs,qc)};
  function bloom(src){down.uniforms.th.value=1.15;let s=src;for(let i=0;i<B.length;i++){down.uniforms.t.value=s;down.uniforms.p.value.set(1/(i?B[i-1].width:w),1/(i?B[i-1].height:hh));run(down,B[i]);down.uniforms.th.value=0;s=B[i].texture}
    let u=B[B.length-1].texture;for(let i=B.length-2;i>=0;i--){up.uniforms.t.value=u;up.uniforms.b.value=B[i].texture;up.uniforms.p.value.set(1.2/B[i+1].width,1.2/B[i+1].height);up.uniforms.k.value=.95;run(up,BU[i]);u=BU[i].texture}return u}
  // views: [{cam,rect:[x,y,w,h] in 0..1}], focus = {d: metres, a: amount} for the single-view cinematic shots
  function render(views,focus,pre){
    const au=ren.autoClear;let tgt=A,df=focus&&dofOK&&views.length===1&&focus.a>.02;
    if(df&&!D){try{D=mk(w,hh,{depthBuffer:true,samples:msaa});D.depthTexture=new T.DepthTexture(w|0,hh|0);D.depthTexture.type=T.UnsignedIntType;F=mk(w,hh);ren.setRenderTarget(D);const g=ren.getContext();if(g.checkFramebufferStatus(g.FRAMEBUFFER)!==g.FRAMEBUFFER_COMPLETE)throw 0}catch(e){dofOK=false;D=null;df=false}}
    if(df)tgt=D;
    ren.setRenderTarget(tgt);ren.autoClear=true;ren.setScissorTest(views.length>1);
    views.forEach((V,i)=>{const r=V.rect;tgt.viewport.set(r[0]*w,r[1]*hh,r[2]*w,r[3]*hh);tgt.scissor.copy(tgt.viewport);tgt.scissorTest=views.length>1;if(pre)pre(V.cam);ren.shadowMap.autoUpdate=i===0;ren.setRenderTarget(tgt);ren.render(scene,V.cam)});
    ren.shadowMap.autoUpdate=true;ren.setScissorTest(false);tgt.viewport.set(0,0,w,hh);tgt.scissorTest=false;
    let src=tgt.texture;
    if(df){const c=views[0].cam;dof.uniforms.t.value=src;dof.uniforms.d.value=D.depthTexture;dof.uniforms.p.value.set(hh/1080/w,hh/1080/hh);dof.uniforms.nf.value.set(c.near,c.far);dof.uniforms.foc.value=focus.d;dof.uniforms.amt.value=focus.a;run(dof,F);src=F.texture}
    FXU.tC.value=src;FXU.tB.value=bloom(src);FXU.t.value=(FXU.t.value+.017)%10;run(fin,null);ren.setRenderTarget(null);ren.autoClear=au}
  return{size,render,get half(){return half},setMSAA(n){if(n!==msaa){msaa=n;w=0}},get w(){return w},get h(){return hh}}
})();
// ---- quality: smooth motion comes first. In "auto" the picture steps down until the screen keeps up (60 fps),
// and steps back up again when there is clearly room to spare.
const QL={auto:true,lv:COARSE?1:0,n:0,acc:0,slow:0,good:0,hold:1,cap:0,down:0};
const QPR=()=>{const d=Math.min(devicePixelRatio||1,COARSE?2.25:2),base={max:d,high:Math.min(d,1.6),mid:Math.min(d,1.15),low:Math.min(d,.85)};return base};
function targetPR(){const b=QPR(),q=OPT.q||'auto';if(q==='max')return b.max;if(q==='mid')return b.mid;if(q==='low')return b.low;return[COARSE?Math.min(b.max,2):b.high,COARSE?Math.min(b.max,1.6):b.high*.88,COARSE?Math.min(b.max,1.35):b.mid,COARSE?1.1:b.low,COARSE?.85:b.low*.8][QL.lv]}
function resize(){const pr=targetPR(),x=Math.max(2,Math.floor(innerWidth*pr)),y=Math.max(2,Math.floor(innerHeight*pr));if(ren.domElement.width!==x||ren.domElement.height!==y||FX.w!==x||FX.h!==y){ren.setSize(x,y,false);FX.size(x,y)}}
function fitCheck(){resize()}
function setLevel(n){const d=n>QL.lv;QL.lv=n;QL.hold=d?1:2;QL.good=0;const sh=[COARSE?2048:4096,COARSE?1536:2560,1536,1280,1024][n];if(sun.shadow.mapSize.x!==sh){sun.shadow.mapSize.set(sh,sh);if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null}}FX.setMSAA(n>=3?2:4);resize()}
function qualityTick(raw){if((OPT.q||'auto')!=='auto'||document.hidden||raw<=0||raw>.3||window.__norender)return;
  QL.n++;QL.acc+=raw;if(QL.acc<1)return;const f=QL.n/QL.acc;QL.n=0;QL.acc=0;if(QL.hold-->0)return;
  if(f<54){QL.good=0;if(++QL.slow>=(f<42?1:2)&&QL.lv<4){QL.slow=0;QL.cap=Math.max(QL.cap,QL.lv+1);QL.down=performance.now();setLevel(QL.lv+1)}}
  else{QL.slow=0;if(f>58&&++QL.good>=12&&QL.lv>0&&(QL.lv>QL.cap||performance.now()-QL.down>60000)){QL.cap=Math.max(0,QL.lv-1);setLevel(QL.lv-1)}}}
