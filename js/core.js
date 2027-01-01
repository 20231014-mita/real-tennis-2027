// ================================================================ physics (real units: m, s, rad/s)
let E=.77,MU=.6;const R=.0335,G=9.81,DT=1/240,CD=.55,AK=.5*1.21*Math.PI*R*R/.057;
const HL=11.885,SW=4.115,DW=5.485,SL=6.4,NX=6.4,TOL=.02;
const netH=x=>{const t=Math.min(1,Math.abs(x)/NX);return .914+(1.07-.914)*t*t};
const inSingles=(x,z,side)=>{const d=z*side;return d>=0&&d<=HL+TOL&&Math.abs(x)<=SW+TOL};
const inBox=(x,z,side,bs)=>{const d=z*side,xx=x*bs;return d>=0&&d<=SL+TOL&&xx>=-TOL&&xx<=SW+TOL};
const ev={x:0,y:0,z:0};
// One 240 Hz step: gravity, drag, Magnus lift, net, bounce with friction<->spin exchange.
// Returns 0 none, 1 bounce, 2 net, 3 net cord. Event point in ev.
function step(s,dt,net){
  const vx=s.vx,vy=s.vy,vz=s.vz,sp=Math.hypot(vx,vy,vz);
  let ax=0,ay=-G,az=0;
  if(sp>.05){
    const k=AK*CD*sp;ax-=k*vx;ay-=k*vy;az-=k*vz;
    const h=Math.hypot(vx,vz);
    if(h>.01&&Math.abs(s.w)>1){
      const sg=s.w>0?1:-1,a1=vz/h*sg,a3=-vx/h*sg;
      const dx=-a3*vy,dy=a3*vx-a1*vz,dz=a1*vy,dl=Math.hypot(dx,dy,dz)||1;
      const rw=R*Math.abs(s.w),cl=rw/(2*rw+sp),f=AK*cl*sp*sp/dl;
      ax+=dx*f;ay+=dy*f;az+=dz*f;
    }
  }
  // sidespin (spin about the vertical axis): curves the ball sideways, e.g. a slice serve swinging wide
  if(s.ws&&sp>.05){const sg=s.ws>0?1:-1,rw=R*Math.abs(s.ws),cl=rw/(2*rw+sp),hx=sg*vz,hz=-sg*vx,hl=Math.hypot(hx,hz)||1,f=AK*cl*sp*sp/hl;ax+=hx*f;az+=hz*f;s.ws*=1-.05*dt}
  s.w*=1-.03*dt;
  const px=s.x,py=s.y,pz=s.z;
  s.vx+=ax*dt;s.vy+=ay*dt;s.vz+=az*dt;
  s.x+=s.vx*dt;s.y+=s.vy*dt;s.z+=s.vz*dt;
  if(net&&(pz<0)!==(s.z<0)){
    const t=pz/(pz-s.z),cx=px+(s.x-px)*t,cy=py+(s.y-py)*t;
    if(Math.abs(cx)<=NX){
      const nh=netH(cx);
      if(cy-R<nh){
        const d=s.z-pz>0?1:-1;ev.x=cx;ev.y=nh;ev.z=0;
        if(cy>=nh){s.vx*=.45;s.vz*=.45;s.vy=Math.abs(s.vy*.45)*.3+.8;s.w*=.3;s.x=cx;s.y=nh+R;s.z=d*R*1.2;return 3}
        s.vx*=.2;s.vy=Math.min(s.vy,0)*.2;s.vz=-s.vz*.06;s.w=0;s.x=cx;s.y=cy;s.z=-d*(R+.01);return 2;
      }
    }
  }
  if(s.y<R&&s.vy<0){
    const t=Math.min(1,Math.max(0,(py-R)/Math.max(py-s.y,1e-6))),cx=px+(s.x-px)*t,cz=pz+(s.z-pz)*t;
    s.x=cx;s.z=cz;s.y=R;
    const vin=-s.vy;let hs=Math.hypot(s.vx,s.vz);
    const ux=hs>1e-4?s.vx/hs:0,uz=hs>1e-4?s.vz/hs:1;
    if(vin<.6){hs=Math.max(0,hs-1.5*dt);s.vx=ux*hs;s.vz=uz*hs;s.vy=0;s.w=hs/R;return 0}
    const back=s.w< -150,slip=hs-R*s.w,mi=MU*(1+E)*vin,dv=(slip>0?-1:slip<0?1:0)*Math.min(mi,Math.abs(slip)/2.5);
    hs=Math.max(0,hs+dv);s.w-=1.5*dv/R;
    s.vx=ux*hs;s.vz=uz*hs;s.vy=vin*E*(back?.86:1);if(s.ws)s.ws*=.4;   // heavy backspin (slice) skids and stays low
    ev.x=cx;ev.y=0;ev.z=cz;return 1;
  }
  return 0;
}
// Distance to first bounce along (dx,dz), and net clearance in o.clear
function landDist(f,vx,vy,vz,w,dx,dz,o,ws=0){
  const s={x:f.x,y:f.y,z:f.z,vx,vy,vz,w,ws};o.clear=-1;let crossed=false;
  for(let i=0;i<960;i++){
    const px=s.x,py=s.y,pz=s.z,e=step(s,DT,false);
    if(!crossed&&(pz<0)!==(s.z<0)){crossed=true;const t=pz/(pz-s.z);o.clear=py+(s.y-py)*t-R-netH(px+(s.x-px)*t)}
    if(e===1){o.lx=ev.x;o.lz=ev.z;return (ev.x-f.x)*dx+(ev.z-f.z)*dz}
  }
  return 999;
}
// Launch velocity that lands on (tx,tz) with pace hs, spin w and min net clearance; slows down until it clears.
function solve1(f,tx,tz,hs,w,clear,ws,o){
  let dx=tx-f.x,dz=tz-f.z;const dist=Math.max(Math.hypot(dx,dz),.5),l=Math.hypot(dx,dz)||1;dx/=l;dz/=l;
  let best=null;
  for(let a=0;a<16;a++){
    let lo=-15,hi=25;
    for(let i=0;i<22;i++){const m=(lo+hi)/2;if(landDist(f,dx*hs,m,dz*hs,w,dx,dz,o,ws)<dist)lo=m;else hi=m}
    const vy=(lo+hi)/2;landDist(f,dx*hs,vy,dz*hs,w,dx,dz,o,ws);best=[dx*hs,vy,dz*hs];
    if(o.clear>=clear)return best;hs*=.9;
  }
  return best;
}
// Launch velocity that lands on (tx,tz) with pace hs, spin w (and sidespin ws) and min net clearance.
// With sidespin the aim point is shifted until the curving ball lands on the target.
function solve(f,tx,tz,hs,w,clear,ws=0){
  const o={};let ax=tx,az=tz,v=solve1(f,ax,az,hs,w,clear,ws,o);
  for(let k=0;k<3&&ws;k++){if(o.lx===undefined)break;ax+=tx-o.lx;az+=tz-o.lz;v=solve1(f,ax,az,hs,w,clear,ws,o)}
  return v;
}

