// Drachenwelt – Drachenmodell, Effekte, Klang
import * as THREE from 'three';
import {TAU,clamp,lerp,sstep,env,bump,mulberry} from './util.js';
import {EL,ELS,PAL,SPK_KEY,TIP_KEY,ITEMS} from './data.js';
export const V3=THREE.Vector3,V=(x,y,z)=>new V3(x,y,z),Y=V(0,1,0),Z=V(0,0,1),C=h=>new THREE.Color(h);
const _t=new V3();

/* ---------- Mesh-Baukasten ---------- */
export class MB{
 constructor(rng){this.p=[];this.c=[];this.m=null;this.rng=rng||(()=>.5)}
 tri(a,b,c,col){const m=this.m;for(const q of[a,b,c]){if(m){_t.copy(q).applyMatrix4(m);this.p.push(_t.x,_t.y,_t.z)}else this.p.push(q.x,q.y,q.z)}const j=.93+.14*this.rng();for(let k=0;k<3;k++)this.c.push(col.r*j,col.g*j,col.b*j)}
 loft(pts,rx,ry,col,o={}){const n=pts.length,rad=o.rad||8,up=o.up||Y,rings=[],R=(f,i,u)=>Array.isArray(f)?f[i]:typeof f=='function'?f(u):f,CF=(u,a)=>col.isColor?col:col(u,a),rot=o.rot||0;
  for(let i=0;i<n;i++){const u=n>1?i/(n-1):0,T=pts[Math.min(n-1,i+1)].clone().sub(pts[Math.max(0,i-1)]).normalize(),N=new V3().crossVectors(up,T);if(N.lengthSq()<1e-6)N.set(1,0,0);N.normalize();const Bn=new V3().crossVectors(T,N),a=R(rx,i,u),b=R(ry,i,u),ring=[];
   for(let k=0;k<rad;k++){const t=k/rad*TAU+rot;ring.push(pts[i].clone().addScaledVector(N,Math.cos(t)*a).addScaledVector(Bn,Math.sin(t)*b))}rings.push(ring)}
  for(let s=0;s<n-1;s++)for(let k=0;k<rad;k++){const k1=(k+1)%rad,cl=CF((s+.5)/(n-1),(k+.5)/rad*TAU+rot);this.tri(rings[s][k],rings[s][k1],rings[s+1][k],cl);this.tri(rings[s][k1],rings[s+1][k1],rings[s+1][k],cl)}
  if(!o.open)for(let k=0;k<rad;k++){const k1=(k+1)%rad,a=(k+.5)/rad*TAU+rot;this.tri(pts[0],rings[0][k1],rings[0][k],CF(0,a));this.tri(pts[n-1],rings[n-1][k],rings[n-1][k1],CF(1,a))}
  return this}
 cone(p,dir,len,r,col,sides=4){const d=dir.clone().normalize();return this.loft([p,p.clone().addScaledVector(d,len)],[r,r*.02],[r,r*.02],col,{rad:sides,up:Math.abs(d.y)>.9?Z:Y})}
 bipyr(c,dir,len,r,col,sides=4){const d=dir.clone().normalize();return this.loft([c.clone().addScaledVector(d,-len*.3),c.clone(),c.clone().addScaledVector(d,len*.7)],[.001,r,.001],[.001,r,.001],col,{rad:sides,up:Math.abs(d.y)>.9?Z:Y})}
 ell(c,rx,ry,rz,col,seg=6,rad=7){const pts=[],a=[],b=[];for(let i=0;i<=seg;i++){const t=Math.PI*i/seg;pts.push(V(c.x,c.y,c.z-rz*Math.cos(t)));a.push(rx*Math.sin(t)+.0005);b.push(ry*Math.sin(t)+.0005)}return this.loft(pts,a,b,col,{rad})}
 fin(p,up,back,h,w,col){const A=p.clone().addScaledVector(back,-w*.45),Bp=p.clone().addScaledVector(back,w*.55),T=p.clone().addScaledVector(up,h).addScaledVector(back,w*.75);this.tri(A,Bp,T,col);this.tri(Bp,A,T,col);return this}
 box(c,sx,sy,sz,col,rx=0,ry=0,rz=0){const m=new THREE.Matrix4().compose(c,new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),V(sx,sy,sz)),old=this.m;this.m=old?old.clone().multiply(m):m;
  const P=[[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]].map(a=>V(a[0]*.5,a[1]*.5,a[2]*.5));
  for(const f of[[0,3,2,1],[4,5,6,7],[0,1,5,4],[2,3,7,6],[1,2,6,5],[0,4,7,3]]){this.tri(P[f[0]],P[f[1]],P[f[2]],col);this.tri(P[f[0]],P[f[2]],P[f[3]],col)}this.m=old;return this}
 geo(){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(this.c,3));g.computeVertexNormals();return g}}
