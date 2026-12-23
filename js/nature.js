// Drachenwelt – Pakete 19 und 20: Bäume, Pflanzen und Bodendetails
// Jede Art hat mehrere Varianten. Eine Variante besteht aus Teilen [Geometrie, Material-Schlüssel].
// Material-Schlüssel: 'tree' (wiegt im Wind), 'cover' (Gras, wiegt stärker), 'solid' (Felsen), 'glow' (leuchtet), 'shroom'.
import * as THREE from 'three';
import {TAU,mulberry} from './util.js';
import {MB,V,Y,C} from './dragon.js';
const Z=V(0,0,1),up=(a,b)=>Math.abs(b.y-a.y)>Math.hypot(b.x-a.x,b.z-a.z)*.5?Z:Y;

/* ---------- kleine Bausteine ---------- */
// Stamm oder Ast entlang einer Punktliste
function limb(m,pts,r0,r1,col){const n=pts.length,rr=pts.map((_,i)=>r0+(r1-r0)*i/(n-1));m.loft(pts,rr,rr,col,{rad:5,up:up(pts[0],pts[n-1])});return m}
// Wurzelansatz: kleine Keile am Stammfuß
function roots(m,r,col,n=5,rng){for(let k=0;k<n;k++){const a=k/n*TAU+rng()*.6;m.cone(V(Math.cos(a)*r*.5,.25,Math.sin(a)*r*.5),V(Math.cos(a),-.45,Math.sin(a)),r*1.6,r*.45,col,4)}}
// Blätterwolke: unregelmäßige Kugel
function blob(m,c,r,col,sy=.85){m.ell(c,r,r*sy,r,col,3,6);return m}
// beidseitiger Streifen (Palmwedel, Farn, Grashalm)
function strip(m,pts,w,colA,colB,side){const n=pts.length;for(let i=0;i<n-1;i++){const a=pts[i],b=pts[i+1],wa=w(i/(n-1)),wb=w((i+1)/(n-1)),a1=a.clone().addScaledVector(side,wa),a2=a.clone().addScaledVector(side,-wa),b1=b.clone().addScaledVector(side,wb),b2=b.clone().addScaledVector(side,-wb),col=i%2?colA:colB;
  for(const[p,q,r]of[[a1,a2,b1],[a2,b2,b1]]){m.tri(p,q,r,col);m.tri(q,p,r,col)}}}
const curve=(p0,p1,p2,n)=>{const out=[];for(let i=0;i<=n;i++){const t=i/n,u=1-t;out.push(V(u*u*p0.x+2*u*t*p1.x+t*t*p2.x,u*u*p0.y+2*u*t*p1.y+t*t*p2.y,u*u*p0.z+2*u*t*p1.z+t*t*p2.z))}return out};

/* ---------- Bäume ---------- */
const BARK=C('#5a3d26'),BARK2=C('#6b4a2e'),DARKB=C('#2b2230');
function oak(rng,autumn){const m=new MB(rng),lean=V((rng()-.5)*.5,0,(rng()-.5)*.5),top=V(lean.x,2.3,lean.z);
 limb(m,[V(0,-.3,0),V(lean.x*.4,1.2,lean.z*.4),top],.42,.26,BARK);roots(m,.42,BARK,4,rng);
 const G=autumn?['#d9822b','#c9562a','#e8b43a','#b8452a']:['#4f8f36','#5f9c3f','#6fae4a','#457f30'],ends=[];
 const nb=3+Math.floor(rng()*2);for(let k=0;k<nb;k++){const a=k/nb*TAU+rng(),L=1.2+rng()*.6,e=top.clone().add(V(Math.cos(a)*L,.7+rng()*.8,Math.sin(a)*L));limb(m,[top.clone().add(V(0,-.3,0)),e],.18,.08,BARK);ends.push(e)}
 for(const e of ends)blob(m,e.clone().add(V(0,.35,0)),1.15+rng()*.35,C(G[Math.floor(rng()*G.length)]));
 blob(m,top.clone().add(V(0,1.9,0)),1.5+rng()*.3,C(G[Math.floor(rng()*G.length)]));blob(m,top.clone().add(V((rng()-.5),1.2,(rng()-.5))),1.3,C(G[Math.floor(rng()*G.length)]));
 return m}