// ================================================================ state
const rnd=(a,b)=>a+Math.random()*(b-a);
const disc=r=>{const a=Math.random()*6.2832,m=Math.sqrt(Math.random())*r;return[Math.cos(a)*m,Math.sin(a)*m]};
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
// seeded random for the daily challenge (same feeds / targets for everyone on the same day)
function mulberry(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
let srnd=Math.random;const srng=(a,b)=>a+srnd()*(b-a);
const ball={x:0,y:1,z:-12,vx:0,vy:0,vz:0,w:0,ws:0,b1z:0,live:false,last:0,bounces:0,serve:false,net:false,kmh:0,acc:0};
const touch=matchMedia('(pointer:coarse)').matches;
const STYLES={
  base:{n:'ストローク型',pace:1.1,aim:.95,net:.04,slice:.08,lob:.06,err:1.15,spd:1,serve:1},
  sv:{n:'サーブ&ボレー型',pace:1,aim:.7,net:.8,slice:.28,lob:.04,err:1,spd:1.03,serve:1.1},
  def:{n:'粘り型',pace:.86,aim:.45,net:0,slice:.18,lob:.28,err:.55,spd:1.1,serve:.9},
  all:{n:'オールラウンダー',pace:1,aim:.75,net:.25,slice:.16,lob:.12,err:.9,spd:1,serve:1},
  feed:{n:'練習相手',pace:.72,aim:0,net:0,slice:0,lob:0,err:0,spd:1.08,serve:.8}};
function mkPlayer(side,ctrl,name){return{side,ctrl,ai:!ctrl,name,x:0,z:side*(HL+.5),vx:0,vz:0,max:6.4,base:6.4,reach:1.55,baseReach:1.55,acc:1,
  tx:0,tz:0,useT:false,sw:null,ph:0,hop:0,yawOff:0,pose:null,g:null,stam:1,charge:0,req:-10,reqType:'topspin',lane:1,netter:false,rush:false,
  style:STYLES.all,brain:{seen:-1,react:0,err:[0,0],letGo:false,next:0,mine:true}}}
// Six original characters. Types and specials follow the Mario Tennis idea (all-round / power / speed /
// technique / tricky / defence; a special meter that fills as you rally), but all characters are our own.
// small woven crest, collar line and hem tape shared by the kits
function KD(g,w,h,ink,trim,f){const crest=(x,y,s,r=0)=>{g.save();g.translate(x*w,y*h);g.rotate(r);g.scale(s,s);g.fillStyle=ink;g.beginPath();g.arc(0,0,11,0,7);g.fill();g.fillStyle=trim;g.beginPath();g.ellipse(-3,0,9,5,.9,0,7);g.fill();g.restore()};
  if(f){crest(.60,.14,1.15,-1.57)}else{crest(.155,.135,1.1);crest(.5,.135,1.1)}}
const CHARS=[
 {id:'sora',kit:{base:'#c8202b',shorts:0x14161c,shoe:0xffffff,band:0xf4f4f4,paint:(g,w,h,f)=>{const gr=g.createLinearGradient(0,0,0,h*.42);gr.addColorStop(0,'#d92a33');gr.addColorStop(1,'#8f121c');g.fillStyle=gr;g.fillRect(0,0,w,h*.43);f(.68,.05,.3,.38,'#14161c');KD(g,w,h,'#ffffff','#14161c')}},n:'ソラ',type:'オールラウンド',col:'#e8433c',shirt:0xe23b3b,shorts:0x1d2f6b,hair:0x2a1a12,cap:0xe23b3b,skin:0xe2b08c,acc:0xffd23a,h:1,spd:1,pow:1,spin:1,ctl:1,reach:0,
   sp:{n:'スターショット',kind:'shot',d:'光の速さで伸びる超高速ショット。コースは絶対にぶれず、返球も乱れる'}},
 {id:'gou',kit:{base:'#1c1d24',shorts:0x3b1f63,shoe:0xe9e9ee,band:0x6a35b0,gain:1.5,paint:(g,w,h,f)=>{f(0,0,1,.43,'#1b1c23');for(let i=0;i<46;i++){g.fillStyle='rgba(122,62,205,'+(.5*(1-i/46))+')';g.fillRect(0,h*(.41-i*.006),w*.67,h*.004)}f(.68,.05,.3,.38,'#5b2c9c');KD(g,w,h,'#c9a6ff','#5b2c9c')}},n:'ゴウ',type:'パワー',col:'#8a4bd8',shirt:0x5a2d91,shorts:0x222228,hair:0x111111,cap:0,skin:0xb98058,acc:0xff7a1a,h:1.07,spd:.9,pow:1.14,spin:.95,ctl:.9,reach:.1,
   sp:{n:'メテオドライブ',kind:'shot',d:'炎の剛速球。返した相手は大きく吹き飛ばされ、甘い球しか返せない'}},
 {id:'mirai',kit:{base:'#0e93b4',shorts:0xf2f4f6,under:0x0b5f78,shoe:0xffffff,band:0xffffff,paint:(g,w,h,f)=>{f(0,0,1,1,'#0f97b8');for(let i=0;i<30;i++){g.fillStyle='rgba(255,255,255,'+(.11*(1-i/30))+')';g.fillRect(w*(.02+i*.012),0,w*.006,h)}f(.7,.56,.3,.3,'#0a6d8a');KD(g,w,h,'#ffffff','#0a6d8a',1)}},n:'ミライ',type:'スピード',col:'#1fb6d6',shirt:0x18a8c9,shorts:0xf4f4f4,hair:0x6b3a1e,cap:0,skin:0xf0c8a6,acc:0x18a8c9,h:.94,spd:1.14,pow:.92,spin:1,ctl:1,reach:0,
   sp:{n:'ゲイルダッシュ',kind:'dash',d:'7秒間、風のように走り、どんな球にも追いついて正確に返す'}},
 {id:'ren',kit:{base:'#f3f5f4',shorts:0xf3f5f4,shoe:0xffffff,band:0x1d7f45,paint:(g,w,h,f)=>{f(0,0,1,1,'#f1f3f2');f(0,.30,.68,.035,'#1c7c44');f(0,.342,.68,.012,'#1c7c44');f(.68,.05,.3,.38,'#1c7c44');KD(g,w,h,'#1c7c44','#1c7c44')}},n:'レン',type:'テクニック',col:'#2fae5f',shirt:0x248f4d,shorts:0xf2f2f2,hair:0x1a1410,cap:0xf2f2f2,skin:0xd8a582,acc:0xffffff,h:1,spd:.98,pow:.96,spin:1.15,ctl:1.3,reach:0,
   sp:{n:'ミラージュカーブ',kind:'shot',d:'大きく曲がってライン際ぎりぎりに落ちる魔球'}},
 {id:'luna',kit:{base:'#f4f1f3',shorts:0xc93a78,under:0x5a1a38,shoe:0xffffff,band:0xffffff,headband:false,paint:(g,w,h,f)=>{f(0,0,1,1,'#f3f0f2');for(let i=0;i<46;i++){g.fillStyle='rgba(206,58,122,'+(.9*(1-i/46))+')';g.fillRect(w*(.02+i*.006),0,w*.0062,h*.43)}f(.7,.56,.3,.3,'#c93a78');KD(g,w,h,'#c93a78','#ffffff',1)}},n:'ルナ',type:'トリッキー',col:'#e85aa8',shirt:0xe0559f,shorts:0x2a2440,hair:0xd8c3a0,cap:0,skin:0xf2d0b8,acc:0x9c6cff,h:.96,spd:1.04,pow:.95,spin:1.2,ctl:1.05,reach:0,
   sp:{n:'ファントムショット',kind:'shot',d:'ボールがほとんど見えなくなり、着地の直前に現れる'}},
 {id:'taiga',kit:{base:'#e08a16',shorts:0x15233f,shoe:0xf1f1f1,band:0x15233f,tan:0xf1dcc8,paint:(g,w,h,f)=>{f(0,0,1,1,'#e28c17');for(let i=-6;i<16;i++){g.save();g.beginPath();g.rect(0,0,w*.67,h*.43);g.clip();g.translate(i*92,0);g.rotate(.42);g.fillStyle='rgba(21,35,63,.9)';if(i%4===0)g.fillRect(0,-300,26,1200);g.fillStyle='rgba(255,255,255,.12)';g.fillRect(44,-300,9,1200);g.restore()}f(.68,.05,.3,.38,'#15233f');KD(g,w,h,'#ffffff','#15233f')}},n:'タイガ',type:'ディフェンス',col:'#f0a020',shirt:0xe8961c,shorts:0x1d2f6b,hair:0x3a2a1a,cap:0x1d2f6b,skin:0xc68a64,acc:0x1d2f6b,h:1.03,spd:.97,pow:.97,spin:1,ctl:1.1,reach:.3,
   sp:{n:'アイアンウォール',kind:'wall',d:'8.5秒間、どんな球にも届き、深く鋭く打ち返す鉄壁の守り'}}];
const H=mkPlayer(-1,1,'YOU'),HP=mkPlayer(-1,0,'パートナー'),C=mkPlayer(1,0,'CPU'),C2=mkPlayer(1,0,'CPU2');
let PL=[H,C];
// online play state (room capability): host simulates, guest sends inputs and draws the host's state
const NET={role:null,peer:null,wait:false,live:false,inp:{c:{}},gin:{x:0,y:0},prevC:{}};   // online play is not part of this edition
const opps=p=>PL.filter(q=>q.side!==p.side);
const mate=p=>PL.find(q=>q.side===p.side&&q!==p);
const teamOf=side=>PL.filter(q=>q.side===side);
const fwd=p=>-p.side; // forward z direction
const rightX=p=>p.side<0?1:-1;
const M={state:'title',mode:'match',serving:-1,server:H,receiver:C,serverX:.8,box:-1,toss:false,second:false,pts:[0,0],gms:[0,0],toWin:3,
  timer:0,cpuT:0,hits:0,rally:0,winner:0,lastHit:0,paused:false,dbl:false,names:['YOU','CPU'],srvIdx:[0,0],round:0,replay:null,hawk:null,next:null,after:null};
let SKILL=.7;
const DIFFS=[{n:'やさしい',en:'EASY',skill:.35,cpu:5.3,reach:.25},{n:'ふつう',en:'NORMAL',skill:.7,cpu:6.2,reach:0},{n:'つよい',en:'HARD',skill:.95,cpu:6.9,reach:-.1}];
const SURF={hard:{n:'ハード',en:'HARD COURT',E:.77,MU:.6},clay:{n:'クレー',en:'CLAY',E:.8,MU:.86},grass:{n:'芝',en:'GRASS',E:.68,MU:.36}};
const TIMES={day:'昼',eve:'夕方',night:'ナイター',rain:'雨（屋根を閉める）'};
// World Tour: a season of four (fictional) events across surfaces; ranking points by round reached
const TOURS=[
  {n:'有明オープン',surf:'hard',time:'day',opp:[['T.サトウ','all'],['M.ガルシア','def'],['R.ハンセン','base']]},
  {n:'レッドクレー・カップ',surf:'clay',time:'eve',opp:[['L.ロペス','def'],['P.ノヴァク','base'],['C.ルイス','def']]},
  {n:'グラスコート選手権',surf:'grass',time:'day',opp:[['J.スミス','sv'],['O.ベネット','all'],['W.テイラー','sv']]},
  {n:'ナイト・ファイナルズ',surf:'hard',time:'night',opp:[['K.ナカムラ','all'],['S.オカダ','sv'],['A.ロッシ','base']]}];
const ROUNDN=['準々決勝','準決勝','決勝'],RPTS=[10,90,180,500];
const carGet=()=>store.get('career',{season:1,ev:0,pts:0,titles:0,best:150});
const rankOf=pts=>Math.max(1,150-Math.floor(pts/7));
function assignOppChars(){const c1=+OPT.c1||0,oth=[0,1,2,3,4,5].filter(i=>i!==c1);
  TOUR.forEach((t,i)=>{t.ci=oth[(i+1)%5];t.name=CHARS[t.ci].n});
  TOURS.forEach((e,ei)=>e.opp.forEach((o,i)=>{o[2]=oth[(ei*3+i+2)%5];o[0]=CHARS[o[2]].n}))}
const TOUR=[{r:'1回戦',name:'K.ナカムラ',style:'def'},{r:'準々決勝',name:'D.ミラー',style:'all'},{r:'準決勝',name:'S.オカダ',style:'sv'},{r:'決勝',name:'A.ロッシ',style:'base'}];
const CHAL={rally:{n:'ラリー',goal:20,d:'練習相手と20回続けよう（ミスは3回まで）'},ace:{n:'エース',goal:3,reps:10,d:'10本のサーブでサービスエースを3本'},
  target:{n:'的あて',goal:5,reps:10,d:'10球のうち5球を的に当てよう'},volley:{n:'ボレー',goal:7,reps:10,d:'ネット前で10球のうち7球ボレーを決めよう'}};
const store={get(k,d){try{const v=localStorage.getItem('rt_'+k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{localStorage.setItem('rt_'+k,JSON.stringify(v))}catch(e){}}};
const OPT=Object.assign({dif:1,len:3,mode:'match',surf:'hard',time:'day',style:'auto',chal:'rally',land:'on',shirt:'red',rk:'black',c1:'0',c2:'1',cc:'auto',q:'auto',cam:'tv',spm:'off'},store.get('opt',{}));if(OPT.mode==='online')OPT.mode='match';   // online play was removed
let ST=null;
function newStats(){return{won:[0,0],ace:[0,0],win:[0,0],err:[0,0],df:[0,0],fs:[0,0],mx:[0,0],fsIn:[0,0],fsTot:[0,0],rally:0,perfect:0,hits:0,power:0,timed:0}}
const isChal=()=>M.mode==='chal'||M.mode==='daily';
const spOn=()=>OPT.spm==='on';
const today=()=>{const d=new Date();return d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate()};

// ================================================================ input (two control sets: 1 = you, 2 = second player)
const keys={};
const PR={1:{T:0,S:0,L:0,M:0,X:0},2:{T:0,S:0,L:0,M:0,X:0}},HD={1:{T:0,S:0,L:0,M:0,X:0},2:{T:0,S:0,L:0,M:0,X:0}};
let pressPause=false,pressR=false,anyPress=false;
const KEYMAP={KeyJ:[1,'T'],Space:[1,'T'],KeyK:[1,'S'],KeyL:[1,'L'],KeyI:[1,'M'],KeyU:[1,'X'],Digit4:[2,'M'],Numpad4:[2,'M'],Digit5:[2,'X'],Numpad5:[2,'X'],
  Digit1:[2,'T'],Numpad1:[2,'T'],Comma:[2,'T'],Digit2:[2,'S'],Numpad2:[2,'S'],Period:[2,'S'],Digit3:[2,'L'],Numpad3:[2,'L'],Slash:[2,'L']};
addEventListener('keydown',e=>{keys[e.code]=1;let k=KEYMAP[e.code];if(k&&k[0]===2&&(M.online||NET.role))k=null;
  if(k){HD[k[0]][k[1]]=1;if(!e.repeat){PR[k[0]][k[1]]=1;anyPress=true}e.preventDefault()}
  if(e.repeat)return;
  if(e.code==='Escape'||e.code==='KeyP')pressPause=true;if(e.code==='KeyR')pressR=true;
  if(e.code.startsWith('Arrow'))e.preventDefault();audioInit()});
addEventListener('keyup',e=>{keys[e.code]=0;const k=KEYMAP[e.code];if(k)HD[k[0]][k[1]]=0});
function makeJoy(el,kn,rot){
  const st={x:0,y:0,id:null};
  const mv=e=>{const r=el.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;
    let dx=(e.clientX-cx)/55,dy=-(e.clientY-cy)/55;const l=Math.hypot(dx,dy);if(l>1){dx/=l;dy/=l}
    if(typeof rot==='function'?rot():rot){dx=-dx;dy=-dy}st.x=dx;st.y=dy;kn.style.transform=`translate(${dx*48}px,${-dy*48}px)`};
  el.addEventListener('pointerdown',e=>{st.id=e.pointerId;el.setPointerCapture(st.id);mv(e);audioInit()});
  el.addEventListener('pointermove',e=>{if(e.pointerId===st.id)mv(e)});
  const end=e=>{if(e.pointerId===st.id){st.id=null;st.x=st.y=0;kn.style.transform=''}};
  el.addEventListener('pointerup',end);el.addEventListener('pointercancel',end);
  return st;
}
const J1=makeJoy($id('joy'),$id('knob'),false),J2=makeJoy($id('joy2'),$id('knob2'),()=>!document.body.classList.contains('land'));
function $id(i){return document.getElementById(i)}
function holdBtn(id,c,b){const el=$id(id);
  el.addEventListener('pointerdown',e=>{e.preventDefault();audioInit();PR[c][b]=1;HD[c][b]=1;anyPress=true;try{el.setPointerCapture(e.pointerId)}catch(_){}});
  for(const ev of['pointerup','pointercancel'])el.addEventListener(ev,()=>{HD[c][b]=0})}
holdBtn('bT',1,'T');holdBtn('bS',1,'S');holdBtn('bL',1,'L');holdBtn('bM',1,'M');holdBtn('bX',1,'X');holdBtn('b2T',2,'T');holdBtn('b2S',2,'S');holdBtn('b2L',2,'L');holdBtn('b2M',2,'M');holdBtn('b2X',2,'X');
$id('pause').addEventListener('pointerdown',e=>{e.preventDefault();pressPause=true});
$id('mute').addEventListener('pointerdown',e=>{e.preventDefault();audioInit();muted=!muted;$id('mute').classList.toggle('off',muted);if(MG)MG.gain.value=muted?0:1;if(muted&&window.speechSynthesis)speechSynthesis.cancel()});
const cv=$id('c');
cv.addEventListener('pointerdown',e=>{anyPress=true;if(e.pointerType==='mouse'){audioInit();const b=e.button===2?'S':'T';PR[1][b]=1;HD[1][b]=1}});
addEventListener('pointerup',e=>{if(e.pointerType==='mouse'){HD[1].T=0;HD[1].S=0}});
cv.addEventListener('contextmenu',e=>e.preventDefault());
document.addEventListener('pointerdown',e=>{if(e.target.closest&&e.target.closest('#pause,#mute,#ov,#chbtn,#joy,#joy2'))return;
  if(['replay','hawk','change','walk'].includes(M.state)&&!M.paused)anyPress=true},true);
// World-space move + aim for a control set. Aim: ax = target x factor (world), ad = depth (+ deep).
function moveIn(c){
  let mx,mz,ax,ad;
  if(c===1){
    let x=J1.x,y=J1.y;
    if(keys.KeyA)x-=1;if(keys.KeyD)x+=1;if(keys.KeyS)y-=1;if(keys.KeyW)y+=1;
    if(M.mode!=='2p'||NET.role==='guest'){if(keys.ArrowLeft)x-=1;if(keys.ArrowRight)x+=1;if(keys.ArrowDown)y-=1;if(keys.ArrowUp)y+=1}
    mx=x;mz=y;ax=x;ad=y;
  }else{
    let kx=0,ky=0;if(keys.ArrowLeft)kx-=1;if(keys.ArrowRight)kx+=1;if(keys.ArrowDown)ky-=1;if(keys.ArrowUp)ky+=1;
    // keyboard: P2's own view from behind the far baseline; touch pad is upside-down for a player sitting across the phone
    const J=M.online?NET.gin:J2;if(M.online){kx=0;ky=0}
    mx=-kx-J.x;mz=-ky-J.y;ax=-kx-J.x;ad=ky+J.y;
  }
  const l=Math.hypot(mx,mz);if(l>1){mx/=l;mz/=l}
  return{mx,mz,ax:clamp(ax,-1,1),ad:clamp(ad,-1,1)};
}

// ================================================================ audio (synthesised)
let AC=null,noiseBuf=null,MG=null,muted=false,CROWD=null;
function audioInit(){
  if(AC){if(AC.state==='suspended')AC.resume();return}
  try{AC=new (window.AudioContext||window.webkitAudioContext)()}catch(e){return}
  MG=AC.createGain();MG.connect(AC.destination);
  noiseBuf=AC.createBuffer(1,AC.sampleRate*3,AC.sampleRate);
  const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  // crowd murmur loop
  const src=AC.createBufferSource();src.buffer=noiseBuf;src.loop=true;
  const lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.value=420;
  const g=AC.createGain();g.gain.value=.035;src.connect(lp).connect(g).connect(MG);src.start();CROWD=g;setTimeout(()=>{try{buildSounds()}catch(e){console.warn(e)}},0);
}
// ---- recorded-style sounds, synthesised once: racket, applause, a cheering crowd, and the stadium's echo
const SND={};
function mkBuf(sec,ch,rate,fn){const n=Math.floor(sec*rate),b=AC.createBuffer(ch,n,rate);for(let c=0;c<ch;c++)fn(b.getChannelData(c),n,rate,c);return b}
function buildSounds(){
  const sr=AC.sampleRate,rn=()=>Math.random()*2-1;
  // echo of a full concrete bowl
  const ir=mkBuf(1.9,2,sr,(d,n)=>{let y=0;for(let i=0;i<n;i++){const t=i/sr;y+=(rn()-y)*(.5-.32*Math.min(1,t));d[i]=y*Math.exp(-t*3.6)*(t<.018?0:1)}for(const[t,a]of[[.041,.5],[.067,.42],[.083,.36],[.112,.25]])d[Math.floor((t+Math.random()*.006)*sr)]+=a});
  SND.rev=AC.createConvolver();SND.rev.buffer=ir;SND.send=AC.createGain();SND.send.gain.value=.34;SND.send.connect(SND.rev);SND.rev.connect(MG);
  // ball on strings: a 5 ms thump, the string bed ringing, a trace of frame buzz
  const hit=(bright,body)=>mkBuf(.16,1,sr,(d,n)=>{let lp=0;const v=.97+Math.random()*.06,M_=[[168*v,.02,.5*body],[395*v,.0125,1],[640*v,.009,.9],[1020*v,.006,.75*bright],[1730*v,.0038,.5*bright],[2900*v,.0024,.32*bright]].map(m=>[...m,Math.random()*1.2]);
    for(let i=0;i<n;i++){const t=i/sr;lp+=(rn()-lp)*.55;let s=lp*Math.exp(-t/.0016)*1.1*bright;for(const[f,tau,a,p]of M_)s+=a*Math.exp(-t/tau)*Math.sin(6.2832*f*t+p*Math.exp(-t*900));d[i]=Math.tanh(s*1.1)*.8*Math.min(1,i/8)}});
  SND.hit=[hit(.8,1),hit(.9,.9),hit(.75,1.1),hit(.85,1)];SND.flat=[hit(1.35,.9),hit(1.25,1)];SND.soft=[hit(.42,1.1),hit(.38,1)];
  SND.bnc=mkBuf(.12,1,sr,(d,n)=>{let lp=0;for(let i=0;i<n;i++){const t=i/sr;lp+=(rn()-lp)*.3;d[i]=(Math.sin(6.2832*(150*t+.9*Math.exp(-t*60)))*Math.exp(-t/.016)*.9+lp*Math.exp(-t/.006)*1.1)*Math.min(1,i/20)}});
  // applause: hundreds of separate hand claps
  const cl=mkBuf(5,2,22050,(d,n,r)=>{for(let k=0;k<1500;k++){const at=Math.floor(Math.pow(Math.random(),1.15)*(n-700)),f=700+Math.random()*1900,q=.0025+Math.random()*.005,a=.05+.2*Math.pow(Math.random(),3);let y1=0,y2=0;const w=6.2832*f/r,R_=Math.exp(-900/r),c1=2*R_*Math.cos(w),c2=-R_*R_,L=Math.floor(q*6*r);for(let i=0;i<L;i++){const x=rn()*Math.exp(-i/r/q),y=x+c1*y1+c2*y2;y2=y1;y1=y;d[at+i]+=y*a*.16}}for(let i=0;i<n;i++){const t=i/r;d[i]*=Math.min(1,t*5)*Math.pow(1-i/n,1.15)}});SND.clap=cl;
  // cheer: voices sliding around "waaah"
  SND.cheer=mkBuf(3.4,1,16000,(d,n,r)=>{for(let v=0;v<16;v++){const f0=170+Math.random()*260,t0=Math.random()*.35,du=1.5+Math.random()*1.6,vb=4+Math.random()*3,g=.03+.05*Math.random();let ph=Math.random()*6;for(let i=Math.floor(t0*r);i<Math.min(n,(t0+du)*r);i++){const u=(i/r-t0)/du,f=f0*(.86+.3*Math.sin(Math.PI*Math.min(1,u*1.3))+.012*Math.sin(i/r*vb*6.28));ph+=6.2832*f/r;const e=Math.min(1,u*9)*Math.pow(1-u,1.3);d[i]+=(Math.sin(ph)*.5+Math.sin(ph*2)*.7+Math.sin(ph*3)*.5+Math.sin(ph*4)*.22)*g*e}}let b1=0,b2=0;for(let i=0;i<n;i++){const t=i/r;b1+=(rn()-b1)*.34;b2+=(b1-b2)*.1;d[i]+=(b1-b2)*.5*Math.min(1,t*5)*Math.exp(-t*1.25)}});
  // low murmur with the rhythm of speech
  const mur=mkBuf(7,2,16000,(d,n,r)=>{for(let b=0;b<9;b++){const f=260+Math.random()*560,w=6.2832*f/r,R_=Math.exp(-420/r),c1=2*R_*Math.cos(w),c2=-R_*R_,m1=1.5+Math.random()*3.5,p=Math.random()*6,m2=.2+Math.random()*.5;let y1=0,y2=0;for(let i=0;i<n;i++){const y=rn()*.03+c1*y1+c2*y2;y2=y1;y1=y;d[i]+=y*Math.max(0,.55+.5*Math.sin(i/r*m1*6.28+p)*Math.sin(i/r*m2*6.28+p*2))*.5}}const X=r*.6|0;for(let i=0;i<X;i++){const k=i/X;d[n-X+i]=d[n-X+i]*(1-k)+d[i]*k}});
  const s=AC.createBufferSource();s.buffer=mur;s.loop=true;s.loopStart=.6;s.loopEnd=7;const g=AC.createGain();g.gain.value=.5;s.connect(g);if(CROWD)g.connect(CROWD);s.start();
}
function play(b,vol,rate=1,delay=0,wet=1){if(!AC||!b)return false;if(Array.isArray(b))b=b[Math.random()*b.length|0];const s=AC.createBufferSource(),g=AC.createGain();s.buffer=b;s.playbackRate.value=rate;g.gain.value=vol;s.connect(g);const o=outNode();g.connect(o);if(SND.send&&wet){const w=AC.createGain();w.gain.value=wet;g.connect(w);w.connect(SND.send)}s.start(AC.currentTime+delay+(SPOS?SPOS.d:0));return true}
let SPOS=null;
function outNode(){if(!SPOS||!AC.createStereoPanner)return MG;const g=AC.createGain(),p=AC.createStereoPanner();g.gain.value=SPOS.g;p.pan.value=SPOS.pan;g.connect(p).connect(MG);return g}
// play fn() as if it happened at game position (x,z), relative to the camera
let _sv=null;
function sfxAt(x,z,fn){try{_sv=_sv||new T.Vector3();const cx=-cam.position.x,cz=cam.position.z,fz=Math.sign(cam.getWorldDirection(_sv).z)||1,dx=(x-cx)*fz,dist=Math.hypot(x-cx,z-cz);
  SPOS={pan:clamp(dx/7,-.75,.75),g:clamp(1.25-dist*.018,.45,1.15),d:Math.min(.09,dist/343)};fn()}catch(e){}SPOS=null}
function tone(freq,dur,vol,type='sine',slide=1){
  if(!AC)return;const t=AC.currentTime+(SPOS?SPOS.d:0),o=AC.createOscillator(),g=AC.createGain();
  o.type=type;o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(freq*slide,t+dur);
  g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g).connect(outNode());o.start(t);o.stop(t+dur);
}
function noise(dur,vol,freq,q=1,delay=0){
  if(!AC)return;const t=AC.currentTime+delay+(SPOS?SPOS.d:0),s=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain();
  s.buffer=noiseBuf;f.type='bandpass';f.frequency.value=freq;f.Q.value=q;
  g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
  s.connect(f).connect(g).connect(outNode());s.start(t,Math.random()*2);s.stop(t+dur);
}
// Chair umpire / line judge calls via the browser's speech voice (silently skipped if unavailable)
function say(t,delay=0){
  if(muted||!AC||!window.speechSynthesis)return;
  setTimeout(()=>{try{const vs=speechSynthesis.getVoices(),u=new SpeechSynthesisUtterance(t);u.lang='en-GB';u.rate=1.05;u.pitch=.92;
    const v=vs.find(v=>/en-GB/i.test(v.lang))||vs.find(v=>/^en/i.test(v.lang));if(v)u.voice=v;speechSynthesis.speak(u)}catch(e){}},delay);
}
const EN=['Love','Fifteen','Thirty','Forty'];
// Japanese TV commentary (skipped silently where no Japanese voice is installed)
function sayJa(t,delay=0){
  try{if(window.speechSynthesis&&(speechSynthesis.pending||speechSynthesis.speaking)&&delay<500)return}catch(e){}
  if(muted||!AC||!window.speechSynthesis)return;
  setTimeout(()=>{try{const vs=speechSynthesis.getVoices(),v=vs.find(v=>/^ja/i.test(v.lang));if(!v)return;const u=new SpeechSynthesisUtterance(t);u.lang='ja-JP';u.voice=v;u.rate=1.08;u.pitch=1.05;speechSynthesis.speak(u)}catch(e){}},delay);
}
function crowdRoar(){sfx.applause(1.4);if(!play(SND.cheer,.75,rnd(.94,1.06),0,.5))noise(1.6,.18,350,.8)}
function enCall(){
  const p=M.pts,s=M.serving<0?0:1,r=1-s;
  if(p[0]>=3&&p[1]>=3)return p[0]===p[1]?'Deuce':'Advantage, '+(p[0]>p[1]?'player':'computer');
  return p[s]===p[r]?EN[p[s]]+' all':EN[p[s]]+', '+EN[p[r]];
}
const sfx={
  hit(v){if(play(v<.55?SND.soft:SND.hit,.95*v,rnd(.95,1.05)))return;tone(1100*rnd(.95,1.05),.06,.5*v,'triangle',.7);tone(2700,.03,.12*v);noise(.02,.6*v,2500,.8)},
  bounce(v){if(play(SND.bnc,.6*v,CUR_SURF==='hard'?rnd(1.05,1.15):rnd(.72,.84),0,.6))return;tone(220,.05,.35*v,'sine',.6);noise(.03,.25*v,900,1)},
  net(){noise(.18,.5,160,.7);tone(90,.15,.3)},
  cord(){tone(420,.06,.3,'triangle',.8)},
  toss(){tone(170,.04,.12)},
  step(v){noise(.045,.05*v,CUR_SURF==='hard'?1900:700,.9)},
  sweet(v){if(play(SND.flat,1.05*v,rnd(.97,1.04)))return;tone(1650*rnd(.98,1.02),.05,.6*v,'triangle',.72);tone(3300,.025,.22*v);noise(.015,.5*v,3800,1.2)},
  ooh(){if(play(SND.cheer,.3,.78,0,.5))return;noise(1.1,.22,480,2.5);noise(1.1,.12,800,3)},
  grunt(v,pitch=1){if(!AC)return;const t=AC.currentTime,o=AC.createOscillator(),f=AC.createBiquadFilter(),g=AC.createGain();o.type='sawtooth';const f0=rnd(150,185)*pitch;o.frequency.setValueAtTime(f0*1.15,t);o.frequency.exponentialRampToValueAtTime(f0*.8,t+.2);
    f.type='bandpass';f.frequency.value=650*pitch;f.Q.value=1.4;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.16*v,t+.02);g.gain.exponentialRampToValueAtTime(.001,t+.24);o.connect(f);f.connect(g);g.connect(MG);o.start(t);o.stop(t+.26);noise(.12,.05*v,900,.8)},
  squeak(v){tone(rnd(2400,2900),.07,.16*v,'triangle',1.28);tone(3500,.05,.06*v,'sine',.9)},
  applause(a){if(play(SND.clap,Math.min(1.25,.75*a),rnd(.94,1.06),0,.35))return;for(let i=0;i<Math.round(90*a);i++)noise(.03,rnd(.05,.18)*a,rnd(1500,3200),1.5,Math.pow(Math.random(),1.6)*2.2)},
  murmur(){noise(1.2,.12,300,.5)},
  whoosh(){noise(.5,.16,900,.6);noise(.35,.1,2600,.8);tone(140,.4,.07,'sine',.45)}
};

let rainNode=null;
function rainSound(on){if(!AC)return;if(on&&!rainNode){const s=AC.createBufferSource();s.buffer=noiseBuf;s.loop=true;const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=2400;const g=AC.createGain();g.gain.value=.05;s.connect(f).connect(g).connect(MG);s.start();rainNode=s}
  else if(!on&&rainNode){rainNode.stop();rainNode=null}}

// ================================================================ HUD
const $=id=>document.getElementById(id);
let msgT=0;
const MIR=[['msg','msgB'],['hint','hintB'],['spc','spcB'],['board','boardB']].map(([a,b])=>({a:document.getElementById(a),b:document.getElementById(b),h:null,c:null,st:null}));
function mirrorHud(){for(const m of MIR){if(!m.a||!m.b)continue;const h=m.a.innerHTML;if(h!==m.h){m.h=h;m.b.innerHTML=h.replace(/ id="[^"]*"/g,'')}
  const c=m.a.className;if(c!==m.c){m.c=c;m.b.className=c}const st=m.a.style.background;if(st!==m.st){m.st=st;m.b.style.background=st}}}
function showMsg(a,b,col){$('m1').textContent=a;$('m1').style.color=col||'#fff';$('m2').textContent=b||'';$('msg').classList.add('on');msgT=2}
function hint(s){$('hint').textContent=s}
// overlay parts exist twice (one per split view in 2P): apply to both
function VW(id,fn){const a=$(id),b=$(id+'_2');if(a)fn(a);if(b)fn(b)}
{const v1=document.getElementById('vw1'),v2=v1.cloneNode(true);v2.id='vw2';v2.querySelectorAll('[id]').forEach(e=>e.id=e.id+'_2');v1.after(v2)}
// ---- special meter: fills while you rally; full = press SP
function spGain(p,a){if(!spOn()||isChal()||!p.ch||M.state==='title')return;const was=p.sp>=1;p.sp=Math.min(1,(p.sp||0)+a);if(!was&&p.sp>=1&&p.ctrl)tone(880,.12,.18,'triangle',.5),tone(1320,.16,.16,'triangle',.5,.08)}
function spHud(){for(const [i,team] of [[0,-1],[1,1]]){const p=team<0?H:C,el=$('spm'+i);if(!el)continue;el.firstChild.style.width=Math.round((p.sp||0)*100)+'%';el.classList.toggle('full',(p.sp||0)>=1)}
  document.body.classList.toggle('nosp',isChal()||!spOn());
  const ME=NET.role==='guest'?C:H;$('bX').classList.toggle('full',(ME.sp||0)>=1||!!ME.armed);$('b2X').classList.toggle('full',(C.sp||0)>=1||!!C.armed);$('bX').textContent=ME.armed?'ON':'SP';$('b2X').textContent=C.armed?'ON':'SP'}
let spcT=0;
function spBanner(p,sub){const e=$('spc');e.style.background='linear-gradient(90deg,'+p.ch.col+',rgba(20,20,40,.9))';e.innerHTML=p.ch.n+'<span>'+p.ch.sp.n+'！</span>'+(sub?'<small>'+sub+'</small>':'');e.classList.add('on');spcT=1.3;
  tone(520,.18,.22,'sawtooth',.4);tone(780,.22,.2,'triangle',.45,.06);noise(.35,.12,1800,.8)}
function useSP(p){
  if(!p.ch||isChal()||(p.sp||0)<1||p.armed||(p.boost&&now<p.boost.until))return false;
  const k=p.ch.sp.kind;
  if(k==='shot'){p.armed=true;tone(990,.1,.16,'triangle',.5);if(p.ctrl)toast(p.ch.sp.n+' 準備OK！次のショットで発動',1.2)}
  else{p.sp=0;p.boost={kind:k,until:now+(k==='dash'?7:8.5)};spBanner(p,k==='dash'?'スピード大幅アップ':'守備範囲が大きく広がる')}
  return true}
// remove every review/replay overlay (used when a match is restarted or left mid-way)
function clearFx(){try{hkClear();hkVirtual(false)}catch(e){}for(const p of PL)showPlayer(p,true);document.body.classList.remove('hawk','rpl');['bc','chbtn','chbtn2'].forEach(i=>{const el=$(i);if(el)el.classList.remove('on')});VW('hkV',e=>e.className='hkV');VW('wipe',e=>e.classList.remove('on'));VW('rp',e=>e.classList.remove('on'));M.hk=null;M.rpl=null;M.hawk=null;M.replay=null;M.chOffer=null}
// ---- achievements (saved on this device). New ones are announced between points / on the result screen.
const ACH=[['win','初勝利','CPUに勝つ'],['ace','サービスエース','エースを決める'],['sv170','ビッグサーバー','時速170km以上のサーブ'],['rally20','粘りの20球','20回以上のラリーでポイントを取る'],
  ['perfect10','タイミングの達人','1試合でPERFECTを10回'],['tb','タイブレークの鬼','タイブレークを取る'],['clay','赤土の勝者','クレーコートで勝つ'],['grass','芝の勝者','芝のコートで勝つ'],
  ['night','ナイターの主役','ナイターで勝つ'],['strong','強敵撃破','「つよい」CPUに勝つ'],['tour','有明の王者','トーナメントで優勝'],['title','ツアー優勝','ワールドツアーの大会で優勝']];
let achQ=[];
function ach(id){if(M.mode==='2p')return;const a=store.get('ach',{});if(a[id])return;a[id]=Date.now();store.set('ach',a);const d=ACH.find(x=>x[0]===id);if(d){achQ.push(d[1]);M.newAch=(M.newAch||[]).concat(d[1])}}
function renderAch(){const a=store.get('ach',{}),n=ACH.filter(x=>a[x[0]]).length;$('achSum').textContent='実績  '+n+' / '+ACH.length;
  $('achList').innerHTML=ACH.map(x=>'<div class="'+(a[x[0]]?'got':'')+'"><b>'+(a[x[0]]?'★':'・')+'</b><span><b style="text-align:left">'+x[1]+'</b>　'+x[2]+'</span></div>').join('')}
const LOOK={red:[0xd92b35,0xf4f4f4],navy:[0x1d2f6b,0xf4f4f4],white:[0xf2f2f2,0x1d2f6b],green:[0x1f8a4c,0xf4f4f4],black:[0x222228,0x222228],pink:[0xe8577e,0xf4f4f4]};
// characters are loaded on demand; until the body has arrived the previous one stays on court
function setChar(p,idx){
  idx=clamp(+idx||0,0,5);const ch=CHARS[idx];p.ch=ch;p.sp=p.sp||0;if(p.chIdx===idx)return Promise.resolve();
  p.chIdx=idx;return loadHuman(ch.id).then(P=>{if(p.chIdx!==idx)return;const vis=p.hu?p.hu.g.visible:p.wantVis!==false;disposePlayer(p);buildPlayer(p,P,ch);litAll(p.hu.g);showPlayer(p,vis);applyLook();animPlayer(p,0)}).catch(e=>{console.error(e);p.chIdx=-1;toast('選手データを読み込めませんでした。通信状態を確認してください',3)})}
const charsReady=()=>PL.every(p=>p.hu&&p.hu.ch===p.ch);
function cpuChar(){const c1=+OPT.c1||0;if(OPT.cc!=='auto')return +OPT.cc;const o=[0,1,2,3,4,5].filter(i=>i!==c1);return o[Math.random()*o.length|0]}
function previewChars(){try{setChar(H,OPT.c1);setChar(C,OPT.mode==='2p'?OPT.c2:OPT.cc==='auto'?(+OPT.c1+3)%6:OPT.cc);applyLook()}catch(e){console.warn(e)}}
function applyLook(){const r=RKC[OPT.rk]||RKC.black;if(!H.hu)return;
  if(H.rk){H.rk.userData.fr.color.setHex(r[0]);H.rk.userData.acc.color.setHex(r[1]);H.rk.userData.grip.color.setHex(r[2])}}
function speed(kmh,label){$('speed').innerHTML=label+'<br><b>'+Math.round(kmh)+'</b> km/h';drawBoard()}
function overlay(t,p,b,s){$('ov').classList.remove('off');$('ovT').textContent=t;$('ovP').textContent=p;$('ovB').textContent=b;$('ovS').textContent=s||''}
const PN=['0','15','30','40'];
function scoreHud(){
  const p=M.pts;let a,b;
  if(M.tb){a=p[0];b=p[1]}else if(p[0]>=3&&p[1]>=3){a=p[0]>p[1]?'AD':'40';b=p[1]>p[0]?'AD':'40'}else{a=PN[Math.min(p[0],3)];b=PN[Math.min(p[1],3)]}
  const ms=M.fmt&&M.fmt.sets>1;$('s0').textContent=ms?M.sets[0]:'';$('s1').textContent=ms?M.sets[1]:'';
  $('p0').textContent=a;$('p1').textContent=b;$('g0').textContent=M.gms[0];$('g1').textContent=M.gms[1];
  $('n0').textContent=M.names[0];$('n1').textContent=M.names[1];
  $('sv0').classList.toggle('on',M.serving<0);$('sv1').classList.toggle('on',M.serving>0);
  if(typeof drawBoard==='function'&&vbCanvas)drawBoard();
}
$('ovB').addEventListener('click',()=>{audioInit();
  if(M.paused){togglePause();return}
  
  const n=M.next;M.next=null;(n||newGame)()});
let toastT=0;
function toast(t,d=1.8){const e=$('toast');e.textContent=t;e.classList.add('on');toastT=d}

// ================================================================ match setup
function newGame(){M.round=0;startMatch()}
function startMatch(){
  applyLook();
  const D=DIFFS[OPT.dif];M.mode=OPT.mode==='online'?'2p':OPT.mode;M.online=OPT.mode==='online'&&NET.role==='host'&&!!NET.peer;M.dbl=M.mode==='dbl';M.ends=0;
  if(typeof VBG!=='undefined')VBG.forEach(g=>g.visible=!(M.mode==='2p'&&!M.online));
  
  const daily=M.mode==='daily';
  const CAR=carGet(),EVT=TOURS[CAR.ev%4];
  SKILL=M.mode==='tour'?clamp(D.skill-.12+M.round*.09,.3,.98):M.mode==='career'?clamp(D.skill-.12+CAR.ev*.04+M.round*.07,.3,.98):daily?.7:D.skill;
  const surf=daily?'hard':M.mode==='career'?EVT.surf:OPT.surf,S=SURF[surf];E=S.E;MU=S.MU;applySurface(surf);M.surf=surf;M.time=M.mode==='career'?EVT.time:OPT.time;applyAmbience(M.time);
  C.ctrl=M.mode==='2p'?2:0;C.ai=!C.ctrl;
  PL=M.dbl?[H,HP,C,C2]:[H,C];
  for(const p of[HP,C2]){p.wantVis=M.dbl;showPlayer(p,M.dbl)}for(const p of[H,C])showPlayer(p,true);HP.x=HP.z=C2.x=C2.z=-99;
  const sty=M.mode==='career'?EVT.opp[M.round][1]:M.mode==='tour'?TOUR[M.round].style:isChal()?'feed':OPT.style==='auto'?['base','sv','def','all'][Math.random()*4|0]:OPT.style;
  C.style=STYLES[sty];C2.style=STYLES.all;HP.style=STYLES.all;
  // characters
  assignOppChars();
  const cOpp=M.mode==='2p'?+OPT.c2:M.mode==='tour'?TOUR[M.round].ci:M.mode==='career'?EVT.opp[M.round][2]:cpuChar();
  setChar(H,OPT.c1);setChar(C,cOpp);const o3=[0,1,2,3,4,5].filter(i=>i!==+OPT.c1&&i!==cOpp);setChar(HP,o3[0]);setChar(C2,o3[1]);
  for(const p of[H,HP,C,C2]){p.sp=0;p.armed=false;p.boost=null;p.stun=0;p.jumpT=0;p.jy=0}
  const hr=(touch?1.95:1.7);
  H.base=6.6;H.baseReach=hr+(M.mode==='2p'?0:D.reach);
  C.base=C.ctrl?6.6:(daily?6.2:D.cpu)*C.style.spd;C.baseReach=C.ctrl?hr:1.55;
  HP.base=6.3;HP.baseReach=1.6;C2.base=(daily?6.2:D.cpu);C2.baseReach=1.55;
  if(!isChal())for(const p of[H,HP,C,C2]){p.base*=p.ch.spd;p.baseReach+=p.ch.reach}
  // doubles lanes: H covers the deuce side when receiving, partner the ad side
  H.lane=1;HP.lane=-1;C.lane=-1;C2.lane=1;
  for(const p of[H,HP,C,C2]){p.stam=1;p.fat=0;p.charge=0;p.sw=null;p.req=-10;p.rush=false;p.vx=p.vz=0}
  M.fmt=FMT[OPT.len]||FMT[3];M.toWin=M.fmt.g;M.srvIdx=[0,0];for(const k in LEARN)if(k!=='sv')LEARN[k]=0;
  const same=H.ch===C.ch;M.names=M.dbl?[H.ch.n+'組',C.ch.n+'組']:isChal()?['YOU','CPU']:[H.ch.n+(M.mode==='2p'&&same?'(1P)':''),C.ch.n+(M.mode==='2p'&&same?'(2P)':M.mode!=='2p'&&same?'(CPU)':'')];
  spHud();
  ST=newStats();resetScore();$('ov').className='off';M.paused=false;
  VW('rp',e=>e.classList.remove('on'));$('msg').classList.remove('on');msgT=0;$('bc').classList.remove('on');$('chbtn').classList.remove('on');$('lt').classList.remove('on');VEN.rotation.y=0;clearFx();clearPresses();
  $('board').classList.toggle('off',isChal());$('chud').classList.toggle('on',isChal());
  document.body.classList.toggle('two',M.mode==='2p'&&!M.online);
  if(isChal())startChallenge();else setupPoint();
}
function resetScore(){M.pts=[0,0];M.gms=[0,0];M.sets=[0,0];M.setHist=[];M.tb=false;M.ends=0;M.changeEnds=null;M.chLeft=[2,2];M.call=null;M.chOffer=null;M.serving=-1;M.second=false;M.winner=0;M.replay=null;M.hawk=null;scoreHud()}

// ================================================================ serve
function placeForServe(){
  const deuce=(M.pts[0]+M.pts[1])%2===0,ss=M.serving,rs=-ss;
  M.serverX=-ss*.8*(deuce?1:-1);M.box=M.serverX>0?-1:1;
  const st=teamOf(ss),rt=teamOf(rs);
  M.server=st[M.srvIdx[ss<0?0:1]%st.length];
  M.receiver=rt.length>1?(rt.find(p=>Math.sign(p.lane)===M.box)||rt[0]):rt[0];
  const s=M.server,r=M.receiver;
  s.x=M.serverX;s.z=ss*(HL+.25);r.x=M.box*2.4;r.z=rs*(HL+1.15);
  for(const p of PL){p.vx=p.vz=0;p.useT=false;p.rush=false;p.netter=false}
  if(M.dbl){
    const sm=mate(s),rm=mate(r);
    sm.x=-Math.sign(M.serverX)*2.8;sm.z=ss*4.6;sm.netter=true;
    rm.x=-M.box*2.6;rm.z=rs*6.6;rm.netter=true;
  }
  M.toss=false;M.svq=null;hold(s);
}
function tossPos(p){return{x:p.x+rightX(p)*.12,y:1.4,z:p.z+fwd(p)*.45}}
function hold(p){const t=tossPos(p);Object.assign(ball,{x:t.x,y:t.y,z:t.z,vx:0,vy:0,vz:0,w:0,live:false})}
function setupPoint(){
  M.state='serve';placeForServe();M.cpuT=1.9;M.ritual=now;M.lastPh=0;scoreHud();snapCam=true;situation();
  const s=M.server;
  if(s.ctrl)hint((M.mode==='2p'?M.names[s.side<0?0:1]+' ':'')+(M.second?'セカンドサーブ　':'サーブ　')+'ボタンでトス → 頂点でもう一度\n'+(touch?'打つ＝フラット　スライス＝低く滑る　ロブ＝高く弾む':(s.ctrl===1?'J/Space＝フラット　K＝スライス　L＝スピン':'1＝フラット　2＝スライス　3＝スピン')));
  else hint(M.second?M.names[s.side<0?0:1]+' セカンドサーブ':'');
}
function launch(v,w,side,serve,ws=0){Object.assign(ball,{k:1,sp:null,vx:v[0],vy:v[1],vz:v[2],w,ws,b1z:0,live:true,last:side,bounces:0,serve,net:false,acc:0});ball.kmh=Math.hypot(...v)*3.6;trailReset=true}
function updateServe(dt){
  const s=M.server;
  if(!M.toss){
    hold(s);
    // bounce the ball a couple of times before serving (CPU always, you until you press)
    const rt=now-(M.ritual||now),ph=(rt*2.1)%1,nB=Math.floor(rt*2.1);
    // (the ball falls from the hand, bounces and comes back up to it, without jumps)
    const on=nB<(s.ctrl?99:2),y0=1.4-.3*clamp(rt/.4,0,1)*(on?1:1-clamp((rt-2/2.1)/.3,0,1));ball.y=y0;
    if(on){const u=ph<.5?ph*2:2-ph*2;ball.y=y0-(y0-R)*u*u;ball.x+=rightX(s)*.05*u;if(M.lastPh<.5&&ph>=.5)sfx.bounce(.45);M.lastPh=ph}
    let go=false;if(s.ctrl)go=PR[s.ctrl].T||PR[s.ctrl].S||PR[s.ctrl].L;else{M.cpuT-=dt;go=M.cpuT<=0}
    if(go){const t=tossPos(s);Object.assign(ball,{x:t.x,y:t.y,z:t.z,vx:0,vy:5.6,vz:0,w:0,live:true,last:0,bounces:0,serve:false,net:false});M.toss=true;s.vx=s.vz=0;sfx.toss()}
    return;
  }
  if(M.svq){M.svq.t-=dt;if(M.svq.t<=0){const v=M.svq;M.svq=null;serveHit(s,v.q,s.ctrl?moveIn(s.ctrl).ax:v.aim,v.kind)}return}
  const swingUp=(q,aim,kind)=>{M.svq={q,aim,kind,t:.13};newSwing(s,'sv','topspin',{s:.15,s0:.15,fixed:true,tl:.13,T:.13})};
  const y=ball.y,falling=ball.vy<0;
  if(s.ctrl){
    const P=PR[s.ctrl];
    if((P.T||P.S||P.L)&&y>=2.2){swingUp(1-Math.abs(y-2.95)/.85,0,P.T?'flat':P.S?'slice':'kick');return}
  }else if(falling&&y<=2.95){
    const aim=Math.random()<.5?rnd(-1.15,-.6):rnd(.6,1.15),r=Math.random(),safe=bigPoint()&&SKILL<.9;
    const kind=isChal()?'flat':M.second?(r<.72||safe?'kick':'slice'):(r<.5-(safe?.2:0)?'flat':r<.82?'slice':'kick');
    swingUp(rnd(.6,1)*(.8+.2*SKILL),isChal()?rnd(-.3,.3):aim,kind);return;
  }
  if(falling&&y<1.35){M.toss=false;hold(s);M.cpuT=.7}
}
// Serve types: flat (fast), slice (sidespin, swings wide), kick (heavy topspin, safe, bounces high)
const SERVEN={flat:'フラットサーブ',slice:'スライスサーブ',kick:'スピンサーブ'};
function serveHit(s,q,aimX,kind='flat'){
  q=clamp(q,.15,1);
  let x=M.box*2.05+aimX*1.75;x=M.box*clamp(x*M.box,.3,3.85);
  let tz=-s.side*6,hs,w,ws=0,cl,err;
  if(kind==='flat'){hs=33+14*q;w=60;cl=.08;err=1.3-.9*q}
  else if(kind==='slice'){hs=30+11*q;w=40;ws=-230;cl=.1;err=1.15-.8*q}
  else{hs=23+8*q;w=380;ws=-80;cl=.5;err=.72-.47*q;tz=-s.side*5.3}
  if(M.second&&kind==='flat')err*=1.1;
  if(s.ai){err*=1.3-.5*SKILL;hs*=s.style.serve}
  const si=s.side<0?0:1;
  const e=disc(err);x+=e[0];tz+=e[1]*1.2;
  launch(solve(ball,x,tz,hs,w,cl,ws),w,s.side,true,ws);
  // a poorly struck serve dips into the net
  {const nr=clamp((.46-q)/.4,0,1)*(s.ai?.6:.9);if(nr>0)ball.vy-=nr*rnd(.15,1.6)}
  if(s.ctrl===1&&ball.kmh>=170)ach('sv170');
  swingHit(s,'sv');M.toss=false;M.state='rally';M.hits++;M.rally=0;M.lastHit=now;hint('');M.replayFrom=now-.4;
  sfxAt(ball.x,ball.z,()=>sfx.hit(1));M.lastShot={side:s.side,kmh:ball.kmh,type:kind};speed(ball.kmh,(M.second?'2nd ':'1st ')+SERVEN[kind]);
  if(ST){ST.fs[si]=Math.max(ST.fs[si],ball.kmh);if(!M.second)ST.fsTot[si]++}
  M.serveKind=kind;
  if(s.ai&&!M.dbl&&Math.random()<s.style.net*(kind==='kick'?1.2:1))s.rush=true;
}

// ================================================================ line calls & scoring
const courtW=()=>M.dbl?DW:SW;
const inCourt=(x,z,side)=>{const d=z*side;return d>=0&&d<=HL+TOL&&Math.abs(x)<=courtW()+TOL};
function margin(x,z,side,box){
  const d=z*side;
  if(box)return Math.min(SW+TOL-Math.abs(x),x*box+TOL,SL+TOL-d,d);
  return Math.min(courtW()+TOL-Math.abs(x),HL+TOL-d,d);
}
// Line judges call what they see. On a ball within ~5 cm of the line they sometimes get it wrong;
// the player who thinks the call is wrong can challenge, and Hawk-Eye shows where the ball really landed.
function umpCall(trueIn,m){if(isChal())return trueIn;const a=Math.abs(m);
  const U=window.__ump||(window.__ump={calls:0,wrong:0});U.calls++;
  if(a<.05&&Math.random()<.42*Math.pow(1-a/.05,1.3)){U.wrong++;return !trueIn}return trueIn}
function onBounce(x,z,n){
  sfxAt(x,z,()=>sfx.bounce(Math.min(1,Math.abs(ball.vy)/8)));ballSquash=now;
  if(n===1&&M.state==='rally')addMark(x,z);
  if(CUR_SURF==='clay')dust(x,z,3,0xd08a5e,.22);
  if(M.state!=='rally')return;
  if(isChal()&&chalBounce(x,z,n))return;
  const hitter=ball.last;if(!hitter)return;const recv=-hitter;
  if(ball.serve){
    if(n===1){const m=margin(x,z,recv,M.box);
      const judge=!isChal(),trueIn=inBox(x,z,recv,M.box),calledIn=umpCall(trueIn,m);
      if(!calledIn){lineCall(x,z);M.hawk=(!trueIn&&m>-.12)?{x,z,m,t:now}:null;if(judge&&m>-.5)M.call={x,z,m,t:now,rs:recv,bx:M.box,against:hitter,kind:'fault',wrong:trueIn};if(Math.abs(m)<.03)sfx.ooh();return fault()}
      if(ball.net)return let_();
      if(ST&&!M.second)ST.fsIn[hitter<0?0:1]++;
      M.lastIn={x,z,m,t:now,rs:recv,bx:M.box,srv:true,wrong:!trueIn}}
    else{if(M.lastIn&&M.lastIn.m<.5&&!isChal())M.call=Object.assign({against:recv,kind:'ace'},M.lastIn);award(hitter,'サービスエース！','ace')}
    return;
  }
  if(n===1){
    const m=margin(x,z,recv,0);
    const judge=!isChal();
    const own=z*hitter>0,trueIn=inCourt(x,z,recv),calledIn=own?false:umpCall(trueIn,m);
    if(!calledIn){if(!own){say('Out!');lineCall(x,z)}M.hawk=(!own&&!trueIn&&m>-.12)?{x,z,m,t:now}:null;if(judge&&!own&&m>-.5){M.call={x,z,m,t:now,rs:recv,bx:0,against:hitter,kind:'rally',wrong:trueIn};if(Math.abs(m)<.03)sfx.ooh()}
      award(recv,own?'ネット':'アウト！','err')}
    else M.lastIn={x,z,m,t:now,rs:recv,bx:0,wrong:!trueIn};
  }
  else{if(M.lastIn&&M.lastIn.m<.5&&!isChal())M.call=Object.assign({against:recv,kind:M.lastIn.srv?'ace':'rally'},M.lastIn);award(hitter,M.rally>=6?'ナイスラリー！':'ウィナー！','win')}
}
function fault(){
  if(isChal()){M.hawk=null;return chalRep(false,'フォルト')}
  if(!M.second){M.undo=snapshot();M.second=true;showMsg('フォルト','','#ffd866');sfx.murmur();say('Fault');M.hawk=null;M.overT=now;M.cheer=null;M.closeup=false;offerChallenge(-M.serving);pause(M.chOffer?3:1.4)}
  else{M.second=false;say('Double fault');award(-M.serving,'ダブルフォルト','df')}
}
function let_(){showMsg('レット','サーブやり直し');pause(1.4);say('Let. First service')}
function pause(t){M.state='over';M.timer=t;for(const p of PL)if(p.ai)p.useT=false}
// ---- match formats: games, sets, tiebreaks
const FMT={1:{sets:1,g:1,tb:false,n:'1ゲームマッチ'},3:{sets:1,g:3,tb:false,n:'3ゲーム先取'},6:{sets:1,g:6,tb:true,n:'1セットマッチ'},b3:{sets:2,g:4,tb:true,n:'3セットマッチ（4ゲーム先取）'}};
function snapshot(){return JSON.stringify({pts:M.pts,gms:M.gms,sets:M.sets,tb:M.tb,tbFirst:M.tbFirst,serving:M.serving,second:M.second,srvIdx:M.srvIdx,winner:M.winner,setHist:M.setHist,ST,ch:M.changeEnds})}
function restore(j){const o=JSON.parse(j);Object.assign(M,{pts:o.pts,gms:o.gms,sets:o.sets,tb:o.tb,tbFirst:o.tbFirst,serving:o.serving,second:o.second,srvIdx:o.srvIdx,winner:o.winner,setHist:o.setHist,changeEnds:o.ch});ST=o.ST}
function award(side,why,cat){
  if(isChal())return chalAward(side,why,cat);
  M.undo=snapshot();const sv0=M.serving<0?0:1;
  const w=side<0?0:1,l=1-w,N=M.names,en=M.mode==='2p'?['player one','player two']:M.dbl?['player team','computer team']:['player','computer'];
  M.pts[w]++;M.second=false;M.changeEnds=null;
  if(side<0&&M.mode!=='2p'&&!isChal()){if(cat==='ace')ach('ace');if(M.rally>=20)ach('rally20')}
  for(const q of teamOf(side))spGain(q,.06);
  if(ST){ST.won[w]++;if(cat==='ace'||cat==='win')ST[cat][w]++;if(cat==='err'||cat==='df')ST[cat][l]++;ST.rally=Math.max(ST.rally,M.rally)}
  let call,gameWon=false,setWon=false,ja='';
  if(M.tb){
    const n=M.pts[0]+M.pts[1];
    if(M.pts[w]>=7&&M.pts[w]-M.pts[l]>=2)gameWon=true;
    else{if(n%2===1)M.serving=-M.serving;if(n%6===0)M.changeEnds='quick';
      call='タイブレーク　'+M.pts[0]+' - '+M.pts[1];const s0=M.serving<0?0:1;say(M.pts[s0]+', '+M.pts[1-s0],700)}
  }else if(M.pts[w]>=4&&M.pts[w]-M.pts[l]>=2)gameWon=true;
  if(gameWon){
    const tbGame=M.tb;M.gms[w]++;M.chLeft=[2,2];/* challenges: 2 per player per game */if(tbGame&&side<0)ach('tb');M.pts=[0,0];M.tb=false;
    if(tbGame)M.serving=-M.tbFirst;else{const st=M.serving<0?0:1;if(M.dbl)M.srvIdx[st]++;M.serving=-M.serving}
    const G=M.fmt.g,gw=M.gms[w],gl=M.gms[l],tot=gw+gl;
    if(tbGame||(!M.fmt.tb&&gw>=G)||(M.fmt.tb&&gw>=G&&gw-gl>=2))setWon=true;
    else if(M.fmt.tb&&gw===G&&gl===G){M.tb=true;M.tbFirst=M.serving}
    if(setWon){
      M.sets[w]++;M.setHist.push(M.gms.slice());M.gms=[0,0];
      if(M.sets[w]>=M.fmt.sets)M.winner=side;
      if(tot%2===1&&!M.winner)M.changeEnds='break';else if(!M.winner)M.changeEnds='break';
      const sc=M.setHist[M.setHist.length-1];
      call=M.winner?'ゲームセット　'+N[w]+' の勝利':'セット '+N[w]+'　'+sc[0]+' - '+sc[1];
      say(M.winner?'Game, set and match, '+en[w]:'Game and set, '+en[w],700);ja=M.winner?(w===0&&M.mode!=='2p'?'やりました！見事な勝利です！':'試合終了です'):'このセットを取りました';
    }else{
      call='ゲーム '+N[w]+'　'+M.gms[0]+' - '+M.gms[1]+(M.tb?'　タイブレークへ':'');
      say('Game, '+en[w]+(M.tb?'. Tiebreak':''),700);
      if(tot%2===1)M.changeEnds=tot===1?'quick':'break';
    }
  }else if(!M.tb){call=scoreCall();say(enCall(),700)}
  // commentary on the real highlights only
  const long=M.rally>=9;
  if(!ja){if(cat==='ace')ja=['サービスエース！','見事なサーブです'][Math.random()*2|0];else if(cat==='win'&&long)ja=['素晴らしいラリーでした！','長いラリーを制しました！'][Math.random()*2|0];
    else if(cat==='win'&&Math.random()<.3)ja=['鋭いショット！','決まりました！'][Math.random()*2|0];else if(gameWon&&Math.random()<.5)ja=w===sv0?'サービスキープ':'ブレークしました！'}
  if(ja)sayJa(ja,gameWon?2300:1500);
  showMsg(why,call,w?'#ff8a80':'#9cff9f');sfx.applause((w?.45:1)*(long?1.6:1));if(long)crowdRoar();scoreHud();
  M.overT=now;M.longRally=long;M.lastCat=cat;
  // momentum: a run of points lifts the crowd (and the commentator)
  if(M.run&&M.run.side===side)M.run.n++;else M.run={side,n:1};
  if(M.run.n===3||M.run.n===5){sfx.applause(1.2);if(!ja&&M.mode!=='2p')sayJa(M.names[w]+'、'+M.run.n+'ポイント連取',1500)}
  M.cheer=(cat==='win'||cat==='ace')?nearestOf(side):null;
  lowerThird(cat);
  // replays for the real highlights (line calls are reviewed by challenge instead)
  const ls0=M.lastShot,decisive=(gameWon&&(setWon||!!M.winner))&&(cat==='win'||cat==='ace');
  const highlight=(cat==='win'&&(M.rally>=4||(ls0&&ls0.kmh>=135)))||(cat==='ace'&&ls0&&ls0.kmh>=160)||long;
  const big=(highlight&&now-(M.lastReplayT||-99)>25)||decisive;if(big)M.lastReplayT=now;
  const lbl=M.winner?'MATCH POINT':setWon?'SET POINT':cat==='ace'?'ACE':long?'GREAT RALLY':'GREAT SHOT';
  M.replay=big?{from:Math.max(M.replayFrom||0,now-6.5),to:now+.45,label:lbl,big:decisive||cat==='ace'||long||(ls0&&ls0.kmh>=150)}:null;
  M.hawk=null;
  M.closeup=!M.replay&&M.cheer&&!splitOn();
  offerChallenge(side);
  pause(M.winner?2.6:(M.replay?1.3:M.chOffer?3.2:2.3));
}
function nearestOf(side){return teamOf(side).reduce((a,b)=>Math.hypot(b.x-ball.x,b.z-ball.z)<Math.hypot(a.x-ball.x,a.z-ball.z)?b:a)}
function scoreCall(){
  const p=M.pts,s=M.serving<0?0:1,r=1-s;
  if(p[0]>=3&&p[1]>=3)return p[0]===p[1]?'デュース':'アドバンテージ '+(p[0]>p[1]?M.names[0]:M.names[1]);
  return p[s]===p[r]?PN[p[s]]+' オール':PN[p[s]]+' - '+PN[p[r]];
}
// set-by-set score line, e.g. "4-2 3-4 4-1"
function scoreLine(){const h=M.setHist.slice();if(M.gms[0]+M.gms[1]>0)h.push(M.gms);return h.map(g=>g[0]+'-'+g[1]).join('  ')}
// broadcast-style caption between points
let ltT=0;
function lowerThird(cat){
  const ls=M.lastShot,team=ls?(ls.side<0?0:1):0;let a='',b='';
  if(cat==='ace'&&ls){a='サービスエース';b=Math.round(ls.kmh)+' km/h'}
  else if(cat==='win'&&ls){a=M.rally>=9?'ラリー '+M.rally+'回':'ウィナー';b=M.names[team]+'　'+Math.round(ls.kmh)+' km/h'}
  else if(ST&&(M.pts[0]+M.pts[1])%4===0){const i=0,t=ST.fsTot[i];if(t>=3){a='1stサーブ確率';b=M.names[0]+' '+Math.round(ST.fsIn[i]/t*100)+'%　'+M.names[1]+' '+(ST.fsTot[1]?Math.round(ST.fsIn[1]/ST.fsTot[1]*100):0)+'%'}}
  if(a)showLT(a,b,2.4);
}
function showLT(a,b,t){$('ltA').textContent=a;$('ltB').textContent=b;$('lt').classList.add('on');ltT=t}
function situation(){
  // "break point", "set point", "match point" shown before the serve
  if(M.state!=='serve'||isChal())return;
  const p=M.pts,s=M.serving<0?0:1,r=1-s;let t='';
  const gamePt=i=>M.tb?(p[i]>=6&&p[i]>p[1-i]):(p[i]>=3&&p[i]>p[1-i]);
  const setPt=i=>{if(!gamePt(i))return false;const G=M.fmt.g,g=M.gms[i]+1,o=M.gms[1-i];return M.tb||(!M.fmt.tb&&g>=G)||(M.fmt.tb&&g>=G&&g-o>=2)};
  for(const i of[r,s]){if(setPt(i)){t=M.sets[i]+1>=M.fmt.sets?'マッチポイント':'セットポイント';showLT(t,M.names[i],3);sayJa(t,300);return}}
  if(!M.tb&&gamePt(r)){showLT('ブレークポイント',M.names[r],3);if(Math.random()<.6)sayJa('ブレークポイントです',300)}
  else if(M.tb)showLT('タイブレーク',M.pts[0]+' - '+M.pts[1],2.4);
}
// ---- Hawk-Eye challenges: any line call that cost you the point (ball within 50 cm of a line).
// Hawk-Eye shows where the ball really landed: the call is overturned only if the line judge got it wrong.
// 2 per player per game; a successful one isn't used up.
function offerChallenge(winSide){
  M.chOffer=null;const c=M.call;M.call=null;
  if(!c)return;
  const loser=-winSide,ti=loser<0?0:1;
  if(c.against!==loser||M.chLeft[ti]<=0)return;
  const hp=teamOf(loser).find(p=>p.ctrl);
  if(hp){M.chOffer={c,ti,by:hp.ctrl};const b=hp.ctrl===2?'2':'';$('chn'+b).textContent='残り'+M.chLeft[ti];if(!(M.online&&hp.ctrl===2))$('chbtn'+b).classList.add('on');hint((M.mode==='2p'?M.names[ti]+'：':'')+(touch?'判定に不満なら「チャレンジ」':'判定に不満なら '+(hp.ctrl===2?'0':'C')+' キーでチャレンジ'))}
  else{const a=Math.abs(c.m);if((a<.12&&Math.random()<.6)||(a<.5&&Math.random()<.15)){M.chOffer={c,ti,cpu:true};M.timer=0}}
}
function takeChallenge(by){
  const o=M.chOffer;if(!o||M.state!=='over')return;
  if(by&&!o.cpu&&o.by&&by!==o.by)return;
  $('chbtn').classList.remove('on');$('chbtn2').classList.remove('on');M.chOffer=null;hint('');
  const c=o.c,over=!!c.wrong,x=c.x,z=c.z,m=c.m;
  M.hawk={x,z,m,ax:c.x,az:c.z,t:c.t,verdict:over,ti:o.ti,kind:c.kind,cpu:o.cpu,side:o.ti===0?-1:1};
  M.replay=null;showMsg(o.cpu?M.names[o.ti]+' がチャレンジ':(M.dbl?'チャレンジ！':M.names[o.ti]+' がチャレンジ'),'ホークアイで確認します','#ffd866');sfx.murmur();
  if(!o.cpu)sayJa('チャレンジです',100);
  M.timer=1.1;M.pendingHawk=true;
}
$('chbtn').addEventListener('pointerdown',e=>{e.preventDefault();if(NET.role==='guest'){NET.inp.c.C++;$('chbtn').classList.remove('on');return}takeChallenge(1)});$('chbtn2').addEventListener('pointerdown',e=>{e.preventDefault();takeChallenge(2)});
addEventListener('keydown',e=>{if(e.code==='KeyC'){if(NET.role==='guest'&&$('chbtn').classList.contains('on')){NET.inp.c.C++;$('chbtn').classList.remove('on')}else takeChallenge(1)}if(NET.role==='guest')return;if(e.code==='Digit0'||e.code==='Numpad0')takeChallenge(2)});
function challengeResult(h){
  if(h.verdict){ // overturned: the challenge is not used up
    restore(M.undo);M.changeEnds=null;M.call=null;M.lastIn=null;scoreHud();
    sayJa('判定が覆りました',200);
    if(h.kind==='fault'){showMsg('判定が覆りました！','サーブはイン。やり直し','#9cff9f');msgT=1.8;return'serve'}
    if(h.kind==='ace'){if(!M.second){M.second=true;showMsg('判定が覆りました！','サーブはフォルト。セカンドサーブ','#9cff9f');msgT=1.8;return'serve'}
      award(h.side,'判定が覆りました！','df');$('m2').textContent='ダブルフォルト';return'award'}
    M.lastReplayT=now;M.rally=0;
    award(h.side,'判定が覆りました！','ovr');$('m2').textContent=M.names[h.ti]+' のポイント（チャレンジ残り '+M.chLeft[h.ti]+'）';return'award';
  }
  M.chLeft[h.ti]--;showMsg('判定どおり',M.names[h.ti]+'　チャレンジ残り '+M.chLeft[h.ti],'#ffd866');msgT=1.8;return'kept';
}
function afterPoint(){
  M.replay=null;M.hawk=null;M.lastIn=null;M.closeup=false;M.cheer=null;$('chbtn').classList.remove('on');M.chOffer=null;
  if(isChal())return chalNext();
  if(M.winner)return endMatch();
  if(M.changeEnds)return changeover(M.changeEnds);
  walkBack();
}
// Between points the players walk back to their spots (any button skips)
function walkBack(){
  if(achQ.length){toast('★ 実績：'+achQ.shift(),2.2);M.newAch=[]}
  const cur=PL.map(p=>[p.x,p.z]);placeForServe();
  PL.forEach((p,i)=>{p.wx=p.x;p.wz=p.z;p.x=cur[i][0];p.z=cur[i][1]});
  const far=Math.max(...PL.map(p=>Math.hypot(p.wx-p.x,p.wz-p.z)));
  if(far<.4||M.mode==='2p'&&false)return setupPoint();
  M.state='walk';M.timer=Math.min(4.5,far/2.4+.6);hint('');
}
// change of ends: the stadium swings round you, and on a real changeover the TV shows the stats
function changeover(kind){
  M.changeEnds=null;M.ends^=1;const ambT=M.time||OPT.time;
  // cut to black while the stadium swaps ends (it's oval, so it must not visibly rotate through the court)
  $('fade').classList.add('on');setTimeout(()=>{VEN.rotation.y=M.ends*Math.PI;$('fade').classList.remove('on')},380);
  M.state='change';M.timer=kind==='break'?6.5:2.2;
  if(kind==='break'&&ST){
    const N=M.names,fp=i=>ST.fsTot[i]?Math.round(ST.fsIn[i]/ST.fsTot[i]*100)+'%':'—',rows=[['獲得ポイント',ST.won[0],ST.won[1]],['1stサーブ確率',fp(0),fp(1)],['サービスエース',ST.ace[0],ST.ace[1]],['ウィナー',ST.win[0],ST.win[1]],['ミス',ST.err[0],ST.err[1]],['最速ショット',Math.round(ST.mx[0])+'km/h',Math.round(ST.mx[1])+'km/h']];
    $('bcT').textContent='チェンジコート';$('bcS').textContent=M.names[0]+'　'+scoreLine()+'　'+M.names[1];
    $('bcTab').innerHTML='<tr><td>'+N[0]+'</td><td></td><td>'+N[1]+'</td></tr>'+rows.map(r=>'<tr><td>'+r[1]+'</td><td>'+r[0]+'</td><td>'+r[2]+'</td></tr>').join('');
    $('bc').classList.add('on');for(const p of PL)p.fat=Math.max(0,(p.fat||0)-.06);
  }else showMsg('チェンジコート','','#fff');
  sfx.applause(.5);
}

// ================================================================ end of match / tournament flow
function endMatch(){
  M.state='end';const won=M.winner<0;hint('');
  if(won&&M.mode!=='2p'){ach('win');if(M.surf==='clay')ach('clay');if(M.surf==='grass')ach('grass');if(M.time==='night')ach('night');if(OPT.dif===2)ach('strong');
    if(M.mode==='tour'&&M.round===3)ach('tour');if(M.mode==='career'&&M.round===2)ach('title')}
  const D=DIFFS[OPT.dif];let title,sub,btn='もう一度',card;
  if(M.mode==='2p'){title=(won?'P1':'P2')+' の勝ち！';sub='スコア  '+scoreLine();card={big:won?'P1 WIN':'P2 WIN',line:'P1  '+scoreLine()+'  P2',sub:'2人対戦'}}
  else if(M.mode==='career'){
    const CAR=carGet(),EVT=TOURS[CAR.ev%4],opp=EVT.opp[M.round];
    if(won&&M.round<2){title=ROUNDN[M.round]+' 突破！';sub=EVT.n+'　次は'+ROUNDN[M.round+1]+'：'+EVT.opp[M.round+1][0]+'（'+STYLES[EVT.opp[M.round+1][1]].n+'）';btn='次の試合へ';M.next=()=>{M.round++;startMatch()};
      card={big:'WIN!',line:'YOU  '+scoreLine()+'  '+opp[0],sub:EVT.n+' '+ROUNDN[M.round]}}
    else{
      const wins=won?3:M.round,pts=RPTS[wins],r0=rankOf(CAR.pts);CAR.pts+=pts;if(won)CAR.titles++;const r1=rankOf(CAR.pts);CAR.best=Math.min(CAR.best,r1);
      title=won?EVT.n+' 優勝！':ROUNDN[M.round]+'で敗退…';
      sub='獲得 '+pts+' ポイント　ランキング '+r0+'位 → '+r1+'位';
      CAR.ev++;
      if(CAR.ev>=4){sub+='\nシーズン'+CAR.season+' 終了：最終ランキング '+r1+'位（優勝 '+CAR.titles+'回）';CAR.season++;CAR.ev=0;CAR.pts=0;CAR.titles=0}
      else sub+='\n次の大会：'+TOURS[CAR.ev].n+'（'+SURF[TOURS[CAR.ev].surf].n+'）';
      store.set('career',CAR);btn='次の大会へ';M.next=()=>{M.round=0;startMatch()};
      card={big:won?'CHAMPION':'RANK '+r1,line:EVT.n+'  '+(won?'優勝':ROUNDN[M.round]+'敗退'),sub:'WORLD TOUR ・ SEASON '+(CAR.ev===0?CAR.season-1:CAR.season)};
      M.carText='リアルテニス ワールドツアー「'+EVT.n+'」'+(won?'優勝！':ROUNDN[M.round]+'敗退')+'　ランキング '+r1+'位';
    }
  }
  else if(M.mode==='tour'){
    const T=TOUR[M.round];
    if(won&&M.round<3){title=T.r+' 突破！';sub='次は '+TOUR[M.round+1].r+'：'+TOUR[M.round+1].name+'（'+STYLES[TOUR[M.round+1].style].n+'）';btn='次の試合へ';M.next=()=>{M.round++;startMatch()}}
    else if(won){title='優勝！';sub='有明トーナメント チャンピオン';saveTour(4)}
    else{title=T.r+'で敗退…';sub=T.name+'（'+STYLES[T.style].n+'）に '+scoreLine();saveTour(M.round)}
    card={big:won&&M.round===3?'CHAMPION':won?'WIN!':'LOSE',line:'YOU  '+scoreLine()+'  '+T.name,sub:'有明トーナメント '+T.r};
  }else{
    title=won?(M.dbl?'ダブルス勝利！':'あなたの勝ち！'):(M.dbl?'ダブルス敗戦…':'CPUの勝ち…');
    sub='スコア  '+scoreLine()+'　／　'+(M.dbl?'ダブルス ':'')+'CPU '+D.n+(M.dbl?'':'（'+C.style.n+'）');
    card={big:won?'WIN!':'LOSE',line:M.names[0]+'  '+scoreLine()+'  '+M.names[1],sub:(M.dbl?'ダブルス・':'')+'CPU '+D.en};
    if(!M.dbl){const rec=store.get('rec',{}),r=rec[OPT.dif]||{w:0,l:0,rally:0,fs:0};
      won?r.w++:r.l++;r.rally=Math.max(r.rally,ST.rally);r.fs=Math.max(r.fs,Math.round(ST.fs[0]));rec[OPT.dif]=r;store.set('rec',rec)}
  }
  if(M.newAch&&M.newAch.length){sub+='\n★ 新しい実績：'+M.newAch.join('、');M.newAch=[]}achQ=[];
  overlay(title,sub,btn);$('ov').className='end';
  const rows=[['獲得ポイント','won'],['サービスエース','ace'],['ウィナー','win'],['ミス','err'],['ダブルフォルト','df'],['最速サーブ','fs']];
  $('stats').innerHTML='<tr class="h"><td>'+M.names[0]+'</td><td></td><td>'+M.names[1]+'</td></tr>'+rows.map(([n,k])=>'<tr><td>'+(k==='fs'?kmh(ST[k][0]):ST[k][0])+'</td><td>'+n+'</td><td>'+(k==='fs'?kmh(ST[k][1]):ST[k][1])+'</td></tr>').join('')
    +'<tr><td colspan="3">最長ラリー <b>'+ST.rally+'</b> 回 ・ PERFECT <b>'+ST.perfect+'</b> ・ パワーショット <b>'+ST.power+'</b></td></tr>';
  M.share={text:shareTextMatch(won),card:Object.assign(card,{won,stats:[['最速サーブ',ST.fs[0]>0?Math.round(ST.fs[0])+' km/h':'—'],['最長ラリー',ST.rally+' 回'],['エース / ウィナー',ST.ace[0]+' / '+ST.win[0]]]})};
  renderRec();sfx.applause(won?1.3:.6);
  setTimeout(()=>{$('shot').src=shareImage(M.share.card)},60);
}
function saveTour(r){const b=store.get('tour',-1);if(r>b)store.set('tour',r)}
function kmh(v){return v>0?Math.round(v)+'<small> km/h</small>':'—'}
function shareTextMatch(won){
  if(M.mode==='career')return M.carText||('リアルテニス ワールドツアー：'+scoreLine());
  const D=DIFFS[OPT.dif],sv=ST.fs[0]>0?'最速サーブ '+Math.round(ST.fs[0])+'km/h ・ ':'';
  if(M.mode==='2p')return'リアルテニス 2人対戦：P1 '+scoreLine()+' P2（'+SURF[OPT.surf].n+'コート）';
  if(M.mode==='tour'){const T=TOUR[M.round];return'リアルテニス 有明トーナメント【'+D.n+'】'+(won&&M.round===3?'優勝！':won?T.r+'突破！':T.r+'敗退')+'\n'+sv+'最長ラリー '+ST.rally+'回'}
  return'リアルテニス（有明センターコート）'+(M.dbl?'ダブルスで':'で')+'CPU【'+D.n+'】に '+scoreLine()+' で'+(won?'勝利！':'惜敗…')+'\n'+sv+'最長ラリー '+ST.rally+'回 ・ エース '+ST.ace[0]+'本';
}
// 1200x630 share card: a live render of the stadium with the result laid over it
function shareImage(cd){
  const c=document.createElement('canvas');c.width=1200;c.height=630;const g=c.getContext('2d');
  try{FX.render([{cam,rect:[0,0,1,1]}],FOCUS,null);const sw=ren.domElement.width,sh=ren.domElement.height,k=Math.max(1200/sw,630/sh);
    g.drawImage(ren.domElement,(1200-sw*k)/2,(630-sh*k)/2,sw*k,sh*k)}catch(e){g.fillStyle='#24538f';g.fillRect(0,0,1200,630)}
  const gr=g.createLinearGradient(0,0,1200,0);gr.addColorStop(0,'rgba(6,14,34,.92)');gr.addColorStop(.62,'rgba(6,14,34,.6)');gr.addColorStop(1,'rgba(6,14,34,.15)');g.fillStyle=gr;g.fillRect(0,0,1200,630);
  g.fillStyle='#dcf23a';g.fillRect(56,60,10,510);
  const F='"Noto Sans JP",sans-serif';
  g.fillStyle='#dcf23a';g.font='900 46px '+F;g.fillText('REAL TENNIS',92,112);
  g.fillStyle='#fff';g.font='700 24px '+F;g.fillText('ARIAKE CENTER COURT ・ '+cd.sub,92,150);
  g.font='900 '+(cd.big.length>6?84:110)+'px '+F;g.fillStyle=cd.won?'#9cff9f':'#ff9a8f';g.fillText(cd.big,88,282);
  g.fillStyle='#fff';g.font='900 '+(cd.line.length>18?52:72)+'px '+F;g.fillText(cd.line,92,380);
  cd.stats.forEach(([a,b],i)=>{g.fillStyle='rgba(255,255,255,.8)';g.font='700 26px '+F;g.fillText(a,92,450+i*46);g.fillStyle='#dcf23a';g.font='900 32px '+F;g.fillText(b,360,450+i*46)});
  return c.toDataURL('image/jpeg',.9);
}
function legacyCopy(t){const ta=document.createElement('textarea');ta.value=t;ta.setAttribute('readonly','');ta.style.cssText='position:fixed;left:0;top:0;opacity:0';document.body.appendChild(ta);ta.select();ta.setSelectionRange(0,t.length);let ok=false;try{ok=document.execCommand('copy')}catch(e){}ta.remove();return ok}
$('copy').addEventListener('click',()=>{const t=M.share?M.share.text:'';
  const done=()=>toast('結果をコピーしました'),fail=()=>{if(legacyCopy(t))done();else if(navigator.share)navigator.share({text:t}).catch(()=>{});else{prompt('この文章をコピーしてください',t)}};
  try{(navigator.clipboard&&window.isSecureContext?navigator.clipboard.writeText(t):Promise.reject()).then(done,fail)}catch(e){fail()}});
function toMenu(){M.paused=false;M.online=false;clearFx();VW('rp',e=>e.classList.remove('on'));M.state='title';M.next=null;clearTargets();resetScore();PL=[H,C];for(const p of[HP,C2]){p.wantVis=false;showPlayer(p,false)}placeForServe();scoreHud();showTitle()}
$('menu').addEventListener('click',toMenu);
$('pRestart').addEventListener('click',()=>{audioInit();M.paused=false;$('ov').classList.add('off');startMatch()});
$('pMenu').addEventListener('click',toMenu);
function togglePause(){
  if(M.state==='title'||M.state==='end')return;
  M.paused=!M.paused;
  if(M.paused){overlay('ポーズ','',' 再開 ','');$('ov').className='pz';if(window.speechSynthesis)speechSynthesis.cancel()}else $('ov').classList.add('off');
}

// ================================================================ challenges (practice drills + daily challenge)
const CHL={type:'rally',goal:20,reps:10,rep:0,score:0,lives:3,streak:0,best:0,targets:[],daily:false,over:false};
function startChallenge(){
  const daily=M.mode==='daily';CHL.daily=daily;
  if(daily){const s=today();srnd=mulberry(s);const types=['target','rally','volley','ace'];CHL.type=types[s%4];}
  else{srnd=Math.random;CHL.type=OPT.chal}
  const def=CHAL[CHL.type];
  CHL.goal=daily?{rally:15+(today()%9),ace:3,target:5+(today()%3),volley:6+(today()%3)}[CHL.type]:def.goal;
  CHL.reps=def.reps||0;
  if(CHL.type==='ace'){C.base=5.3;C.baseReach=1.4}CHL.rep=0;CHL.score=0;CHL.lives=3;CHL.streak=0;CHL.best=0;CHL.over=false;
  clearTargets();
  if(CHL.type==='target'){const n=3;for(let i=0;i<n;i++){const sx=i===0?-1:i===1?1:srnd()<.5?-1:1;addTarget(sx*srng(1.8,3.3),i===2?srng(4.5,6):srng(8.8,10.6),i===2?.75:.9)}}
  chalHud();chalNext(true);
}
function chalHud(){
  const t=CHL.type,d=CHAL[t];let s=(CHL.daily?'毎日チャレンジ ・ ':'')+d.n+'　';
  if(t==='rally')s+='連続 '+CHL.streak+' / '+CHL.goal+'　ミス残り '+CHL.lives;
  else s+=Math.min(CHL.rep,CHL.reps)+' / '+CHL.reps+'球　成功 '+CHL.score+'（目標 '+CHL.goal+'）';
  $('chud').textContent=s;
}
function chalNext(first){
  if(CHL.over)return;
  const t=CHL.type;
  if(t==='rally'){if(CHL.streak>=CHL.goal||CHL.lives<=0)return chalEnd();CHL.streak=0}
  else if(CHL.rep>=CHL.reps)return chalEnd();
  chalHud();
  if(t==='ace'){M.serving=-1;M.pts=[CHL.rep%2,0];M.second=false;setupPoint();hint((first?CHAL.ace.d+'\n':'')+hintServe());return}
  // feeder drills: the CPU puts the ball in play
  M.state='feed';M.timer=first?1.2:.9;M.box=1;
  H.x=t==='volley'?srng(-.6,.6):0;H.z=t==='volley'?-4.2:-(HL+.4);H.vx=H.vz=0;
  C.x=0;C.z=HL+.6;C.vx=C.vz=0;C.useT=false;M.server=C;M.receiver=H;
  hold(C);snapCam=true;if(first)hint(CHAL[t].d);
}
function hintServe(){return touch?'「打つ」でトス → 頂点でもう一度':'Space でトス → 頂点でもう一度'}
function feedBall(){
  const t=CHL.type;
  const from={x:C.x+srng(-.3,.3),y:1.0,z:C.z-.3};Object.assign(ball,from);
  let tx,tz,hs,w,cl;
  if(t==='volley'){tx=H.x+srng(-1.3,1.3);tz=-(HL-1.5);hs=srng(17,21);w=60;cl=.25}
  else{tx=srng(-2.6,2.6);tz=-srng(7,9.5);hs=srng(15,19);w=200;cl=.5}
  launch(solve(ball,tx,tz,hs,w,cl),w,1,false);swingHit(C,'fh');
  M.state='rally';M.hits++;M.rally=0;M.lastHit=now;hint('');M.replayFrom=now;
}
// returns true when the drill consumed the bounce
function chalBounce(x,z,n){
  const t=CHL.type;if(t==='rally'||t==='ace')return false;
  if(ball.last===1){ // the feed
    if(t==='volley'&&n===1&&z<0){chalRep(false,'ノーバウンドで！');return true}
    if(n>=2){chalRep(false,'見送り');return true}
    return true;
  }
  if(ball.last===-1&&n===1){
    if(z<=0){chalRep(false,'ネット');return true}
    if(t==='target'){const hitT=CHL.targets.find(g=>Math.hypot(x-g.x,z-g.z)<=g.r);
      if(hitT){hitT.flash=1;chalRep(true,'命中！')}else chalRep(false,inCourt(x,z,1)?'おしい！':'アウト')}
    else chalRep(inCourt(x,z,1),inCourt(x,z,1)?'ナイスボレー！':'アウト');
    return true;
  }
  return true;
}
function chalAward(side,why,cat){
  const t=CHL.type;
  if(t==='ace'){chalRep(cat==='ace',cat==='ace'?'エース！':'返された');return}
  if(t==='rally'){CHL.lives--;showMsg(why||'ミス','連続 '+CHL.streak+' 回',side<0?'#9cff9f':'#ff8a80');CHL.best=Math.max(CHL.best,CHL.streak);chalHud();pause(1.6);return}
  chalRep(false,why);
}
function chalRep(ok,msg){
  if(M.state!=='rally'&&M.state!=='serve')return;
  CHL.rep++;if(ok)CHL.score++;
  showMsg(msg,ok?'成功 '+CHL.score:'',ok?'#9cff9f':'#ff8a80');if(ok)sfx.applause(.6);
  chalHud();pause(1.3);
}
function chalEnd(){
  CHL.over=true;M.state='end';hint('');clearTargets();
  const t=CHL.type,d=CHAL[t],score=t==='rally'?Math.max(CHL.best,CHL.streak):CHL.score,ok=score>=CHL.goal;
  const key=CHL.daily?'daily_'+today():'chal_'+t,prev=store.get(key,0);if(score>prev)store.set(key,score);
  const best=Math.max(prev,score);
  overlay(ok?'クリア！':'チャレンジ終了',(CHL.daily?'毎日チャレンジ（'+(new Date().getMonth()+1)+'/'+new Date().getDate()+'）':'チャレンジ')+'：'+d.n+'　結果 '+score+(t==='rally'?' 回':' / '+CHL.reps)+'（目標 '+CHL.goal+'）　自己ベスト '+best,'もう一度');
  $('ov').className='end';$('stats').innerHTML='';
  const unit=t==='rally'?' 回':' / '+CHL.reps;
  M.share={text:'リアルテニス '+(CHL.daily?'毎日チャレンジ '+(new Date().getMonth()+1)+'/'+new Date().getDate()+' ':'チャレンジ ')+'「'+d.n+'」 '+score+unit+(ok?' クリア！':'')+'（目標 '+CHL.goal+'）',
    card:{won:ok,big:ok?'CLEAR!':score+unit,line:d.n+'  '+score+unit,sub:CHL.daily?'DAILY CHALLENGE':'CHALLENGE',stats:[['目標',CHL.goal+unit],['自己ベスト',best+unit]]}};
  renderRec();sfx.applause(ok?1.2:.4);
  setTimeout(()=>{$('shot').src=shareImage(M.share.card)},60);
}

// ================================================================ players: reach & strokes
function reachOf(p,bounces){const bo=p.boost&&now<p.boost.until?p.boost.kind:null;
  return p.reach+(bounces===0&&Math.abs(p.z)<7.5?.25:0)+(ball.serve?.15:0)+(bo==='dash'?1.05:bo==='wall'?1.85:0)}
function topOf(p,bounces){const bo=p.boost&&now<p.boost.until?p.boost.kind:null;
  return(p.ctrl&&p.reqType==='smash'&&p.sw&&!p.sw.hit)||(p.ai&&bounces===0&&Math.abs(p.z)<9)?3.45:bo==='wall'?3.3:2.9}
function canReach(p){
  if(!ball.live||ball.last===p.side||ball.last===0||ball.bounces>=2)return -1;
  if(ball.serve&&ball.bounces===0)return -1;
  if(ball.serve&&M.receiver&&p!==M.receiver)return -1;
  if(ball.z*p.side<.2)return -1;
  const rx=ball.x-p.x,rz=ball.z-p.z;
  if(-rz*fwd(p)>.62)return -1;
  const hz=Math.hypot(rx,rz),h=ball.y;
  if(h<.06||h>topOf(p,ball.bounces)+.05||hz>reachOf(p,ball.bounces)+.12)return -1;
  const ih=h>2?2.4:.95;
  return clamp(1-.45*Math.min(1,Math.abs(hz-.75)/.9)-.35*Math.min(1,Math.abs(h-ih)/1.2),.2,1);
}
// ---- one clock for button, body and ball -------------------------------------------------------------
// meetBall runs the real ball physics forward and returns when and where this player's racket can meet it:
// the moment the ball arrives just in front of the body (not before tMin), or the last chance before it drops.
let FDT=1/60;const _mb={};
function meetBall(p,tMin=0){
  if(!ball.live||ball.last!==-p.side||ball.bounces>=2)return null;
  if(ball.serve&&M.receiver&&p!==M.receiver)return null;
  const s=Object.assign(_mb,{x:ball.x,y:ball.y,z:ball.z,vx:ball.vx,vy:ball.vy,vz:ball.vz,w:ball.w,ws:ball.ws}),f=fwd(p),e0=[ev.x,ev.y,ev.z];
  let b=ball.bounces,best=null,out=null;
  for(let i=0;i<330;i++){
    if(i){const e=step(s,DT,true);if(e===2)break;if(e===1&&++b>=2)break}
    if(ball.serve&&b===0||s.z*p.side<.2)continue;
    const t=i*DT,q=Math.min(t,.25)*.7,px=p.x+p.vx*q,pz=p.z+p.vz*q,a=(s.z-pz)*f;
    if(a<-.55)break;
    if(s.y<.08||s.y>topOf(p,b)||Math.hypot(s.x-px,s.z-pz)>reachOf(p,b))continue;
    if(t<tMin-1e-6)continue;
    const c={t,x:s.x,y:s.y,z:s.z,a,b};
    if(a<=.38){out=c;break}
    if(s.y>.32||!best)best=c;
  }
  ev.x=e0[0];ev.y=e0[1];ev.z=e0[2];return out||best}
const SWMIN=.115,LEAD=.27;      // shortest possible swing, and how long a full forward swing takes
const swingKind=(p,type,m)=>(type==='smash'&&m.y>1.45)||(m.y>2&&type!=='lob')?'sv':((m.x-p.x)*rightX(p)>=0?'fh':'bh');
function newSwing(p,k,type,o){return p.sw=Object.assign({k,type,keys:keysFor(k,type),s:0,hit:false,el:0,tl:null,cp:null},o)}
// moves every swing along its clock: s = 0.3 is the exact instant of contact
function driveSwing(p,dt){const w=p.sw;if(!w)return;
  if(w.hit||w.free){w.s+=dt*(w.s<.3?2.1:1.15+(clamp(w.r||1.2,1,3.2)-1.15)*Math.exp(-(w.s-.3)*7));if(w.s>=1)p.sw=null;return}
  w.el+=dt;
  if(w.fixed){w.tl-=dt;w.s=Math.max(w.s,.3-(.3-w.s0)*clamp(w.tl/w.T,0,1));w.r=(.3-w.s0)/w.T;if(ball.live)w.cp={x:ball.x,y:ball.y+ball.vy*Math.max(0,w.tl)-4.9*Math.max(0,w.tl)**2,z:ball.z};if(w.tl<-.15)w.free=true;return}
  const K=ball.k||1,m=meetBall(p,Math.max(0,SWMIN-w.el)*K)||meetBall(p);let t;
  if(m){w.lost=0;t=w.tl=m.t/K;w.cp=m;
    if(p.ctrl&&!p.holding&&w.pressed&&t>.62&&w.el>.05){w.free=true;return}      // pressed far too early: a swing at nothing
    if(w.s<.1){const k=swingKind(p,w.type,m);if(k!==w.k){w.k=k;w.keys=keysFor(k,w.type);p.swK=null}}
  }else{w.lost=(w.lost||0)+dt;if(w.tl===null||w.lost>.13){if(!p.holding)w.free=true;return}t=w.tl=Math.max(.001,w.tl-dt)}
  if(t<LEAD){const s1=.3-(.3-w.s)*t/(t+dt);w.r=(s1-w.s)/Math.max(dt,1e-4);w.s=s1}}
// the frame in which the racket reaches the ball; rolls the ball back to the exact contact point inside the frame
function atContact(p){const w=p.sw;if(!w||w.hit||w.free||w.fixed||w.tl===null)return false;let over=FDT-w.tl;if(over<0)return false;over*=ball.k||1;
  if(over>0&&over<.05&&ball.y-ball.vy*over>.06){ball.x-=ball.vx*over;ball.y-=ball.vy*over;ball.z-=ball.vz*over}return true}
const ahead=p=>(ball.z-p.z)*fwd(p);
const onFore=p=>(ball.x-p.x)*rightX(p)>=0;
const SHOTN={topspin:'トップスピン',slice:'スライス',lob:'ロブ',smash:'スマッシュ',volley:'ボレー',drop:'ドロップショット'};
// How heavy the incoming ball is: pace, depth and spin all push the receiver back (0..1).
function heaviness(){
  const sp=Math.hypot(ball.vx,ball.vy,ball.vz)*3.6;
  return clamp((sp-55)/50,0,1)*.5+clamp(((ball.b1z||0)-8)/3.5,0,1)*.35+clamp((Math.abs(ball.w)-200)/250,0,1)*.15;
}
// Big points: break point, deuce/advantage, late in a tiebreak
function bigPoint(){
  if(isChal())return false;const p=M.pts,s=M.serving<0?0:1,r=1-s;
  if(M.tb)return Math.max(p[0],p[1])>=5;
  return (p[r]>=3&&p[r]>p[s])||(p[0]>=3&&p[1]>=3);
}
const IDEAL=.22; // seconds from pressing to contact for a perfectly timed swing
// opt.timing: + = swung early (ball pulled across), - = late (pushed wide). opt.mod: heavy | flat | knife
function hit(p,type,tx,tz,q,charge=0,o={}){
  const heavy=heaviness()*(ball.bounces?1:.6),pressure=bigPoint()?1:0,ch=(!isChal()&&p.ch)||null;
  // returning a Meteor Drive knocks you back
  const inSP=ball.sp;if(inSP==='star'||inSP==='mirage'||inSP==='phantom')q*=.6;
  if(ball.sp==='meteor'){p.stun=1.5;p.vz=-fwd(p)*5.2;p.vx*=.3;q*=.34;o.meteorHit=true;sfx.ooh();if(p.ctrl||M.mode!=='2p')toast(p.ch?p.ch.n+' が吹き飛ばされた！':'吹き飛ばされた！',1)}
  const wallOn=p.boost&&p.boost.kind==='wall'&&now<p.boost.until;if(wallOn){q=Math.max(q,.96);if(type!=='smash'&&type!=='drop'&&type!=='volley'){tz=Math.sign(tz)*10.8}}
  const dashOn=p.boost&&p.boost.kind==='dash'&&now<p.boost.until;if(dashOn)q=Math.max(q,.95);
  let SPk=null;if(p.armed&&ch&&type!=='lob'&&type!=='drop'){SPk=ch.id;p.armed=false;p.sp=0;spBanner(p);hitStop=Math.max(hitStop,.16)}
  // balance: on the run or at full stretch you lose control
  const run=Math.hypot(p.vx,p.vz);q=clamp(q-clamp((run-2.2)/5,0,.35),.12,1);
  let hs,w,cl;
  if(type==='slice'){hs=24;w=-270;cl=.32}else if(type==='lob'){hs=13;w=160;cl=2.6}else if(type==='smash'){hs=33;w=40;cl=.15}
  else if(type==='volley'){hs=20;w=-70;cl=.12;q=Math.min(1,q+.1)}else if(type==='drop'){hs=11;w=-230;cl=.22}else{hs=29;w=260;cl=.45}
  if(o.mod==='heavy'){w=430;cl+=.5;hs*=.86}else if(o.mod==='flat'){w=120;cl=Math.max(.25,cl-.12);hs*=1.06}else if(o.mod==='knife'){w=-340;cl=.14;hs*=1.08}
  w*=1-.45*charge;
  if(ch){hs*=ch.pow;w*=ch.spin}
  if(SPk==='sora'){hs*=1.65;w=Math.max(w,300);q=1}else if(SPk==='gou'){hs*=1.72;w=Math.max(w,520);cl=Math.max(.3,cl);q=Math.max(q,.92)}else if(SPk==='ren'||SPk==='luna'){q=Math.max(q,.95)}
  if(wallOn)hs*=1.18;
  if(type==='smash'&&p.jumpT>0)hs*=1.1;
  // timing: early pulls the ball across the body, late pushes it the other way (mirrored on the backhand)
  const e=o.timing||0,en=clamp(e/.12,-1.7,1.7),fore=onFore(p);
  q=clamp(q-Math.min(.45,Math.max(0,Math.abs(e)-.035)*2.4),.12,1);
  tx+=(fore?-rightX(p):rightX(p))*en*(type==='volley'||type==='smash'?.7:1.5);
  hs*=(.78+.28*q)*(.9+.1*p.stam)*(p.ai?p.style.pace:1)*(1+.32*charge)*(1-.16*heavy*(1-q*.5));
  // a heavy ball makes the reply land shorter
  if(type!=='drop'&&type!=='lob')tz=Math.sign(tz)*Math.max(4,Math.abs(tz)-heavy*1.7*(1-q*.4));
  if(ball.y<.35&&type!=='lob'){hs*=.8;cl+=.25}
  if(o.meteorHit){hs*=.58;tz=Math.sign(tz)*Math.min(Math.abs(tz),6.5);cl+=1.3}  // knocked back: a weak, floating reply
  const er=disc((2-1.7*q)*p.acc*(1+1.4*charge)*(1+.45*heavy)*(1+(p.ai?.25*pressure:0))/(ch?ch.ctl:1)*(SPk==='sora'?0:1));tx+=er[0];tz+=er[1]*1.3;
  if(SPk==='ren'){ // Mirage Curve: aim at the sideline and pick the spin that bends it the most
    const sg=Math.sign(tx)||1,tx2=sg*(courtW()-.2),K=1120;let best=null;
    for(const ws of[K,-K]){const v=solve(ball,tx2,tz,hs*1.12,w,cl,ws);if(!best||v[0]*sg<best.v[0]*sg)best={v,ws}}
    launch(best.v,w,p.side,false,best.ws);
  }else{
    // weak strokes (mistimed, stretched, on the run, scooped off the ground, too little pace) fly low and can catch the net
    let weak=0;
    if(!SPk&&!wallOn&&type!=='lob'){
      const te=Math.abs(e);weak=Math.max(clamp((.62-q)/.5,0,1),clamp((te-.05)/.13,0,1)*(type==='volley'?.6:.95))+(ball.y<.5?.25:0)+(hs<17&&type!=='drop'?.25:0)+(type==='drop'?.15:0)+(run>4?.15:0);
      weak=clamp(weak,0,1.2);cl=Math.max(.05,cl*(1-.6*Math.min(1,weak)));
    }
    launch(solve(ball,tx,tz,hs,w,cl),w,p.side,false);
    const wE=clamp((weak-.36)/.64,0,1)*.74;ball.weak=wE;
    if(wE>0){ // pull the crossing height at the net down towards (or under) the tape
      const e0={x:ev.x,y:ev.y,z:ev.z},z0=Math.sign(ball.z);
      const cross=()=>{const sv={x:ball.x,y:ball.y,z:ball.z,vx:ball.vx,vy:ball.vy,vz:ball.vz,w:ball.w,ws:ball.ws};let tc=0;
        for(let i=0;i<1500;i++){step(sv,DT,false);tc+=DT;if(Math.sign(sv.z)!==z0)return{h:sv.y,t:tc,x:sv.x};if(sv.y<0)break}return null};
      let c=cross();
      if(c&&c.t>.05){const tape=.914+.16*Math.min(1,Math.abs(c.x)/NX),want=tape+(c.h-tape)*(1-wE)*(1-wE)+wE*rnd(-.17,.46);
        for(let it=0;it<3&&c;it++){ball.vy+=(want-c.h)/c.t;c=cross()}}
      ev.x=e0.x;ev.y=e0.y;ev.z=e0.z;
    }
  }
  ball.sp=SPk==='sora'?'star':SPk==='gou'?'meteor':SPk==='ren'?'mirage':SPk==='luna'?'phantom':null;
  if(SPk==='luna'){const sv={x:ball.x,y:ball.y,z:ball.z,vx:ball.vx,vy:ball.vy,vz:ball.vz,w:ball.w,ws:ball.ws},e0={x:ev.x,y:ev.y,z:ev.z};ball.phZ0=ball.z;ball.phZ1=-p.side*9;
    for(let i=0;i<1200;i++){const r=step(sv,DT,true);if(r===1){ball.phZ1=ev.z;break}if(r===2)break}ev.x=e0.x;ev.y=e0.y;ev.z=e0.z}
  {const w=p.sw,live=w&&!w.hit&&!w.free;swingHit(p,live?w.k:type==='smash'?'sv':fore?'fh':'bh',type)}
  M.hits++;M.rally++;M.lastHit=now;
  const pace=Math.min(1,ball.kmh/140),sweetHit=p.ctrl&&Math.abs(e)<.035&&q>.8;
  if((ball.kmh>118||charge>.5||type==='smash'||SPk)&&Math.random()<.8)sfx.grunt(p===H||p.ctrl?1:.6,p.ch?(p.ch.h<1?1.25:p.ch.h>1.04?.85:1):1);
  if(!SPk)spGain(p,.075+(sweetHit?.07:0)+(charge>.5?.04:0)+(p.ai&&q>.85?.03:0));
  sfxAt(ball.x,ball.z,()=>{if(sweetHit)sfx.sweet(.7+.3*pace);else sfx.hit((.55+.45*pace)*(.7+.3*q)*(1+.3*charge))});if(sweetHit&&ball.kmh>115)sfx.ooh();
  if(p.ctrl&&touch&&navigator.vibrate)try{navigator.vibrate(sweetHit?26:10)}catch(_){}
  M.lastShot={side:p.side,kmh:ball.kmh,type,charge};speed(ball.kmh,(charge>.55?'パワー ':'')+SHOTN[type]);
  if(ST){const ti=p.side<0?0:1;ST.mx[ti]=Math.max(ST.mx[ti],ball.kmh)}
  if(p.ctrl){
    if(ST){ST.hits++;if(q>.9&&++ST.perfect>=10&&p.ctrl===1)ach('perfect10');if(charge>.55)ST.power++;if(Math.abs(e)<.035)ST.timed++}
    try{navigator.vibrate&&navigator.vibrate(q>.9||charge>.6?24:12)}catch(_){}
    if(p.ctrl===1&&!store.get('tut2',false)){store.set('tut2',true);toast(touch?'ボールが来る少し前に押すのがコツ。早いと引っかけ、遅いと振り遅れます':'ボールが来る少し前に押すのがコツ。早いと引っかけ、遅いと振り遅れます',3.2)}
    if(!M.dbl||p===H)learnShot(p,tx);
  }
  if(isChal()){
    if(CHL.type==='rally'&&p===H){CHL.streak++;chalHud();if(CHL.streak>=CHL.goal){CHL.best=CHL.streak;CHL.over=false;pause(1.2);showMsg('クリア！','連続 '+CHL.streak+' 回','#9cff9f');sfx.applause(1.2)}}
    if(CHL.type==='ace'&&p===C)chalRep(false,'返された');
  }
}
// Human strokes. Contact happens when the ball reaches your hitting zone; WHEN you pressed decides how clean it is.
// Hold the button for a power shot. Stick at contact: left/right = direction, up = deep/flat, down = short/heavy spin.
function humanUpdate(p,dt){
  const c=p.ctrl,pr=PR[c],hd=HD[c];
  if(pr.X&&(M.state==='rally'||M.state==='serve'||((M.state==='over'||M.state==='walk')&&p.ch&&p.ch.sp.kind==='shot')))useSP(p);
  if(M.state!=='rally'){p.charge=0;p.holding=false;return}
  // pressing starts the swing in this very frame
  if((pr.T||pr.S||pr.L||pr.M)&&!(p.sw&&!p.sw.hit&&!p.sw.free&&p.sw.pressed&&p.sw.s>.12)&&!(p.sw&&p.sw.hit&&p.sw.s<.55)){
    p.reqType=pr.M?'smash':pr.T?'topspin':pr.S?'slice':'lob';p.charge=0;p.holding=true;
    const m=meetBall(p),near=m&&m.t<1.3,w=newSwing(p,near?swingKind(p,p.reqType,m):(onFore(p)?'fh':'bh'),p.reqType,{pressed:true});
    if(near){
      // a late press still gets a complete swing: for those few frames the ball is eased in so racket and ball arrive together
      const cs=Math.max(4,-ball.vz*fwd(p)),tMax=m.t+Math.max(.03,(m.a+.22)/cs);ball.k=tMax<SWMIN?clamp(tMax/SWMIN,.3,1):1;
      const m2=meetBall(p,SWMIN*ball.k)||m;w.tl=Math.max(m2.t/ball.k,.05);w.cp=m2}p.tE=timeErr(p,m);if(!near)p.holdFar=true;else p.holdFar=false}
  const w=p.sw,key={topspin:'T',slice:'S',lob:'L',smash:'M'}[p.reqType];
  if(p.holding){if(hd[key]){p.charge=Math.min(1,p.charge+dt/.8)}else{p.holding=false;if(p.charge>.12)p.tE=timeErr(p,meetBall(p));if(p.holdFar&&w&&w.pressed&&!w.hit&&!meetBall(p))w.free=true}}
  if(!w||!w.pressed||!atContact(p))return;
  const q=canReach(p);if(q<0){w.free=true;p.holding=false;p.charge=0;return}
  const a=moveIn(c);let type=p.reqType,mod=null,jump=false;const e=p.holding?-.05:p.tE;
  if(type==='smash'){if(w.k==='sv'){jump=ball.y>2.45}else{type='topspin';mod='flat';p.charge=Math.max(p.charge,.35)}}  // smash button on a low ball = hard flat drive
  else if(w.k==='sv')type='smash';
  else if(ball.bounces===0&&Math.abs(p.z)<7.5&&type!=='lob')type='volley';
  if(jump)p.jumpT=.55;
  let depth=9.6;
  if(type==='topspin'&&mod!=='flat'){if(a.ad<-.4){mod='heavy';depth=7.6}else if(a.ad>.4){mod='flat';depth=10.6}}else if(mod==='flat')depth=10.2;
  else if(type==='slice'){if(a.ad<-.4){type='drop';depth=a.ad<-.8?2.3:3}else if(a.ad>.4){mod='knife';depth=10.4}else depth=9.3}
  else if(type==='volley')depth=a.ad>.4?10:a.ad<-.4?5:8.3;
  else if(type==='lob')depth=a.ad<-.4?8.8:10.4;
  else if(type==='smash')depth=8.5;
  const wide=type==='lob'?3:type==='volley'?3.9:M.dbl?4.6:3.4;
  hit(p,type,a.ax*wide,-p.side*depth,q,p.charge,{timing:e,mod});
  p.charge=0;p.holding=false;
}
// + = pressed early, - = late, measured against the ideal moment (IDEAL seconds before the ball arrives)
function timeErr(p,m){if(!m)return .2;const c=Math.max(4,-ball.vz*fwd(p));return clamp((m.t>0?m.t:-Math.max(0,.38-m.a)/c)-IDEAL,-.3,.4)}
// CPU learns where you like to hit (and serve) and starts leaning that way
const LEARN={l:0,r:0,sv:{}};
function learnShot(p,tx){if(p.side>0)return;const k=tx>.6?'r':tx<-.6?'l':null;if(k)LEARN[k]++}
function learnBias(){return (LEARN.r-LEARN.l)/(LEARN.r+LEARN.l+5)}

// ================================================================ AI (CPU opponents and your doubles partner)
function aiUpdate(p){
  if(M.state!=='rally')return;
  if(isChal()&&(CHL.type==='target'||CHL.type==='volley')&&p===C){p.useT=true;p.tx=0;p.tz=HL+.6;return}
  p.useT=true;
  const B=p.brain,incoming=ball.live&&ball.last===-p.side&&ball.bounces<2;
  if(!incoming){recover(p);return}
  if(M.hits!==B.seen){B.seen=M.hits;B.react=now+({phantom:.52,mirage:.2,star:.17,meteor:.12}[ball.sp]||0)+(ball.serve?.1:.28-.16*SKILL)+(ball.vy>7&&Math.abs(p.z)<8?.45:0)+(ball.serve&&isChal()?.12:0);B.err=disc(.9-.75*SKILL);B.letGo=false;B.mine=true}
  if(now>=B.react&&now>=B.next){plan(p);B.next=now+.1;if(p.ch&&p.sp>=1&&p.ch.sp.kind!=='shot'&&Math.hypot(p.tx-p.x,p.tz-p.z)>2.4)useSP(p)}
  if(B.letGo||!B.mine)return;
  const q=canReach(p);
  if(atContact(p)){if(canReach(p)>=0)aiShot(p,canReach(p));else p.sw.free=true}
  else if(q>=0&&ahead(p)<-.2&&(!p.sw||p.sw.hit))aiShot(p,q);
}
function recover(p){
  const o=opps(p);
  if(M.dbl){p.tz=p.side*(p.netter?4.6:HL+.6);p.tx=clamp(p.lane*2.2+ball.x*.2,-5,5);
    // keep the two partners on their own halves
    const m=mate(p);if(m&&Math.abs(p.tx-m.x)<2)p.tx=m.x+(p.tx>=m.x?2:-2);return}
  if(p.rush){p.tx=clamp(ball.x*.5,-3,3);p.tz=p.side*4.3;return}
  p.tx=(o[0]?o[0].x:0)*.25+(o[0]&&o[0].ctrl&&!isChal()?learnBias()*1.1*SKILL:0);p.tz=p.side*(HL+.8);
}
// Predict the ball with the real physics and pick where to meet it: the earliest spot reachable in time at a
// comfortable height, otherwise any hittable height; volleys / overheads before the bounce near the net.
// Balls heading out are left alone. In doubles the closer partner takes it.
function plan(p){
  const B=p.brain,s={x:ball.x,y:ball.y,z:ball.z,vx:ball.vx,vy:ball.vy,vz:ball.vz,w:ball.w,ws:ball.ws};
  let b=ball.bounces,t=0,comfy=null,any=null;const maxD=HL+6.8,atNet=Math.abs(p.z)<7.5;
  for(let i=0;i<960;i++){
    const e=step(s,DT,true);t+=DT;
    if(e===2){B.letGo=true;break}
    if(e===1){b++;if(b===1&&!ball.serve&&!inCourt(ev.x,ev.z,p.side)){B.letGo=true;break}if(b>=2)break}
    if(i%3)continue;
    const d=s.z*p.side;if(d<.5||d>maxD)continue;
    const y=s.y,desc=s.vy<=0;
    let ok=false,cf=false;
    if(b>=1){ok=(desc&&y>.35&&y<2.7)||(!desc&&y>.4&&y<1.35);cf=y>.5&&y<1.4}
    else if(!ball.serve){ok=(desc&&y>1.9&&y<2.7)||(atNet&&y>.4&&y<2.3);cf=atNet&&y>.6&&y<1.6}
    if(!ok)continue;
    const fh=-s.x*rightX(p)>3.2?-1:1,sx=s.x-.75*fh*rightX(p),sz=s.z+.15*p.side;
    const back=(sz-p.z)*fwd(p)<0,need=Math.hypot(sx-p.x,sz-p.z)/(p.max*(back?.72:1))+.25;
    if(need>t)continue;
    const c={x:s.x,z:s.z};
    if(!any)any=c;
    if(cf){comfy=c;break}
  }
  if(B.letGo){p.tx=p.x+(p.x>=ball.x?1.2:-1.2);p.tz=p.z;return}
  const c=comfy||any||{x:s.x,z:clamp(s.z*p.side,.5,maxD)*p.side};
  const m=mate(p);
  if(M.dbl&&m){B.mine=Math.hypot(c.x-p.x,c.z-p.z)<=Math.hypot(c.x-m.x,c.z-m.z)+(m.ai?0:-.2);if(!B.mine){recover(p);return}}
  const fh=-c.x*rightX(p)>3.2?-1:1;
  p.tx=c.x-.75*fh*rightX(p)+B.err[0];p.tz=c.z+.15*p.side+B.err[1];
}
function aiShot(p,q){
  const S=p.style,o=opps(p),side=p.side;
  if(S===STYLES.feed){p.acc=.3;hit(p,'topspin',rnd(-1.4,1.4),-side*rnd(8.4,9.6),.9);return}
  if(ball.bounces===1&&ball.vy>0)q*=ball.y>1.3?.5:ball.y>.9?.75:1;
  if(ball.y>1.6)q*=.8;
  // a deep lob that has kicked up above the shoulders: miss about half the time, else defend with a lob
  if(ball.bounces===1&&ball.vy>0&&ball.y>1.5){
    if(Math.random()<(.65-.2*SKILL)*S.err){const wide=Math.random()<.5;hit(p,'topspin',wide?Math.sign(rnd(-1,1))*rnd(courtW()+.3,courtW()+1.2):rnd(-3,3),-side*(wide?rnd(8,10):rnd(12.3,13.6)),q)}
    else hit(p,'lob',rnd(-2.5,2.5),-side*rnd(8.4,10.2),q);
    return;
  }
  const r=Math.random(),netOpp=o.some(x=>Math.abs(x.z)<6.5),deepOpp=o.every(x=>Math.abs(x.z)>12.3),pressure=bigPoint()?1:0;
  const inside=Math.abs(p.z)<HL-2.2&&ball.bounces===1,opp=o[0],heavy=heaviness();
  let type='topspin',mod=null;
  if(p.sw&&!p.sw.hit&&!p.sw.free?p.sw.k==='sv':ball.y>2)type='smash';
  else if(ball.bounces===0&&Math.abs(p.z)<7.5)type='volley';
  else if((netOpp&&r<.4)||r<S.lob*.6)type='lob';
  else if(deepOpp&&inside&&r<.22*(S.net+.3))type='drop';           // opponent camped deep: drop shot
  else if(q<.55||r<S.slice+.05)type='slice';
  if(type==='topspin'){const r2=Math.random();if(S===STYLES.def&&r2<.35||heavy>.6&&r2<.4)mod='heavy';else if(S===STYLES.base&&r2<.35&&q>.75)mod='flat'}
  if(type==='slice'&&S===STYLES.sv&&Math.random()<.4)mod='knife';
  let x,depth;
  if(M.dbl){
    const backO=o.reduce((a,b)=>Math.abs(b.z)>Math.abs(a.z)?b:a,o[0]);
    x=r<.45?rnd(-.8,.8):r<.85?Math.sign(backO.x+.001)*rnd(2.5,4.6):-Math.sign(backO.x+.001)*rnd(2,4);
  }else if(Math.abs(opp.x)>2.3&&Math.random()<.7)x=-Math.sign(opp.x)*rnd(2.4,2.9+.5*S.aim); // open court
  else x=Math.random()<.6?-Math.sign(opp.x+.001)*rnd(1.6,2.4+1.2*S.aim*(.5+SKILL*.5)):rnd(-3,3);
  depth=type==='lob'?rnd(9.2,10.5):type==='smash'?rnd(6.5,9.5):type==='volley'?rnd(6,10):type==='drop'?rnd(2.3,3.3):rnd(7.6,9.2+1.2*S.aim);
  if(mod==='heavy')depth=Math.min(depth,rnd(7.2,8.6));if(mod==='flat'||mod==='knife')depth=rnd(9.8,10.8);
  // short ball: approach shot deep into a corner and follow it in
  if(!M.dbl&&inside&&type==='topspin'&&Math.random()<.25+.6*S.net){depth=rnd(9.8,10.8);x=Math.sign(x||1)*rnd(2.2,3.2);p.rush=true}
  // big points: good players play safer, nervous ones go for too much
  if(pressure){if(SKILL>.75){x*=.8;depth=Math.min(depth,10)}}
  p.acc=1.3-.65*SKILL;
  const mist=(.3-.22*SKILL)*(1.6-q)*(ball.y>1.6?2.2:1)*S.err*(1+pressure*(.9-SKILL));
  if(type!=='lob'&&Math.random()<mist){if(Math.random()<.5)x=Math.sign(x+.001)*rnd(courtW()-.2,courtW()+.6);else depth=rnd(11.3,12.6)}
  if(!M.dbl&&type!=='lob'&&type!=='drop'&&Math.random()<S.net*(depth>9?.7:.3))p.rush=true;
  // the CPU's timing isn't perfect either: worse when stretched, under a heavy ball or under pressure
  const g=(Math.random()+Math.random()+Math.random()-1.5)*.9;
  if(p.ch&&p.sp>=1&&p.ch.sp.kind==='shot'&&!isChal()&&type!=='lob'&&type!=='drop'&&Math.random()<.5)p.armed=true;
  hit(p,type,x,-side*depth,q,0,{timing:g*.045*(1.3-SKILL)*(1+.6*heavy+.4*pressure),mod});
}
function movePlayer(p,dt){
  let dx=0,dz=0;
  const servingMe=M.state==='serve'&&M.server===p;
  const bo=p.boost&&now<p.boost.until?p.boost.kind:null;if(p.boost&&!bo)p.boost=null;
  const mx=p.base*(.72+.28*p.stam)*(p.charge>0?.8:1)*(bo==='dash'?1.85:1);
  if(p.jumpT>0){p.jumpT=Math.max(0,p.jumpT-dt);const u=1-p.jumpT/.55;p.jy=Math.sin(u*Math.PI)*.42}else p.jy=0;
  if(M.state==='walk'){const tx=p.wx-p.x,tz=p.wz-p.z,d=Math.hypot(tx,tz),sp=Math.min(2.4,d*3);if(d>.02){dx=tx/d*sp;dz=tz/d*sp}}
  else if(p.ctrl){
    const can=M.state==='rally'||M.state==='over'||(M.state==='serve'&&!(servingMe&&M.toss))||(M.state==='feed');
    if(can){const a=moveIn(p.ctrl);dx=a.mx*mx;dz=a.mz*mx;if(servingMe)dz=0}
  }
  else if(p.useT&&M.state!=='walk'){const tx=p.tx-p.x,tz=p.tz-p.z,d=Math.hypot(tx,tz),sp=Math.min(mx,d*5);if(d>.02){dx=tx/d*sp;dz=tz/d*sp}}
  if(dz*fwd(p)<0&&M.state!=='walk')dz*=.72; // backpedalling is slower than running forward
  const sp0=Math.hypot(p.vx,p.vz),braking=sp0>2.4&&(dx*p.vx+dz*p.vz)<sp0*sp0*.35;
  // clay: players slide into the shot (less grip when braking) and kick up dust; hard court shoes squeak
  // you control your player directly: much more grip than the AI's eased motion (clay still lets you slide a little)
  const grip=p.ctrl?(CUR_SURF==='clay'?(braking?26:42):CUR_SURF==='grass'?(braking?44:46):(braking?52:48)):(CUR_SURF==='clay'?(braking?13:24):CUR_SURF==='grass'?(braking?20:25):30);
  p.slide=(p.slide||0)+((CUR_SURF==='clay'&&braking?1:0)-(p.slide||0))*Math.min(1,dt*8);
  if(braking&&dt>0){
    if(CUR_SURF==='clay'&&Math.random()<.55)dust(p.x,p.z,1,0xc98a62,.32);
    if(CUR_SURF==='hard'&&sp0>3.3&&now-(p.sq||0)>.7){p.sq=now;sfx.squeak(p===H?1:.55)}
  }
  if(p.ctrl&&dt>0){if(dx*p.vx<0)p.vx*=Math.max(0,1-dt*14);if(dz*p.vz<0)p.vz*=Math.max(0,1-dt*14)}
  if(p.stun>0){p.stun-=dt;dx=dz=0}
  const ddx=dx-p.vx,ddz=dz-p.vz,dl=Math.hypot(ddx,ddz),acc=grip*dt*(bo==='dash'?1.8:1)*(p.stun>0?.4:1);
  if(dl>acc&&dl>0){p.vx+=ddx/dl*acc;p.vz+=ddz/dl*acc}else{p.vx=dx;p.vz=dz}
  p.x+=p.vx*dt;p.z+=p.vz*dt;
  p.z=clamp(p.z*p.side,.6,HL+7)*p.side;p.x=clamp(p.x,-8.5,8.5);
  if(servingMe){const sg=Math.sign(M.serverX);p.x=sg*clamp(p.x*sg,.25,M.dbl?4.6:3.5)}
  // stamina: sprinting drains it, walking and the breaks between points refill it
  const sp=Math.hypot(p.vx,p.vz);
  if(M.state==='rally'){p.stam+=sp>3.2?-dt*(sp-3.2)/3.4*.085:dt*.035;p.fat=Math.min(1,(p.fat||0)+dt*Math.max(0,sp-2.5)*.0011)}else p.stam+=dt*.16;
  p.stam=clamp(p.stam,0,1-.38*(p.fat||0));p.max=mx;p.reach=p.baseReach*(.92+.08*p.stam);
}

// ================================================================ menu (step 1: how to play · step 2: settings)
const SEGS={mode:'mode',chal:'chal',dif:'dif',len:'len',sty:'style',surf:'surf',time:'time',land:'land',shirt:'shirt',rk:'rk',c1:'c1',c2:'c2',cc:'cc',q:'q',cam:'cam',spm:'spm'};
const NUMERIC={dif:1,len:1};const num=v=>/^\d+$/.test(v)?+v:v;
const MODEN={career:['ワールドツアー','ハード・クレー・芝・ナイターの4大会を転戦するシーズン。各大会は準々決勝から決勝まで3試合。勝ち進むほどランキングポイントが入ります。'],match:['試合','CPUと1対1の試合です。'],tour:['トーナメント','1回戦から決勝まで4試合。勝つたびに相手が強くなります。'],dbl:['ダブルス','あなたとCPUのパートナーで、CPUペアと戦います。\nコートは外側のダブルスラインまで有効です。'],
  online:['オンライン対戦','同じリンクを開いている人と対戦します。片方が「部屋を作る」を押し、もう片方は一覧か部屋番号から参加してください。試合の設定は部屋を作った人のものになります。'],
  '2p':['2人対戦','画面を半分ずつ使って、それぞれ自分の後ろからの視点で戦います。'],chal:['チャレンジ','短い練習メニューで腕試し。'],daily:['毎日チャレンジ','日付ごとにお題が変わります。同じ日なら、どの端末でも同じ条件です。']};
const NOTES={
  dif:['CPUの足が遅くミスも多め。あなたのラケットが届く範囲も少し広がります','ほどよく粘って、ほどよくミスする相手','CPUが速く、ライン際を正確に狙ってきます'],
  style:{auto:'タイプは試合ごとにランダムで決まります',base:'強打でコートの隅を狙うベースライナー',sv:'サーブのあとネットに詰めてボレーで決めにくる',def:'足が速くミスが少ない。ロブで粘ってきます'},
  len:{1:'1ゲーム先取。サクッと1試合',3:'3ゲーム先取。いちばんのおすすめ',6:'6ゲーム先取の1セットマッチ。6-6ならタイブレーク',b3:'2セット先取の3セットマッチ（1セット4ゲーム、4-4でタイブレーク）'},
  surf:{hard:'標準的な弾み。ボールが素直に跳ねます',clay:'高く弾んで球足が遅い赤土。足元が滑り、ラリーが長くなります',grass:'低く滑って速い芝。サーブとネットプレーが有利'},
  time:{day:'屋根を開けた昼の試合',eve:'西日が差しこむ夕方',night:'照明に照らされたナイター。夜空に星',rain:'雨のため開閉式の屋根を閉めて試合'}};
for(const id in SEGS)document.querySelectorAll('#'+id+' button').forEach(b=>b.addEventListener('click',()=>{
  const k=SEGS[id];OPT[k]=NUMERIC[id]?num(b.dataset.v):b.dataset.v;store.set('opt',OPT);
  if(id==='time')applyAmbience(OPT.time);if(id==='surf')applySurface(OPT.surf);if(id==='rk')applyLook();if(id==='q'){QL.cap=0;setLevel(OPT.q==='auto'?(COARSE?1:0):OPT.q==='max'?0:OPT.q==='mid'?2:3)}if(id==='cam')snapCam=true;if(id==='spm')spHud();if(id==='c1'||id==='c2'||id==='cc'){assignOppChars();previewChars();syncOpts()}
  if(id==='mode'){if(OPT.mode!=='daily')applySurface(OPT.surf);else applySurface('hard');showStep(2)}
  syncOpts()}));
$('back').addEventListener('click',()=>showStep(1));
$('carReset').addEventListener('click',()=>{const C=carGet();store.set('career',{season:C.season,ev:0,pts:0,titles:0,best:C.best});syncOpts()});
function showStep(n){$('ov').className='title m'+n;$('ov').scrollTop=0;if(n===2)setTimeout(()=>$('ovB').focus({preventScroll:true}),0)}
function dailyType(){return['target','rally','volley','ace'][today()%4]}
function syncOpts(){
  for(const id in SEGS){const v=OPT[SEGS[id]];document.querySelectorAll('#'+id+' button').forEach(b=>b.classList.toggle('on',(NUMERIC[id]?num(b.dataset.v):b.dataset.v)===v))}
  document.querySelectorAll('#m2 .grp').forEach(r=>{const m=r.dataset.m;r.style.display=m==='all'||m.split(' ').includes(OPT.mode)?'':'none'});
  const chInfo=(i)=>{const c=CHARS[clamp(+i||0,0,5)],bar=(l,v)=>'<span>'+l+'</span><span class="bar"><i style="width:'+Math.round(clamp(v,0,1)*100)+'%"></i></span>';
    return '<b style="color:'+c.col+'">'+c.n+'</b>　'+c.type+'<div class="bars">'+bar('スピード',(c.spd-.82)/.36)+bar('パワー',(c.pow-.82)/.36)+bar('スピン',(c.spin-.82)/.42)+bar('コントロール',(c.ctl-.8)/.55)+bar('守備範囲',.45+c.reach*1.6)+'</div>'
      +'<span class="sp">必殺：<b>'+c.sp.n+'</b>　'+c.sp.d+'</span>'};
  $('chI1').innerHTML=chInfo(OPT.c1);$('chI2').innerHTML=chInfo(OPT.c2);$('c1h').textContent=OPT.mode==='2p'?'1P のキャラクター':'あなたのキャラクター';
  
  const mn=MODEN[OPT.mode];let d=mn[1];
  if(OPT.mode==='tour')d+='\n1回戦の相手は '+TOUR[0].name+'（'+STYLES[TOUR[0].style].n+'）';
  if(OPT.mode==='career'){const C=carGet(),E=TOURS[C.ev];
    $('carList').innerHTML=TOURS.map((t,i)=>'<div class="'+(i<C.ev?'done':i===C.ev?'now':'')+'"><b>'+(i+1)+'. '+t.n+'</b><span>'+SURF[t.surf].n+'・'+TIMES[t.time]+'</span></div>').join('');
    d+='\nシーズン'+C.season+'　現在のランキング '+rankOf(C.pts)+'位（'+C.pts+'ポイント）\n次の大会：'+E.n+'　初戦の相手 '+E.opp[0][0]+'（'+STYLES[E.opp[0][1]].n+'）'}
  if(OPT.mode==='daily'){const t=dailyType(),dd=new Date();d=(dd.getMonth()+1)+'月'+dd.getDate()+'日のお題：「'+CHAL[t].n+'」\n'+CHAL[t].d+'\n'+d}
  if(OPT.mode==='2p')d+=touch?'\niPadなどを横向きにすると左がP1・右がP2。縦向きなら向かい合って、手前がP1・奥がP2です。':'\nP1 は WASD＋J/K/L、P2 は 矢印キー＋1/2/3（自分の画面の向きで操作）。';
  $('m2t').textContent=mn[0];$('m2d').textContent=d;
  $('chalNote').textContent=CHAL[OPT.chal].d;$('difNote').textContent=NOTES.dif[OPT.dif];$('styNote').textContent=NOTES.style[OPT.style];
  $('lenNote').textContent=NOTES.len[OPT.len];$('surfNote').textContent=NOTES.surf[OPT.surf];$('timeNote').textContent=NOTES.time[OPT.time];
  if(M.state==='title')$('ovB').textContent={online:(NET.wait?'待つのをやめる':'部屋を作る'),career:'大会に出場する',match:'試合開始',tour:'トーナメント開始',dbl:'ダブルス開始','2p':'2人対戦スタート',chal:'チャレンジ開始',daily:'今日のチャレンジに挑戦'}[OPT.mode];
  document.body.classList.toggle('spon',spOn());renderRec();renderAch();
}
function renderRec(){
  let s='';
  if(OPT.mode==='match'){const r=store.get('rec',{})[OPT.dif];if(r)s='これまでの戦績（'+DIFFS[OPT.dif].n+'）：'+r.w+'勝'+r.l+'敗 ・ 最長ラリー '+r.rally+'回 ・ 最速サーブ '+r.fs+'km/h'}
  else if(OPT.mode==='career'){const C=carGet();s='自己最高ランキング '+Math.min(C.best,rankOf(C.pts))+'位'}
  else if(OPT.mode==='tour'){const b=store.get('tour',-1);if(b>=0)s='最高成績：'+(b>=4?'優勝':TOUR[b].r+'敗退')}
  else if(OPT.mode==='chal'){const b=store.get('chal_'+OPT.chal,0);if(b)s='自己ベスト：'+b}
  else if(OPT.mode==='daily'){const b=store.get('daily_'+today(),0);s=b?'今日のベスト：'+b:'今日はまだ挑戦していません'}
  $('rec').textContent=s;$('rec').style.display=s?'':'none';
}
function showTitle(){
  const k=touch?'左のスティック：移動\n右の「打つ」：トップスピン　「スライス」　「ロブ」　「スマッシュ」：高いボールをジャンプして叩く\nSPゲージが満タンで「SP」：キャラクターの必殺技\nボールが来る少し前に押すのがコツ（早いと引っかけて左へ、遅いと振り遅れて右へ）\n打つ瞬間のスティック：左右でコース、上で深く速く、下で回転多め（スライス＋下＝ドロップ）\nボタン長押し：パワーショット（タイミングは難しくなる）\nサーブ：ボタンでトス → 頂点で　打つ＝フラット　スライス＝低く滑る　ロブ＝高く弾む\nきわどい判定には「チャレンジ」ボタンでホークアイ判定（1ゲーム2回まで。成功すると減りません）':
    'WASD／矢印：移動　J・Space：トップスピン　K：スライス　L：ロブ　I：スマッシュ　U：必殺技（SPゲージ満タン）\n2P：矢印で移動　1 打つ　2 スライス　3 ロブ　4 スマッシュ　5 必殺技　0 チャレンジ\nボールが来る少し前に押すのがコツ（早いと引っかけて左へ、遅いと振り遅れて右へ）\n打つ瞬間の方向キー：左右でコース、上で深く速く、下で回転多め（K＋下＝ドロップ）\nキー長押し：パワーショット（タイミングは難しくなる）\nサーブ：キーでトス → 頂点で　J＝フラット　K＝スライス（曲がる）　L＝スピン（高く弾む）\nきわどい判定には C キーでチャレンジ（1ゲーム2回まで。成功すると減りません）　Esc：ポーズ　R：リスタート';
  overlay('REAL TENNIS','','試合開始',k);M.next=null;
  $('board').classList.remove('off');$('chud').classList.remove('on');document.body.classList.remove('two');
  showStep(1);syncOpts();
}