function texDot(){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.35,'rgba(255,255,255,.75)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t}
function texShadow(){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,2,32,32,32);g.addColorStop(0,'rgba(0,0,0,.6)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)}
export const DOT=texDot(),SHT=texShadow();

/* ---------- Der Drache (Paket 1, mit Editor-Aussehen) ---------- */
export const ST=[null,
 {sc:.62,hd:1.38,nk:.72,eye:1.55,leg:.82,wg:.62,horn:0,spk:.12,sn:.72,bk:1.18,cr:0,glow:0,aura:0,teeth:.4,scar:0,tat:0,str:0,brow:0},
 {sc:.8,hd:1.2,nk:.85,eye:1.25,leg:.9,wg:.8,horn:.45,spk:.4,sn:.85,bk:1.08,cr:.1,glow:0,aura:0,teeth:.65,scar:0,tat:0,str:0,brow:.4},
 {sc:1,hd:1.05,nk:1,eye:1,leg:1,wg:1,horn:.8,spk:.75,sn:1,bk:1,cr:.3,glow:.35,aura:0,teeth:.9,scar:1,tat:0,str:1,brow:1},
 {sc:1.22,hd:1,nk:1.1,eye:.85,leg:1.04,wg:1.22,horn:1.1,spk:1,sn:1.12,bk:.97,cr:.7,glow:1,aura:1,teeth:1.1,scar:1,tat:.45,str:1,brow:1.3},
 {sc:1.48,hd:.96,nk:1.18,eye:.72,leg:1.08,wg:1.48,horn:1.45,spk:1.3,sn:1.22,bk:.95,cr:1,glow:1.7,aura:2,teeth:1.3,scar:2,tat:1,str:1,brow:1.6}];
const LA=-.18,FOOT=.06,ICE=C('#e4f7ff');
// Körperbau je Element: Rumpflänge, Beinlängen, Vorderbeine (Bein, Ärmchen, keine), Körperneigung, Kopfform, Flügel
export const PLAN={
 feuer:{tz:1,lf:1,lb:1,fl:'leg',bp:0,hs:1,hw:1,rb:1,ws:1},
 wasser:{tz:1.45,lf:.6,lb:.6,fl:'leg',bp:0,hs:1.15,hw:.9,rb:.82,ws:.7},
 eis:{tz:.95,lf:1.35,lb:1.3,fl:'leg',bp:0,hs:1.12,hw:.9,rb:.85,ws:1},
 sturm:{tz:.9,lf:0,lb:1.15,fl:'none',bp:-.2,hs:1.05,hw:.85,rb:.85,ws:1.15},
 sand:{tz:.95,lf:.6,lb:.6,fl:'leg',bp:0,hs:.8,hw:1.25,rb:1.1,ws:1,frill:1},
 blitz:{tz:.85,lf:.55,lb:1.45,fl:'arm',bp:-.35,hs:1.15,hw:.9,rb:.9,ws:1},
 stein:{tz:1.05,lf:.78,lb:.78,fl:'leg',bp:0,hs:.85,hw:1.2,rb:1.1,ws:1,shell:1},
 schatten:{tz:1.1,lf:1.15,lb:1.15,fl:'leg',bp:0,hs:1.2,hw:.85,rb:.85,ws:1.1,hunch:1}};
export class Dragon{
 constructor(el,stage,seed=1,o={}){
  this.el=el;this.stage=stage;const E=this.E=EL[el],P=this.P=ST[stage],L=this.L=o.look||{};this.shiny=!!o.shiny;
  this.rng=mulberry(seed*977+stage*131+ELS.indexOf(el)*17);
  const pc=(i,d)=>C(i?PAL[i]:d);
  this.cB=pc(L.b,E.body).lerp(C(E.stripe),(stage-1)*.07);this.cU=pc(L.u,E.belly);this.cW=pc(L.w,E.wc);this.cS=L.b?this.cB.clone().multiplyScalar(.55):C(E.stripe);this.cH=C(E.horn);this.cG=C(E.glow);
  if(this.shiny){this.cB.lerp(C('#e8c15a'),.6);this.cW.lerp(C('#fff0b0'),.5);this.cU.lerp(C('#ffffff'),.4);this.cS=this.cB.clone().multiplyScalar(.6)}
  this.el2=o.el2||null;const E2=this.el2&&EL[this.el2];if(E2){if(!L.w)this.cW=C(E2.wc);if(!L.b){this.cB.lerp(C(E2.body),.3);this.cS=C(E2.stripe)}this.cH=C(E2.horn);this.cG.lerp(C(E2.glow),.5)}
  this.spT=L.sp?SPK_KEY[L.sp]:E.sp;this.tipT=L.tip?TIP_KEY[L.tip]:E2?E2.tip:E.tip;
  this.B=P.bk*E.bulk*(1+.1*(L.bulk||0));
  const pl=PLAN[el],vr=o.vary===false?()=>.5:mulberry(seed*31+7);this.PLN={...pl,tz:pl.tz*(.92+.16*vr()),lf:pl.lf*(.9+.2*vr()),lb:pl.lb*(.9+.2*vr()),nkv:.88+.24*vr(),tlv:.88+.24*vr(),wsv:.9+.2*vr()};this.B*=pl.rb;this.hornV=1+Math.floor(vr()*3);
  this.leg=!!o.leg;this.mat=new THREE.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:this.shiny?.35:this.leg?.45:.68,metalness:this.shiny?.35:this.leg?.25:.04});if(this.leg){this.mat.emissive=this.cG.clone();this.mat.emissiveIntensity=.16}
  this.eyeMat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.25,emissive:this.cG,emissiveIntensity:P.glow*.8});
  this.wingMat=new THREE.MeshStandardMaterial({vertexColors:true,flatShading:true,side:THREE.DoubleSide,roughness:.8});
  this.root=new THREE.Group();this.body=new THREE.Group();this.root.add(this.body);this.S=P.sc*(o.scale||1);this.root.scale.setScalar(this.S);
  this.torso();if(o.eq)this.gear(o.eq);this.neckHead();this.tail();this.legs();this.wingsInit();this.aura();
  const Q=this.PLN;this.len=(1.6*Q.tz+1.08*P.nk*E.nk*Q.nkv*(1+.12*(L.nk||0))+.5*P.hd+2.2*E.tl*Q.tlv)*this.S;this.h=1.8*this.S*(.55+.45*Math.max(Q.lf,Q.lb));
  this.t=this.rng()*9;this.mode='idle';this.fw=0;this.spd=0;this.ph=0;this.fph=0;this.pitch=0;this.bank=0;this.flapRate=0;this.acts=[];this.fainted=0;
  this.root.traverse(m=>{if(m.isMesh)m.castShadow=true});this.update(0)}
 skin(u,a){const s=Math.sin(a),pat=this.L.pat||0;if(s<-.42)return this.cU;
  if(pat===2){if(s>-.1&&Math.sin(u*41+a*3)*Math.sin(a*5+u*7)>.45)return this.cS;return this.cB}
  if(pat===3)return this.cB;
  if((this.P.str||pat===1)&&s>.3&&(u*9%1)<.33)return this.cS;return this.cB}
 spike(mb,p,up,s,back=V(0,0,-1)){if(s<.05)return;const t=this.spT,d=up.clone().addScaledVector(back,.5).normalize();
  if(t==='cone')mb.cone(p,d,s,s*.32,this.cH,4);else if(t==='fin')mb.fin(p,up,back,s*1.05,s*1.4,this.cW);else if(t==='crystal')mb.bipyr(p.clone().addScaledVector(up,s*.25),d,s*1.25,s*.2,ICE,4);
  else if(t==='feather')mb.fin(p,up,back,s*.7,s*1.9,this.cU);else if(t==='plate')mb.fin(p,up,back,s*.75,s*1.3,this.cH);else mb.bipyr(p,up,s*.85,s*.38,this.cH,5)}
 torso(){const P=this.P,B=this.B,mb=new MB(this.rng);
  const T=this.PLN.tz,zs=[-.82,-.6,-.35,-.1,.15,.4,.62,.8].map(z=>z*T),rx=[.24,.33,.4,.44,.45,.44,.38,.27].map(r=>r*B),ry=[.25,.32,.38,.42,.44,.43,.38,.3].map(r=>r*(.85+.15*B)),ys=[-.02,0,.01,.02,.03,.05,.08,.13];
  this.TP={zs,rx,ry,ys};mb.loft(zs.map((z,i)=>V(0,ys[i],z)),rx,ry,(u,a)=>this.skin(u,a),{rad:9});
  const sh=this.PLN.shell;for(let i=1;i<7;i++){this.spike(mb,V(0,ys[i]+ry[i]-.03,zs[i]),Y,(.2*P.spk+.03)*(sh?1.9:1));if(sh)for(const s of[1,-1])this.spike(mb,V(s*rx[i]*.72,ys[i]+ry[i]*.62,zs[i]),V(s*.7,.75,0).normalize(),(.2*P.spk+.06)*1.1)}
  if(P.scar){const sc=this.cU.clone().lerp(C('#efe2cf'),.55);mb.box(V(rx[4]*.97,.1,.12),.03,.035,.32,sc,.6,0,0);if(P.scar>1)mb.box(V(-rx[3]*.97,.05,-.14),.03,.03,.28,sc,-.7,0,0)}
  this.body.add(new THREE.Mesh(mb.geo(),this.mat))}
 neckHead(){const P=this.P,E=this.E,B=this.B,seg=.27*P.nk*E.nk*this.PLN.nkv*(1+.12*(this.L.nk||0)),r0=.26*Math.min(B,1.15),r1=.16;
  const base=new THREE.Group();base.position.set(0,.16,.74*this.PLN.tz);this.body.add(base);let par=base;this.neck=[];
  for(let i=0;i<4;i++){const g=new THREE.Group();if(i)g.position.z=seg;par.add(g);const ra=lerp(r0,r1,i/4),rb=lerp(r0,r1,(i+1)/4),rm=(ra+rb)/2,mb=new MB(this.rng);
   mb.loft([V(0,0,-.07),V(0,0,seg*.5),V(0,0,seg+.06)],[ra,rm,rb],[ra*1.06,rm*1.06,rb*1.06],(u,a)=>this.skin(.25*i+u*.25,a),{rad:8});
   this.spike(mb,V(0,rm-.02,seg*.5),Y,.13*P.spk+.02);g.add(new THREE.Mesh(mb.geo(),this.mat));this.neck.push(g);par=g}
  const h=new THREE.Group();h.position.z=seg;par.add(h);h.scale.setScalar(P.hd);this.head=h;this.buildHead(h)}
 buildHead(h){const P=this.P,E=this.E,sn=P.sn*this.PLN.hs,mb=new MB(this.rng),rd=1+(1-sn)*.35;
  const hz=[-.17,-.05,.09,.22,.22+.15*sn,.22+.29*sn],hrx=[.15*rd,.21*rd,.21,.16,.11,.075].map(r=>r*this.PLN.hw),hry=[.15*rd,.19*rd,.17,.12,.09,.065],hy=[.03,.05,.04,0,-.02,-.035];
  mb.loft(hz.map((z,i)=>V(0,hy[i],z)),hrx,hry,(u,a)=>Math.sin(a)<-.55?this.cU:this.cB,{rad:8});
  if(P.brow)for(const s of[1,-1])mb.box(V(s*.115,.165,.1),.13,.035,.11,this.cS,0,0,s*.32*P.brow);
  const tipC=this.cH.clone().lerp(C('#f4ead2'),.35),hornAt=(s,b,out,len,r,up=.6)=>{const pts=[],rr=[];for(let k=0;k<=5;k++){const t=k/5;pts.push(b.clone().add(V(s*out*t*len,len*(up*t-.25*t*t),-len*(.75*t+.25*t*t))));rr.push(r*(1-t*.95))}mb.loft(pts,rr,rr,u=>u>.65?tipC:this.cH,{rad:5})};
  let ht=this.L.horn||0;if(!ht)ht=this.el==='eis'?4:this.hornV;
  const hl=Math.max(P.horn,this.L.horn&&ht!==5?.45:0)*(this.el==='stein'?.7:this.el==='schatten'?1.2:1),hr=.045*(this.el==='stein'?1.5:1);
  if(hl&&ht!==5){for(const s of[1,-1]){
   if(ht===4){mb.bipyr(V(s*.09,.17,-.1),V(s*.3,.75,-.7),.5*hl,.05,ICE,4);if(hl>=.8)mb.bipyr(V(s*.16,.07,-.04),V(s*.9,.2,-.5),.22*hl,.035,ICE,4)}
   else if(ht===2){mb.cone(V(s*.08,.16,-.1),V(s*.25,.55,-1),.45*hl,hr,this.cH,5);if(hl>=.8)mb.cone(V(s*.15,.06,-.05),V(s*.6,.1,-1),.2*hl,hr*.6,this.cH,4)}
   else if(ht===3){for(let k=0;k<3;k++)mb.cone(V(s*(.04+k*.05),.17-k*.015,-.06-k*.04),V(s*k*.25,1,-.35),(.18-k*.03)*hl+.04,.03,tipC,4)}
   else{hornAt(s,V(s*.09,.15,-.1),.35,.38*hl,hr);if(hl>=.8)hornAt(s,V(s*.16,.06,-.04),.9,.16*hl,hr*.6,.2);if(hl>=1.4)hornAt(s,V(s*.05,.18,.02),.2,.22*hl,hr*.6,.9)}}
   if(ht===3)mb.cone(V(0,.18,-.04),V(0,1,-.2),.22*hl+.05,.035,tipC,4);
   if(P.horn>=1.1&&ht!==3)mb.cone(V(0,.09,.22+.1*sn),V(0,1,.45),.1*hl,.028,this.cH,4)}
  if(this.el==='wasser')for(const s of[1,-1])mb.fin(V(s*.17,.02,-.06),V(s,.35,0).normalize(),V(0,0,-1),.16+.08*P.horn,.24,this.cW);
  if(this.PLN.frill)for(let k=0;k<7;k++){const a=(k/6-.5)*2.4;mb.fin(V(Math.sin(a)*.12,.04+Math.cos(a)*.1,-.14),V(Math.sin(a),Math.cos(a),-.2).normalize(),V(0,0,-1),.22+.12*P.horn,.22,k%2?this.cW:this.cH)}
  if(this.el==='sturm')for(let k=0;k<3;k++)mb.fin(V(0,.17-.02*k,-.08-.05*k),Y,V(0,.25,-1).normalize(),.1+.08*P.horn,.35,this.cU);
  const tl=.05*P.teeth+.015,tc=C('#fbf5e6');for(let k=0;k<4;k++){const z=.12+k*.085*sn;for(const s of[1,-1])mb.cone(V(s*(.1-k*.017),-.045,z),V(0,-1,.15),tl*(k?1:1.4),.016,tc,3)}
  h.add(new THREE.Mesh(mb.geo(),this.mat));
  const jaw=new THREE.Group();jaw.position.set(0,-.06,-.08);h.add(jaw);this.jaw=jaw;const mj=new MB(this.rng),jz=[0,.13,.27,.3+.11*sn,.3+.24*sn],mouthC=C('#5a1f22');
  mj.loft(jz.map(z=>V(0,-.03,z)),[.14,.15,.12,.085,.055],[.045,.05,.045,.035,.028],(u,a)=>Math.sin(a)>.4?mouthC:this.cU,{rad:7});
  for(let k=0;k<3;k++)for(const s of[1,-1])mj.cone(V(s*(.09-k*.016),0,.16+k*.08*sn),V(0,1,.1),tl*.8,.014,tc,3);
  jaw.add(new THREE.Mesh(mj.geo(),this.mat));
  const me=new MB(),er=.052*P.eye,scl=C(this.stage<3?'#fff6d8':this.stage<4?'#ffe27a':E.glow);
  for(const s of[1,-1]){const c=V(s*(.155+er*.35),.085,.075);me.ell(c,er*.75,er,er,scl,5,7);me.ell(V(c.x+s*er*.62,c.y,c.z+er*.22),er*.2,er*(this.stage<3?.75:.8),er*(this.stage<3?.45:.18),C('#120c0a'),4,6)}
  h.add(new THREE.Mesh(me.geo(),this.eyeMat));
  this.mouth=new THREE.Object3D();this.mouth.position.set(0,-.06,.3+.3*sn);h.add(this.mouth)}
 tail(){const P=this.P,E=this.E,B=this.B,n=9,seg=.3*E.tl*this.PLN.tlv,r0=.27*Math.min(B,1.2),base=new THREE.Group();base.position.set(0,.03,-.8*this.PLN.tz);this.body.add(base);let par=base;this.tl=[];
  for(let i=0;i<n;i++){const g=new THREE.Group();if(i)g.position.z=-seg;par.add(g);const ra=r0*Math.pow(1-i/n,1.1)+.02,rb=r0*Math.pow(1-(i+1)/n,1.1)+.02,rm=(ra+rb)/2,mb=new MB(this.rng);
   mb.loft([V(0,0,.06),V(0,0,-seg*.5),V(0,0,-seg-.05)],[ra,rm,rb],[ra,rm,rb],(u,a)=>this.skin(.3+.08*i+u*.08,a),{rad:7});
   this.spike(mb,V(0,rm-.02,-seg*.5),Y,(.17*P.spk+.02)*(1-i/n*.55));g.add(new THREE.Mesh(mb.geo(),this.mat));this.tl.push(g);par=g;if(i===n-1)this.tip(g,seg)}}
 // Paket 18: Schwanzspitzen je Element – eigene Gruppe, wächst mit der Stufe, Leuchtteile animiert
 tip(par,seg){const k=this.stage,s=.75+.17*(k-1),t=this.tipT,r=mulberry(this.stage*97+ELS.indexOf(this.el)*13+7),b=V(0,0,-1),X=V(1,0,0),G=new THREE.Group();G.position.z=-seg;par.add(G);this.tipG=G;this.tipParts=[];
  const solid=new MB(this.rng),glow=new MB(),gC=h=>C(h),grad=(a,m,z)=>u=>u<.5?a.clone().lerp(m,u*2):m.clone().lerp(z,(u-.5)*2),O=V(0,0,0);
  const addPart=(mb,mat,kind,o={})=>{const g=new THREE.Group();if(o.rotY)g.rotation.y=o.rotY;G.add(g);g.add(new THREE.Mesh(mb.geo(),mat));this.tipParts.push({g,kind,ph:r()*9,a:o.rotY||0});return g};
  const gmat=()=>{if(!this.tipM)this.tipM=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide});return this.tipM};
  this.tipFx=t;
  if(t==='blade'){// Flammenklinge: dunkle Knochenklinge + lodernde Flammenzungen
   solid.fin(O,Y,b,.2*s,.36*s,this.cH);solid.fin(O,V(0,-1,0),b,.1*s,.26*s,this.cH);
   const n=2+k,cf=grad(gC('#8a1c0c'),gC('#ff5a14'),gC('#ffe27a'));
   for(let i=0;i<n;i++){const a=n>1?(i/(n-1)-.5)*1.7:0,L=(.42+.2*r())*s*(1-.35*Math.abs(a)/.85),mb=new MB(),pts=[],rx=[],ry=[];
    for(let j=0;j<=5;j++){const q=j/5;pts.push(V(.04*Math.sin(q*5+i)*q,L*q*Math.sin(a)+.07*s*Math.sin(q*4.5+i*1.7)*q,-L*q*Math.cos(a)));rx.push(.028*s*(1-q*.9)+.004);ry.push(.1*s*Math.sin(Math.PI*(.15+.85*q))*(1-q*.6)+.006)}
    mb.loft(pts,rx,ry,cf,{rad:4});addPart(mb,gmat(),'flame')}}
  else if(t==='fan'){// Flossenfächer: zweilappige Fischschwanzflosse, Strahlen hell/dunkel
   const lite=this.cW.clone().lerp(C('#e8fbff'),.45),R=(.3+.03*k)*s,m=6+k;
   for(const sg of[1,-1]){const a0=sg*.18,a1=sg*(.95+.06*k),mb=new MB();
    for(let j=0;j<m;j++){const q0=j/m,q1=(j+1)/m,A0=lerp(a0,a1,q0),A1=lerp(a0,a1,q1),R0=R*(.75+.25*Math.sin(Math.PI*q0*.9))*(k>=4&&j%2?1.12:1),R1=R*(.75+.25*Math.sin(Math.PI*q1*.9));
     const P0=V(0,Math.sin(A0)*R0,-Math.cos(A0)*R0),P1=V(0,Math.sin(A1)*R1,-Math.cos(A1)*R1);mb.tri(O,P0,P1,j%2?lite:this.cW)}
    addPart(mb,this.wingMat,'fin')}
   solid.cone(O,V(0,0,-1),.16*s,.05*s,this.cW,4)}
  else if(t==='crystal'){// Kristallbündel: durchscheinend, pulsierend
   const mb=new MB(this.rng),n=3+k,cA=ICE,cB2=C('#8fdcff');mb.bipyr(V(0,0,-.08*s),V(0,.15,-1),.6*s,.075*s,cA,5);
   for(let i=0;i<n;i++){const d=V((r()-.5)*1.4,(r()-.25)*1.3,-1).normalize(),l=(.22+.28*r())*s;mb.bipyr(d.clone().multiplyScalar(.04),d,l,(.04+.025*r())*s,cA.clone().lerp(cB2,r()*.6),4)}
   this.tipC=new THREE.MeshStandardMaterial({vertexColors:true,flatShading:true,transparent:true,opacity:.86,roughness:.12,metalness:.15,emissive:C('#8ef0ff'),emissiveIntensity:.3});addPart(mb,this.tipC,'ice')}
  else if(t==='tuft'){// Federfächer wie ein Vogelschwanz
   const n=Math.min(3+k,8),sp=.5+.12*k;
   for(let i=0;i<n;i++){const a=(i/(n-1)-.5)*2*sp,L=(.48+.14*(1-Math.abs(a)/sp)+.04*r())*s,mb=new MB(),pts=[0,.25,.6,.88,1].map(q=>V(0,.06*s*q*q,-L*q)),w=[.012,.075,.085,.06,.004].map(x=>x*s),th=w.map(()=>.012*s);
    mb.loft(pts,w,th,u=>u>.78?this.cS:(i%2?this.cU:this.cW),{rad:4});mb.loft([V(0,.01,0),V(0,.02,-L*.9)],[.008*s,.003],[.008*s,.003],this.cH,{rad:3});addPart(mb,this.mat,'feather',{rotY:a})}}
  else if(t==='spade'){// Skorpionstachel: Ringsegmente, Giftblase, Haken mit glühender Spitze
   const n=8+k,pts=[],rr=[],H=(.34+.03*k)*s,Lz=(.24+.02*k)*s;for(let i=0;i<=n;i++){const q=i/n,an=q*Math.PI*.9;pts.push(V(0,H*(1-Math.cos(an))*.55,-Lz*Math.sin(an)*1.1));rr.push((.045-.018*q)*s+.01)}
   const nb=3+Math.floor(k/2);solid.loft(pts,rr,rr,(u,a)=>(u*nb%1)>.8?this.cH:this.cB,{rad:6});
   const e=pts[n].clone().add(V(0,.02*s,.04*s)),bulb=this.cH.clone().lerp(C('#d9a441'),.35);solid.ell(e,.09*s,.085*s,.11*s,bulb,4,7);
   const hd=V(0,-.55,1).normalize();solid.cone(e.clone().addScaledVector(hd,.06*s),hd,.24*s,.035*s,C('#2a1a10'),4);
   glow.ell(e.clone().addScaledVector(hd,.24*s),.022*s,.022*s,.022*s,C('#ffb43a'),3,5);for(const sg of[1,-1])glow.ell(e.clone().add(V(sg*.07*s,.02*s,0)),.018*s,.03*s,.04*s,C('#ffcf5a'),3,5)}
  else if(t==='fork'){// Blitzgabel: gezackte, flackernde Zinken
   solid.bipyr(V(0,0,-.03),b,.18*s,.06*s,this.cH,4);
   const dirs=[V(0,.15,-1),V(.55,.1,-1),V(-.55,.1,-1)];if(k>=5){dirs.push(V(.25,.7,-1),V(-.25,.7,-1))}
   const cf=grad(gC('#f5c21a'),gC('#fff25e'),gC('#ffffff'));
   for(const d0 of dirs){const d=d0.clone().normalize(),pp=d.clone().cross(Y).normalize(),L=(d0===dirs[0]?.55:.42)*s*(k<3&&d0!==dirs[0]?.7:1),pts=[],rr=[];
    for(let j=0;j<=5;j++){const q=j/5;pts.push(d.clone().multiplyScalar(.1*s+L*q).addScaledVector(j%5?(j%2?pp:Y):pp,j%5?(j%2?.07:-.05)*s:0));rr.push(.034*s*(1-q*.85)+.003)}
    const mb=new MB();mb.loft(pts,rr,rr,cf,{rad:4});addPart(mb,gmat(),'bolt')}}
  else if(t==='club'){// Felskeule mit Steinzacken, ab Stufe 3 glühende Risse
   const rock=this.cH.clone().lerp(this.cB,.35),c=V(0,0,-.13*s);solid.ell(c,.17*s,.15*s,.2*s,rock,4,6);
   const n=3+Math.round(1.5*k);for(let i=0;i<n;i++){const d=V((r()-.5)*2,(r()-.35)*2,-r()*1.2-.15).normalize();solid.cone(c.clone().addScaledVector(d,.12*s),d,(.13+.1*r())*s,.05*s,i%2?this.cH:rock,4)}
   if(k>=3)for(let i=0;i<k;i++){const d=V((r()-.5)*2,(r()-.5)*2,-r()).normalize();glow.ell(c.clone().addScaledVector(d,.15*s),.03*s,.03*s,.05*s,C('#ff9a4a'),3,5)}}
  else if(t==='long'){// Schattensichel: geschwungene Klinge mit glimmender Schneide
   const blade=C('#1a1424').lerp(this.cW,.35),edge=C('#c07bff');
   const sick=(sg,sc)=>{const R=.36*s*sc,pts=[],w=[],e=[];
    for(let j=0;j<=6;j++){const q=j/6,th=q*2.1,P=V(sg*R*(1-Math.cos(th))*.9,.12*s*sc*q,-R*Math.sin(th)-.08*s*q);pts.push(P);w.push((.03+.1*Math.sin(Math.PI*Math.min(1,q*1.15)))*s*sc+.004)}
    solid.loft(pts,w,w.map(()=>.016*s),blade,{rad:4});
    const cen=V(sg*R*.9,0,0);for(let j=0;j<=6;j++){const T=pts[Math.min(6,j+1)].clone().sub(pts[Math.max(0,j-1)]).normalize(),N=Y.clone().cross(T).normalize();if(N.dot(pts[j].clone().sub(cen))<0)N.negate();e.push(pts[j].clone().addScaledVector(N,w[j]*.85))}
    glow.loft(e,e.map((_,j)=>.012*s*(1-j/7)+.003),e.map(()=>.02*s),edge,{rad:4})};
   sick(1,1);if(k>=4)sick(-1,.7)}
  else solid.cone(O,b,.5*s,.06,this.cH,4);
  if(solid.p.length)G.add(new THREE.Mesh(solid.geo(),this.mat));if(glow.p.length)addPart(glow,gmat(),'glow')}
 updTip(t,dt,fl,fw,walk,sleep){if(!this.tipG)return;const k=this.stage,awake=1-.7*sleep;
  for(const p of this.tipParts){const g=p.g;if(p.kind==='flame'){const f=.82+.18*Math.sin(t*9+p.ph)+.08*Math.sin(t*23+p.ph*2);g.scale.set(1,f,f*(1+.25*fl))}
   else if(p.kind==='feather')g.rotation.y=p.a*(1+.35*fw+.25*fl);
   else if(p.kind==='fin')g.rotation.x=.08*Math.sin(t*4+p.ph)*(.4+walk)}
  if(this.tipFx==='fan')this.tipG.rotation.y=.22*Math.sin(t*3.2)*(.35+walk)*awake;
  if(this.tipM){let f=1;if(this.tipFx==='blade')f=.85+.15*Math.sin(t*11)+.1*Math.random();else if(this.tipFx==='fork')f=Math.random()<.06?.35:.8+.5*Math.random();else if(this.tipFx==='long')f=.8+.2*Math.sin(t*1.6);else f=.9+.1*Math.sin(t*2.5);
   this.tipM.color.setScalar(((.55+.11*k)*f+1.1*fl)*awake)}
  if(this.tipC)this.tipC.emissiveIntensity=((.15+.08*k)*(.8+.2*Math.sin(t*2))+1.2*fl)*awake}
 legs(){const P=this.P,B=this.B;this.lg=[];
  const Q=this.PLN;for(const f of[1,0])for(const s of[1,-1]){if(f&&Q.fl==='none')continue;const arm=f&&Q.fl==='arm',L=.42*P.leg*(f?Q.lf:1.07*Q.lb),r=(f?.11:.14)*Math.min(B,1.2)*(P.sc<.7?1.15:1)*(arm?.7:1)*(f?1:Math.sqrt(Q.lb)),hip=new THREE.Group();hip.position.set(s*(f?.27:.3)*B*(arm?.8:1),LA+(arm?.1:0),(f?.5:-.5)*Q.tz);this.body.add(hip);
   let mb=new MB(this.rng);mb.loft([V(0,.1,0),V(0,-L*.5,0),V(0,-L,0)],[r*1.25,r,r*.72],[r*1.35,r*1.05,r*.72],this.cB,{rad:7,up:Z});hip.add(new THREE.Mesh(mb.geo(),this.mat));
   const knee=new THREE.Group();knee.position.y=-L;hip.add(knee);mb=new MB(this.rng);mb.loft([V(0,.03,0),V(0,-L,0)],[r*.72,r*.55],[r*.72,r*.55],this.cB,{rad:6,up:Z});knee.add(new THREE.Mesh(mb.geo(),this.mat));
   const foot=new THREE.Group();foot.position.y=-L;knee.add(foot);mb=new MB(this.rng);mb.box(V(0,-FOOT/2,.04),r*1.5,FOOT,r*2,this.cB);for(const k of[-1,0,1])mb.cone(V(k*r*.5,-FOOT*.6,.04+r),V(k*.2,-.3,1),.06+.03*P.teeth,.022,this.cH,3);foot.add(new THREE.Mesh(mb.geo(),this.mat));
   this.lg.push({hip,knee,foot,L,f,s,arm})}}
 wingsInit(){this.W=.95*this.P.wg*this.E.ws*this.PLN.ws*this.PLN.wsv*(1+.12*(this.L.ws||0));this.wg=[];for(const s of[1,-1]){const g=new THREE.Group();g.position.set(s*.2*this.B,.3*(.85+.15*this.B),.42*this.PLN.tz);g.scale.x=s;this.body.add(g);const m=new THREE.Mesh(new THREE.BufferGeometry(),this.wingMat);m.frustumCulled=false;g.add(m);this.wg.push({g,m,ok:0})}}
 wingPts(s,flap){const W=this.W,R=(p,o,a)=>{const x=p.x-o.x,y=p.y-o.y;p.x=o.x+x*Math.cos(a)-y*Math.sin(a);p.y=o.y+x*Math.sin(a)+y*Math.cos(a);return p};
  const S=V(0,0,0),E=V(lerp(.12,.45,s)*W,lerp(.32,.14,s)*W,lerp(-.12,.06,s)*W),Wr=V(lerp(.1,1.02,s)*W,lerp(.45,.2,s)*W,lerp(-.42,-.05,s)*W);
  const F=[[10,1.05],[38,1],[70,.86],[105,.68]].map(([deg,l],i)=>{const a=deg*Math.PI/180,o=V(Math.cos(a),-.04,-Math.sin(a)),d=V(.12-.03*i,-.05-.06*i,-1).normalize().lerp(o,s).normalize();return Wr.clone().addScaledVector(d,l*W*(.55+.45*s))});
  R(E,S,flap);R(Wr,S,flap);F.forEach(p=>R(p,S,flap));R(Wr,E,flap*.45);F.forEach(p=>R(p,E,flap*.45));F.forEach(p=>R(p,Wr,flap*.25));return{S,E,Wr,F}}
 wingBuild(w,spread,flap){const{S,E,Wr,F}=this.wingPts(spread,flap),mb=new MB(),Bk=V(.04,-.06,-.95*this.PLN.tz),tat=this.P.tat,cw=this.cW,ci=this.cW.clone().lerp(this.cS,.3),bone=this.cH.clone().lerp(this.cB,.5);
  mb.tri(S,E,Wr,ci);
  for(let i=0;i<F.length;i++){const a=F[i],b=i<F.length-1?F[i+1]:Bk,k=.17+tat*(i%2?.22:.06),Mm=a.clone().add(b).multiplyScalar(.5).lerp(Wr,k),cc=cw.clone().lerp(ci,i/4);mb.tri(Wr,a,Mm,cc);mb.tri(Wr,Mm,b,cc)}
  mb.tri(Wr,Bk,S,ci);
  const bn=(a,b,r)=>mb.loft([a,b],[r,r*.6],[r,r*.6],bone,{rad:3,open:1});bn(S,E,.05*this.W);bn(E,Wr,.04*this.W);F.forEach(f=>bn(Wr,f,.022*this.W));mb.cone(Wr,V(0,1,.3),.08*this.W,.02,this.cH,3);
  const g=w.m.geometry;if(!w.ok){g.setAttribute('position',new THREE.Float32BufferAttribute(mb.p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(mb.c,3));g.computeVertexNormals();w.ok=1}else{g.attributes.position.array.set(mb.p);g.attributes.position.needsUpdate=true}}
 aura(){const n=Math.round(18*Math.max(this.P.aura,this.shiny?1:0,this.leg?1.5:0));this.au=null;if(!n)return;const g=new THREE.BufferGeometry(),p=new Float32Array(n*3);g.setAttribute('position',new THREE.BufferAttribute(p,3));const add=this.shiny||!['schatten','sand','stein'].includes(this.el);
  const m=new THREE.PointsMaterial({size:.16*this.P.sc,map:DOT,color:this.shiny?C('#fff6c0'):this.cG,transparent:true,opacity:.85,depthWrite:false,blending:add?THREE.AdditiveBlending:THREE.NormalBlending});const pts=new THREE.Points(g,m);pts.frustumCulled=false;this.body.add(pts);this.au={pts,p,n,life:new Float32Array(n).map(()=>Math.random()*1.2)}}
 updAura(dt){const a=this.au;if(!a)return;const el=this.shiny&&!this.P.aura?'blitz':this.el,v=el==='feuer'?.9:el==='eis'?-.35:el==='wasser'?.35:el==='schatten'?.3:el==='stein'?.15:.05;
  for(let i=0;i<a.n;i++){const k=i*3;a.life[i]+=dt*(el==='blitz'?2.2:.55);if(a.life[i]>1){a.life[i]=0;const th=Math.random()*TAU;a.p[k]=Math.cos(th)*(.35+Math.random()*.35);a.p[k+1]=(el==='eis'?.9:-.1)+Math.random()*.5;a.p[k+2]=(Math.random()-.5)*1.8}
   a.p[k+1]+=v*dt;if(el==='sturm'||el==='sand'){const x=a.p[k],z=a.p[k+2],c=Math.cos(dt*2),s=Math.sin(dt*2);a.p[k]=x*c-z*s;a.p[k+2]=x*s+z*c}if(el==='blitz'){a.p[k]+=(Math.random()-.5)*.08;a.p[k+1]+=(Math.random()-.5)*.08}}
  a.pts.geometry.attributes.position.needsUpdate=true}
 play(n,d=1,o={}){this.acts.push({n,d,t0:this.t,...o})}
 setLeg(l,a1,a2,bp=0){l.hip.rotation.x=a1-bp;l.knee.rotation.x=a2;l.foot.rotation.x=-(a1+a2)}
 update(dt){this.t+=dt;const t=this.t,P=this.P,cr=P.cr;
  this.fw+=((this.mode==='fly'?1:0)-this.fw)*Math.min(1,dt*3);const fw=this.fw,walk=(1-fw)*this.spd;
  if(walk>.02)this.ph+=dt*(3.5+5*walk);if(fw>.02)this.fph+=dt*(5+3*this.flapRate);
  let roar=0,open=0,lunge=0,ldist=1,rear=0,hit=0,dodge=0,spread=0,claw=0,down=0,bright=0,faint=0,sleep=this.sleep?1:0;
  this.acts=this.acts.filter(a=>{const p=(t-a.t0)/a.d;if(p>=1){if(a.n==='faint')this.fainted=1;return false}
   if(a.n==='roar'){const r=env(p,0,.2,.72,1);roar=Math.max(roar,r);spread=Math.max(spread,r*.75)}
   else if(a.n==='claw'){lunge=p<.45?sstep(0,.45,p):1-sstep(.55,1,p);ldist=a.dist??1;open=Math.max(open,env(p,.15,.38,.5,.75));claw=env(p,.15,.4,.5,.8)}
   else if(a.n==='breath'){open=Math.max(open,env(p,.08,.22,.75,.92));down=env(p,0,.2,.8,1);spread=Math.max(spread,.3*down)}
   else if(a.n==='big'){rear=env(p,0,.35,.42,.6);lunge=env(p,.45,.6,.78,1)*.6;ldist=a.dist??1;spread=Math.max(spread,env(p,0,.3,.75,1));open=Math.max(open,env(p,.25,.45,.85,1));roar=Math.max(roar,.6*env(p,0,.3,.42,.5))}
   else if(a.n==='buff'){spread=Math.max(spread,env(p,0,.3,.7,1));roar=Math.max(roar,.5*env(p,0,.3,.7,1));bright=env(p,0,.3,.7,1)}
   else if(a.n==='eat'){down=Math.max(down,bump(p));open=Math.max(open,.4*bump(p*3%1))}
   else if(a.n==='hit')hit=Math.max(hit,bump(p));else if(a.n==='dodge')dodge=bump(p)*(a.side||1);else if(a.n==='faint')faint=sstep(0,1,p);
   return true});
  if(this.fainted)faint=1;if(roar)sleep=0;
  const Q=this.PLN,cr2=Math.max(cr,sleep*1.4),bp=Q.bp*(1-fw)*(1-faint),lgF=this.lg.find(l=>l.f&&!l.arm),LB=this.lg.find(l=>!l.f).L;let D,a1F,a2F,a1B=-.45-.25*cr2,a2B;
  if(lgF){a1F=-.18-.3*cr2;a2F=.36+.5*cr2;const LF=lgF.L;D=LF*Math.cos(a1F)+LF*Math.cos(a1F+a2F)+FOOT;a2B=Math.acos(clamp((D-FOOT-LB*Math.cos(a1B))/LB,-1,1))-a1B}
  else{a2B=.85+.3*cr2;D=LB*Math.cos(a1B)+LB*Math.cos(a1B+a2B)+FOOT;a1F=-1;a2F=1.6}
  for(const l of this.lg){const ph=this.ph+(((l.s>0)===!!l.f)?0:Math.PI),s=Math.sin(ph),c=Math.cos(ph);let a1=l.f?a1F:a1B,a2=l.f?a2F:a2B;
   a1+=.42*s*walk;a2+=.6*Math.max(0,-c)*walk;if(l.f&&claw){a1-=1.1*claw*(l.s>0?1:.4);a2-=.3*claw}if(l.f&&rear){a1-=.6*rear;a2+=.3*rear}if(faint)a1+=.5*faint*(l.f?1:-1);
   if(l.arm){a1=a1F+.12*Math.sin(t*1.4+l.s)+.2*s*walk-.8*claw;a2=a2F-.6*claw}
   this.setLeg(l,lerp(a1,l.f?-.7:1.25,fw),lerp(a2,l.f?1.9:.35,fw),bp)}
  const zB=-.5*Q.tz,by=D-(LA*Math.cos(bp)-zB*Math.sin(bp))+.016*Math.sin(t*(sleep?1:2.1))*(1-fw)-.07*Math.sin(this.fph)*fw+.04*Math.abs(Math.sin(this.ph))*walk+rear*.25-faint*.42;
  this.body.position.set(dodge*.6,by,lunge*ldist/this.S-hit*.22);this.body.rotation.set(bp-rear*.42+this.pitch*fw+hit*.1,0,this.bank*fw+faint*1.25);
  const nI=Q.hunch?[-.22+.2*cr,-.02,.12,.3]:[-.55+.3*cr-bp*.9,-.22+.1*cr,-.03+.05*cr,.3],nF=[-.14,-.04,0,.12],nR=[-.35,-.18,-.05,-.1],nS=[.35,.3,.25,.1];let hs=0;
  for(let i=0;i<4;i++){const a=lerp(nI[i],nF[i],fw)+nR[i]*roar+nS[i]*sleep+(i===0?.25*hit+.3*faint:0)+(i<2?.12*down:0);this.neck[i].rotation.x=a;this.neck[i].rotation.y=i<2?(.1*Math.sin(t*.45+i)*(1-fw)*(1-roar)+sleep*.35):0;hs+=a}
  this.head.rotation.x=-hs*.85-.35*roar+.1*down+.03*Math.sin(t*.8)+sleep*.3;
  this.jaw.rotation.x=.04+.85*Math.max(open,roar*.9)+.02*Math.sin(t*1.7)*(1-sleep);
  const tb=[-.28,0,.05,.06,.07,.07,.06,.05,.04];
  for(let i=0;i<this.tl.length;i++){const g=this.tl[i];g.rotation.x=lerp(tb[i],i?.02:.06,fw)+(i<3?-bp*.35:0)+.05*Math.sin(t*2-i*.5)*fw-sleep*(i?.0:.1);g.rotation.y=Math.sin(t*1.25-i*.55)*(.07+.06*walk+.12*roar)*(1-.6*fw)*(1-sleep*.8)-.08*dodge+sleep*.28}
  const sp=Math.max(fw,spread),fl=fw*(.72*Math.sin(this.fph)+.12)+(1-fw)*spread*.35;for(const w of this.wg)this.wingBuild(w,sp,fl);
  this.eyeMat.emissiveIntensity=(P.glow*(.75+.25*Math.sin(t*2.6))+bright*1.5)*(1-sleep);this.updTip(t,dt,Math.max(bright,claw,open*.6,roar*.5,rear),fw,walk,sleep);this.updAura(dt)}
 chest(){return this.body.localToWorld(V(0,.15,.35))}
 // Paket 26: sichtbare Ausrüstung auf dem Rumpf
 gear(eq){const{zs,rx,ry,ys}=this.TP,mb=new MB(this.rng),gm=new MB(this.rng),T=this.PLN.tz,s=ITEMS[eq.s],r=ITEMS[eq.r],a=ITEMS[eq.a];
  if(s){const lc=C(['','#7a4a26','#8a2a20','#2a2230'][s.t]),tr=C(['','#c9a86a','#e8c15a','#c07bff'][s.t]),i=3,y=ys[i]+ry[i];
   const cl=C(['','#3f6a8a','#b8321f','#4a2a6a'][s.t]);mb.ell(V(0,y+.03,zs[i]),rx[i]*.72,.08,.28*T,lc,3,8);mb.box(V(0,y+.13,zs[i]-.24*T),rx[i]*1,.2,.06,lc);mb.box(V(0,y+.1,zs[i]+.24*T),rx[i]*.6,.12,.06,tr);for(const sx of[1,-1])mb.box(V(sx*rx[i]*.93,y-.2,zs[i]),.03,.34,.42*T,cl,0,0,sx*.25);
   mb.ell(V(0,ys[i],zs[i]),rx[i]*1.05,ry[i]*1.05,.035,lc,3,10);for(const sx of[1,-1])mb.box(V(sx*rx[i]*.95,y-.12,zs[i]+.05),.04,.16,.1,tr);if(s.t===3)gm.ell(V(0,y+.1,zs[i]+.2*T+.03),.04,.04,.03,C('#c07bff'),3,5)}
  if(r){const mc=C(['','#7a8a6a','#a9b0b8','#3a3440'][r.t]),ed=C(['','#5a6a4a','#e0e4ea','#c07bff'][r.t]);
   for(const i of[5,6])for(const sx of[1,-1])mb.ell(V(sx*rx[i]*.9,ys[i]+ry[i]*.35,zs[i]),.07,ry[i]*.65,.2*T,i===5?mc:ed,3,6);
   mb.ell(V(0,ys[5]-ry[5]*.72,zs[5]),rx[5]*.6,.06,.2*T,mc,3,8);mb.ell(V(0,ys[4]-ry[4]*.75,zs[4]),rx[4]*.55,.05,.17*T,mc,3,8);if(r.t===3)for(const sx of[1,-1])gm.box(V(sx*rx[5]*.9,ys[5]+ry[5]*.35,zs[5]),.02,.02,.26*T,C('#c07bff'))}
  if(a){const z=zs[7]+.04,y=ys[7]-ry[7]*.55;mb.ell(V(0,ys[7]-.02,zs[7]),rx[7]*1.08,ry[7]*1.1,.025,C(a.t===3?'#2a2230':'#c9a24a'),3,10);gm.bipyr(V(0,y,z+.03),V(0,0,1),.24,.11,C(a.gem),5)}
  if(mb.p.length)this.body.add(new THREE.Mesh(mb.geo(),this.mat));if(gm.p.length){this.gearM=new THREE.MeshBasicMaterial({vertexColors:true});this.body.add(new THREE.Mesh(gm.geo(),this.gearM))}}
 mouthPos(){this.root.updateMatrixWorld(true);return this.mouth.getWorldPosition(new V3())}
 dispose(){this.root.traverse(o=>{if(o.geometry)o.geometry.dispose()});this.mat.dispose();this.eyeMat.dispose();this.wingMat.dispose();if(this.tipM)this.tipM.dispose();if(this.gearM)this.gearM.dispose();if(this.tipC)this.tipC.dispose();if(this.au)this.au.pts.material.dispose();this.root.removeFromParent()}}