function birch(rng){const m=new MB(rng),h=4+rng()*1.2,bend=(rng()-.5)*.6,pts=[V(0,-.3,0),V(bend*.3,h*.5,0),V(bend,h,bend*.4)];
 const rr=[.2,.15,.08];m.loft(pts,rr,rr,(u,a)=>(Math.sin(u*37+a*2)>.75?C('#2a2420'):C('#ece8de')),{rad:6,up:Z});
 const G=['#8cc04f','#a2cc5a','#7bb046','#c9c94a'];for(let k=0;k<5;k++){const y=h*(.55+k*.12),c=V(bend*(y/h)+(rng()-.5)*.9,y,(rng()-.5)*.9);blob(m,c,.65+rng()*.35,C(G[Math.floor(rng()*G.length)]),1.15)}
 for(let k=0;k<3;k++){const y=h*(.45+k*.15),a=rng()*TAU;limb(m,[V(bend*y/h,y,0),V(bend*y/h+Math.cos(a)*.8,y+.5,Math.sin(a)*.8)],.05,.02,C('#3a3430'))}
 return m}
function pine(rng,o={}){const m=new MB(rng),h=o.h||(4.6+rng()*1.4),n=o.n||(4+Math.floor(rng()*2)),slim=o.slim||1,lean=o.lean||0,G=o.cols||['#2f6b35','#3b7a3e','#2a5f33'],snow=o.snow;
 limb(m,[V(0,-.3,0),V(lean*.5,h*.6,0),V(lean,h,0)],.3,.08,BARK);roots(m,.3,BARK,4,rng);
 for(let k=0;k<n;k++){const t=k/n,y=.9+t*(h-1.2),r=(1.75-t*1.25)*slim*(.9+rng()*.2),len=1.5-t*.45,c=V(lean*(y/h)+(o.side?o.side*(1-t)*.6:0),y,0),rot=rng()*TAU;
  m.loft([c,c.clone().add(V(0,len,0))],[r,r*.02],[r*(o.side?.75:1),r*.02],C(G[k%G.length]),{rad:7,up:Z,rot});
  if(snow)m.loft([c.clone().add(V(0,len*.28,0)),c.clone().add(V(0,len*1.02,0))],[r*.72,.02],[r*.72,.02],C(k%2?'#f4f8fb':'#e6eff4'),{rad:7,up:Z,rot})}
 return m}
function palm(rng){const m=new MB(rng),dir=rng()*TAU,b=1+rng()*.9,top=V(Math.cos(dir)*b,4+rng()*.8,Math.sin(dir)*b),mid=V(Math.cos(dir)*b*.15,2,Math.sin(dir)*b*.15),pts=curve(V(0,-.3,0),mid,top,6);
 m.loft(pts,pts.map((_,i)=>.26-.012*i),pts.map((_,i)=>.26-.012*i),(u)=>Math.floor(u*14)%2?C('#8a6a45'):C('#a07d52'),{rad:6,up:Z});
 const nf=8+Math.floor(rng()*2);for(let k=0;k<nf;k++){const a=k/nf*TAU+rng()*.3,L=2.6+rng()*.6,d=V(Math.cos(a),0,Math.sin(a)),side=V(-d.z,0,d.x),f=curve(top,top.clone().addScaledVector(d,L*.5).add(V(0,.7,0)),top.clone().addScaledVector(d,L).add(V(0,-.6-rng()*.5,0)),6);
  strip(m,f,t=>.08+.42*Math.sin(Math.PI*Math.min(1,t*1.05)),C('#3f8a3a'),C('#57a347'),side.clone().multiplyScalar(1).add(V(0,.35,0)).normalize())}
 for(let k=0;k<3;k++){const a=k/3*TAU;m.ell(top.clone().add(V(Math.cos(a)*.22,-.25,Math.sin(a)*.22)),.17,.17,.17,C('#5a3d1e'),3,6)}
 return m}
