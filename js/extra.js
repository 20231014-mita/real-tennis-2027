// ================================================================ officials and spectators (same bodies, simpler clothes)
class Extra extends Human{
  constructor(P,opt){super(P,null,opt)}
  mats(o){const P=this.P,L=P.look,u=this.uS,td=o.tex||'tex/',S=(m)=>o.tex?m:lit(m);this.tx=[];
    const tx=(f,s=true)=>{const t=tex(td+f,s);this.tx.push(t);return t};
    const sm=S(new T.MeshStandardMaterial({map:tx(L.skin+'.webp'),roughness:.58}));this.add('body',sm);
    const col=(c,nm)=>S(new T.MeshStandardMaterial({color:c,roughness:.88,side:T.DoubleSide,normalMap:nm?tex('tex/cloth_n.webp',false):null}));
    if(P.geo.suit)this.add('suit',S(new T.MeshStandardMaterial({map:tx(o.suit||(L.top+'.webp')),color:o.tex?'#'+(L.tint||'ffffff'):0xffffff,roughness:.85,side:T.DoubleSide})));
    if(P.geo.shirt)this.add('shirt',col(o.shirt||0x1d2f55,true));if(P.geo.pants)this.add('pants',col(o.pants||0xcfc2a4,true));
    this.add('shoes',S(new T.MeshStandardMaterial({color:o.shoes||0x16161a,roughness:.5})));
    this.add('hair',S(new T.MeshStandardMaterial({map:tx('hair_'+L.hair+'.webp'),color:new T.Color('#'+L.hairc),alphaTest:.4,side:T.DoubleSide,roughness:.55})));
    this.add('eyes',S(new T.MeshStandardMaterial({color:0x1c1310,roughness:.2})),false);
  }
  ready(){return new Promise(r=>{const f=()=>this.tx.every(t=>t.image&&t.image.complete)?r():setTimeout(f,30);f()})}
  // set a limb by directions (x = the person's left, y = up, z = forward)
  arm(k,d1,d2,nx){const A=this.R.arms[k],n=V3().crossVectors(d1,d2);if(n.lengthSq()<1e-4)n.copy(A.n0);n.normalize();frameRot(this.q[A.up],A.d1,A.n0,d1,n);frameRot(this.q[A.lo],A.d2,A.n0,d2,n);this.q[A.hd].copy(this.q[A.lo]);this.q[A.cl].copy(this.q[this.P.bi.Spine2]);if(d1.y>.1){_qT.setFromEuler(_eu.set(0,0,A.sg*d1.y*.45));this.q[A.cl].multiply(_qT)}curl(this,A,nx||.15)}
  leg(k,thigh,knee,out=0){const L=this.R.legs[k],s=k?1:-1;_qT.setFromEuler(_eu.set(-thigh*D2R,s*out*D2R,0,'YXZ'));this.q[L.up].copy(_qT);this.q[L.lo].setFromEuler(_eu.set((knee-thigh)*D2R,s*out*D2R,0,'YXZ'));this.q[L.ft].setFromEuler(_eu.set(0,s*(out+4)*D2R,0,'YXZ'));this.q[L.toe].copy(this.q[L.ft])}
  pose(kind,seed=0){const b=this.P.bi,rs=(i)=>{const x=Math.sin(seed*12.9898+i*78.233)*43758.5453;return x-Math.floor(x)};
    const tr=(lean,tw=0)=>{this.q[0].identity();for(const[n,k]of[['Spine',.3],['Spine1',.65],['Spine2',1],['Neck',.8],['Head',.3]])this.q[b[n]].setFromEuler(_eu.set(lean*k*D2R,tw*k*D2R,0,'YXZ'))};
    const sit=kind==='sit'||kind==='clap'||kind==='chair';
    if(sit){this.hips.copy(this.P.head[0]);this.hips.y+=.52-this.R.hc.y;this.leg(0,84,86+rs(1)*10,8+rs(2)*8);this.leg(1,84,86+rs(3)*10,8+rs(4)*8)}
    else{this.hips.copy(this.P.head[0]);this.leg(0,2,4,3);this.leg(1,2,4,3)}
    if(kind==='sit'){tr(4+rs(5)*16,(rs(6)-.5)*22);const v=rs(7);
      if(v<.55)for(const k of[0,1]){const s=k?1:-1;this.arm(k,V3(s*.22,-.88,.35),V3(-s*.35,-.35,.9))}
      else if(v<.75){this.arm(0,V3(-.2,-.85,.45),V3(.35,.75,.55));this.arm(1,V3(.2,-.85,.45),V3(-.5,-.1,.9))}
      else for(const k of[0,1]){const s=k?1:-1;this.arm(k,V3(s*.3,-.8,.45),V3(-s*.75,.05,.6))}}
    if(kind==='clap'){tr(6);for(const k of[0,1]){const s=k?1:-1;this.arm(k,V3(s*.3,-.72,.6),V3(-s*.42,.62,.62))}}
    if(kind==='cheer'){tr(-4);const v=rs(8);if(v<.55)for(const k of[0,1]){const s=k?1:-1;this.arm(k,V3(s*.55,.75,.2),V3(s*.12,.98,.1))}
      else if(v<.8){this.arm(0,V3(-.45,.85,.25),V3(.05,1,.1));this.arm(1,V3(.3,-.8,.4),V3(-.35,.6,.7))}
      else for(const k of[0,1]){const s=k?1:-1;this.arm(k,V3(s*.35,-.5,.75),V3(-s*.42,.72,.5))}}
    if(kind==='chair'){tr(2);for(const k of[0,1]){const s=k?1:-1;this.arm(k,V3(s*.22,-.9,.3),V3(-s*.2,-.3,.95))}}
    if(kind==='judge'){tr(38);this.hips.y-=.06;this.hips.z-=.1;this.leg(0,20,34,10);this.leg(1,20,34,10);for(const k of[0,1]){const s=k?1:-1;this.arm(k,V3(s*.25,-.82,.35),V3(-s*.12,-.95,.1))}}
    if(kind==='stand'){tr(1);for(const k of[0,1]){const s=k?1:-1;this.arm(k,V3(s*.16,-.97,-.16),V3(-s*.34,-.9,-.3))}}
    if(kind==='kneel'){tr(14);this.hips.y=this.P.head[0].y-this.R.hc.y+this.R.legs[0].L1+.06;this.leg(0,-4,86,4);this.q[this.R.legs[0].ft].setFromEuler(_eu.set(75*D2R,0,0));this.leg(1,86,90,8);this.arm(0,V3(-.2,-.9,.3),V3(.2,-.6,.8));this.arm(1,V3(.2,-.8,.5),V3(-.3,-.35,.9))}
  }
}