/* ---------- Effekte ---------- */
const ELFX={feuer:{c:['#ff8a1c','#ffd24a','#ff3d0f'],add:1,g:1.5},wasser:{c:['#5fd3ff','#c9f5ff','#2a8fd6'],add:0,g:-6},eis:{c:['#dff8ff','#9fe6ff','#ffffff'],add:1,g:-2},sturm:{c:['#e6e9ff','#b8b2ff','#ffffff'],add:1,g:0},sand:{c:['#e2c27e','#c99a55','#f2dca8'],add:0,g:-3},blitz:{c:['#fff7a0','#9fe7ff','#ffffff'],add:1,g:0},stein:{c:['#8b8076','#a89a86','#5d544c'],add:0,g:-9},schatten:{c:['#8a4dff','#3a1d5c','#c79bff'],add:0,g:.6},neutral:{c:['#ffffff','#ffe9c7','#ffd0a0'],add:1,g:-2},heal:{c:['#8ff07a','#d6ffc9','#4fd36a'],add:1,g:1.5},gold:{c:['#ffd84a','#fff2a8','#e8a91c'],add:1,g:-3}};
for(const k in ELFX)ELFX[k].c=ELFX[k].c.map(C);
export class FX{
 constructor(scene){this.scene=scene;this.N=800;this.S=[];this.st=[];this.items=[];
  for(const add of[1,0]){const g=new THREE.BufferGeometry(),p=new Float32Array(this.N*3).fill(-9999),c=new Float32Array(this.N*3);g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('color',new THREE.BufferAttribute(c,3));
   const m=new THREE.PointsMaterial({size:.42,map:DOT,vertexColors:true,transparent:true,depthWrite:false,blending:add?THREE.AdditiveBlending:THREE.NormalBlending});const pts=new THREE.Points(g,m);pts.frustumCulled=false;pts.renderOrder=5;scene.add(pts);
   this.S.push({pts,p,c,cb:new Float32Array(this.N*3),v:new Float32Array(this.N*3),l:new Float32Array(this.N),ml:new Float32Array(this.N).fill(1),gr:new Float32Array(this.N),i:0,add})}}
 spawn(add,x,y,z,vx,vy,vz,col,life,gr){const S=this.S[add?0:1],i=S.i,k=i*3;S.i=(i+1)%this.N;S.p[k]=x;S.p[k+1]=y;S.p[k+2]=z;S.v[k]=vx;S.v[k+1]=vy;S.v[k+2]=vz;S.cb[k]=col.r;S.cb[k+1]=col.g;S.cb[k+2]=col.b;S.l[i]=life;S.ml[i]=life;S.gr[i]=gr}
 burst(el,at,n=20,pw=1){const s=ELFX[el]||ELFX.neutral;for(let k=0;k<n;k++){const d=V(Math.random()-.5,Math.random()-.3,Math.random()-.5).normalize().multiplyScalar((1.5+Math.random()*3)*pw);this.spawn(s.add,at.x,at.y,at.z,d.x,d.y,d.z,s.c[k%s.c.length],.5+Math.random()*.5,s.g)}}
 stream(el,a,o,dur){this.st.push({el,a,o,t:0,dur})}
 rain(el,at,n=40,h=6,r=2){const s=ELFX[el]||ELFX.neutral;for(let k=0;k<n;k++){const x=at.x+(Math.random()-.5)*r*2,z=at.z+(Math.random()-.5)*r*2;this.spawn(s.add,x,at.y+h*(.6+Math.random()*.6),z,0,-9-Math.random()*5,0,s.c[k%s.c.length],.8,0)}}
 swirl(el,at,n=50,r=2){const s=ELFX[el]||ELFX.neutral;for(let k=0;k<n;k++){const a=Math.random()*TAU,rr=r*(.5+Math.random()*.6);this.spawn(s.add,at.x+Math.cos(a)*rr,at.y-1+Math.random()*2.5,at.z+Math.sin(a)*rr,-Math.sin(a)*7,2+Math.random()*2,Math.cos(a)*7,s.c[k%s.c.length],.9,0)}}
 ring(at,col,r=1){const m=new THREE.Mesh(new THREE.TorusGeometry(1,.07,6,40),new THREE.MeshBasicMaterial({color:col,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));m.rotation.x=Math.PI/2;m.position.copy(at).add(V(0,.25,0));this.scene.add(m);this.items.push({m,t:0,dur:.9,k:'ring',r})}
 bolt(from,to,dur=.4){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(16*3),3));const l=new THREE.Line(g,new THREE.LineBasicMaterial({color:'#fffbd0',transparent:true,blending:THREE.AdditiveBlending}));l.frustumCulled=false;this.scene.add(l);this.items.push({m:l,t:0,dur,k:'bolt',a:from.clone(),b:to.clone(),j:0});this.burst('blitz',to,26,1.2)}
 boulder(from,to,dur=.45){const mb=new MB(Math.random);mb.bipyr(V(0,0,0),V(.3,1,.2),.7,.35,C('#7a6e63'),5);mb.bipyr(V(.1,0,.1),V(1,.2,.3),.6,.3,C('#8b8076'),5);const m=new THREE.Mesh(mb.geo(),new THREE.MeshStandardMaterial({vertexColors:true,flatShading:true}));m.position.copy(from);this.scene.add(m);this.items.push({m,t:0,dur,k:'boulder',a:from.clone(),b:to.clone()})}
 clear(){this.st=[];for(const it of this.items){it.m.removeFromParent();it.m.geometry.dispose()}this.items=[];for(const S of this.S){S.l.fill(0);S.p.fill(-9999)}}
 update(dt){
  for(const s of this.st){s.t+=dt;if(s.t>s.dur)continue;const f=s.a.mouthPos(),to=s.o.chest(),d=to.clone().sub(f),L=d.length(),dir=d.normalize(),E=ELFX[s.el]||ELFX.neutral,n=Math.ceil(dt*260);
   for(let k=0;k<n;k++){const sp=L/.42*(.85+Math.random()*.3),j=.18*L;this.spawn(E.add,f.x,f.y,f.z,dir.x*sp+(Math.random()-.5)*j,dir.y*sp+(Math.random()-.5)*j,dir.z*sp+(Math.random()-.5)*j,E.c[k%E.c.length],.42+Math.random()*.1,0)}}
  this.st=this.st.filter(s=>s.t<=s.dur);
  for(const S of this.S){let any=0;for(let i=0;i<this.N;i++){if(S.l[i]<=0)continue;any=1;const k=i*3;S.l[i]-=dt;if(S.l[i]<=0){S.p[k+1]=-9999;continue}S.v[k+1]+=S.gr[i]*dt;S.p[k]+=S.v[k]*dt;S.p[k+1]+=S.v[k+1]*dt;S.p[k+2]+=S.v[k+2]*dt;const f=S.add?Math.min(1,S.l[i]/S.ml[i]*1.6):1;S.c[k]=S.cb[k]*f;S.c[k+1]=S.cb[k+1]*f;S.c[k+2]=S.cb[k+2]*f}
   if(any||S.dirty){S.pts.geometry.attributes.position.needsUpdate=true;S.pts.geometry.attributes.color.needsUpdate=true}S.dirty=any}
  this.items=this.items.filter(it=>{it.t+=dt;const p=it.t/it.dur;
   if(p>=1){it.m.removeFromParent();it.m.geometry.dispose();it.m.material.dispose();if(it.k==='boulder')this.burst('stein',it.b,30,1.3);return false}
   if(it.k==='ring'){it.m.scale.setScalar(it.r*(.3+1.7*sstep(0,1,p)));it.m.material.opacity=1-p}
   else if(it.k==='boulder'){it.m.position.lerpVectors(it.a,it.b,p);it.m.position.y+=Math.sin(Math.PI*p)*1.5;it.m.rotation.x+=dt*9;it.m.rotation.z+=dt*6}
   else if(it.k==='bolt'){it.j-=dt;if(it.j<=0){it.j=.05;const a=it.m.geometry.attributes.position,L=it.a.distanceTo(it.b);for(let i=0;i<16;i++){const u=i/15,q=it.a.clone().lerp(it.b,u),o=(i&&i<15)?L*.09:0;a.setXYZ(i,q.x+(Math.random()-.5)*o,q.y+(Math.random()-.5)*o,q.z+(Math.random()-.5)*o)}a.needsUpdate=true}it.m.material.opacity=p<.7?1:1-(p-.7)/.3}
   return true})}}