function darktree(rng){const m=new MB(rng),tw=rng()*TAU,pts=[];for(let i=0;i<=5;i++){const t=i/5;pts.push(V(Math.cos(tw+t*3)*.5*t,-.3+t*3.6,Math.sin(tw+t*3)*.5*t))}
 m.loft(pts,pts.map((_,i)=>.42-.06*i),pts.map((_,i)=>.42-.06*i),DARKB,{rad:6,up:Z});roots(m,.45,DARKB,4,rng);const top=pts[5],ends=[];
 for(let k=0;k<4;k++){const a=k/4*TAU+rng(),y=2.2+rng()*1.2,s=V(pts[3].x,y,pts[3].z),e=s.clone().add(V(Math.cos(a)*1.6,.4+rng()*.6,Math.sin(a)*1.6)),k2=s.clone().lerp(e,.5).add(V(0,-.4,0));limb(m,[s,k2,e],.14,.05,DARKB);ends.push(e)}
 const G=['#3e2a55','#4a3366','#352448','#55306a'];for(const e of[...ends,top])blob(m,e.clone().add(V(0,.3,0)),.95+rng()*.4,C(G[Math.floor(rng()*G.length)]),.7);
 for(const e of ends)for(let k=0;k<1;k++){const s=e.clone().add(V((rng()-.5)*.8,-.1,(rng()-.5)*.8)),L=1.2+rng()*1.3;m.loft([s,s.clone().add(V(.05,-L*.5,0)),s.clone().add(V(-.05,-L,.05))],[.035,.03,.015],[.035,.03,.015],C(k?'#2f4a35':'#4b2f5e'),{rad:3,up:Z})}
 return m}
function dead(rng,col='#3a2b22'){const m=new MB(rng),c=C(col),h=2.6+rng()*1.2,lean=(rng()-.5)*.5;limb(m,[V(0,-.3,0),V(lean*.4,h*.5,0),V(lean,h,.1)],.22,.06,c);roots(m,.22,c,4,rng);
 for(let k=0;k<4;k++){const y=h*(.4+k*.15),a=rng()*TAU,s=V(lean*y/h,y,0),e=s.clone().add(V(Math.cos(a)*(1-k*.15),.5+rng()*.4,Math.sin(a)*(1-k*.15)));limb(m,[s,e],.09,.025,c);
  if(rng()<.6){const e2=e.clone().add(V(Math.cos(a+1)*.4,.35,Math.sin(a+1)*.4));limb(m,[e,e2],.03,.01,c)}}
 return m}
function charred(rng){const m=dead(rng,'#231b17'),g=new MB(rng);for(let k=0;k<7;k++){const y=.2+rng()*2,a=rng()*TAU;g.ell(V(Math.cos(a)*.19,y,Math.sin(a)*.19),.06,.18+rng()*.15,.06,C(rng()<.5?'#ff7a1c':'#ffb238'),3,4)}return [m,g]}
function acacia(rng){const m=new MB(rng),h=2.6+rng()*.6;limb(m,[V(0,-.3,0),V(.15,h,0)],.24,.16,BARK2);
 const n=3;for(let k=0;k<n;k++){const a=k/n*TAU+rng(),e=V(Math.cos(a)*1.4,h+1.1+rng()*.3,Math.sin(a)*1.4);limb(m,[V(.15,h-.1,0),e],.12,.07,BARK2)}
 m.ell(V(.1,h+1.55,0),2.5+rng()*.4,.42,2.2,C('#6f8f3a'),3,9);m.ell(V(.5,h+1.85,.3),1.5,.32,1.4,C('#7fa046'),3,8);return m}