/* ---------- Klang (komplett im Browser erzeugt) ---------- */
export const AU={c:null,on:true,
 init(){if(this.c){if(this.c.state==='suspended')this.c.resume().catch(()=>{});return}try{this.c=new(window.AudioContext||window.webkitAudioContext)();this.m=this.c.createGain();this.m.gain.value=.45;this.m.connect(this.c.destination)}catch(e){this.c=null}},
 nb(){if(!this._nb){const c=this.c,b=c.createBuffer(1,c.sampleRate*2,c.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;this._nb=b}return this._nb},
 ok(){return this.c&&this.on&&this.c.state==='running'},
 noise(t,dur,type,f0,f1,q,gain){const c=this.c,n=c.createBufferSource();n.buffer=this.nb();const f=c.createBiquadFilter();f.type=type;f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+dur);f.Q.value=q;const g=c.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(gain,t+.03);g.gain.exponentialRampToValueAtTime(.001,t+dur);n.connect(f).connect(g).connect(this.m);n.start(t,Math.random());n.stop(t+dur+.05)},
 tone(t,dur,type,f0,f1,gain){const c=this.c,o=c.createOscillator();o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+dur);const g=c.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(gain,t+.02);g.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(g).connect(this.m);o.start(t);o.stop(t+dur+.05)},
 roar(d){if(!this.ok())return;const c=this.c,t=c.currentTime,st=d.stage+(d.S>d.P.sc*1.1?1:0),base=300/(.5+st*.5),dur=.55+st*.17;
  const o=c.createOscillator();o.type='sawtooth';o.frequency.setValueAtTime(base*1.3,t);o.frequency.exponentialRampToValueAtTime(base,t+.15);o.frequency.exponentialRampToValueAtTime(base*.68,t+dur);
  const am=c.createGain();am.gain.value=.65;const lfo=c.createOscillator(),lg=c.createGain();lfo.frequency.value=16+st*7;lg.gain.value=.2+st*.08;lfo.connect(lg).connect(am.gain);
  const f1=c.createBiquadFilter();f1.type='bandpass';f1.frequency.value=base*3.2;f1.Q.value=2.5;const f2=c.createBiquadFilter();f2.type='lowpass';f2.frequency.value=Math.max(500,2000-st*220);
  const g=c.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.5,t+.06);g.gain.setValueAtTime(.45,t+dur*.6);g.gain.exponentialRampToValueAtTime(.001,t+dur);
  o.connect(am);am.connect(f2).connect(g);am.connect(f1).connect(g);g.connect(this.m);o.start(t);lfo.start(t);o.stop(t+dur+.1);lfo.stop(t+dur+.1);this.noise(t,dur,'bandpass',Math.max(300,1000-st*120),500,.9,.18)},
 hit(){if(!this.ok())return;const t=this.c.currentTime;this.tone(t,.22,'sine',110,40,.6);this.noise(t,.15,'lowpass',2500,300,.5,.35)},
 whoosh(){if(!this.ok())return;this.noise(this.c.currentTime,.32,'bandpass',400,1600,1.2,.3)},
 thunder(){if(!this.ok())return;const t=this.c.currentTime;this.noise(t,2.2,'lowpass',300,60,.7,.5);this.noise(t,.2,'highpass',2500,1500,.5,.15)},
 coin(){if(!this.ok())return;const t=this.c.currentTime;this.tone(t,.12,'square',990,990,.07);this.tone(t+.09,.22,'square',1320,1320,.07)},
 fanfare(){if(!this.ok())return;const t=this.c.currentTime;[523,659,784,1047].forEach((f,i)=>this.tone(t+i*.12,.35,'triangle',f,f,.18))},
 el(el,big){if(!this.ok())return;const t=this.c.currentTime,k=big?1.6:1;
  if(el==='feuer')this.noise(t,.8*k,'lowpass',900,250,.7,.45);else if(el==='wasser')this.noise(t,.75*k,'bandpass',1300,600,1.5,.35);
  else if(el==='eis'){for(let i=0;i<5;i++)this.tone(t+i*.07,.35,'sine',2000+Math.random()*1800,1800,.12);this.noise(t,.4,'highpass',4000,6000,.5,.15)}
  else if(el==='sturm')this.noise(t,.9*k,'bandpass',300,1800,2,.4);else if(el==='sand')this.noise(t,.7*k,'highpass',2500,1500,.5,.25);
  else if(el==='blitz'){this.noise(t,.18,'highpass',3000,2000,.5,.55);this.tone(t+.05,.9*k,'sine',70,35,.5)}
  else if(el==='stein'){this.tone(t,.4*k,'sine',80,35,.65);this.noise(t,.5*k,'lowpass',500,120,.5,.45)}
  else if(el==='schatten'){this.tone(t,.8*k,'triangle',120,60,.35);this.noise(t,.7*k,'bandpass',600,300,3,.25)}else this.whoosh()},
 click(){if(!this.ok())return;this.tone(this.c.currentTime,.06,'sine',700,500,.12)}};