function saguaro(rng){const m=new MB(rng),h=3+rng()*.8,col=(u,a)=>Math.sin(a*8)>0?C('#4f8a4a'):C('#43783f');
 m.loft([V(0,-.3,0),V(0,h,0),V(0,h+.25,0)],[.3,.3,.05],[.3,.3,.05],col,{rad:8,up:Z});
 for(const s of[1,-1]){if(s<0&&rng()<.3)continue;const y=1+rng()*1,L=.55+rng()*.2,top=y+.8+rng()*.6;m.loft([V(0,y,0),V(s*L,y,0),V(s*L,y+.2,0),V(s*L,top,0),V(s*L,top+.18,0)],[.17,.17,.17,.17,.03],[.17,.17,.17,.17,.03],col,{rad:7,up:Z})}
 if(rng()<.6)m.ell(V(0,h+.2,0),.14,.08,.14,C('#ff7ab0'),3,6);return m}
function prickly(rng){const m=new MB(rng),G=['#5c9a4a','#6aa955','#4f8a40'];const pads=[[0,.45,0,0],[.35,1,0,.5],[-.3,1.05,.1,-.4],[.1,1.5,.05,.1],[.6,1.5,0,.8]];
 for(const[x,y,z,r]of pads){const c=V(x,y,z);m.loft([c.clone().add(V(0,-.42,0)),c,c.clone().add(V(0,.42,0))],[.01,.36,.01],[.01,.09,.01],C(G[Math.floor(rng()*3)]),{rad:7,up:Z,rot:r})}
 for(let k=0;k<3;k++)m.ell(V((rng()-.5)*.8,1.5+rng()*.4,0),.08,.1,.08,C('#e0405a'),3,5);return m}
function barrel(rng){const m=new MB(rng);m.loft([V(0,-.2,0),V(0,.3,0),V(0,.8,0),V(0,1.05,0)],[.45,.55,.45,.12],[.45,.55,.45,.12],(u,a)=>Math.sin(a*10)>0?C('#5f9a4c'):C('#4b8240'),{rad:10,up:Z});
 for(let k=0;k<5;k++){const a=k/5*TAU;m.ell(V(Math.cos(a)*.1,1.08,Math.sin(a)*.1),.08,.05,.08,C('#ffd23a'),3,5)}return m}
function bush(rng,berries){const m=new MB(rng),G=['#4f8a37','#5d9a40','#3f7a2f'];for(let k=0;k<4;k++){const a=k/4*TAU+rng();blob(m,V(Math.cos(a)*.45,.45+rng()*.25,Math.sin(a)*.45),.55+rng()*.25,C(G[k%3]))}
 if(berries)for(let k=0;k<9;k++){const a=rng()*TAU,y=.4+rng()*.6;m.bipyr(V(Math.cos(a)*.85,y,Math.sin(a)*.85),Y,.13,.07,C(berries),3)}return m}
function rock(rng,moss){const m=new MB(rng),G=['#857c70','#6f675d','#7d756a','#958b7e'],n=2+Math.floor(rng()*3);let d0,w0,sd;
 for(let k=0;k<n;k++){const a=rng()*TAU,d=k?.6+rng()*.5:0,s=k?.5+rng()*.4:1,dir=V((rng()-.5)*.6,1,(rng()-.5)*.6),w=(.8+rng()*.3)*s,sides=5+Math.floor(rng()*2);m.bipyr(V(Math.cos(a)*d,.1*s,Math.sin(a)*d),dir,1.6*s,w,C(G[Math.floor(rng()*4)]),sides);if(!k){d0=dir.normalize();w0=w;sd=sides}}
 if(moss)m.bipyr(V(0,.1,0).addScaledVector(d0,.72),d0,.85,w0*.5,C('#5f8f3a'),sd);return m}

/* ---------- Boden ---------- */
function grass(rng,cols,n=7,h=.55){const m=new MB(rng);for(let k=0;k<n;k++){const a=rng()*TAU,r=rng()*.25,b=V(Math.cos(a)*r,0,Math.sin(a)*r),hh=h*(.6+rng()*.6),tip=b.clone().add(V(Math.cos(a)*.15,hh,Math.sin(a)*.15)),side=V(-Math.sin(a),0,Math.cos(a)),c=C(cols[k%cols.length]);
 m.tri(b.clone().addScaledVector(side,.045),b.clone().addScaledVector(side,-.045),tip,c);m.tri(b.clone().addScaledVector(side,-.045),b.clone().addScaledVector(side,.045),tip,c)}return m}
function flowers(rng,col){const m=grass(rng,['#4f8a37','#5d9a40'],4,.35);for(let k=0;k<3;k++){const a=rng()*TAU,r=.1+rng()*.25,b=V(Math.cos(a)*r,0,Math.sin(a)*r),h=.35+rng()*.25;
 m.loft([b,b.clone().add(V(0,h,0))],.012,.012,C('#3f7a2f'),{rad:3,up:Z,open:1});const top=b.clone().add(V(0,h,0)),pc=C(col),cc=C('#ffd23a');for(let p=0;p<5;p++){const pa=p/5*TAU+rng(),o1=top.clone().add(V(Math.cos(pa)*.13,.02,Math.sin(pa)*.13)),o2=top.clone().add(V(Math.cos(pa+.6)*.13,.02,Math.sin(pa+.6)*.13));m.tri(top,o1,o2,pc);m.tri(top,o2,o1,pc)}m.bipyr(top,Y,.06,.035,cc,3)}return m}
function fern(rng,col='#3f8a3a'){const m=new MB(rng);for(let k=0;k<5;k++){const a=k/5*TAU+rng()*.4,d=V(Math.cos(a),0,Math.sin(a)),f=curve(V(0,0,0),d.clone().multiplyScalar(.35).add(V(0,.85,0)),d.clone().multiplyScalar(.8).add(V(0,.35,0)),4);
 strip(m,f,t=>.02+.1*Math.sin(Math.PI*t),C(col),C('#57a347'),V(-d.z,0,d.x))}return m}
function pebbles(rng,cols){const m=new MB(rng);for(let k=0;k<3+Math.floor(rng()*2);k++){const a=rng()*TAU,r=rng()*.5;m.bipyr(V(Math.cos(a)*r,0,Math.sin(a)*r),V(rng()-.5,1,rng()-.5),.25+rng()*.2,.13+rng()*.08,C(cols[k%cols.length]),5)}return m}
function reeds(rng){const m=new MB(rng);for(let k=0;k<7;k++){const a=rng()*TAU,r=rng()*.35,b=V(Math.cos(a)*r,-.2,Math.sin(a)*r),h=1.1+rng()*.7;m.loft([b,b.clone().add(V(.05,h,0))],[.025,.01],[.025,.01],C(k%2?'#6f8f3a':'#86a04a'),{rad:3,up:Z});
 if(k%2)m.loft([b.clone().add(V(.04,h*.8,0)),b.clone().add(V(.05,h*.97,0))],.045,.045,C('#5a3d26'),{rad:5,up:Z})}return m}
function log(rng,moss){const m=new MB(rng),L=3+rng()*1.5,cap=C('#c9a878');m.loft([V(-L/2,.32,0),V(-L/2+.02,.32,0),V(L/2-.02,.3,0),V(L/2,.3,0)],[.01,.34,.3,.01],[.01,.34,.3,.01],(u)=>u<.02||u>.98?cap:BARK,{rad:7});
 m.cone(V(L*.15,.45,.1),V(.3,1,.4),.6,.07,BARK,4);if(moss){m.ell(V(-L*.15,.62,0),.7,.08,.24,C('#5f8f3a'),3,6)}m.ell(V(L*.3,.4,.3),.12,.04,.12,C('#d8b65a'),2,5);m.ell(V(L*.36,.33,.32),.09,.03,.09,C('#d8b65a'),2,5);return [m,L]}
function shroomSmall(rng){const m=new MB(rng);for(let k=0;k<3;k++){const a=rng()*TAU,r=rng()*.35,b=V(Math.cos(a)*r,0,Math.sin(a)*r),h=.15+rng()*.2;m.loft([b,b.clone().add(V(0,h,0))],.03,.03,C('#d9d0e8'),{rad:3,up:Z});m.ell(b.clone().add(V(0,h,0)),.1+rng()*.05,.05,.1+rng()*.05,C(k%2?'#5cf0ff':'#b45cff'),2,5)}return m}
function icebits(rng){const m=new MB(rng);for(let k=0;k<4;k++){const a=rng()*TAU,r=rng()*.4;m.bipyr(V(Math.cos(a)*r,0,Math.sin(a)*r),V(rng()-.5,1,rng()-.5),.3+rng()*.3,.08,C(k%2?'#bfe6f7':'#e4f7ff'),4)}return m}
function embers(rng){const m=pebbles(rng,['#2f2826','#3b322e']),g=new MB(rng);for(let k=0;k<3;k++){const a=rng()*TAU,r=rng()*.4;g.ell(V(Math.cos(a)*r,.04,Math.sin(a)*r),.07,.04,.07,C(k%2?'#ff7a1c':'#ffb238'),2,5)}return [m,g]}

/* ---------- Katalog ----------
 Je Art: v = Varianten (Liste von Teilen), col = Kollision {r Stamm, top Höhe, cr Kronenradius, cb Kronenunterkante} in Einheiten vor der Skalierung,
 tree = gehört zum Wald (dichter in Waldgebieten), cover = Bodendetail ohne Kollision */
export function buildNature(){const R=mulberry(2027),P=(mb,k='tree')=>[mb.geo(),k],N={};
 const add=(k,o)=>{N[k]=o};
 add('oak',{tree:1,col:{r:.45,top:5.6,cr:2.3,cb:2.3},v:[[P(oak(R))],[P(oak(R))],[P(oak(R,1))]]});
 add('birch',{tree:1,col:{r:.3,top:6,cr:1.4,cb:2.4},v:[[P(birch(R))],[P(birch(R))]]});
 add('pine',{tree:1,col:{r:.4,top:6.2,cr:1.6,cb:.9},v:[[P(pine(R))],[P(pine(R,{slim:.8,h:6.2,n:6}))],[P(pine(R,{cols:['#2b5f3a','#356b41']}))]]});
 add('snowpine',{tree:1,col:{r:.4,top:6.2,cr:1.6,cb:.9},v:[[P(pine(R,{snow:1,cols:['#2f5a44','#2a5240']}))],[P(pine(R,{snow:1,slim:.8,h:6,n:6,cols:['#2f5a44']}))]]});
 add('windpine',{tree:1,col:{r:.4,top:5.2,cr:1.5,cb:1},v:[[P(pine(R,{lean:1.1,side:1,cols:['#3c6b4a','#2f5b3e']}))],[P(pine(R,{lean:.8,side:1,slim:.85,n:3,h:4.4,cols:['#2f5b3e','#3c6b4a']}))]]});
 add('palm',{tree:1,col:{r:.35,top:5,cr:0,cb:9},v:[[P(palm(R))],[P(palm(R))],[P(palm(R))]]});
 add('darktree',{tree:1,col:{r:.5,top:5,cr:1.9,cb:2.4},v:[[P(darktree(R))],[P(darktree(R))]]});
 add('dead',{tree:1,col:{r:.3,top:4,cr:0,cb:9},v:[[P(dead(R))],[P(dead(R))]]});
 add('charred',{tree:1,col:{r:.3,top:4,cr:0,cb:9},v:[charred(R),charred(R)].map(([a,b])=>[P(a),P(b,'glow')])});
 add('acacia',{tree:1,col:{r:.35,top:4.6,cr:2.5,cb:3.3},v:[[P(acacia(R))],[P(acacia(R))]]});
 add('cactus',{col:{r:.45,top:3.6,cr:0,cb:9},v:[[P(saguaro(R))],[P(saguaro(R))],[P(prickly(R))],[P(barrel(R))]]});
 add('bush',{col:{r:0,top:1.3,cr:0,cb:9,sp:.9},v:[[P(bush(R))],[P(bush(R,'#c0392b'))]]});
 add('rock',{col:{r:1,top:1.8,cr:0,cb:9},v:[[P(rock(R),'solid')],[P(rock(R),'solid')],[P(rock(R),'solid')]]});
 add('mossrock',{col:{r:1,top:1.8,cr:0,cb:9},v:[[P(rock(R,1),'solid')],[P(rock(R,1),'solid')]]});
 {const lg=[0,1].map(i=>log(R,i));add('log',{col:{log:1,r:.4,top:.7,cr:0,cb:9},len:lg.map(x=>x[1]),v:lg.map(x=>[P(x[0],'solid')])})}
 // alte Formen, die bleiben (Felsnadeln, Kristalle, Säulen ...), werden in game.js ergänzt
 add('grass',{cover:1,v:[[P(grass(R,['#5c9638','#7bb04a','#4f8a37']),'cover')],[P(grass(R,['#6aa63f','#8cc04f'],9,.7),'cover')]]});
 add('drygrass',{cover:1,v:[[P(grass(R,['#b9a65a','#a8954a','#c9b468']),'cover')],[P(grass(R,['#a8954a','#8f7a3c'],9,.75),'cover')]]});
 add('beachgrass',{cover:1,v:[[P(grass(R,['#a8b060','#8f9c50'],6,.8),'cover')]]});
 add('flowers',{cover:1,v:['#ffffff','#ff7ab0','#9ad0ff','#ffe05a'].map(c=>[P(flowers(R,c),'cover')])});
 add('fern',{cover:1,v:[[P(fern(R),'cover')],[P(fern(R,'#2f6b35'),'cover')]]});
 add('darkfern',{cover:1,v:[[P(fern(R,'#3e2a55'),'cover')]]});
 add('pebbles',{cover:1,v:[[P(pebbles(R,['#857c70','#6f675d']),'solid')],[P(pebbles(R,['#958b7e','#7d756a']),'solid')]]});
 add('sandpebbles',{cover:1,v:[[P(pebbles(R,['#b0703f','#c99a55']),'solid')]]});
 add('icebits',{cover:1,v:[[P(icebits(R),'solid')],[P(icebits(R),'solid')]]});
 add('embers',{cover:1,v:[embers(R),embers(R)].map(([a,b])=>[P(a,'solid'),P(b,'glow')])});
 add('reeds',{cover:1,v:[[P(reeds(R),'cover')],[P(reeds(R),'cover')]]});
 add('shroomsmall',{cover:1,v:[[P(shroomSmall(R),'shroom')]]});
 return N}

/* ---------- Wind: Kronen und Halme wiegen sich ---------- */
export const WIND={t:{value:0},w:{value:.04}};
export function windMat(base,amp,from){base.onBeforeCompile=sh=>{sh.uniforms.uT=WIND.t;sh.uniforms.uW=WIND.w;
 sh.vertexShader='uniform float uT;uniform float uW;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 {float wy=max(0.,transformed.y-${from.toFixed(2)});vec2 ip=vec2(0.);
 #ifdef USE_INSTANCING
 ip=vec2(instanceMatrix[3].x,instanceMatrix[3].z);
 #endif
 float ph=uT*1.6+ip.x*.21+ip.y*.17;transformed.x+=sin(ph)*wy*uW*${amp.toFixed(2)};transformed.z+=cos(ph*.8+1.3)*wy*uW*${(amp*.6).toFixed(2)};}`)};
 base.customProgramCacheKey=()=>'wind'+amp+from;return base}
