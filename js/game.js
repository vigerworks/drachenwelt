// Drachenwelt – Spiel (Welt, Kampf, Quests, Oberfläche)
import * as THREE from 'three';
import {TAU,clamp,lerp,sstep,angLerp,wait,mulberry,hash2,hashStr,makeNoise,fbm,ridge,esc,today} from './util.js';
import {ELS,EL,MOVES,EFFTXT,STAGE_N,stageOf,xpNeed,tm,PATHS,TREE,TIER_LVL,skillPts,canBuy,autoSkills,PAL,HORNS,SPIKES,TIPS,PATS,lookDelta,CTX,WX,envText,BAL,fighter,mv,usable,round,act,endRound,aiPick,simulate,encodeDragon,decodeDragon,BIOME_EL,VIL,QUESTS,WAYREW,BOSS,OBST,BIOME_OBST,DAILY_RULES,ACH,WAKE,LEGN,WAKE_HP,WAKE_ATK,hybName,hybKey,HYB_N,speciesName,ITEMS,ITEM_COST,SLOT_N,eqBonus} from './data.js';
import {V3,V,Y,C,MB,DOT,SHT,Dragon,FX,AU} from './dragon.js';
import {buildNature,WIND,windMat} from './nature.js';
const VERSION='2.0.0';
const $=id=>document.getElementById(id),_t=new V3();

/* ================= Renderer, Szene, Himmel ================= */
const cv=$('cv'),renderer=new THREE.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});
renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(60,1,.1,700),SKY=C('#9cc9dc');scene.background=SKY;scene.fog=new THREE.Fog(SKY,60,130);
const hemi=new THREE.HemisphereLight('#d7ecff','#56603e',1.15);scene.add(hemi);
const sun=new THREE.DirectionalLight('#fff0d4',2.1);sun.position.set(60,100,40);scene.add(sun,sun.target);
sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-40,right:40,top:40,bottom:-40,near:1,far:300});sun.shadow.bias=-.0006;
const moon=new THREE.DirectionalLight('#9fb8ff',0);scene.add(moon,moon.target);
const vlamp=new THREE.PointLight('#ffb35c',0,26);scene.add(vlamp);
const water=new THREE.Mesh(new THREE.PlaneGeometry(1000,1000),new THREE.MeshStandardMaterial({color:'#2e7393',transparent:true,opacity:.82,roughness:.12,metalness:.15}));water.rotation.x=-Math.PI/2;scene.add(water);
const shMat=new THREE.MeshBasicMaterial({map:SHT,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}),shGeo=new THREE.PlaneGeometry(1,1);shGeo.rotateX(-Math.PI/2);
const mkShadow=()=>{const m=new THREE.Mesh(shGeo,shMat);m.renderOrder=1;scene.add(m);return m};
const fx=new FX(scene);
const stars=(()=>{const n=900,p=new Float32Array(n*3);for(let i=0;i<n;i++){const u=Math.random()*TAU,v=Math.random()*.9+.05,r=420;p[i*3]=Math.cos(u)*Math.sin(v*Math.PI/2)*r;p[i*3+1]=Math.cos(v*Math.PI/2)*r;p[i*3+2]=Math.sin(u)*Math.sin(v*Math.PI/2)*r}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));const m=new THREE.PointsMaterial({size:2.2,sizeAttenuation:false,color:'#ffffff',transparent:true,opacity:0,fog:false,depthWrite:false});const s=new THREE.Points(g,m);s.frustumCulled=false;scene.add(s);return s})();
const WXP=(()=>{const n=1400,p=new Float32Array(n*3).fill(-9999),g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));const m=new THREE.PointsMaterial({size:.16,map:DOT,color:'#cfe4ff',transparent:true,opacity:.75,depthWrite:false});const s=new THREE.Points(g,m);s.frustumCulled=false;scene.add(s);return{s,p,n,m,v:new Float32Array(n*3),init:''}})();

/* ================= Paket 2+6: Welt mit neun Gebieten ================= */
const CH=64,CELL=230,BLEND=55,WATER=0;
const BIO=[
 {n:'Grüne Täler',wx:['klar','klar','klar','regen','nebel'],wild:['wasser','schatten','sturm','feuer','stein'],dec:[['oak',.3],['birch',.15],['pine',.25],['bush',.2],['rock',.1],['mossrock',.08],['log',.05]],gc:[['grass',.55],['flowers',.25],['fern',.1],['pebbles',.1]],reed:1,dens:1},
 {n:'Vulkanland',wx:['klar','asche','asche'],wild:['feuer','feuer','stein','schatten'],dec:[['rock',.4],['charred',.3],['basalt',.3]],gc:[['embers',.5],['pebbles',.5]],dens:.8},
 {n:'Gletscher',wx:['klar','schnee','schnee','nebel'],wild:['eis','eis','sturm','wasser'],dec:[['spike',.4],['snowpine',.4],['rock',.2]],gc:[['icebits',.6],['pebbles',.4]],dens:.8},
 {n:'Wüste',wx:['klar','klar','sandsturm'],wild:['sand','sand','blitz','stein'],dec:[['cactus',.5],['rock',.35],['dead',.15]],gc:[['sandpebbles',.5],['drygrass',.5]],dens:.6},
 {n:'Küste',wx:['klar','regen','nebel'],wild:['wasser','wasser','eis','sturm'],dec:[['palm',.5],['rock',.25],['bush',.15],['log',.1]],gc:[['beachgrass',.6],['pebbles',.2],['flowers',.2]],reed:1,dens:.8},
 {n:'Sturmgipfel',wx:['klar','gewitter','schnee'],wild:['sturm','sturm','blitz','eis'],dec:[['windpine',.45],['rock',.35],['skrist',.2]],gc:[['grass',.5],['pebbles',.5]],dens:.8},
 {n:'Gewittersteppe',wx:['gewitter','gewitter','klar','regen'],wild:['blitz','blitz','feuer','sand'],dec:[['acacia',.25],['drybush',.35],['dead',.15],['rock',.25]],gc:[['drygrass',.75],['flowers',.25]],reed:1,dens:.7},
 {n:'Felsengebirge',wx:['klar','klar','nebel'],wild:['stein','stein','sand','feuer'],dec:[['rock',.45],['pine',.25],['saeule',.2],['mossrock',.1]],gc:[['pebbles',.6],['grass',.4]],dens:.8},
 {n:'Schattenwald',wx:['nebel','nebel','regen','klar'],wild:['schatten','schatten','blitz','wasser'],dec:[['darktree',.55],['mushroom',.25],['mossrock',.1],['log',.1]],gc:[['darkfern',.6],['shroomsmall',.3],['fern',.1]],reed:1,dens:1.4}];
const W={seed:7,chunks:new Map(),cells:new Map(),R:2,seg:28,dec:28,flat:[]};
function initNoise(){W.n1=makeNoise(W.seed);W.n2=makeNoise(W.seed+1);W.n3=makeNoise(W.seed+2);W.n4=makeNoise(W.seed+3)}
const FIXC={'0,0':0,'1,0':1,'-1,0':2,'0,1':3,'0,-1':4,'1,-1':5,'1,1':6,'-1,1':7,'-1,-1':8};
function cellOf(i,j){const k=i+','+j;let c=W.cells.get(k);if(c)return c;let b=FIXC[k];if(b===undefined){const r=hash2(i,j,W.seed);b=r<.08?0:1+Math.floor((r-.08)/.92*8)}
 const o=k==='0,0'?0:.6;c={b,x:(i+(hash2(i,j,W.seed+3)-.5)*o)*CELL,z:(j+(hash2(i,j,W.seed+9)-.5)*o)*CELL};W.cells.set(k,c);return c}
const HB=[(x,z)=>4.5*fbm(W.n1,x/120,z/120,4)+1.3*W.n2(x/28,z/28)+1.7,
 (x,z)=>{const b=2+9*ridge(W.n3,x/70,z/70)+1.5*W.n2(x/18,z/18),l=sstep(.38,.52,W.n4(x/45,z/45));return lerp(b,1.4,l)},
 (x,z)=>8+9*fbm(W.n4,x/95,z/95,4)+4*ridge(W.n1,x/38,z/38),
 (x,z)=>4+2.2*Math.sin(x*.07+z*.025+3*fbm(W.n2,x/90,z/90,2))+3*fbm(W.n3,x/160,z/160,3),
 (x,z)=>-4.5+4*fbm(W.n1,x/90,z/90,4)+7*Math.max(0,W.n3(x/55,z/55)),
 (x,z)=>8+6*fbm(W.n2,x/80,z/80,3)+26*Math.pow(Math.max(0,ridge(W.n4,x/45,z/45)-.45)/.55,2.2),
 (x,z)=>2.3+1.8*fbm(W.n1,x/140,z/140,3)+.6*W.n2(x/20,z/20),
 (x,z)=>{const h=5+22*ridge(W.n2,x/80,z/80)*(.6+.4*fbm(W.n3,x/120,z/120,2)),t=h/2.6;return(Math.floor(t)+sstep(.62,1,t%1))*2.6},
 (x,z)=>3+3.5*fbm(W.n3,x/100,z/100,4)+.8*W.n4(x/15,z/15)];
function rawSamp(x,z){const ci=Math.round(x/CELL),cj=Math.round(z/CELL),cs=[];let dm=1e9;for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const c=cellOf(ci+a,cj+b),d=Math.hypot(x-c.x,z-c.z);cs.push(c,d);if(d<dm)dm=d}
 const w=new Array(9).fill(0);let vd=1e9,vol=0;for(let i=0;i<cs.length;i+=2){const c=cs[i],d=cs[i+1],k=Math.max(0,1-(d-dm)/BLEND);w[c.b]+=k;if(c.b===1){vd=Math.min(vd,d);if(d<75)vol=Math.max(vol,k*(34*Math.pow(1-d/75,1.5)-(d<10?(10-d)*2.4:0)))}}
 let s=0;for(const v of w)s+=v;let h=0;for(let b=0;b<9;b++){w[b]/=s;if(w[b]>.001)h+=w[b]*HB[b](x,z)}return{h:h+vol,w,vd}}
function samp(x,z){const s=rawSamp(x,z);for(const f of W.flat){const d=Math.hypot(x-f.x,z-f.z);if(d<f.R){s.h=lerp(f.h,s.h,sstep(f.r,f.R,d));s.flat=1}}return s}
const TC={g1:C('#5c9638'),g2:C('#7bb04a'),g3:C('#45762f'),rock:C('#7d756a'),beach:C('#d6c08c'),mud:C('#4e5a3c'),b1:C('#3a312d'),b2:C('#544339'),ash:C('#86807a'),lava:C('#ff5a14'),lava2:C('#ffb238'),snow:C('#eef4f8'),ice:C('#9fcbe4'),irock:C('#6a7684'),s1:C('#d9b16a'),s2:C('#ecca8c'),drock:C('#b06e3c'),
 kb:C('#e6d6a2'),kg:C('#6fb04e'),ku:C('#bba57a'),sg:C('#7a7490'),sgg:C('#8d9c78'),sgs:C('#e9edf5'),gs1:C('#b9a65a'),gs2:C('#a8954a'),gsb:C('#4a4038'),f1:C('#b0703f'),f2:C('#c98c52'),ft:C('#8f8a5a'),w1:C('#2f3d2c'),w2:C('#3a2f45'),w3:C('#4d5a3a'),plaza:C('#a89574')};
function tcol(o,x,z,h,sl,w,vd,flat){let r=0,g=0,b=0;const add=(c,k)=>{r+=c.r*k;g+=c.g*k;b+=c.b*k},n=W.n2(x/9,z/9),q=k=>w[k]>.001;
 if(q(0)){let c=n>.2?TC.g2:n<-.3?TC.g3:TC.g1;if(h<.9)c=TC.beach;if(h<-.2)c=TC.mud;if(sl>.85)c=TC.rock;add(c,w[0])}
 if(q(1)){let c=n>0?TC.b2:TC.b1;if(sl>1.3)c=TC.ash;if(vd<9||W.n4(x/45,z/45)>.45)c=n>.3?TC.lava2:TC.lava;add(c,w[1])}
 if(q(2)){let c=TC.snow;if(sl>.7)c=TC.ice;if(sl>1.4||h<3)c=TC.irock;add(c,w[2])}
 if(q(3)){let c=Math.sin(x*.9+z*.3+n*2)>.3?TC.s2:TC.s1;if(sl>.9)c=TC.drock;add(c,w[3])}
 if(q(4)){let c=h>2.4?TC.kg:h>-.4?TC.kb:TC.ku;if(sl>1)c=TC.rock;add(c,w[4])}
 if(q(5)){let c=TC.sg;if(sl<.55&&h>11)c=TC.sgg;if(h>27)c=TC.sgs;add(c,w[5])}
 if(q(6)){let c=n>0?TC.gs1:TC.gs2;if(W.n4(x/25,z/25)>.5)c=TC.gsb;if(sl>.9)c=TC.rock;add(c,w[6])}
 if(q(7)){let c=Math.floor(h/2.6)%2?TC.f1:TC.f2;if(sl<.25&&h>4)c=TC.ft;add(c,w[7])}
 if(q(8)){let c=n>.15?TC.w2:n<-.25?TC.w3:TC.w1;if(sl>1)c=TC.rock;add(c,w[8])}
 o.setRGB(r,g,b);if(flat&&sl<.12&&h>1)o.lerp(TC.plaza,.35)}
let DECG={},DECM={};
function decorGeos(){const r=mulberry(99),g={};let m;
 const trunk=(m,h,r0,col='#5a3d26')=>m.loft([V(0,-.3,0),V(0,h,0)],[r0,r0*.7],[r0,r0*.7],C(col),{rad:5,up:new V3(0,0,1)});
 m=new MB(r);trunk(m,1.2,.18);for(let k=0;k<3;k++)m.cone(V(0,1+k*.9,0),Y,1.7-k*.25,1.25-k*.3,C(k%2?'#2f6b35':'#3b7a3e'),7);g.pine=m.geo();
 m=new MB(r);trunk(m,1.8,.2);m.bipyr(V(0,2.6,0),Y,2.6,1.35,C('#5f9c3f'),7);m.bipyr(V(.55,3,.3),Y,1.7,.9,C('#72ad4a'),6);g.tree=m.geo();
 m=new MB(r);m.bipyr(V(0,.35,0),Y,1.1,.85,C('#4f8a37'),6);m.bipyr(V(.4,.3,.2),Y,.8,.55,C('#5d9a40'),5);g.bush=m.geo();
 m=new MB(r);m.bipyr(V(0,.25,0),V(.2,1,.1),1.5,.95,C('#857c70'),5);m.bipyr(V(.6,.1,.3),V(-.2,1,.3),.8,.5,C('#6f675d'),5);g.rock=m.geo();
 m=new MB(r);trunk(m,2.3,.15,'#3a2b22');m.cone(V(0,1.4,0),V(.8,.7,.1),1,.08,C('#3a2b22'),4);m.cone(V(0,1.9,0),V(-.6,.8,-.3),.8,.07,C('#3a2b22'),4);g.dead=m.geo();
 const Zv=new V3(0,0,1);
 m=new MB(r);m.loft([V(0,-.3,0),V(0,1.9,0)],.55,.55,C('#2f2826'),{rad:6,up:Zv});m.loft([V(.8,-.3,.3),V(.8,1.1,.3)],.45,.45,C('#3b322e'),{rad:6,up:Zv});g.basalt=m.geo();
 m=new MB(r);m.bipyr(V(0,.6,0),V(.15,1,0),3.2,.45,C('#bfe6f7'),5);m.bipyr(V(.5,.3,.3),V(.4,1,.2),1.8,.3,C('#d9f2fb'),4);g.spike=m.geo();
 m=new MB(r);trunk(m,1.2,.18);for(let k=0;k<3;k++)m.cone(V(0,1+k*.9,0),Y,1.7-k*.25,1.25-k*.3,C(k%2?'#e9f2f6':'#2f5a44'),7);g.snowpine=m.geo();
 m=new MB(r);m.loft([V(0,-.3,0),V(0,2.3,0)],.26,.26,C('#4f8a4a'),{rad:7,up:Zv});m.loft([V(0,1,0),V(.55,1,0),V(.55,1.8,0)],.15,.15,C('#5a9654'),{rad:6});m.loft([V(0,1.4,0),V(-.45,1.4,0),V(-.45,1.9,0)],.13,.13,C('#5a9654'),{rad:6});g.cactus=m.geo();
 m=new MB(r);m.loft([V(0,-.3,0),V(.3,1.5,0),V(.9,3.2,0),V(1.4,4.2,0)],[.22,.2,.17,.14],[.22,.2,.17,.14],C('#8a6a45'),{rad:6});for(let k=0;k<6;k++){const a=k/6*TAU;m.fin(V(1.4,4.2,0),V(Math.cos(a),-.35,Math.sin(a)).normalize(),V(Math.cos(a),0,Math.sin(a)),.5,2.2,C(k%2?'#3f8a3a':'#4f9c44'))}g.palm=m.geo();
 m=new MB(r);trunk(m,1.6,.16);for(let k=0;k<3;k++)m.cone(V(.3+k*.35,1.2+k*.75,0),V(.7,1,0),1.4-k*.25,1-k*.22,C(k%2?'#3c6b4a':'#2f5b3e'),6);g.windpine=m.geo();
 m=new MB(r);m.bipyr(V(0,.8,0),V(.1,1,.1),2.6,.38,C('#b9a4ff'),5);m.bipyr(V(.4,.4,.2),V(.5,1,0),1.4,.25,C('#d8ccff'),4);g.skrist=m.geo();
 m=new MB(r);m.bipyr(V(0,.3,0),Y,.9,.9,C('#a8904a'),6);m.bipyr(V(.4,.25,.3),Y,.7,.6,C('#8f7a3c'),5);g.drybush=m.geo();
 m=new MB(r);m.loft([V(0,-.3,0),V(0,2.6,0)],[.9,.7],[.9,.7],C('#b0703f'),{rad:6,up:Zv});m.loft([V(0,2.6,0),V(0,3.4,0)],[.75,.6],[.75,.6],C('#c98c52'),{rad:6,up:Zv});g.saeule=m.geo();
 m=new MB(r);m.loft([V(0,-.3,0),V(.4,1.4,.2),V(-.2,2.6,0),V(.2,3.4,.1)],[.28,.2,.16,.1],[.28,.2,.16,.1],C('#2b2230'),{rad:5});m.bipyr(V(.1,3.6,0),Y,2.2,1.4,C('#3e2a55'),6);m.bipyr(V(-.6,3,.4),Y,1.4,.8,C('#4a3366'),5);g.darktree=m.geo();
 m=new MB(r);m.loft([V(0,-.2,0),V(0,.7,0)],.12,.12,C('#d9d0e8'),{rad:5,up:Zv});m.ell(V(0,.8,0),.45,.25,.45,C('#b45cff'),4,7);m.loft([V(.5,-.2,.3),V(.5,.4,.3)],.08,.08,C('#d9d0e8'),{rad:5,up:Zv});m.ell(V(.5,.45,.3),.26,.15,.26,C('#5cf0ff'),4,6);g.mushroom=m.geo();
 DECG=g;DECM.mushroom=new THREE.MeshStandardMaterial({vertexColors:true,flatShading:true,emissive:'#6a3cff',emissiveIntensity:.25});
 // Paket 19/20: neuer Katalog; alte Formen ohne neue Variante bleiben als eine Variante erhalten
 NAT=buildNature();const old={basalt:[.7,2.2,'solid'],spike:[.5,3.6,'solid'],skrist:[.4,3,'solid'],saeule:[.9,3.5,'solid'],drybush:[0,1,'tree'],mushroom:[.35,1.2,'shroom']};
 for(const k in old)NAT[k]={col:{r:old[k][0],top:old[k][1],cr:0,cb:9},v:[[[g[k],old[k][2]]]]}}
let NAT={};const MATS={};
function natMats(){MATS.solid=W.dmat;MATS.tree=windMat(new THREE.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.85}),1,1.2);MATS.cover=windMat(new THREE.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.9,side:THREE.DoubleSide}),2.5,0);
 MATS.glow=new THREE.MeshBasicMaterial({vertexColors:true});MATS.shroom=DECM.mushroom}
function genChunk(cx,cz){const seg=W.seg,N=seg+1,st=CH/seg,x0=cx*CH,z0=cz*CH,G=N+2,H=new Float32Array(G*G),WS=new Array(G*G),VD=new Float32Array(G*G),FL=new Uint8Array(G*G);
 for(let j=0;j<G;j++)for(let i=0;i<G;i++){const s=samp(x0+(i-1)*st,z0+(j-1)*st),k=j*G+i;H[k]=s.h;WS[k]=s.w;VD[k]=s.vd;FL[k]=s.flat?1:0}
 const pos=new Float32Array(N*N*3),col=new Float32Array(N*N*3),hh=new Float32Array(N*N),cc=new THREE.Color();
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){const k=(j+1)*G+i+1,v=j*N+i,h=H[k],sl=Math.hypot(H[k+1]-H[k-1],H[k+G]-H[k-G])/(2*st);pos[v*3]=i*st;pos[v*3+1]=h;pos[v*3+2]=j*st;hh[v]=h;tcol(cc,x0+i*st,z0+j*st,h,sl,WS[k],VD[k],FL[k]);col[v*3]=cc.r;col[v*3+1]=cc.g;col[v*3+2]=cc.b}
 const idx=[];for(let j=0;j<seg;j++)for(let i=0;i<seg;i++){const a=j*N+i,b=a+1,c=a+N,d=c+1;idx.push(a,c,b,b,c,d)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('color',new THREE.BufferAttribute(col,3));g.setIndex(idx);g.computeVertexNormals();g.computeBoundingSphere();
 const mesh=new THREE.Mesh(g,W.tmat);mesh.position.set(x0,0,z0);mesh.receiveShadow=true;scene.add(mesh);
 const ch={cx,cz,x0,z0,st,N,hh,mesh,dec:[],col:[],sp:[],ob:[]};W.chunks.set(cx+','+cz,ch);decorate(ch,WS,FL,G);spawns(ch,WS,G);obstacles(ch,WS,G);extras(ch);return ch}
function ghC(ch,x,z){const fx=(x-ch.x0)/ch.st,fz=(z-ch.z0)/ch.st,N=ch.N,i=clamp(Math.floor(fx),0,N-2),j=clamp(Math.floor(fz),0,N-2),u=fx-i,v=fz-j,H=ch.hh,a=H[j*N+i],b=H[j*N+i+1],c=H[(j+1)*N+i],d=H[(j+1)*N+i+1];return u+v<=1?a+(b-a)*u+(c-a)*v:d+(c-d)*(1-u)+(b-d)*(1-v)}
function gh(x,z){const ch=W.chunks.get(Math.floor(x/CH)+','+Math.floor(z/CH));return ch?ghC(ch,x,z):samp(x,z).h}
const argmax=w=>{let b=0;for(let k=1;k<w.length;k++)if(w[k]>w[b])b=k;return b};
function decorate(ch,WS,FL,G){const r=mulberry(hash2(ch.cx,ch.cz,W.seed+77)*4e9),per={},q=new THREE.Quaternion(),e=new THREE.Euler(),placed=[],cx=ch.x0+CH/2,cz=ch.z0+CH/2,cc=new THREE.Color();
 // Freiflächen: Heilquellen, Schlafplätze, Questorte (Dörfer, Nest, Stall und Horte sind eingeebnet und ohnehin frei)
 const clear=[];for(const t of sitesNear(cx,cz,CH*.75+14))clear.push([t.x,t.z,t.t==='spring'?6.5:8]);for(const id in QPOS){const P=QPOS[id];if(Math.abs(P.x-cx)<CH&&Math.abs(P.z-cz)<CH)clear.push([P.x,P.z,10])}
 const blocked=(x,z,pad)=>clear.some(c=>Math.hypot(x-c[0],z-c[1])<c[2]+pad);
 const put=(key,mm,x,z)=>{(per[key]||(per[key]=[])).push([mm,x,z]);return per[key].length-1};
 const vh=Math.floor(hash2(ch.cx,ch.cz,W.seed+5)*1e6),varOf=(T,u)=>T.v.length<3?Math.floor(u*T.v.length):(vh+Math.floor(u*2))%T.v.length;// höchstens 2 Varianten je Art und Abschnitt (weniger Zeichenaufrufe)
 const pick=L=>{let rr=r()*L.reduce((s,t)=>s+t[1],0);for(const it of L){rr-=it[1];if(rr<=0)return it[0]}return L[0][0]};
 for(let n=0;n<W.dec*2;n++){const i=1+Math.floor(r()*(ch.N-2)),j=1+Math.floor(r()*(ch.N-2)),x=ch.x0+(i+(r()-.5))*ch.st,z=ch.z0+(j+(r()-.5))*ch.st,k=(j+1)*G+i+1,w=WS[k],b=argmax(w),bd=BIO[b],h=ghC(ch,x,z);
  const t=pick(bd.dec),T=NAT[t],f=sstep(-.2,.35,W.n3(x/80+31,z/80-17));
  if(r()>bd.dens*.5*(T.tree?.15+1.7*f:1))continue;if(h<.5||FL[k]||Math.hypot(x,z)<16)continue;if(b===1&&W.n4(x/45,z/45)>.4)continue;
  const sl=(Math.abs(ghC(ch,x+1,z)-ghC(ch,x-1,z))+Math.abs(ghC(ch,x,z+1)-ghC(ch,x,z-1)))/2;if(sl>(T.tree?.7:1.1))continue;
  const s=.7+r()*.6,cl=T.col,rad=Math.max(cl.r,cl.cr*.55,cl.sp||0,.5)*s*(cl.log?2:1);
  if(blocked(x,z,rad+1)||placed.some(p=>Math.hypot(p.x-x,p.z-z)<p.rad+rad))continue;
  const vi=varOf(T,r()),yaw=r()*TAU,sy=cl.log?s:s*(.85+r()*.3);e.set(0,yaw,0);q.setFromEuler(e);
  const key=t+'#'+vi,idx=put(key,new THREE.Matrix4().compose(V(x,h-(cl.log?.05:.1),z),q,V(s,sy,s)),x,z),P={x,z,rad};placed.push(P);
  if(cl.log){const L=T.len[vi]*s;for(const d of[-.35,0,.35])ch.col.push({x:x+Math.cos(yaw)*d*L,z:z-Math.sin(yaw)*d*L,y:h,r:cl.r*s,top:cl.top*s,cr:0,cb:9})}
  else if(cl.r>0){const c={x,z,y:h,r:cl.r*s,top:cl.top*sy,cr:cl.cr*s,cb:cl.cb*sy,key,idx};ch.col.push(c)}}
 // Bodendetails: Gräser, Blumen, Farne, Steinchen, Schilf am Ufer
 const nc=QS[G_q()].gc;for(let n=0;n<nc;n++){const i=1+Math.floor(r()*(ch.N-2)),j=1+Math.floor(r()*(ch.N-2)),x=ch.x0+(i+(r()-.5))*ch.st,z=ch.z0+(j+(r()-.5))*ch.st,k=(j+1)*G+i+1,b=argmax(WS[k]),bd=BIO[b],h=ghC(ch,x,z);
  if(FL[k]||Math.hypot(x,z)<10)continue;let t;if(bd.reed&&h>-.25&&h<.8)t=r()<.7?'reeds':null;else if(h<.45)continue;else t=pick(bd.gc);if(!t)continue;
  if(blocked(x,z,-2)||ch.col.some(c=>Math.hypot(c.x-x,c.z-z)<c.r+.25))continue;
  const T=NAT[t],vi=varOf(T,r()),s=.8+r()*.6;e.set(0,r()*TAU,0);q.setFromEuler(e);put(t+'#'+vi,new THREE.Matrix4().compose(V(x,h-.05,z),q,V(s,s*(.8+r()*.4),s)),x,z)}
 const ims={};
 for(const key in per){const[t,vi]=key.split('#'),T=NAT[t],L=per[key];ims[key]=[];
  for(const[geo,mk]of T.v[+vi]){const im=new THREE.InstancedMesh(geo,MATS[mk],L.length);im.userData.pts=L;im.userData.k=key;im.userData.cover=!!T.cover;
   L.forEach((mm,i)=>{im.setMatrixAt(i,mm[0]);if(mk==='tree'||mk==='cover'){const v=hash2(Math.round(mm[1]*7),Math.round(mm[2]*7),5);cc.setRGB(.86+.22*v,.9+.16*((v*7.3)%1),.84+.2*((v*3.1)%1));im.setColorAt(i,cc)}});
   im.computeBoundingSphere();im.castShadow=!T.cover;scene.add(im);ch.dec.push(im);ims[key].push(im)}}
 for(const c of ch.col)if(c.key)c.parts=ims[c.key].map(im=>[im,c.idx])}
function spawns(ch,WS,G){if(ch.cx===0&&ch.cz===0)return;const r=mulberry(hash2(ch.cx,ch.cz,W.seed+311)*4e9),q=r(),n=q<.5?1:q<.68?2:0;
 for(let k=0;k<n;k++)for(let tr=0;tr<8;tr++){const i=2+Math.floor(r()*(ch.N-4)),j=2+Math.floor(r()*(ch.N-4)),x=ch.x0+i*ch.st,z=ch.z0+j*ch.st,h=ch.hh[j*ch.N+i];if(h<.6||Math.hypot(x,z)<30||W.flat.some(f=>Math.hypot(x-f.x,z-f.z)<f.R+8))continue;
  const L=BIO[argmax(WS[(j+1)*G+i+1])].wild,d=Math.hypot(x,z),alpha=r()<.08,shiny=r()<.025,lvl=clamp(1+Math.floor(d/110)+Math.floor(r()*2)+(alpha?4:0),1,45);
  ch.sp.push({key:ch.cx+','+ch.cz+','+k,ck:ch.cx+','+ch.cz,el:L[Math.floor(r()*L.length)],lvl,alpha,shiny,x,z,seed:Math.floor(r()*1e6)});break}}
function obstacles(ch,WS,G){if(Math.abs(ch.cx)+Math.abs(ch.cz)<1)return;const r=mulberry(hash2(ch.cx,ch.cz,W.seed+911)*4e9);if(r()>.16)return;const key='o'+ch.cx+','+ch.cz;if(SAVE&&SAVE.obst[key])return;
 for(let tr=0;tr<8;tr++){const i=3+Math.floor(r()*(ch.N-6)),j=3+Math.floor(r()*(ch.N-6)),x=ch.x0+i*ch.st,z=ch.z0+j*ch.st,h=ch.hh[j*ch.N+i];const b=argmax(WS[(j+1)*G+i+1]);if((h<.4&&b!==4)||W.flat.some(f=>Math.hypot(x-f.x,z-f.z)<f.R+6)||ch.col.some(c=>Math.hypot(c.x-x,c.z-z)<c.r+3.5))continue;
  const L=BIOME_OBST[b],type=L[Math.floor(r()*L.length)],m=obstMesh(type);m.position.set(x,Math.max(h,b===4?WATER-.3:h),z);m.rotation.y=r()*TAU;scene.add(m);ch.ob.push({key,type,x,z,m,lvl:1+Math.floor(Math.hypot(x,z)/110)});break}}
function disposeChunk(ch){ghostClear();for(const o of[...(ch.chests||[]),...(ch.scales||[])])o.m.removeFromParent();ch.mesh.removeFromParent();ch.mesh.geometry.dispose();for(const im of ch.dec){im.removeFromParent();im.dispose()}for(const o of ch.ob){o.m.removeFromParent();o.m.traverse(x=>x.geometry&&x.geometry.dispose())}}
function manageChunks(px,pz,force){const R=W.R,ccx=Math.floor(px/CH),ccz=Math.floor(pz/CH),need=[];
 for(let a=-R;a<=R;a++)for(let b=-R;b<=R;b++){if(a*a+b*b>W.lim)continue;if(!W.chunks.has((ccx+a)+','+(ccz+b)))need.push([a*a+b*b,ccx+a,ccz+b])}
 need.sort((p,q)=>p[0]-q[0]);const n=force?need.length:Math.min(need.length,1);for(let i=0;i<n;i++)genChunk(need[i][1],need[i][2]);
 for(const[k,ch]of W.chunks){const dx=ch.cx-ccx,dz=ch.cz-ccz;if(dx*dx+dz*dz>(Math.sqrt(W.lim)+1.6)**2){disposeChunk(ch);W.chunks.delete(k);continue}
  const near=Math.abs(dx)<=1&&Math.abs(dz)<=1;if(ch.coverOn!==near){ch.coverOn=near;for(const im of ch.dec)if(im.userData.cover)im.visible=near}}}// Bodendetails nur in den nahen Abschnitten zeichnen

/* ================= Bauwerke: Nest, Dörfer, Questorte, Horte, Hindernisse ================= */
const SMAT=new THREE.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.9});
// Paket 22: Formen, die immer wieder neu entstehen (Truhen, Quellen, Schlafplätze, Händler), teilen sich ihre Geometrie – sonst wächst der Grafikspeicher
let GK=null,GN=0;const GEO={};
const mesh=mb=>{let g;if(GK){const k=GK+'#'+(GN++);g=GEO[k]||(GEO[k]=mb.geo())}else g=mb.geo();const m=new THREE.Mesh(g,SMAT);m.castShadow=true;m.receiveShadow=true;return m};
function cached(key,fn){const o=GK,n=GN;GK=key;GN=0;try{return fn()}finally{GK=o;GN=n}}
const STRUCT=[];// Kollision {x,z,r}
function obstMesh(type){const mb=new MB(mulberry(hashStr(type))),g=new THREE.Group();
 if(type==='eiswand'){for(let k=-2;k<=2;k++)mb.bipyr(V(k*1.1,1.4,0),V(k*.1,1,0),3.6-Math.abs(k)*.5,.7,C(k%2?'#bfe6f7':'#d9f2fb'),5)}
 else if(type==='dornen'){for(let k=0;k<9;k++){const a=k/9*TAU;mb.bipyr(V(Math.cos(a)*1.2,.6,Math.sin(a)*1.2),V(Math.cos(a)*.3,1,Math.sin(a)*.3),1.8,.5,C(k%2?'#3d5a2a':'#2f4720'),5);mb.cone(V(Math.cos(a)*1.4,1,Math.sin(a)*1.4),V(Math.cos(a),.4,Math.sin(a)),.6,.06,C('#d9cfa8'),3)}}
 else if(type==='fels'){mb.bipyr(V(0,1.2,0),V(.2,1,.1),3.2,1.7,C('#857c70'),6);mb.bipyr(V(1.6,.6,.6),V(-.3,1,.2),1.8,1,C('#6f675d'),5);mb.bipyr(V(-1.4,.5,-.5),V(.2,1,-.2),1.6,.9,C('#7d756a'),5)}
 else if(type==='lava'){for(let k=0;k<6;k++)mb.ell(V(Math.cos(k)*1.6,.1,Math.sin(k*1.7)*1.6),1.1,.25,1.1,C(k%2?'#ff5a14':'#ffb238'),3,7);mb.bipyr(V(0,.5,0),Y,1.4,.9,C('#3a312d'),5)}
 else if(type==='sandberg'){mb.ell(V(0,0,0),2.8,1.6,2.4,C('#e2c27e'),5,9);mb.loft([V(1.6,.9,.6),V(1.6,.9,.9)],.6,.6,C('#6b4a2a'),{rad:8})}
 else if(type==='wirbel'){for(let k=0;k<5;k++)mb.loft([V(0,k*.9,0),V(0,k*.9+.25,0)],[.6+k*.35,.65+k*.35],[.6+k*.35,.65+k*.35],C(k%2?'#d8dbe8':'#b8b2ff'),{rad:10,up:new V3(0,0,1),open:1})}
 else if(type==='kristall'){mb.bipyr(V(0,1.4,0),V(.1,1,0),3.4,.8,C('#3a1d5c'),6);mb.bipyr(V(.9,.7,.4),V(.4,1,0),1.8,.45,C('#5a2d8c'),5);mb.bipyr(V(-.8,.6,-.4),V(-.4,1,0),1.6,.4,C('#2a1640'),5)}
 else if(type==='riff'){for(let k=0;k<7;k++){const a=k/7*TAU;mb.bipyr(V(Math.cos(a)*1.3,.3,Math.sin(a)*1.3),V(Math.cos(a)*.4,1,Math.sin(a)*.4),1.6,.35,C(k%3?'#ff8a8a':'#ffb35c'),5)}}
 g.add(mesh(mb));return g}
function hut(mb,x,z,rot,wall,roof){const c=V(x,0,z);mb.box(V(x,1.1,z),3.2,2.4,3.6,C(wall),0,rot,0);mb.box(V(x+Math.sin(rot)*1.81,.75,z+Math.cos(rot)*1.81),.9,1.5,.08,C('#4a3424'),0,rot,0);
 const m=new THREE.Matrix4().makeRotationY(rot+Math.PI/4),old=mb.m;mb.m=new THREE.Matrix4().makeTranslation(x,0,z).multiply(m);mb.cone(V(0,2.3,0),Y,2,3.2,C(roof),4);mb.m=old;return c}
const VPOS=[],QPOS={},LAIR=[];let npcMarks=[];
const VSTYLE={moos:['#c9b38a','#8a3b2a'],glut:['#5a4a42','#2b1d18'],frost:['#e6eef4','#5d8fb7'],duene:['#e3c78f','#b5793e'],moewe:['#f2efe6','#2e6f9e'],nebel:['#4b3d5e','#2a2236']};
function markTex(ch,bg){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');x.fillStyle=bg;x.beginPath();x.arc(32,32,28,0,TAU);x.fill();x.fillStyle='#fff';x.font='900 44px Georgia';x.textAlign='center';x.textBaseline='middle';x.fillText(ch,32,35);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t}
const MARK={'!':new THREE.SpriteMaterial({map:markTex('!','#e0532a'),depthTest:false}),'?':new THREE.SpriteMaterial({map:markTex('?','#d8b44a'),depthTest:false}),'$':new THREE.SpriteMaterial({map:markTex('€','#4f9c44'),depthTest:false})};
MARK.S=new THREE.SpriteMaterial({map:markTex('S','#8a5a2b'),depthTest:false});
function buildStructures(){
 const nb=new MB(mulberry(5));for(let k=0;k<9;k++){const a=k/9*TAU;nb.bipyr(V(Math.cos(a)*3.2,0,Math.sin(a)*3.2),V(Math.cos(a)*.2,1,Math.sin(a)*.2),1.3,.6,C('#8b8174'),5)}
 nb.loft([V(0,-.2,0),V(0,.25,0),V(0,.45,0)],[2.6,2.4,1.6],[2.6,2.4,1.6],(u,a)=>C(Math.sin(a*5)>0?'#c9a55a':'#a8843f'),{rad:14,up:new V3(0,0,1)});nb.bipyr(V(0,1.2,0),Y,1.4,.35,C('#bff6ff'),6);
 const nm=mesh(nb);nm.position.set(0,2.4,0);scene.add(nm);const nl=new THREE.PointLight('#9ff0ff',6,14);nl.position.set(0,4.4,0);scene.add(nl);
 for(const v of VIL){const c=cellOf(v.cell[0],v.cell[1]),x=c.x+v.off[0],z=c.z+v.off[1],y=gh(x,z),st=VSTYLE[v.id],mb=new MB(mulberry(hashStr(v.id)));
  for(let k=0;k<4;k++){const a=k/4*TAU+.4,hx=Math.cos(a)*11,hz=Math.sin(a)*11;hut(mb,hx,hz,Math.atan2(-hx,-hz),st[0],st[1]);STRUCT.push({x:x+hx,z:z+hz,r:2.6,top:5})}
  {const ba=.4+Math.PI/4,bx=Math.cos(ba)*15,bz=Math.sin(ba)*15;hut(mb,bx,bz,Math.atan2(-bx,-bz),'#9a3b2a','#4a2a1a');mb.box(V(bx*1.08,.35,bz*1.08+2.2),1,.7,.9,C('#e2c35a'));STRUCT.push({x:x+bx,z:z+bz,r:2.6});const sp=new THREE.Sprite(MARK.S);sp.scale.set(1.4,1.4,1);sp.position.set(x+bx,y+4.4,z+bz);scene.add(sp);STALLS.push({x:x+bx*.76,z:z+bz*.76,n:'Stall in '+v.n,spr:sp})}
  mb.loft([V(0,0,0),V(0,.9,0)],1.2,1.2,C('#7d756a'),{rad:8,up:new V3(0,0,1)});mb.loft([V(0,.85,0),V(0,.95,0)],1,1,C('#2e6f9e'),{rad:8,up:new V3(0,0,1)});STRUCT.push({x,z,r:1.6,top:1.6});
  // Dorfbewohner
  mb.cone(V(0,0,4),Y,1.7,.55,C(st[1]),6);mb.ell(V(0,1.85,4),.32,.34,.32,C('#f1c9a5'),5,7);mb.cone(V(0,2.05,4),Y,.6,.42,C(st[0]),6);
  const m=mesh(mb);m.position.set(x,y,z);scene.add(m);const spr=new THREE.Sprite(MARK['!']);spr.scale.set(1.6,1.6,1);spr.position.set(x,y+4.2,z+4);scene.add(spr);
  VPOS.push({...v,x,z,y,npcP:V(x,y,z+4),spr})}
 for(const q of QUESTS){const v=VPOS.find(p=>p.id===q.v),x=v.x+q.site[0],z=v.z+q.site[1],y=gh(x,z),g=new THREE.Group();g.position.set(x,y,z);scene.add(g);QPOS[q.id]={x,z,y,g,q};siteMesh(q.id)}
 for(const b of BOSS){const c=cellOf(b.cell[0],b.cell[1]),x=c.x+b.off[0],z=c.z+b.off[1],y=gh(x,z),mb=new MB(mulberry(hashStr(b.n)));
  for(let k=0;k<8;k++){const a=k/8*TAU;mb.bipyr(V(Math.cos(a)*10,0,Math.sin(a)*10),V(-Math.cos(a)*.25,1,-Math.sin(a)*.25),5+(k%2)*2,.8,C(EL[b.el].stripe),5)}
  mb.loft([V(0,-.4,0),V(0,.3,0)],[7.5,7],[7.5,7],C('#3a3430'),{rad:12,up:new V3(0,0,1)});const m=mesh(mb);m.position.set(x,y,z);scene.add(m);
  const tro=new THREE.Mesh(new MB().bipyr(V(0,0,0),Y,2.4,.6,C(EL[b.el].glow),6).geo(),new THREE.MeshStandardMaterial({vertexColors:true,flatShading:true,emissive:EL[b.el].glow,emissiveIntensity:.8}));tro.position.set(x,y+1.6,z);tro.visible=false;scene.add(tro);
  LAIR.push({...b,x,z,y,tro,d:null,pos:V(x,y+.3,z),yaw:0,sh:null,lab:null,lair:1,key:'boss:'+b.el})}}
function siteMesh(id){const P=QPOS[id],q=P.q,st=(SAVE.q[id]||{}).st,solved=st==='geloest'||st==='fertig';P.g.clear();const mb=new MB(mulberry(hashStr(id)));
 if(q.obj==='turm'){mb.loft([V(0,0,0),V(0,9,0)],[1.6,1],[1.6,1],(u,a)=>C(Math.floor(u*6)%2?'#f2efe6':'#c0392b'),{rad:8,up:new V3(0,0,1)});mb.box(V(0,9.6,0),1.8,1.2,1.8,C('#2b2b2b'));const lamp=new THREE.Mesh(new THREE.SphereGeometry(.7,8,6),new THREE.MeshStandardMaterial({color:solved?'#fff1a8':'#333',emissive:solved?'#ffd84a':'#000',emissiveIntensity:2}));lamp.position.y=9.6;P.g.add(lamp);STRUCT.push({x:P.x,z:P.z,r:1.8})}
 else if(q.obj==='baum'){mb.loft([V(0,-.3,0),V(.6,2.5,.2),V(-.4,5,0),V(.3,7,.1)],[.8,.6,.45,.25],[.8,.6,.45,.25],C('#2b2230'),{rad:6});mb.bipyr(V(0,7.4,0),Y,4.5,3.2,C(solved?'#5f9c3f':'#3e2a55'),7);mb.bipyr(V(-1.6,6,1),Y,2.6,1.8,C(solved?'#7bb04a':'#4a3366'),6);STRUCT.push({x:P.x,z:P.z,r:1.2})}
 else if(!solved){if(q.obj==='fels'){mb.bipyr(V(0,1.6,0),V(.2,1,.1),4,2.3,C('#857c70'),6);mb.bipyr(V(2.2,.8,.8),V(-.3,1,.2),2.4,1.3,C('#6f675d'),5);mb.bipyr(V(-2,.7,-.6),V(.2,1,-.2),2.2,1.2,C('#7d756a'),5)}
  else if(q.obj==='lava'){for(let k=0;k<9;k++)mb.ell(V(Math.cos(k*1.3)*3.4,.1,Math.sin(k*2.1)*3.4),2,.3,2,C(k%2?'#ff5a14':'#ffb238'),3,8)}
  else if(q.obj==='schnee'){mb.ell(V(0,0,0),4.5,2.6,4,C('#eef4f8'),5,10);mb.cone(V(1,2.1,.5),Y,1.2,1.6,C('#5d8fb7'),4)}
  else if(q.obj==='sand'){mb.ell(V(0,0,0),4.5,2.2,4,C('#e2c27e'),5,10);mb.loft([V(2.6,1.2,.6),V(2.6,1.2,1)],.9,.9,C('#6b4a2a'),{rad:8})}}
 else if(q.obj==='lava'){for(let k=0;k<9;k++)mb.ell(V(Math.cos(k*1.3)*3.4,.05,Math.sin(k*2.1)*3.4),2,.2,2,C('#2f2826'),3,8)}
 if(mb.p.length)P.g.add(mesh(mb))}

/* ================= Studio (Titel, Auswahl, Galerie, Editor, Karten) ================= */
const SD={scene:new THREE.Scene(),cam:new THREE.PerspectiveCamera(38,1,.1,200),d:null,el:'feuer',stage:4,look:null,shiny:0,yaw:.7,pitch:.16,auto:1,fly:0,walk:0,y:0,roarT:3};
(()=>{const s=SD.scene;s.background=C('#11302a');s.fog=new THREE.Fog('#11302a',14,40);s.add(new THREE.HemisphereLight('#cfe9ff','#1c2a22',1));const k=new THREE.DirectionalLight('#fff0dc',2.4);k.position.set(5,9,6);s.add(k);
 SD.rim=new THREE.DirectionalLight('#ff7b1c',2.2);SD.rim.position.set(-6,4,-7);s.add(SD.rim);
 const mb=new MB(mulberry(3));mb.loft([V(0,-.6,0),V(0,0,0)],[3.2,3],[3.2,3],C('#1d3d35'),{rad:12,up:new V3(0,0,1)});for(let i=0;i<12;i++){const a=i/12*TAU;mb.bipyr(V(Math.cos(a)*3.3,-.1,Math.sin(a)*3.3),Y,.7+(i%3)*.25,.35,C('#2e5148'),5)}
 SD.ped=new THREE.Mesh(mb.geo(),new THREE.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.9}));s.add(SD.ped);SD.fx=new FX(s)})();
function setStudio(el,st,look,shiny){if(SD.d)SD.d.dispose();SD.el=el;SD.stage=st;SD.look=look||null;SD.shiny=shiny?1:0;SD.d=new Dragon(el,st,3,{look,shiny});SD.scene.add(SD.d.root);SD.rim.color.set(EL[el].glow);SD.fx.clear();$('ttag').textContent=EL[el].n+'drache · '+STAGE_N[st]}
function studioUpdate(dt){const d=SD.d;if(!d)return;if(SD.auto)SD.yaw+=dt*.22;d.mode=SD.fly?'fly':'idle';d.spd=SD.walk?.55:0;SD.y=lerp(SD.y,SD.fly?1.1+.25*Math.sin(d.t*1.4):0,Math.min(1,dt*3));d.root.position.y=SD.y;
 if(G.mode==='title'){SD.roarT-=dt;if(SD.roarT<=0){SD.roarT=7;d.play('roar',1.4)}}
 d.update(dt);SD.fx.update(dt);const asp=SD.cam.aspect,dist=(d.len*1.08+2.4)*(asp<1?Math.min(1.9,.62/asp+.35):1),ty=d.h*.5+SD.y*.8;
 SD.cam.position.set(Math.sin(SD.yaw)*Math.cos(SD.pitch)*dist,ty+Math.sin(SD.pitch)*dist,Math.cos(SD.yaw)*Math.cos(SD.pitch)*dist);SD.cam.lookAt(0,ty,0)}

/* ================= Spielstand ================= */
const G={sprRest:{},mode:'load',paused:false,touch:matchMedia('(pointer:coarse)').matches,q:1,back:'title',tod:.32,wxT:0,wx:'klar',flash:0};
const PL={pos:V(0,2.4,0),yaw:0,fly:false,landing:false,vy:0,speed:0,ward:0,d:null,sh:null,camYaw:0,camPitch:.32,drag:0,bio:-1,near:null};
const SKEY='drachenwelt.v1';let SAVE=null;
const D=()=>SAVE.stall[SAVE.active];
function newSave(dr){return{v:2,gold:20,fruit:3,bait:0,rep:{dorf:0,clan:0},stall:[dr],active:0,nextId:2,pos:[0,6],tod:.32,q:{},jobs:{},obst:{},book:{},ach:{},daily:{},boss:{},bio:[],stats:{wins:0,tames:0,obst:0,quests:0,ways:{},days:0,tourn:0},track:null,shinySeen:0}}
function fix(s){if(!s)return null;s.scales??=0;s.scl??={};s.chest??={};s.eggs??=[];s.home??=null;s.wake??={};s.wakeT??={};s.ur??=0;s.nest??={};s.hyb??={};s.breed??={d:'',n:0};s.inv??={};s.tower??={best:0,runs:0,hist:[],got:{}};s.duel??={w:0,l:0,hist:[],g:{}};s.stones??=0;s.camp??={st:0,run:{}};return s}
function migrate(s){if(!s)return null;if(s.v===2&&s.stall&&s.stall.length)return s;if(s.el&&s.lvl&&EL[s.el]){const n=newSave({id:1,name:s.name||EL[s.el].nm,el:s.el,lvl:s.lvl,xp:s.xp||0,hp:s.hp,sk:[0,0,0],look:null,shiny:0});n.pos=s.pos||[0,6];n.stats.wins=s.wins||0;return n}return null}
function persist(){if(!SAVE)return;if(PL.d)SAVE.pos=[+PL.pos.x.toFixed(1),+PL.pos.z.toFixed(1)];SAVE.tod=G.tod;try{localStorage.setItem(SKEY,JSON.stringify(SAVE))}catch(e){}}
const maxHp=(dr=D())=>fighter({...dr,hp:null}).maxHp;
function toast(t){const d=document.createElement('div');d.textContent=t;$('toast').append(d);setTimeout(()=>d.remove(),3300);while($('toast').children.length>3)$('toast').firstChild.remove()}
function num(p,txt,cls){const v=p.clone().project(camera);if(v.z>1)return;const d=document.createElement('div');d.textContent=txt;d.className=cls||'';d.style.left=((v.x+1)/2*innerWidth)+'px';d.style.top=((1-v.y)/2*innerHeight)+'px';$('nums').append(d);setTimeout(()=>d.remove(),1150)}
const MAIN=['load','title','pick','gal','edit','hud','bhud'];
function show(...ids){for(const id of MAIN)$(id).classList.toggle('on',ids.includes(id))}
const ov=(id,on)=>$(id).classList.toggle('on',on);
function ach(id){if(!SAVE||SAVE.ach[id])return;const a=ACH.find(x=>x.id===id);if(!a)return;SAVE.ach[id]=Date.now();toast('Erfolg: '+a.n);AU.fanfare()}
function bookMark(el,stage,k){const key=el+stage,b=SAVE.book[key]||(SAVE.book[key]={s:0,b:0,t:0});if(b[k])return;b[k]=1;if(k==='s'&&Object.keys(SAVE.book).length%5===0)toast('Drachenbuch: '+Object.keys(SAVE.book).length+' von 40 Einträgen');const n=Object.keys(SAVE.book).length;if(n>=20)ach('buch20');if(n>=40)ach('buch40')}
function checkStallAch(){if(new Set(SAVE.stall.map(d=>d.el)).size>=8)ach('zahm8');if(SAVE.stall.some(d=>d.lvl>=10))ach('stufe3');if(SAVE.stall.some(d=>d.lvl>=20))ach('stufe5');if(SAVE.stall.some(d=>(d.sk||[]).some(t=>t>=5)))ach('skill5')}

/* ================= Spieler ================= */
let worldReady=false;
// Grafikstufen; lim = welche Abschnitte geladen werden (a²+b² ≤ lim), fr = Sichtweite für den Nebel
const QS=[{n:'Niedrig',R:1,lim:2,fr:1,seg:20,pr:.75,dec:18,gc:40},{n:'Handy',R:2,lim:2,fr:1.45,seg:24,pr:1,dec:24,gc:70},{n:'Mittel',R:2,lim:6,fr:2,seg:28,pr:1,dec:28,gc:110},{n:'Hoch',R:3,lim:12,fr:3,seg:36,pr:1.6,dec:36,gc:190}];const G_q=()=>G.q??2;
function buildWorld(){if(worldReady)return;initNoise();decorGeos();W.tmat=new THREE.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.95});W.dmat=new THREE.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.9});natMats();
 W.flat=[{x:0,z:0,h:2.4,r:21,R:32},{x:PADC.x,z:PADC.z,h:2.4,r:10,R:16}];for(const R of RUINS){const c=cellOf(R.cell[0],R.cell[1]);R.x=c.x+R.off[0];R.z=c.z+R.off[1];R.h=Math.max(2.6,rawSamp(R.x,R.z).h);W.flat.push({x:R.x,z:R.z,h:R.h,r:9,R:18})}for(const v of VIL){const c=cellOf(v.cell[0],v.cell[1]),x=c.x+v.off[0],z=c.z+v.off[1];W.flat.push({x,z,h:Math.max(2.6,rawSamp(x,z).h),r:17,R:32})}
 for(const b of BOSS){const c=cellOf(b.cell[0],b.cell[1]),x=c.x+b.off[0],z=c.z+b.off[1];W.flat.push({x,z,h:Math.max(2.6,rawSamp(x,z).h),r:12,R:22})}
 buildStructures();buildStall();worldReady=true}
function setQuality(q,regen){G.q=q;const Q=QS[q];W.R=Q.R;W.lim=Q.lim;W.seg=Q.seg;W.dec=Q.dec;renderer.setPixelRatio(Math.min(devicePixelRatio,Q.pr));renderer.shadowMap.enabled=q===3;sun.castShadow=q===3;
 W.fogBase=[Q.fr*CH*.42,Q.fr*CH*1.02+20];W.tmat&&(W.tmat.needsUpdate=true);W.dmat&&(W.dmat.needsUpdate=true);SMAT.needsUpdate=true;
 try{localStorage.setItem('drachenwelt.q2',q)}catch(e){}
 if(regen&&worldReady){for(const ch of W.chunks.values())disposeChunk(ch);W.chunks.clear();manageChunks(PL.pos.x,PL.pos.z,true)}resize()}
function placePlayerDragon(){if(PL.d)PL.d.dispose();const dr=D();PL.d=new Dragon(dr.el,stageOf(dr.lvl),11+dr.id,{look:dr.look,shiny:dr.shiny,leg:dr.leg,el2:dr.el2,eq:dr.eq,scale:dr.leg?1.1:1});PL.walk=1+eqBonus(dr).walk;scene.add(PL.d.root);if(!PL.sh)PL.sh=mkShadow();PL.d.root.position.copy(PL.pos);PL.d.root.rotation.y=PL.yaw}
function enterWorld(){buildWorld();buildNestUp();buildTower();buildRuins();G.tod=SAVE.tod??.32;PL.pos.set(SAVE.pos[0],0,SAVE.pos[1]);PL.fly=false;PL.landing=false;PL.speed=0;PL.ward=2;manageChunks(PL.pos.x,PL.pos.z,true);PL.pos.y=Math.max(gh(PL.pos.x,PL.pos.z),WATER);placePlayerDragon();
 for(const dr of SAVE.stall)if(dr.hp==null)dr.hp=maxHp(dr);for(const id in QPOS)siteMesh(id);updLairs(true);
 G.mode='explore';G.paused=false;show('hud');hudUpdate(true);camera.position.copy(PL.pos.clone().add(V(-Math.sin(PL.yaw)*12,8,-Math.cos(PL.yaw)*12)));persist()}
const keys=new Set(),joy={x:0,y:0,id:null},hold={up:0,dn:0};
function toggleFly(){if(G.mode!=='explore'||G.paused)return;AU.init();if(PL.fly)PL.landing=true;else{PL.fly=true;PL.landing=false;PL.vy=7;AU.whoosh()}}
function explore(dt){const d=PL.d,sc=d.S;let f=(keys.has('KeyW')||keys.has('ArrowUp')?1:0)-(keys.has('KeyS')||keys.has('ArrowDown')?1:0)+joy.y,tr=(keys.has('KeyA')||keys.has('ArrowLeft')?1:0)-(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-joy.x;
 f=clamp(f,-1,1);tr=clamp(tr,-1,1);const run=keys.has('ShiftLeft')||keys.has('ShiftRight')||Math.hypot(joy.x,joy.y)>.88;
 PL.yaw+=tr*(PL.fly?1.6:2.3)*dt;const top=(PL.fly?17+3*sc:(run?10:5.5)*(.85+.15*sc))*(PL.walk||1),tsp=f*(f<0?.5:1)*top;PL.speed=lerp(PL.speed,tsp,Math.min(1,dt*(PL.fly?1.8:5)));
 const ox=PL.pos.x,oz=PL.pos.z;PL.pos.x+=Math.sin(PL.yaw)*PL.speed*dt;PL.pos.z+=Math.cos(PL.yaw)*PL.speed*dt;const g=gh(PL.pos.x,PL.pos.z);
 if(!PL.fly){const lim=g<WATER-.4*sc;PL.pos.y=lim?WATER-.38*sc:g;if(lim)PL.speed*=.97;
  playerPush(d,sc,PL.pos.y+.6*sc);
  if(Math.abs(gh(PL.pos.x,PL.pos.z)-g)>2.2){PL.pos.x=ox;PL.pos.z=oz}}
 else{const up=(keys.has('KeyR')||hold.up?1:0)-(keys.has('KeyF')||keys.has('KeyQ')||hold.dn?1:0);PL.vy=lerp(PL.vy,PL.landing?-11:up*9,Math.min(1,dt*3));PL.pos.y+=PL.vy*dt;
  const minY=Math.max(g,WATER)+1.1*sc;if(PL.pos.y<minY){PL.pos.y=minY;if(PL.landing||PL.vy<-6){PL.fly=false;PL.landing=false;PL.pos.y=Math.max(g,WATER-.38*sc);AU.hit()}else PL.vy=Math.max(PL.vy,0)}PL.pos.y=Math.min(PL.pos.y,110);playerPush(d,sc,PL.pos.y+.7*sc)}
 d.mode=PL.fly?'fly':'idle';d.spd=PL.fly?0:Math.min(1,Math.abs(PL.speed)/10);d.pitch=PL.fly?clamp(-PL.vy*.045,-.45,.45):0;d.bank=lerp(d.bank,PL.fly?-tr*.45:0,Math.min(1,dt*4));d.flapRate=PL.fly?clamp(PL.vy/8,0,1)+(PL.speed<4?.6:0):0;
 d.root.position.copy(PL.pos);d.root.rotation.y=PL.yaw;PL.sh.position.set(PL.pos.x,Math.max(g,WATER)+.06,PL.pos.z);PL.sh.scale.setScalar(d.len*.55*clamp(1-(PL.pos.y-g)/30,.3,1));
 const dr=D(),mx=maxHp();if(dr.hp<mx)dr.hp=Math.min(mx,dr.hp+mx*.02*dt);
 if(Math.hypot(PL.pos.x,PL.pos.z)<4.5&&!PL.fly&&SAVE.stall.some(s=>s.hp<maxHp(s)-1)){for(const s of SAVE.stall)s.hp=maxHp(s);toast('Am Nest ausgeruht – alle Drachen sind wieder fit');fx.ring(V(0,2.6,0),'#9ff0ff',4)}
 PL.ward=Math.max(0,PL.ward-dt);if(!PL.drag)PL.camYaw*=Math.exp(-dt*(Math.abs(PL.speed)>1?1.6:.25));
 const dist=6+d.len*1.15+(PL.fly?5:0),tgt=PL.pos.clone().add(V(0,d.h*.9+.4,0)),cy=PL.yaw+Math.PI+PL.camYaw,cp=PL.camPitch+(PL.fly?.06:0);
 const want=V(tgt.x+Math.sin(cy)*Math.cos(cp)*dist,tgt.y+Math.sin(cp)*dist,tgt.z+Math.cos(cy)*Math.cos(cp)*dist);want.y=Math.max(want.y,Math.max(gh(want.x,want.z),WATER)+1.3);
 camera.position.lerp(want,1-Math.exp(-dt*6));camera.lookAt(tgt);ghostT-=dt;if(ghostT<=0){ghostT=.12;ghostUpdate(camera.position,tgt)}
 const bi=argmax(samp(PL.pos.x,PL.pos.z).w);if(bi!==PL.bio){if(PL.bio>=0)toast('Du betrittst: '+BIO[bi].n);PL.bio=bi;$('hBio').textContent=BIO[bi].n;if(!SAVE.bio.includes(bi)){SAVE.bio.push(bi);if(SAVE.bio.length>=9)ach('biome')}G.wxT=0}
 $('tFly').textContent=PL.fly?'Landen':'Abheben';document.body.classList.toggle('flying',PL.fly)}
function hudUpdate(full){if(!SAVE)return;const dr=D(),mx=maxHp(),hp=Math.round(dr.hp),r=hp/mx;$('hHp').style.width=(r*100)+'%';$('hHp').style.background=r>.5?'var(--hp)':r>.25?'#e0b03a':'#e04a3a';$('hHpT').textContent=hp+' / '+mx;$('hXp').style.width=(dr.xp/xpNeed(dr.lvl)*100)+'%';
 if(full){$('hName').innerHTML='<i class="eb" style="background:'+EL[dr.el].glow+'"></i>'+esc(dr.name);$('hLv').textContent='Lv '+dr.lvl+' · '+STAGE_N[stageOf(dr.lvl)];$('hGold').textContent=SAVE.gold+' Gold · '+SAVE.fruit+' '+(SAVE.fruit===1?'Frucht':'Früchte')+' · '+SAVE.scales+' Schuppen'+(SAVE.ur?' · '+SAVE.ur+' Urschuppen':'')+(SAVE.eggs.length?' · '+SAVE.eggs.length+' Ei'+(SAVE.eggs.length>1?'er':''):'');
  const pts=skillPts(dr);$('bMenu').dataset.badge=pts>0?pts:'';}}

/* ================= Paket 6: Tag, Nacht, Wetter ================= */
const SKYK=[[0,'#0a1430'],[.2,'#0f1c3e'],[.26,'#e9a37a'],[.32,'#9cc9dc'],[.68,'#9cc9dc'],[.74,'#e58a5c'],[.8,'#13204a'],[1,'#0a1430']];
function skyAt(t){for(let i=0;i<SKYK.length-1;i++){const[a,ca]=SKYK[i],[b,cb]=SKYK[i+1];if(t>=a&&t<=b)return C(ca).lerp(C(cb),(t-a)/(b-a))}return C('#0a1430')}
function wxFor(bi){const slot=Math.floor(Date.now()/150000),L=BIO[bi].wx;return L[Math.floor(hash2(slot,bi,W.seed)*L.length)]}
function dayNight(dt){if(G.mode==='explore'&&!G.paused)G.tod=(G.tod+dt/840)%1;const t=G.tod,day=t>.23&&t<.77;if(!CTX.rule||!['nacht','gewitter','regen','sandsturm'].includes(CTX.rule))CTX.day=day;
 G.wxT-=dt;if(G.wxT<=0&&PL.bio>=0&&G.mode==='explore'){G.wxT=6;const w=wxFor(PL.bio);if(w!==G.wx){G.wx=w;if(w!=='klar')toast('Wetter: '+WX[w].n)}}
 if(G.mode==='explore')CTX.wx=G.wx;
 const sky=skyAt(t),el=Math.sin((t-.25)*TAU),wx=CTX.wx,dark=['gewitter','regen','asche','nebel','sandsturm','schnee'].includes(wx);
 if(wx==='sandsturm')sky.lerp(C('#c9a46a'),.6);else if(wx==='asche')sky.lerp(C('#5a4a44'),.55);else if(dark)sky.lerp(C('#7b8794'),.45);
 if(G.flash>0){G.flash-=dt;sky.lerp(C('#ffffff'),G.flash*2)}
 scene.background.copy(sky);scene.fog.color.copy(sky);const fm=wx==='nebel'?.4:wx==='sandsturm'?.45:wx==='schnee'?.7:wx==='regen'||wx==='gewitter'?.8:1;
 scene.fog.near=W.fogBase[0]*fm;scene.fog.far=W.fogBase[1]*fm;
 const sunK=clamp(el*3,0,1)*(dark?.55:1);sun.intensity=2.1*sunK;hemi.intensity=.3+.85*clamp(el*2+.3,0,1)*(dark?.8:1)+(G.flash>0?G.flash*3:0);moon.intensity=day?0:.5;
 sun.color.set(el<.3?'#ffb07a':'#fff0d4');stars.material.opacity=clamp(-el*3,0,1)*(dark?.2:1);
 const sx=Math.cos((t-.25)*TAU),sy=Math.max(.15,el);sun.position.set(PL.pos.x+sx*90,PL.pos.y+sy*110,PL.pos.z+40);sun.target.position.copy(PL.pos);moon.position.set(PL.pos.x-sx*90,PL.pos.y+80,PL.pos.z-40);moon.target.position.copy(PL.pos);
 stars.position.copy(camera.position);
 // Dorflicht
 let nv=null,nd=1e9;for(const v of VPOS){const d=Math.hypot(v.x-PL.pos.x,v.z-PL.pos.z);if(d<nd){nd=d;nv=v}}vlamp.intensity=!day&&nv&&nd<90?30:0;if(nv)vlamp.position.set(nv.x,nv.y+3,nv.z);
 DECM.mushroom&&(DECM.mushroom.emissiveIntensity=day?.25:1.1);
 const tt=(day?'Tag':'Nacht')+(wx!=='klar'?' · '+WX[wx].n:'');if(G.tt!==tt){G.tt=tt;$('hTime').textContent=tt}
 weatherParticles(dt,wx)}
function weatherParticles(dt,wx){const P=WXP,cam=camera.position,type=G.mode==='explore'||G.mode==='battle'?wx:'klar';if(P.init!==type){P.init=type;P.m.color.set(type==='sandsturm'?'#e2c27e':type==='asche'?'#5f5853':type==='schnee'?'#ffffff':'#bcd6ff');P.m.size=type==='schnee'?.22:type==='regen'||type==='gewitter'?.09:.14;P.m.opacity=type==='klar'||type==='nebel'?0:.8;for(let i=0;i<P.n;i++)P.p[i*3+1]=-9999}
 if(P.m.opacity===0)return;const R=30;
 for(let i=0;i<P.n;i++){const k=i*3;if(P.p[k+1]<cam.y-15||Math.abs(P.p[k]-cam.x)>R||Math.abs(P.p[k+2]-cam.z)>R){P.p[k]=cam.x+(Math.random()-.5)*2*R;P.p[k+1]=cam.y+Math.random()*25-5;P.p[k+2]=cam.z+(Math.random()-.5)*2*R;
   if(type==='regen'||type==='gewitter'){P.v[k]=-2;P.v[k+1]=-26;P.v[k+2]=1}else if(type==='schnee'){P.v[k]=Math.random()-.5;P.v[k+1]=-2.5;P.v[k+2]=Math.random()-.5}else if(type==='sandsturm'){P.v[k]=16+Math.random()*6;P.v[k+1]=-1+Math.random()*2;P.v[k+2]=5}else{P.v[k]=.3;P.v[k+1]=-1.4;P.v[k+2]=.2}}
  P.p[k]+=P.v[k]*dt;P.p[k+1]+=P.v[k+1]*dt;P.p[k+2]+=P.v[k+2]*dt}
 P.s.geometry.attributes.position.needsUpdate=true;
 if(type==='gewitter'&&Math.random()<dt*.12){G.flash=.35;setTimeout(()=>AU.thunder(),300+Math.random()*900)}}

/* ================= Wilde Drachen ================= */
const WILD=[],DEF=new Map();
function addWild(s){const d=new Dragon(s.el,stageOf(s.lvl),s.seed,{shiny:s.shiny}),y=Math.max(gh(s.x,s.z),WATER);scene.add(d.root);const w={...s,d,pos:V(s.x,y,s.z),home:V(s.x,0,s.z),tgt:V(s.x,0,s.z),tm:0,yaw:s.seed%628/100,ward:0,rng:mulberry(s.seed),sh:mkShadow(),fly:s.el==='sturm',lab:document.createElement('div'),sk:autoSkills(s.lvl,mulberry(s.seed+1))};
 w.sh.scale.setScalar(d.len*.55);w.lab.textContent=EL[s.el].n+'drache · Lv '+s.lvl+(s.alpha?' · Alpha':'')+(s.shiny?' · schillernd':'');if(s.alpha)w.lab.className='al';if(s.shiny)w.lab.className='sh';$('labels').append(w.lab);WILD.push(w)}
function removeWild(w){w.d.dispose();w.sh.removeFromParent();w.lab&&w.lab.remove();const i=WILD.indexOf(w);if(i>=0)WILD.splice(i,1)}
function manageWild(){const now=performance.now(),night=!CTX.day;for(const ch of W.chunks.values())for(const s of ch.sp){if(WILD.some(w=>w.key===s.key)||(DEF.get(s.key)||0)>now)continue;if(Math.hypot(s.x-PL.pos.x,s.z-PL.pos.z)<100&&WILD.length<10){const s2={...s};if(night&&hash2(s.seed,Math.floor(Date.now()/600000))<.25)s2.el='schatten';addWild(s2)}}
 for(const w of[...WILD]){if(BT.w===w)continue;if(Math.hypot(w.pos.x-PL.pos.x,w.pos.z-PL.pos.z)>140||!W.chunks.has(w.ck))removeWild(w)}}
function updWild(w,dt){const d=w.d;w.ward=Math.max(0,w.ward-dt);w.tm-=dt;let tx=w.tgt.x,tz=w.tgt.z;const pd=Math.hypot(PL.pos.x-w.pos.x,PL.pos.z-w.pos.z),chase=w.alpha&&pd<16&&PL.ward<=0&&!PL.fly&&w.ward<=0;if(chase){tx=PL.pos.x;tz=PL.pos.z}
 if(pd<30&&!w.seen){w.seen=1;bookMark(w.el,stageOf(w.lvl),'s');if(w.shiny&&!SAVE.shinySeen){SAVE.shinySeen=1;ach('shiny');toast('Ein schillernder Drache!')}}
 if(w.tm<=0&&!chase){if(w.rng()<.4){w.tgt.copy(w.pos);w.tm=2+w.rng()*3}else{const a=w.rng()*TAU,r=4+w.rng()*12;w.tgt.set(w.home.x+Math.cos(a)*r,0,w.home.z+Math.sin(a)*r);w.tm=4+w.rng()*4}}
 const dx=tx-w.pos.x,dz=tz-w.pos.z,dist=Math.hypot(dx,dz),sp=chase?3.6:1.6;let mvd=0;
 if(dist>.6){w.yaw=angLerp(w.yaw,Math.atan2(dx,dz),dt*2.5);const v=Math.min(sp*dt,dist),nx=w.pos.x+Math.sin(w.yaw)*v,nz=w.pos.z+Math.cos(w.yaw)*v,ng=gh(nx,nz);if(ng>WATER+.2||w.fly||w.el==='wasser'){w.pos.x=nx;w.pos.z=nz;mvd=1}else{w.tgt.copy(w.home);w.tm=3}}
 if(mvd&&solidPush(w.pos,.35*d.S+.25,w.fly?w.pos.y+.5:gh(w.pos.x,w.pos.z)+.5)){w.stuck=(w.stuck||0)+dt;if(w.stuck>1.2){w.stuck=0;w.tm=0}}
 const g=gh(w.pos.x,w.pos.z);w.pos.y=w.fly?Math.max(g,WATER)+3.5+.6*Math.sin(d.t*1.2):Math.max(g,WATER-.35*d.S);
 d.mode=w.fly?'fly':'idle';d.spd=mvd?(chase?.75:.32):0;d.flapRate=.3;d.root.position.copy(w.pos);d.root.rotation.y=w.yaw;w.sh.position.set(w.pos.x,Math.max(g,WATER)+.06,w.pos.z);if(pd<110)d.update(dt)}
function updLairs(force){for(const L of LAIR){const near=Math.hypot(L.x-PL.pos.x,L.z-PL.pos.z)<150,dead=!!SAVE.boss[L.el],aw=dead&&wakeReady(L);L.tro.visible=dead;
 if(L.d&&BT.w!==L&&!!L.dAw!==aw){L.d.dispose();L.d=null;L.sh.removeFromParent();L.lab.remove();L.lab=null}
 if(near&&(!dead||aw)&&!L.d){L.dAw=aw;L.d=new Dragon(L.el,5,hashStr(L.n),{scale:aw?1.55:1.35,leg:aw});L.d.sleep=1;L.d.root.position.copy(L.pos);L.yaw=hash2(L.x|0,L.z|0)*TAU;L.d.root.rotation.y=L.yaw;scene.add(L.d.root);L.sh=mkShadow();L.sh.scale.setScalar(L.d.len*.55);L.sh.position.set(L.x,L.y+.35,L.z);
  L.lab=document.createElement('div');L.lab.className='bo';L.lab.textContent=aw?'Erwacht: '+L.n+' · Lv '+wakeLvl(L):'Hort: '+L.n+' · Lv '+L.lvl;$('labels').append(L.lab)}
 else if((!near||(dead&&!aw))&&L.d&&BT.w!==L){L.d.dispose();L.d=null;L.sh.removeFromParent();L.lab.remove();L.lab=null}}}
const labelOf=(o,h)=>{if(!o.lab)return;const p=o.pos.clone().add(V(0,h,0)),dd=camera.position.distanceTo(p),v=p.project(camera),vis=G.mode==='explore'&&dd<(o.lair||o.far?70:34)&&v.z<1;o.lab.style.display=vis?'block':'none';if(vis){o.lab.style.left=((v.x+1)/2*innerWidth)+'px';o.lab.style.top=((1-v.y)/2*innerHeight)+'px'}};
function labels(){if(MERCH.o)labelOf(MERCH.o,3.4);for(const w of WILD)labelOf(w,w.d.h*1.25+.6);for(const L of LAIR)if(L.d)labelOf(L,L.d.h*1.1+1);
 for(const v of VPOS){const q=QUESTS.find(x=>x.v===v.id),s=(SAVE.q[q.id]||{}).st,job=SAVE.jobs[v.id];v.spr.material=s==='geloest'||(job&&job.have>=job.n)?MARK['?']:!s?MARK['!']:MARK['$'];v.spr.visible=Math.hypot(v.x-PL.pos.x,v.z-PL.pos.z)<120}}
function checkEncounter(){if(PL.ward>0)return;for(const w of WILD){if(w.ward>0)continue;const dist=Math.hypot(w.pos.x-PL.pos.x,w.pos.z-PL.pos.z),r=1.6+(w.d.len+PL.d.len)*.28;if(dist<r&&Math.abs(PL.pos.y-w.pos.y)<4.5){BT.start({w,kind:'wild'});return}}}

/* ================= Interaktion: Dorf, Questort, Hort, Hindernis ================= */
function nearest(){if(STAR.t>0)return{k:'star',t:'Sternschnuppe! Schnell etwas wünschen'};if(PL.fly)return null;let best=null,bd=1e9;const P=PL.pos,c=(d,o)=>{if(d<bd){bd=d;best=o}};
 for(const v of VPOS){const d=Math.hypot(v.npcP.x-P.x,v.npcP.z-P.z);if(d<6)c(d,{k:'npc',v,t:'Sprechen: '+v.npc})}
 for(const id in QPOS){const Q=QPOS[id],st=(SAVE.q[id]||{}).st;if(st!=='auf')continue;const d=Math.hypot(Q.x-P.x,Q.z-P.z);if(d<9)c(d,{k:'site',id,t:'Questort: '+Q.q.t})}
 for(const L of LAIR){const aw=SAVE.boss[L.el]&&wakeReady(L);if(SAVE.boss[L.el]&&!aw)continue;const d=Math.hypot(L.x-P.x,L.z-P.z);if(d<14)c(d,{k:'lair',L,t:aw?'Erwachter Urdrache: '+L.n:'Hort: '+L.n+' herausfordern'})}
 for(const ch of W.chunks.values()){for(const o of ch.ob){const d=Math.hypot(o.x-P.x,o.z-P.z);if(d<5.5)c(d,{k:'obst',o,ch,t:OBST[o.type].n+': Elementkraft einsetzen'})}for(const o of(ch.chests||[])){const d=Math.hypot(o.x-P.x,o.z-P.z);if(d<3.8)c(d,{k:'chest',o,ch,t:'Schatztruhe öffnen'})}}
 for(const st of STALLS){const d=Math.hypot(st.x-P.x,st.z-P.z);if(d<6)c(d,{k:'stall',t:st.n+': Drachen wechseln'})}
 for(const g of BUILT.values()){const s=g.userData.site;if(s.t!=='sleep')continue;const d=Math.hypot(s.x-P.x,s.z-P.z);if(d<5)c(d,{k:'sleep',s,t:s.n+': ausruhen'})}
 if(MERCH.o){const d=Math.hypot(MERCH.o.x-P.x,MERCH.o.z-P.z);if(d<5)c(d,{k:'merch',t:'Wandernder Händler: handeln'})}
 {const t=campTarget();if(t&&t.r){const d=Math.hypot(t.x-P.x,t.z-P.z);if(d<9)c(d-15,{k:'ruin',R:t.r,t:t.r.n+' untersuchen'})}}
 if(EV.cur&&EV.cur.k==='raid'){const v=EV.cur.v,d=Math.hypot(v.x-P.x,v.z-P.z);if(d<16)c(d-20,{k:'raid',t:v.n+' verteidigen'})}
 {const d=Math.hypot(P.x,P.z);if(d<5)c(d+1,{k:'nest',t:'Nest ausbauen'})}{const d=Math.hypot(TWP[0]-P.x,TWP[1]-P.z);if(d<6.5)c(d,{k:'tower',t:'Drachenturm betreten'})}for(const u of NESTUP){if(!SAVE.nest[u.id]||!u.act)continue;const d=Math.hypot(u.pos[0]-P.x,u.pos[1]-P.z);if(d<u.ar)c(d,{k:'nup',u,t:u.act})}
 return best}
function interact(){const n=PL.near;if(!n||G.mode!=='explore'||G.paused)return;AU.init();if(n.k==='npc')talk(n.v);else if(n.k==='site')siteDlg(n.id);else if(n.k==='lair')lairDlg(n.L);else if(n.k==='obst')obstUse(n.o,n.ch);else if(n.k==='stall')panStall();else if(n.k==='sleep')sleepDlg(n.s);else if(n.k==='chest')openChest(n.o,n.ch);else if(n.k==='merch')merchDlg();else if(n.k==='star')wishDlg();else if(n.k==='nest')panNest();else if(n.k==='tower')panTower();else if(n.k==='raid')raidDlg();else if(n.k==='ruin')ruinAct(n.R);else if(n.k==='nup')u_act(n.u)}
function dlg(title,html,btns){G.paused=true;$('dT').textContent=title;$('dX').innerHTML=html;$('dB').innerHTML='';for(const b of btns){const e=document.createElement('button');e.textContent=b.t;if(b.cls)e.className=b.cls;if(b.dis)e.disabled=true;e.onclick=()=>{AU.click();ov('dlg',false);if(G.mode==='explore'&&!$('pan').classList.contains('on'))G.paused=false;b.fn&&b.fn()};$('dB').append(e)}ov('dlg',true)}
const repName=v=>v>=50?'Held':v>=25?'Freund':v>=10?'Bekannter':'Fremder';
function needOk(n){if(!n)return true;if(n.fruit)return SAVE.fruit>=n.fruit;if(n.gold)return SAVE.gold>=n.gold;if(n.clan)return SAVE.rep.clan>=n.clan;if(n.dorf)return SAVE.rep.dorf>=n.dorf;return true}
function waysHTML(q){const w=q.ways,k=D().el;return '<ul class="ways"><li><b>Kampf:</b> '+esc(w.kampf.t)+' (Gegner Lv '+w.kampf.foe.lvl+')</li><li><b>Elementkraft:</b> '+esc(w.kraft.t)+' – mit einem '+w.kraft.els.map(e=>EL[e].n+'drachen').join(' oder ')+(w.kraft.els.includes(k)?' <span class="up">passt!</span>':'')+'</li><li><b>Gespräch:</b> '+esc(w.rede.t)+(needOk(w.rede.need)?' <span class="up">möglich</span>':'')+'</li></ul>'}
function talk(v){const q=QUESTS.find(x=>x.v===v.id),S=SAVE.q[q.id]||{},job=SAVE.jobs[v.id];
 if(!S.st)return dlg(v.npc,'<p>'+esc(q.intro)+'</p><p><b>'+esc(q.t)+'</b> – es gibt drei Wege:</p>'+waysHTML(q),[{t:'Ich helfe!',cls:'pri',fn:()=>{SAVE.q[q.id]={st:'auf'};SAVE.track='q:'+q.id;toast('Quest angenommen: '+q.t);persist()}},{t:'Handeln',fn:()=>shop(v)},{t:'Später',fn:null}]);
 if(S.st==='auf')return dlg(v.npc,'<p>Hast du schon nach dem Rechten gesehen? Der Questort ist auf deinem Kompass markiert.</p>'+waysHTML(q),[{t:'Bin unterwegs',cls:'pri',fn:()=>{SAVE.track='q:'+q.id}},{t:'Handeln',fn:()=>shop(v)}]);
 if(S.st==='geloest'){const r=WAYREW[S.way],xp=Math.round(r.xp*q.tier);SAVE.q[q.id].st='fertig';SAVE.gold+=r.gold*q.tier;SAVE.rep.dorf+=r.dorf;SAVE.rep.clan+=r.clan;if(r.fruit)SAVE.fruit+=r.fruit;SAVE.stats.quests++;SAVE.stats.ways[S.way]=1;
  const ups=giveXp(D(),xp);ach('quest1');if(SAVE.stats.quests>=6)ach('quest6');if(Object.keys(SAVE.stats.ways).length>=3)ach('wege3');if(SAVE.track==='q:'+q.id)SAVE.track=null;AU.fanfare();hudUpdate(true);persist();
  return dlg(v.npc,'<p>'+esc(q.done)+'</p><p class="rew">+'+xp+' Erfahrung · +'+r.gold*q.tier+' Gold'+(r.fruit?' · +'+r.fruit+' Drachenfrüchte':'')+' · Ruf im Dorf +'+r.dorf+' · Ruf bei den Drachen +'+r.clan+'</p>'+(ups?'<p>'+esc(D().name)+' erreicht Level '+D().lvl+'!</p>':''),[{t:'Gern geschehen',cls:'pri',fn:()=>evolveCheck()}])}
 shop(v)}
function siteDlg(id){const Q=QPOS[id],q=Q.q,w=q.ways,el=D().el,canK=w.kraft.els.includes(el),canR=needOk(w.rede.need);
 dlg(q.t,'<p>'+esc(q.intro)+'</p>',[{t:'Kampf: '+w.kampf.t,cls:'pri',fn:()=>{const f=w.kampf.foe;BT.start({kind:'quest',foe:{name:(f.alpha?'Alpha-':'')+EL[f.el].n+'drache',el:f.el,lvl:f.lvl,alpha:f.alpha,hpMul:f.alpha?1.2:1},onWin:()=>solve(id,'kampf')})}},
  {t:canK?'Kraft: '+D().name+' '+w.kraft.how:'Kraft: braucht '+w.kraft.els.map(e=>EL[e].n).join(' oder '),dis:!canK,fn:()=>kraftAnim(Q,el).then(()=>solve(id,'kraft'))},
  {t:'Gespräch: '+w.rede.t,dis:!canR,fn:()=>{const n=w.rede.need;if(n.fruit)SAVE.fruit-=n.fruit;if(n.gold)SAVE.gold-=n.gold;solve(id,'rede')}},{t:'Zurück',fn:null}])}
async function kraftAnim(Q,el){G.paused=true;const d=PL.d,t={chest:()=>V(Q.x,Q.y+1.5,Q.z)};PL.yaw=Math.atan2(Q.x-PL.pos.x,Q.z-PL.pos.z);d.root.rotation.y=PL.yaw;d.play('big',1.5,{dist:0});AU.roar(d);await wait(500);fx.stream(el,d,t,.8);AU.el(el,1);await wait(700);fx.burst(el,t.chest(),60,2);fx.ring(V(Q.x,Q.y,Q.z),EL[el].glow,5);await wait(600);G.paused=false}
function solve(id,way){SAVE.q[id]={st:'geloest',way};siteMesh(id);const v=VIL.find(x=>x.id===QPOS[id].q.v);toast('Geschafft! Kehre zu '+v.npc+' nach '+v.n+' zurück.');SAVE.track='v:'+v.id;hudUpdate(true);persist()}
function allBoss(){return BOSS.every(b=>SAVE.boss[b.el])}
function wakeReady(L){return allBoss()&&SAVE.wakeT[L.el]!==today()}
function wakeLvl(L){return Math.max(L.lvl+5,D().lvl+3)}
function wakeDlg(L){const lv=wakeLvl(L),first=!SAVE.wake[L.el],e2=WAKE[L.el];
 dlg('Erwacht: '+L.n,'<p>'+esc(L.n)+' ist in seiner Urzeit-Gestalt zurückgekehrt (Lv '+lv+'). Er ist viel stärker als beim ersten Kampf.</p><p><b>Vorsicht:</b> Bei halben Lebenspunkten nimmt er eine zweite Gestalt an und wechselt sein Element zu <b>'+EL[e2].n+'</b>. Wechsle dann am besten deinen Drachen.</p><p>Belohnung: '+(first?'<b>ein Boss-Ei</b> mit einem legendären Jungdrachen, 3 Urschuppen':'1 Urschuppe')+', viel Erfahrung und Gold. Danach ruht er bis morgen.</p>',
  [{t:'Herausfordern',cls:'pri',fn:()=>{L.d.sleep=0;BT.start({w:L,kind:'boss',wake:1,foe:{name:L.n+' (erwacht)',el:L.el,lvl:lv,boss:1,hpMul:WAKE_HP,atkMul:WAKE_ATK}})}},{t:'Lieber nicht',fn:null}])}
function lairDlg(L){if(SAVE.boss[L.el])return wakeDlg(L);dlg('Hort: '+L.n,'<p>Hier schläft '+esc(L.n)+', ein uralter '+EL[L.el].n+'drache (Lv '+L.lvl+'). Bossdrachen haben deutlich mehr Lebenspunkte und setzen ihre stärksten Angriffe gern ein.</p><p>Wenn du ihn besiegst, gibt es reiche Beute und eine legendäre Sammelkarte.</p>',[{t:'Herausfordern',cls:'pri',fn:()=>{L.d.sleep=0;BT.start({w:L,kind:'boss',foe:{name:L.n,el:L.el,lvl:L.lvl,boss:1,hpMul:1.6,atkMul:1}})}},{t:'Lieber nicht',fn:null}])}
async function obstUse(o,ch){const T=OBST[o.type],el=D().el;if(!T.els.includes(el))return dlg(T.n,'<p>Hier kommst du nur mit einem '+T.els.map(e=>EL[e].n+'drachen').join(' oder ')+' weiter. Wechsle im Drachen-Stall den Drachen – oder zähme einen passenden.</p>',[{t:'Verstanden',cls:'pri'}]);
 await kraftAnim({x:o.x,y:o.m.position.y,z:o.z},el);o.m.removeFromParent();ch.ob.splice(ch.ob.indexOf(o),1);SAVE.obst[o.key]=1;SAVE.stats.obst++;if(SAVE.stats.obst>=5)ach('hind5');
 const g=10+5*o.lvl+Math.floor(Math.random()*15),fr=Math.random()<.35,ups=giveXp(D(),15*o.lvl+10);SAVE.gold+=g;if(fr)SAVE.fruit++;fx.burst('gold',V(o.x,o.m.position.y+1.5,o.z),40,1.4);AU.coin();toast('Schatz gefunden: '+g+' Gold'+(fr?' und eine Drachenfrucht':''));hudUpdate(true);persist();if(ups)evolveCheck()}
function giveXp(dr,x,quiet){dr.xp+=x;let ups=0;while(dr.xp>=xpNeed(dr.lvl)){dr.xp-=xpNeed(dr.lvl);dr.lvl++;ups++}if(ups){dr.hp=Math.min(maxHp(dr),dr.hp+Math.round(maxHp(dr)*.35));if(!quiet)toast(dr.name+' erreicht Level '+dr.lvl+(skillPts(dr)>0?' – neuer Fähigkeitspunkt!':''))}checkStallAch();return ups}
async function evolveCheck(){const dr=D(),ns=stageOf(dr.lvl);if(PL.d&&ns!==PL.d.stage){fx.ring(PL.pos,EL[dr.el].glow,PL.d.len);fx.burst(dr.el,PL.d.chest(),60,1.6);AU.el(dr.el,1);await wait(500);placePlayerDragon();PL.d.play('roar',1.6);AU.roar(PL.d);toast(dr.name+' wächst: '+STAGE_N[ns]+'!');bookMark(dr.el,ns,'t')}hudUpdate(true)}
function compass(){const tr=SAVE.track;let tx,tz,n;if(!tr){$('comp').style.display='none';return}const[k,id]=tr.split(':');
 if(k==='q'){const Q=QPOS[id];if(!Q)return;tx=Q.x;tz=Q.z;n=Q.q.t}else if(k==='v'){const v=VPOS.find(x=>x.id===id);tx=v.x;tz=v.z;n=v.n}else if(k==='b'){const L=LAIR.find(x=>x.el===id);tx=L.x;tz=L.z;n='Hort: '+L.n}else if(k==='nest'){tx=0;tz=0;n='Nest'}else if(k==='st'){const o=nearestOf(STALLS);tx=o.x;tz=o.z;n=o.n}else if(k==='home'){const h=SAVE.home||[0,0];tx=h[0];tz=h[1];n='Rückkehrpunkt'}
 else if(k==='sp'||k==='sl'){const L=sitesNear(PL.pos.x,PL.pos.z,500).filter(o=>o.t===(k==='sp'?'spring':'sleep'));if(!L.length){$('comp').style.display='none';return}const o=nearestOf(L);tx=o.x;tz=o.z;n=o.n}else if(k==='m'){if(!MERCH.o){SAVE.track=null;return}tx=MERCH.o.x;tz=MERCH.o.z;n='Händler'}else if(k==='kap'){const t=campTarget();if(!t){SAVE.track=null;$('comp').style.display='none';return}tx=t.x;tz=t.z;n=t.n}else if(k==='ev'){const t=evTarget();if(!t){SAVE.track=null;$('comp').style.display='none';return}tx=t.x;tz=t.z;n=t.n}
 const dx=tx-PL.pos.x,dz=tz-PL.pos.z,dist=Math.hypot(dx,dz),cy=Math.atan2(camera.position.x-PL.pos.x,camera.position.z-PL.pos.z)+Math.PI,a=Math.atan2(dx,dz)-cy;
 $('comp').style.display='flex';$('compA').style.transform='rotate('+(-a)+'rad)';$('compT').textContent=n+' · '+Math.round(dist)+' m'}

/* ================= Paket 4: Kampf ================= */
const STXT={burn:n=>n+' brennt!',freeze:n=>n+' ist eingefroren!',fimm:n=>n+' ist noch gegen Kälte abgehärtet.',veil:n=>n+' ist vom Sandschleier geblendet.',slow:n=>n+' steckt im Treibsand fest.',charge:n=>n+' ist elektrisch geladen!',evade:n=>n+' reitet auf dem Rückenwind.',armor:n=>n+' härtet die Felsenhaut.',stealth:n=>n+' verschwimmt im Schatten.',cure:n=>'Der Brand von '+n+' ist gelöscht.'};
const BT={on:false,busy:false,w:null,cam:V(),look:V()};
function stChips(f){const s=f.st,o=[];if(s.burn)o.push('Brand '+s.burn);if(s.frozen)o.push('Eingefroren');if(s.veil)o.push('Geblendet '+s.veil);if(s.evade)o.push('Rückenwind '+s.evade);if(s.slow)o.push('Treibsand '+s.slow);if(s.charged)o.push('Geladen');if(s.armor)o.push('Panzer ×'+s.armor);if(s.stealth)o.push('Getarnt');if(f.boss)o.push('Boss');return o.map(x=>'<i>'+x+'</i>').join('')}
function fpanel(el,f,hp,showEn){const mx=f.maxHp,r=hp/mx;el.innerHTML='<div class="nm"><b><i class="eb" style="background:'+EL[f.el].glow+'"></i>'+esc(f.name)+'</b><span>Lv '+f.lvl+' · '+EL[f.el].n+(f.el2?'/'+EL[f.el2].n:'')+'</span></div><div class="bar hp"><i style="width:'+(r*100)+'%;background:'+(r>.5?'var(--hp)':r>.25?'#e0b03a':'#e04a3a')+'"></i><em>'+Math.round(hp)+' / '+mx+'</em></div>'+(showEn?'<div class="bar en"><i style="width:'+f.en+'%"></i></div>':'')+'<div class="sts">'+stChips(f)+'</div>'}
function bhud(){fpanel($('fpP'),BT.pf,BT.hp.p,1);fpanel($('fpE'),BT.ef,BT.hp.e,0);$('benv').textContent=(CTX.day?'Tag':'Nacht')+(CTX.wx!=='klar'?' · '+WX[CTX.wx].n:'')+(BT.kind==='turnier'?' · Turnier, Runde '+(BT.tr.i+1)+' von 4':'')+(BT.kind==='turm'?' · Drachenturm, Etage '+TOWER.f+' von 50':'')+(CTX.rule?' · '+DAILY_RULES.find(r=>r.id===CTX.rule).n:'');$('benv').title=envText().join(' · ')}
function renderMoves(){const p=BT.pf,e=BT.ef;$('moves').innerHTML=MOVES[p.el].map((b,i)=>{const m=mv(p,i),ok=usable(p,i)&&!BT.busy,t=m.self?1:tm(m.el?p.el:'neutral',e.el),why=p.cd[i]>0?'noch '+p.cd[i]+' Runde'+(p.cd[i]>1?'n':''):m.cost>p.en?'zu wenig Energie':'';
  return '<button class="mv" data-i="'+i+'"'+(ok?'':' disabled')+' style="background:'+(m.el?EL[p.el].glow+'2e':'rgba(255,255,255,.08)')+'"><b>'+m.name+'</b><small>'+(m.cost?m.cost+' Energie':'kostenlos')+(m.eff?' · '+EFFTXT[m.eff]:'')+(m.pow?' · Stärke '+m.pow:'')+(t>1?' · <span class="up">stark</span>':t<1?' · <span class="dn">schwach</span>':'')+(why?' · '+why:'')+'</small></button>'}).join('');
 $('bFlee').disabled=BT.busy||BT.kind!=='wild';$('bSw').disabled=BT.busy||!swapOpts().length;$('bFruit').disabled=BT.busy||SAVE.fruit<1||p.hp>=p.maxHp;$('bFruit').textContent='Drachenfrucht ('+SAVE.fruit+')'}
const bmsg=t=>{$('bmsg').textContent=t};
function tempFoe(f){const d=new Dragon(f.el,f.stage||stageOf(f.lvl),hashStr(f.name+f.lvl),{look:f.look,shiny:f.shiny,scale:f.scale,el2:f.el2,leg:f.leg,eq:f.eq});scene.add(d.root);return{d,pos:PL.pos.clone().add(V(Math.sin(PL.yaw)*8,0,Math.cos(PL.yaw)*8)),yaw:0,sh:mkShadow(),temp:1,el:f.el,lvl:f.lvl}}
BT.start=async function(o){if(this.on)return;ghostClear();this.phase2=false;this.phI=0;G.mode='battle';this.on=true;this.swapped=0;this.busy=true;this.kind=o.kind;this.o=o;PL.fly=false;PL.landing=false;PL.speed=0;PL.vy=0;
 const w=o.w||tempFoe(o.foe);this.w=w;const pd=PL.d,ed=w.d;pd.mode='idle';pd.spd=0;pd.acts=[];pd.fainted=0;ed.mode='idle';ed.spd=0;ed.acts=[];ed.sleep=0;w.fly=false;
 const dr=D();this.pf=fighter(dr);const fo=o.foe||{name:(w.alpha?'Alpha-':'')+(w.shiny?'Schillernder ':'')+EL[w.el].n+'drache',el:w.el,lvl:w.lvl,hpMul:w.alpha?1.2:1};
 this.ef=fighter({name:fo.name,el:fo.el,el2:fo.el2,lvl:fo.lvl,sk:fo.sk||w.sk||autoSkills(fo.lvl,Math.random),look:fo.look,leg:fo.leg,eq:fo.eq},{hpMul:fo.hpMul,atkMul:fo.atkMul,boss:fo.boss,full:1});
 if(o.ehp)this.ef.hp=Math.min(this.ef.maxHp,o.ehp);this.hp={p:this.pf.hp,e:this.ef.hp};bookMark(fo.el,ed.stage,'s');
 let dir=V(w.pos.x-PL.pos.x,0,w.pos.z-PL.pos.z);if(dir.lengthSq()<.01)dir.set(Math.sin(PL.yaw),0,Math.cos(PL.yaw));dir.normalize();
 const dist=(pd.len+ed.len)*.48+1.2,a=PL.pos.clone();a.y=Math.max(gh(a.x,a.z),WATER-.38*pd.S);const b=w.lair?w.pos.clone():a.clone().addScaledVector(dir,dist);if(!w.lair)b.y=Math.max(gh(b.x,b.z),WATER-.38*ed.S);
 if(w.lair){a.copy(b).addScaledVector(dir,-dist);a.y=Math.max(gh(a.x,a.z),WATER-.38*pd.S)}
 PL.pos.copy(a);w.pos.copy(b);PL.yaw=Math.atan2(dir.x,dir.z);w.yaw=PL.yaw+Math.PI;pd.root.position.copy(a);pd.root.rotation.y=PL.yaw;ed.root.position.copy(b);ed.root.rotation.y=w.yaw;w.sh.position.set(b.x,b.y+.06,b.z);w.sh.scale.setScalar(ed.len*.55);
 const mid=a.clone().lerp(b,.5),side=V(dir.z,0,-dir.x),sz=Math.max(pd.len,ed.len),cd=(dist*.7+sz*.95+2.6)*(camera.aspect<1?Math.pow(.8/camera.aspect,.8):1);let best=null;
 for(const s of[1,-1]){const c=mid.clone().addScaledVector(side,s*cd).addScaledVector(dir,-dist*.15);const g=Math.max(gh(c.x,c.z),WATER);if(!best||g<best.g)best={c,g}}
 this.cam.copy(best.c);this.cam.y=Math.max(best.g+1.5,mid.y+1.2+sz*.35);this.look.copy(mid);this.look.y+=Math.max(pd.h,ed.h)*.55;
 for(const x of WILD)if(x.lab)x.lab.style.display='none';for(const L of LAIR)if(L.lab)L.lab.style.display='none';clearArena(mid,this.cam,dist*.5+sz*.6+2);
 show('bhud');bhud();renderMoves();bmsg(o.kind==='boss'?fo.name+' erwacht und erhebt sich!':o.kind==='wild'?'Ein wilder '+fo.name+' (Lv '+fo.lvl+') stellt sich dir in den Weg!':fo.name+' (Lv '+fo.lvl+') tritt gegen dich an!');
 ed.play('roar',1.3);AU.roar(ed);await wait(1100);pd.play('roar',1.1);AU.roar(pd);await wait(950);this.busy=false;renderMoves();bmsg('Was soll '+dr.name+' tun?')};
const HID=[],ZERO=new THREE.Matrix4().makeScale(0,0,0);
function clearArena(mid,cam,r){const seg=(px,pz)=>{const ax=cam.x,az=cam.z,bx=mid.x-ax,bz=mid.z-az,t=clamp(((px-ax)*bx+(pz-az)*bz)/(bx*bx+bz*bz),0,1);return Math.hypot(px-ax-bx*t,pz-az-bz*t)};
 const hide=(o,x,z)=>{if(o.visible&&(Math.hypot(x-mid.x,z-mid.z)<r+4||seg(x,z)<5)){o.visible=false;HID.push([o])}};for(const id in QPOS)hide(QPOS[id].g,QPOS[id].x,QPOS[id].z);for(const ch of W.chunks.values())for(const o of ch.ob)hide(o.m,o.x,o.z);
 for(const c of CRITS)hide(c.root,c.pos.x,c.pos.z);for(const g of BUILT.values())hide(g,g.position.x,g.position.z);if(MERCH.o)hide(MERCH.o.m,MERCH.o.x,MERCH.o.z);for(const ch of W.chunks.values())for(const o of(ch.chests||[]))hide(o.m,o.x,o.z);
 for(const ch of W.chunks.values())for(const im of ch.dec){const P=im.userData.pts;let c2=0;P.forEach((p,i)=>{if(Math.hypot(p[1]-mid.x,p[2]-mid.z)<r||seg(p[1],p[2])<3.2){im.setMatrixAt(i,ZERO);HID.push([im,i,p[0]]);c2=1}});if(c2)im.instanceMatrix.needsUpdate=true}}
function restoreArena(){for(const[im,i,m]of HID){if(im.isInstancedMesh){im.setMatrixAt(i,m);im.instanceMatrix.needsUpdate=true}else im.visible=true}HID.length=0}
BT.choose=async function(i){if(this.busy||!this.on)return;const p=this.pf,e=this.ef;if(i>=0&&!usable(p,i))return;if(i===-2&&(SAVE.fruit<1))return;AU.init();this.busy=true;renderMoves();let ev;
 if(i===-1){if(Math.random()<(e.el==='sturm'?.5:.75)){bmsg(p.name+' entkommt!');AU.whoosh();await wait(600);return this.end('flee')}
  bmsg('Flucht misslungen!');await wait(800);ev=act(e,p,aiPick(e,p,Math.random),Math.random);if(p.hp>0&&e.hp>0)ev.push(...endRound(p),...endRound(e))}
 else{if(i===-2)SAVE.fruit--;ev=round(p,e,i,aiPick(e,p,Math.random),Math.random)}
 await this.play(ev);if(e.hp<=0&&p.hp>0)return this.end('win');if(p.hp<=0)return this.afterKO();
 if(this.o.wake&&!this.phase2&&e.hp<=e.maxHp*.5)await this.phase();
 if(this.o.phases&&(this.phI||0)<this.o.phases.length&&e.hp<=e.maxHp*(1-((this.phI||0)+1)/(this.o.phases.length+1))){this.phI=(this.phI||0)+1;await this.phase(this.o.phases[this.phI-1])}
 this.busy=false;bhud();renderMoves();bmsg('Was soll '+p.name+' tun?')};
BT.phase=async function(to){const e=this.ef,w=this.w,el2=to||WAKE[e.el],old=w.d;this.phase2=true;bmsg(e.name+' bäumt sich auf …');old.play('roar',1.5);AU.roar(old);await wait(900);
 fx.burst(e.el,old.chest(),60,1.8);const pos=old.root.position.clone(),ry=old.root.rotation.y;old.dispose();w.d=new Dragon(el2,5,hashStr(w.n+'II'),{scale:1.6,leg:1});w.d.root.position.copy(pos);w.d.root.rotation.y=ry;scene.add(w.d.root);w.d.update(0);
 fx.burst(el2,w.d.chest(),70,2);AU.roar(w.d);w.d.play('roar',1.2);e.el=el2;e.cd=[0,0,0,0];e.st={};e.hp=Math.min(e.maxHp,e.hp+Math.round(e.maxHp*.1));this.setHp(e,e.hp);bookMark(el2,5,'s');bhud();renderMoves();
 bmsg(e.name+' nimmt seine zweite Gestalt an – jetzt '+EL[el2].n+'!');await wait(1500)};
BT.dr=function(f){return f===this.pf?PL.d:this.w.d};
BT.setHp=function(f,hp){if(f===this.pf)this.hp.p=hp;else this.hp.e=hp;bhud()};
BT.anim=async function(a,o,f,m){const el=m.el?(m.elx||f.el):'neutral',gap=Math.max(0,a.root.position.distanceTo(o.root.position)-(a.len+o.len)*.33);
 if(m.anim==='claw'){a.play('claw',.8,{dist:gap*.85});AU.whoosh();await wait(330);if(el!=='neutral')fx.burst(el,o.chest(),16)}
 else if(m.anim==='breath'){a.play('breath',1.1);AU.el(el);await wait(170);if(el==='stein')fx.boulder(a.mouthPos(),o.chest(),.45);else if(el==='blitz')fx.bolt(a.mouthPos(),o.chest(),.45);else fx.stream(el,a,o,.5);await wait(470)}
 else if(m.anim==='big'){a.play('big',1.5,{dist:gap*.45});AU.roar(a);await wait(560);const t=o.chest();
  if(el==='blitz'){for(let k=0;k<3;k++)fx.bolt(t.clone().add(V((Math.random()-.5)*2,14,(Math.random()-.5)*2)),t,.5)}else if(el==='stein'){fx.boulder(t.clone().add(V(2,12,1)),t,.4);fx.burst('stein',o.root.position,40,1.6)}
  else if(el==='eis')fx.rain('eis',t,70,8,o.len*.4);else if(el==='sturm'||el==='sand')fx.swirl(el,t,90,o.len*.45);else{fx.stream(el,a,o,.45);fx.burst(el,t,40,1.6)}AU.el(el,1);await wait(460)}
 else{a.play('buff',1.1);fx.ring(a.root.position,EL[f.el].glow,a.len*.6);fx.burst(f.el,a.chest(),24,.7);AU.el(f.el);await wait(650)}};
BT.play=async function(ev){for(const x of ev){const d=x.w&&this.dr(x.w),top=()=>d.chest().add(V(0,d.h*.5,0));
 if(x.t==='use'){const o=x.w===this.pf?this.w.d:PL.d;bmsg(x.w.name+' setzt '+x.m.name+' ein!');await this.anim(d,o,x.w,x.m)}
 else if(x.t==='fruit'){bmsg(x.w.name+' frisst eine Drachenfrucht.');d.play('eat',1);await wait(700)}
 else if(x.t==='frozen'){bmsg(x.w.name+' ist eingefroren und kann nicht handeln!');fx.burst('eis',d.chest(),30);AU.el('eis');d.play('hit',.4);await wait(950)}
 else if(x.t==='dmg'){d.play('hit',.5);fx.burst(x.el,d.chest(),18,x.mult>1?1.4:1);AU.hit();num(top(),'−'+x.x,x.crit||x.mult>1?'big':x.mult<1?'weak':'');this.setHp(x.w,x.hp);
  if(x.crit){bmsg('Kritischer Treffer!');await wait(450)}if(x.chain){bmsg('Die Ladung springt über – Kettenblitz!');fx.bolt(d.chest().add(V(0,4,0)),d.chest(),.3);await wait(550)}
  if(x.mult>1){bmsg('Sehr effektiv!');await wait(550)}else if(x.mult<1){bmsg('Nicht sehr effektiv …');await wait(550)}else await wait(380)}
 else if(x.t==='thorn'){num(top(),'−'+x.x,'burn');this.setHp(x.w,x.hp);bmsg('Die Dornenhaut verletzt '+x.w.name+'!');await wait(500)}
 else if(x.t==='life'){fx.ring(d.root.position,'#fff2a8',d.len*.7);fx.burst('heal',d.chest(),40,1.2);this.setHp(x.w,x.hp);bmsg(x.w.name+' steht mit letzter Kraft wieder auf – Zweites Leben!');AU.fanfare();await wait(900)}
 else if(x.t==='miss'||x.t==='stealth'){d.play('dodge',.55,{side:Math.random()<.5?1:-1});num(top(),'verfehlt','miss');bmsg(x.t==='stealth'?x.w.name+' ist getarnt – der Angriff geht ins Leere!':'Daneben!');await wait(700)}
 else if(x.t==='heal'){fx.burst('heal',d.chest(),24,.7);num(top(),'+'+x.x,'heal');this.setHp(x.w,x.hp);await wait(550)}
 else if(x.t==='st'){bmsg(STXT[x.s](x.w.name));bhud();await wait(700)}
 else if(x.t==='burn'){fx.burst('feuer',d.chest(),14,.6);num(top(),'−'+x.x,'burn');this.setHp(x.w,x.hp);bmsg(x.w.name+' leidet unter dem Brand.');await wait(650)}
 else if(x.t==='ko'){if(!d.fainted&&!d.acts.some(a=>a.n==='faint')){d.play('faint',1.2);AU.roar(d);bmsg(x.w.name+' ist besiegt!');await wait(1400)}}}
 bhud()};
function result(title,html,btns){return new Promise(r=>{$('rT').textContent=title;$('rX').innerHTML=html;$('rB').innerHTML='';for(const b of btns){const e=document.createElement('button');e.textContent=b.t;if(b.cls)e.className=b.cls;e.onclick=()=>{AU.click();ov('res',false);r(b.v)};$('rB').append(e)}ov('res',true)})}
BT.end=async function(res){const w=this.w,o=this.o,pd=PL.d,dr=D();this.on=false;dr.hp=Math.max(1,this.pf.hp);let txt='',ttl='',joined=null;
 if(res==='win'){let ef=this.ef,mul=o.kind==='boss'?3:o.kind==='turnier'?1.3:1,gain=Math.round(18*ef.lvl*(ef.lvl>=dr.lvl?1.25:1)*(w.alpha?1.6:1)*mul),gold=Math.round((5+3*ef.lvl)*mul*(o.kind==='boss'?4:1));if(o.kind==='training'){gain=Math.round(gain*.6)}if(o.kind==='duel'){gain=Math.round(gain*.5);gold=SAVE.duel.g[o.code]===today()?0:50}
  if(o.kind==='training')gold=0;SAVE.gold+=gold;SAVE.stats.wins++;const ups=giveXp(dr,gain);if(SAVE.nest.train){let n=0;for(const s of SAVE.stall)if(s!==dr){if(giveXp(s,Math.round(gain/3),1))n++}if(n)toast(n+(n>1?' Drachen':' Drache')+' im Stall '+(n>1?'steigen':'steigt')+' durch das Training auf')}bookMark(ef.el,w.d.stage,'b');
  const nw=SAVE.stats.wins;ach('sieg1');if(nw>=10)ach('sieg10');if(nw>=50)ach('sieg50');if(nw>=150)ach('sieg150');if(w.alpha)ach('alpha');if(this.swapped)ach('wechsel');if(!CTX.day)ach('nacht');if(['gewitter','schnee','sandsturm'].includes(CTX.wx))ach('wetter');
  for(const j of Object.values(SAVE.jobs))if(j.el===ef.el&&j.have<j.n)j.have++;
  ttl=o.kind==='boss'?'Der Hort ist dein!':'Sieg!';txt='+'+gain+' Erfahrung · +'+gold+' Gold.'+(ups?' '+esc(dr.name)+' erreicht Level '+dr.lvl+'!':'')+(stageOf(dr.lvl)>pd.stage?' Etwas verändert sich …':'');
  if(o.wake){const first=!SAVE.wake[w.el];SAVE.wake[w.el]=(SAVE.wake[w.el]||0)+1;SAVE.wakeT[w.el]=today();SAVE.ur+=first?3:1;txt+=first?' Dazu 3 Urschuppen und ein Boss-Ei!':' Dazu eine Urschuppe.';if(!first){const rr=Math.random(),k=rr<.2?randItem(3):rr<.8?randItem(2):null;if(k){addItem(k);txt+=' Beute: '+ITEMS[k].n+'!'}}if(first)setTimeout(()=>giveEgg(w.el,{leg:1}),1800);ach('erwacht1');if(BOSS.every(b=>SAVE.wake[b.el]))ach('erwacht8');buildNestUp()}
  else if(o.kind==='boss'){SAVE.boss[w.el]=1;SAVE.fruit+=3;txt+=' Dazu drei Drachenfrüchte und eine legendäre Sammelkarte.';ach('boss1');buildNestUp();if(Object.keys(SAVE.boss).length>=8){ach('boss8');txt+=' Die Erde bebt … die Urdrachen erwachen in ihren Horten!'}}
  if(o.kind==='wild'){DEF.set(w.key,performance.now()+120000);let ch=.3+(SAVE.bait?.25:0)+Math.min(.2,SAVE.rep.clan*.01);if(w.alpha)ch*=.5;if(w.shiny)ch=Math.max(ch,.5);if(SAVE.bait)SAVE.bait--;if(Math.random()<ch&&SAVE.stall.length<12)joined=w}}
 else if(res==='lose'){dr.hp=Math.round(maxHp()*.3);ttl='Niederlage';txt=esc(dr.name)+' ist erschöpft und zieht sich zurück. Mit etwas Ruhe – oder am Nest – kommen die Kräfte zurück.';if(o.w)o.w.ward=8}
 else if(o.w)o.w.ward=6;
 PL.ward=res==='flee'?4:3;
 if(res!=='flee'&&!(o.kind==='turnier'&&res==='win'&&o.tr.i<3)&&o.kind!=='turm'&&!(o.kind==='raid'&&res==='win')){
  const btn=[{t:'Weiter',cls:'pri',v:0}];let extra='';if(joined){extra='<p class="rew">'+esc(this.ef.name)+' möchte sich dir anschließen!</p>';btn.splice(0,1,{t:'In den Stall holen',cls:'pri',v:1},{t:'Freilassen',v:0})}
  if(o.kind==='boss')btn.push({t:'Karte ansehen',v:2});
  const v=await result(ttl,'<p>'+txt+'</p>'+extra+'<div class="bar xp"><i style="width:'+(dr.xp/xpNeed(dr.lvl)*100)+'%"></i></div>',btn);
  if(v===1){const n={id:SAVE.nextId++,name:EL[joined.el].nm+' '+(SAVE.stall.filter(s=>s.el===joined.el).length+1),el:joined.el,lvl:joined.lvl,xp:0,hp:null,sk:joined.sk||[0,0,0],look:null,shiny:joined.shiny?1:0};n.hp=Math.round(maxHp(n)*.5);SAVE.stall.push(n);SAVE.stats.tames++;bookMark(joined.el,stageOf(joined.lvl),'t');ach('zahm1');checkStallAch();toast(n.name+' ist jetzt in deinem Stall')}
  if(v===2)setTimeout(()=>showCard({name:w.n,el:w.el,lvl:w.lvl,sk:[5,5,5],look:null,shiny:0,boss:1}),300)}
 restoreArena();
 if(res==='win'&&(w.temp||o.kind==='wild'||o.kind==='boss')){if(w.temp){w.d.dispose();w.sh.removeFromParent()}else if(o.kind==='boss'){w.d.dispose();w.d=null;w.sh.removeFromParent();w.lab&&w.lab.remove();w.lab=null}else removeWild(w)}
 else if(w.temp){w.d.dispose();w.sh.removeFromParent()}else{w.d.fainted=0;w.d.acts=[];w.tm=0;if(w.lair){w.d.sleep=1;w.d.root.position.copy(w.pos)}}
 pd.fainted=0;pd.acts=[];this.w=null;this.busy=false;G.mode='explore';G.paused=false;show('hud');hudUpdate(true);persist();
 if(o.kind==='camp')campFightDone(res,o);
 if(o.kind==='turnier')return turnierNext(res);if(o.kind==='turm')return towerNext(res);if(o.kind==='raid')return raidNext(res);if(o.kind==='daily')dailyDone(res);if(o.kind==='duel')duelDone(res,o);if(res==='lose'&&['wild','quest','boss'].includes(o.kind))await returnHome();if(res==='win'&&o.onWin)o.onWin();await evolveCheck();if(res==='win')eggTick()};

/* ================= Paket 11: Turnier und Tägliche Herausforderung ================= */
function startTurnier(){const dr=D(),r=mulberry(Date.now()&0xffff),els=[...ELS].sort(()=>r()-.5).filter(e=>e!==dr.el).slice(0,4);BT.trn={i:0,els};dr.hp=maxHp(dr);closePan();toast(dr.name+' ist für das Turnier voll geheilt');turnierFight()}
function turnierFight(){const T=BT.trn,el=T.els[T.i],lvl=D().lvl+T.i,fin=T.i===3;toast('Turnier – Runde '+(T.i+1)+' von 4');BT.tr=T;BT.start({kind:'turnier',tr:T,foe:{name:(fin?'Champion ':'')+EL[el].n+'drache',el,lvl,hpMul:fin?1.3:1,look:null}})}
function turnierNext(res){const T=BT.trn;if(res!=='win'){toast('Turnier vorbei – du bist in Runde '+(T.i+1)+' ausgeschieden');return}
 if(T.i<3){T.i++;const dr=D();dr.hp=Math.min(maxHp(),dr.hp+maxHp()*.3);setTimeout(turnierFight,900);return}
 SAVE.gold+=200;SAVE.stats.tourn++;ach('turnier');AU.fanfare();result('Turniersieger!','<p>'+esc(D().name)+' hat alle vier Gegner besiegt. +200 Gold und ewiger Ruhm.</p>',[{t:'Hurra!',cls:'pri'}]);hudUpdate(true);persist()}
function dailyInfo(){const d=today(),h=hashStr(d+'drache'),el=ELS[h%8],rule=DAILY_RULES[(h>>>4)%DAILY_RULES.length];return{d,el,rule,lvl:D().lvl+2}}
function startDaily(){const I=dailyInfo();if(SAVE.daily.last===I.d)return toast('Heute schon geschafft – morgen gibt es eine neue Herausforderung');closePan();D().hp=maxHp();CTX.rule=I.rule.id;
 if(I.rule.id==='nacht')CTX.day=false;if(['gewitter','regen','sandsturm'].includes(I.rule.id))CTX.wx=I.rule.id;BT.start({kind:'daily',foe:{name:'Herausforderer '+EL[I.el].n,el:I.el,lvl:I.lvl}})}
function dailyDone(res){const I=dailyInfo();CTX.rule=null;if(res!=='win'){toast('Die Herausforderung bleibt – versuch es noch einmal!');return}
 const y=new Date(Date.now()-864e5),yd=y.getFullYear()+'-'+String(y.getMonth()+1).padStart(2,'0')+'-'+String(y.getDate()).padStart(2,'0');SAVE.daily.streak=SAVE.daily.last===yd?(SAVE.daily.streak||0)+1:1;SAVE.daily.last=I.d;SAVE.stats.days++;
 const g=80+20*Math.min(7,SAVE.daily.streak);SAVE.gold+=g;SAVE.fruit++;if(SAVE.stats.days>=7)ach('daily7');AU.fanfare();toast('Tägliche Herausforderung geschafft! +'+g+' Gold, Serie: '+SAVE.daily.streak);hudUpdate(true);persist()}

/* ================= Panels: Stall, Fähigkeiten, Questbuch, Drachenbuch, Erfolge, Karte, Code ================= */
function openPan(title,html){$('pT').textContent=title;$('pB').innerHTML=html;$('pB').scrollTop=0;ov('pan',true);if(G.mode==='explore')G.paused=true}
function closePan(){ov('pan',false);if(G.mode==='explore'&&!$('dlg').classList.contains('on'))G.paused=false;G.panel=null}
const dot=el=>'<i class="eb" style="background:'+EL[el].glow+'"></i>';
function panStall(){G.panel=panStall;const rows=SAVE.stall.map((dr,i)=>{const mx=maxHp(dr),act=i===SAVE.active;return '<div class="srow2'+(act?' act':'')+'"><div><b>'+dot(dr.el)+esc(dr.name)+(dr.shiny?' ✦':'')+(dr.leg?' ♛':'')+'</b><small>'+(dr.leg?'legendärer ':'')+speciesName(dr)+(dr.el2?' ('+EL[dr.el].n+'/'+EL[dr.el2].n+')':'')+' · Lv '+dr.lvl+' · '+STAGE_N[stageOf(dr.lvl)]+(skillPts(dr)?' · '+skillPts(dr)+' Punkte frei':'')+'</small><div class="bar hp sm"><i style="width:'+(dr.hp/mx*100)+'%"></i></div></div><div class="sbtn">'+(act?'<span class="chip">Aktiv</span>':'<button data-a="sw" data-v="'+i+'">Wählen</button>')+'<button data-a="eq" data-v="'+i+'">Ausrüstung</button><button data-a="card" data-v="'+i+'">Karte</button><button data-a="code" data-v="'+i+'">Code</button><button data-a="ren" data-v="'+i+'">Name</button>'+(act?'':'<button data-a="rel" data-v="'+i+'">Freilassen</button>')+'</div></div>'}).join('');
 const eg=SAVE.eggs.map(e=>'<div class="srow2"><div><b>'+dot(e.el)+eggName(e)+'</b><small>schlüpft nach '+eggNeed()+' gewonnenen Kämpfen · '+Math.min(eggNeed(),e.w)+' von '+eggNeed()+'</small></div></div>').join('');
 openPan('Drachen-Stall ('+SAVE.stall.length+' von 12)','<p class="note">Mit <b>Wählen</b> wechselst du, welcher Drache mit dir unterwegs ist – das geht hier jederzeit, über den Knopf „Drachen“ oben rechts oder an einem Stall (am Nest und in jedem Dorf, Zeichen „S“). Im Kampf hilft „Drachen wechseln“. Die anderen Drachen warten im Gehege neben dem Nest und erholen sich langsam.</p>'+rows+eg+'<div class="pfoot2"><button data-a="trk" data-v="st">Weg zum nächsten Stall</button><button data-a="import" class="pri">Drachen-Code eingeben</button></div>')}
function panSkills(){G.panel=panSkills;const dr=D(),pts=skillPts(dr),sk=dr.sk||(dr.sk=[0,0,0]),nearNest=Math.hypot(PL.pos.x,PL.pos.z)<10;
 const cols=[0,1,2].map(p=>'<div class="tcol"><h3>'+PATHS[dr.el][p]+'</h3>'+TREE[p].map((n,t)=>{const own=t<sk[p],nxt=t===sk[p],why=nxt?canBuy(dr,p):'';return '<div class="node'+(own?' own':nxt?' nxt':'')+'"><small>Stufe '+(t+1)+' · ab Lv '+TIER_LVL[t]+' · '+n.c+' Punkt'+(n.c>1?'e':'')+'</small><span>'+esc(n.t(dr.el))+'</span>'+(nxt?'<button data-a="buy" data-v="'+p+'"'+(why?' disabled':'')+'>'+(why==='lvl'?'ab Level '+TIER_LVL[t]:why==='pts'?'zu wenig Punkte':'Freischalten')+'</button>':'')+'</div>'}).join('')+'</div>').join('');
 openPan('Fähigkeiten: '+dr.name,'<p class="note"><b>'+pts+' Punkt'+(pts===1?'':'e')+' frei.</b> Pro Level gibt es einen Punkt. Jeder Pfad hat fünf Stufen. Umschulen ist am Nest kostenlos.</p><div class="tree">'+cols+'</div><div class="pfoot2"><button data-a="respec"'+(nearNest?'':' disabled')+'>'+(nearNest?'Alle Punkte zurücksetzen':'Umschulen nur am Nest')+'</button></div>')}
function panQuests(){G.panel=panQuests;const q=QUESTS.map(q=>{const s=(SAVE.q[q.id]||{}).st,v=VIL.find(x=>x.id===q.v);return '<div class="srow2"><div><b>'+esc(q.t)+'</b><small>'+v.n+' · '+(s==='fertig'?'abgeschlossen ('+({kampf:'Kampf',kraft:'Elementkraft',rede:'Gespräch'})[SAVE.q[q.id].way]+')':s==='geloest'?'gelöst – Belohnung bei '+v.npc+' abholen':s==='auf'?'angenommen':'noch nicht entdeckt')+'</small></div><div class="sbtn">'+(s!=='fertig'?'<button data-a="trk" data-v="'+(s==='auf'?'q:'+q.id:'v:'+v.id)+'">Verfolgen</button>':'')+'</div></div>'}).join('');
 const jobs=Object.entries(SAVE.jobs).map(([vid,j])=>'<div class="srow2"><div><b>Auftrag: '+EL[j.el].n+'drachen</b><small>'+VIL.find(v=>v.id===vid).n+' · '+j.have+' von '+j.n+'</small></div><div class="sbtn"><button data-a="trk" data-v="v:'+vid+'">Verfolgen</button></div></div>').join('');
 const bosses=BOSS.map(b=>'<div class="srow2"><div><b>'+dot(b.el)+esc(b.n)+'</b><small>Bossdrache · Lv '+b.lvl+' · '+(SAVE.boss[b.el]?'besiegt':'wartet in seinem Hort')+(allBoss()?' · erwacht: '+(SAVE.wake[b.el]?SAVE.wake[b.el]+'× besiegt'+(SAVE.wakeT[b.el]===today()?', ruht bis morgen':', wieder bereit'):'bereit (Lv '+Math.max(b.lvl+5,D().lvl+3)+')'):'')+'</small></div><div class="sbtn">'+(SAVE.boss[b.el]?'<button data-a="bcard" data-v="'+b.el+'">Karte</button>':'<button data-a="trk" data-v="b:'+b.el+'">Verfolgen</button>')+'</div></div>').join('');
 openPan('Questbuch','<p class="note">Ruf im Dorf: <b>'+repName(SAVE.rep.dorf)+'</b> ('+SAVE.rep.dorf+') · Ruf bei den Drachen: <b>'+repName(SAVE.rep.clan)+'</b> ('+SAVE.rep.clan+'). Dorf-Ruf macht den Händler günstiger, Drachen-Ruf lässt wilde Drachen eher mitkommen.</p>'+campRow()+'<h3>Dorfquests</h3>'+q+(jobs?'<h3>Aufträge</h3>'+jobs:'')+'<h3>Bossdrachen</h3>'+bosses+'<div class="pfoot2"><button data-a="trk" data-v="nest">Zum Nest</button><button data-a="trk" data-v="st">Nächster Stall</button><button data-a="trk" data-v="sp">Nächste Heilquelle</button><button data-a="trk" data-v="sl">Nächster Schlafplatz</button><button data-a="trk" data-v="home">Rückkehrpunkt</button><button data-a="trk" data-v="">Kompass aus</button></div>')}
function panBook(){G.panel=panBook;const n=Object.keys(SAVE.book).length;let h='<p class="note">'+n+' von 40 Einträgen. Gesehen ○ · Besiegt ✓ · Gezähmt ★</p><div class="book"><div></div>'+[1,2,3,4,5].map(s=>'<div class="bh">'+STAGE_N[s]+'</div>').join('');
 for(const e of ELS){h+='<div class="bh">'+dot(e)+EL[e].n+'</div>';for(let s=1;s<=5;s++){const b=SAVE.book[e+s];h+='<div class="bc'+(b?' seen':'')+'" style="'+(b?'background:'+EL[e].glow+'33':'')+'">'+(b?(b.t?'★':b.b?'✓':'○'):'?')+'</div>'}}
 openPan('Drachenbuch',h+'</div>')}
function panAch(){G.panel=panAch;const n=Object.keys(SAVE.ach).length;openPan('Erfolge ('+n+' von '+ACH.length+')','<div class="achs">'+ACH.map(a=>'<div class="ach'+(SAVE.ach[a.id]?' got':'')+'"><b>'+esc(a.n)+'</b><small>'+esc(a.d)+'</small></div>').join('')+'</div>')}
function panMore(){G.panel=panMore;const I=dailyInfo(),done=SAVE.daily.last===I.d;openPan('Herausforderungen','<div class="srow2"><div><b>Tägliche Herausforderung</b><small>'+EL[I.el].n+'drache Lv '+I.lvl+' · Regel: '+esc(I.rule.n)+' – '+esc(I.rule.d)+' · Serie: '+(SAVE.daily.streak||0)+(done?' · heute geschafft':'')+'</small></div><div class="sbtn"><button data-a="daily" class="pri"'+(done?' disabled':'')+'>Antreten</button></div></div>'+
 '<div class="srow2"><div><b>Duell per Drachen-Code</b><small>Kämpfe gegen den Drachen eines anderen – Code eintippen oder QR-Code scannen. Bilanz: '+SAVE.duel.w+' : '+SAVE.duel.l+'</small></div><div class="sbtn"><button data-a="duel" class="pri">Duell</button></div></div>'+
 '<div class="srow2"><div><b>Drachenturm</b><small>50 Etagen, jede mit eigener Regel, alle 10 Etagen ein Turmwächter. Bester Lauf: Etage '+SAVE.tower.best+'. Der Turm steht am Nest.</small></div><div class="sbtn"><button data-a="turm" class="pri">Ansehen</button></div></div>'+
 '<div class="srow2"><div><b>Drachenturnier</b><small>Vier Kämpfe hintereinander gegen immer stärkere Gegner (Lv '+D().lvl+' bis '+(D().lvl+3)+'). Zwischen den Runden heilt dein Drache 30 %. Siege bisher: '+SAVE.stats.tourn+'</small></div><div class="sbtn"><button data-a="turnier" class="pri">Starten</button></div></div>')}
function panMap(){G.panel=panMap;openPan('Weltkarte','<canvas id="map" width="560" height="560"></canvas><p class="note">Blauer Kreis: Nest · S: Stall · Haus: Dorf · Grüner Tropfen: Heilquelle · Zelt: Schlafplatz · Stern: Rückkehrpunkt · Krone: Hort eines Bossdrachen · Pfeil: du. Umkreis 450 m.</p><div class="pfoot2"><button data-a="trk" data-v="nest">Zum Nest</button><button data-a="trk" data-v="st">Nächster Stall</button><button data-a="trk" data-v="sp">Nächste Heilquelle</button><button data-a="trk" data-v="sl">Nächster Schlafplatz</button><button data-a="trk" data-v="home">Rückkehrpunkt</button><button data-a="trk" data-v="">Kompass aus</button></div>');requestAnimationFrame(drawMap)}
const BCOL=['#6fa847','#4a3b34','#dfe9ef','#dcb46c','#3c87ad','#7a7490','#b3a356','#b77a45','#3a2f45'];
function drawMap(){const c=$('map');if(!c)return;const x=c.getContext('2d'),N=140,R=450,s=c.width/N,cx=PL.pos.x,cz=PL.pos.z;
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){const wx=cx+(i/N*2-1)*R,wz=cz+(j/N*2-1)*R,S=samp(wx,wz);x.fillStyle=S.h<WATER?'#2e6f8f':BCOL[argmax(S.w)];x.fillRect(i*s,j*s,s+1,s+1)}
 const P=(wx,wz)=>[(wx-cx)/R*c.width/2+c.width/2,(wz-cz)/R*c.height/2+c.height/2];x.font='bold 18px sans-serif';x.textAlign='center';
 const lab=(t,px,py)=>{x.lineWidth=4;x.strokeStyle='rgba(0,0,0,.7)';x.strokeText(t,px,py);x.fillStyle='#fff';x.fillText(t,px,py)};
 let[p,q]=P(0,0);x.fillStyle='#9ff0ff';x.beginPath();x.arc(p,q,9,0,TAU);x.fill();lab('Nest',p,q-14);
 for(const v of VPOS){[p,q]=P(v.x,v.z);x.fillStyle='#f2ead8';x.fillRect(p-8,q-6,16,12);x.beginPath();x.moveTo(p-11,q-6);x.lineTo(p,q-15);x.lineTo(p+11,q-6);x.fillStyle='#e0532a';x.fill();lab(v.n,p,q+28)}
 for(const L of LAIR){[p,q]=P(L.x,L.z);x.fillStyle=SAVE.boss[L.el]?'#888':EL[L.el].glow;x.beginPath();x.moveTo(p-10,q+7);x.lineTo(p-10,q-5);x.lineTo(p-5,q);x.lineTo(p,q-9);x.lineTo(p+5,q);x.lineTo(p+10,q-5);x.lineTo(p+10,q+7);x.fill();lab(L.n,p,q+26)}
 for(const s of sitesNear(cx,cz,460)){[p,q]=P(s.x,s.z);if(s.t==='spring'){x.fillStyle='#4fffc0';x.strokeStyle='#0b3a30';x.lineWidth=2;x.beginPath();x.arc(p,q+2,7,0,TAU);x.moveTo(p-6,q);x.lineTo(p,q-12);x.lineTo(p+6,q);x.fill();x.stroke()}else{x.fillStyle='#ffb35c';x.strokeStyle='#3a2010';x.lineWidth=2;x.beginPath();x.moveTo(p-9,q+7);x.lineTo(p,q-9);x.lineTo(p+9,q+7);x.closePath();x.fill();x.stroke()}}
 for(const st of STALLS){[p,q]=P(st.x,st.z);x.fillStyle='#8a5a2b';x.fillRect(p-9,q-9,18,18);x.fillStyle='#fff';x.font='bold 14px sans-serif';x.fillText('S',p,q+5);x.font='bold 18px sans-serif'}
 if(SAVE.home){[p,q]=P(SAVE.home[0],SAVE.home[1]);x.fillStyle='#fff6a0';x.beginPath();for(let k=0;k<10;k++){const r=k%2?5:11,a=k/10*TAU-Math.PI/2;x.lineTo(p+Math.cos(a)*r,q+Math.sin(a)*r)}x.fill()}
 if(MERCH.o){[p,q]=P(MERCH.o.x,MERCH.o.z);x.fillStyle='#ffd84a';x.beginPath();x.arc(p,q,7,0,TAU);x.fill();lab('Händler',p,q-12)}
 [p,q]=P(PL.pos.x,PL.pos.z);x.save();x.translate(p,q);x.rotate(-PL.yaw+Math.PI);x.fillStyle='#e0532a';x.strokeStyle='#fff';x.lineWidth=3;x.beginPath();x.moveTo(0,-14);x.lineTo(10,10);x.lineTo(0,5);x.lineTo(-10,10);x.closePath();x.stroke();x.fill();x.restore()}
function panCode(i){const dr=SAVE.stall[i],code=encodeDragon(dr);openPan('Drachen-Code: '+dr.name,'<p class="note">Mit diesem Code oder dem QR-Code kann jemand anderes eine Kopie von '+esc(dr.name)+' in den eigenen Stall holen – mit Aussehen, Level und Fähigkeiten.</p><div class="codebox"><div id="qr"></div><code id="codeT">'+code+'</code><button data-a="copy" class="pri">Code kopieren</button></div>');drawQR($('qr'),code,6)}
function drawQR(el,text,cell){try{const q=window.qrcode(0,'M');q.addData(text);q.make();const n=q.getModuleCount(),c=document.createElement('canvas'),m=2;c.width=c.height=(n+m*2)*cell;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.fillStyle='#111';for(let r=0;r<n;r++)for(let k=0;k<n;k++)if(q.isDark(r,k))x.fillRect((k+m)*cell,(r+m)*cell,cell,cell);if(el)el.replaceChildren(c);return c}catch(e){if(el)el.textContent='QR-Code nicht verfügbar';return null}}
function panImport(){G.codeT='import';const bd='BarcodeDetector' in window;openPan('Drachen-Code eingeben','<p class="note">Gib einen Drachen-Code ein (er beginnt mit DW-)'+(bd?' oder lade ein Bild mit QR-Code':'')+'.</p><input id="codeIn" placeholder="DW-…" autocomplete="off"><div class="pfoot2"><button data-a="doimport" class="pri">Drachen holen</button>'+(bd?'<label class="filebtn">QR-Bild wählen<input type="file" id="qrFile" accept="image/*"></label><button data-a="scan">Kamera</button>':'')+'</div><video id="scanV" playsinline muted style="display:none;width:100%;border-radius:12px"></video><p id="impMsg" class="note"></p>')}
/* ---- Paket 28: Duell per Drachen-Code ---- */
let DUEL=null;
function panDuel(){G.panel=panDuel;G.codeT='duel';const bd='BarcodeDetector' in window,D0=SAVE.duel,hist=D0.hist.slice(0,6).map(h=>'<div class="srow2"><div><b>'+(h.w?'Sieg':'Niederlage')+' gegen '+esc(h.n)+'</b><small>'+esc(h.f)+' · '+h.d+'</small></div></div>').join('');
 openPan('Duell per Drachen-Code','<p class="note">Lass dir einen Drachen-Code geben – zum Beispiel von Papa oder Lukas – und kämpfe gegen diesen Drachen. Er tritt mit seinen Fähigkeiten, seinem Aussehen und seiner Ausrüstung an; der Computer steuert ihn. Bilanz: '+D0.w+' Siege, '+D0.l+' Niederlagen.</p><input id="codeIn" placeholder="DW-…" autocomplete="off"><div class="pfoot2"><button data-a="duelload" class="pri">Gegner laden</button>'+(bd?'<label class="filebtn">QR-Bild wählen<input type="file" id="qrFile" accept="image/*"></label><button data-a="scan">Kamera</button>':'')+'<button data-a="code" data-v="'+SAVE.active+'">Meinen Code zeigen</button></div><video id="scanV" playsinline muted style="display:none;width:100%;border-radius:12px"></video><p id="impMsg" class="note"></p><div id="duelP"></div>'+(hist?'<h3>Letzte Duelle</h3>'+hist:''))}
function duelLoad(code){const dr=decodeDragon(code);if(!dr){$('impMsg').textContent='Dieser Code ist ungültig. Prüfe, ob alle Zeichen stimmen.';return}const key=String(code).toUpperCase().replace(/[^0-9A-Z]/g,'');DUEL={dr,key};const me=D();
 $('impMsg').textContent='';$('duelP').innerHTML='<div class="srow2"><div><b>'+dot(dr.el)+esc(dr.name)+(dr.leg?' ♛':'')+(dr.shiny?' ✦':'')+'</b><small>'+speciesName(dr)+' · Lv '+dr.lvl+(dr.eq?' · Ausrüstung: '+Object.values(dr.eq).map(k=>ITEMS[k].n).join(', '):'')+'</small></div></div>'+
  '<label class="chk"><input type="checkbox" id="duelFair"'+(Math.abs(dr.lvl-me.lvl)>3?' checked':'')+'> Gleiches Level wie '+esc(me.name)+' (Lv '+me.lvl+') – fairer Kampf</label><div class="pfoot2"><button data-a="duelgo" class="pri">Duell starten</button></div>'}
function duelGo(){if(!DUEL)return;const dr=DUEL.dr,fair=$('duelFair')&&$('duelFair').checked,lvl=fair?D().lvl:dr.lvl;closePan();const me=D();me.hp=maxHp(me);toast(me.name+' ist für das Duell voll geheilt');
 BT.start({kind:'duel',code:DUEL.key,foe:{name:dr.name,el:dr.el,el2:dr.el2,lvl,look:dr.look,shiny:dr.shiny,leg:dr.leg,eq:dr.eq,sk:dr.sk}})}
function duelDone(res,o){if(res==='flee')return;const D0=SAVE.duel,win=res==='win';if(win){D0.w++;D0.g[o.code]=today();ach('duell1');if(D0.w>=10)ach('duell10')}else D0.l++;
 D0.hist.unshift({w:win?1:0,n:BT.ef.name,f:speciesName(BT.ef)+' Lv '+BT.ef.lvl,d:today()});D0.hist=D0.hist.slice(0,10);persist()}
function importCode(code){const dr=decodeDragon(code);if(!dr){$('impMsg').textContent='Dieser Code ist ungültig. Prüfe, ob alle Zeichen stimmen.';return}if(SAVE.stall.length>=12){$('impMsg').textContent='Dein Stall ist voll (12 Drachen).';return}
 dr.id=SAVE.nextId++;dr.hp=null;dr.hp=maxHp(dr);dr.from='code';SAVE.stall.push(dr);bookMark(dr.el,stageOf(dr.lvl),'t');ach('code');checkStallAch();persist();toast(dr.name+' ist in deinen Stall eingezogen!');panStall()}
const onCode=c=>G.codeT==='duel'?duelLoad(c):importCode(c);
async function scanImage(file){try{const bm=await createImageBitmap(file),r=await new BarcodeDetector({formats:['qr_code']}).detect(bm);if(r[0])onCode(r[0].rawValue);else $('impMsg').textContent='Kein QR-Code gefunden.'}catch(e){$('impMsg').textContent='Das Bild konnte nicht gelesen werden.'}}
async function scanCam(){const v=$('scanV');try{const s=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}});v.srcObject=s;v.style.display='block';await v.play();const det=new BarcodeDetector({formats:['qr_code']});
 const stop=()=>{s.getTracks().forEach(t=>t.stop());v.style.display='none'};let n=0;const loop=async()=>{if(!$('scanV')||!$('pan').classList.contains('on')){stop();return}try{const r=await det.detect(v);if(r[0]){stop();onCode(r[0].rawValue);return}}catch(e){}if(++n<600)setTimeout(loop,200);else stop()};loop()}
 catch(e){$('impMsg').textContent='Die Kamera ist hier nicht verfügbar. In der installierten App funktioniert es; sonst den Code abtippen.'}}

/* ================= Paket 9: Sammelkarten ================= */
const RAR=[['Gewöhnlich','#9aa3a0'],['Selten','#4fb3e8'],['Episch','#b45cff'],['Legendär','#ffb238']];
function rarity(dr){const s=stageOf(dr.lvl);let r=dr.boss?3:s>=5?3:s>=4?2:s>=3?1:0;return r}
function snapshot(dr,size){const st=dr.boss?5:stageOf(dr.lvl),d=new Dragon(dr.el,st,7,{look:dr.look,shiny:dr.shiny,leg:dr.leg,el2:dr.el2,eq:dr.eq}),sc=new THREE.Scene();sc.background=C(EL[dr.el].stripe).lerp(C('#0b1513'),.55);
 sc.add(new THREE.HemisphereLight('#ffffff','#22302a',1.2));const k=new THREE.DirectionalLight('#fff0dc',2.6);k.position.set(4,7,6);sc.add(k);const rim=new THREE.DirectionalLight(EL[dr.el].glow,2.5);rim.position.set(-5,3,-6);sc.add(rim);
 sc.add(d.root);d.play('roar',100);d.update(.01);d.t+=20;d.update(.01);const cam=new THREE.PerspectiveCamera(34,1,.1,100),dist=d.len*1.05+1.2;cam.position.set(Math.sin(.75)*dist,d.h*.65+dist*.18,Math.cos(.75)*dist);cam.lookAt(0,d.h*.5,0);
 const pr=renderer.getPixelRatio(),S=Math.min(size,Math.floor(Math.min(cv.width,cv.height)/pr));renderer.setViewport(0,0,S,S);renderer.setScissor(0,0,S,S);renderer.setScissorTest(true);renderer.render(sc,cam);
 const out=document.createElement('canvas');out.width=out.height=S*pr;out.getContext('2d').drawImage(cv,0,cv.height-S*pr,S*pr,S*pr,0,0,S*pr,S*pr);renderer.setScissorTest(false);renderer.setViewport(0,0,cv.width/pr,cv.height/pr);d.dispose();return out}
function wrap(x,t,X,Yp,w,lh){const ws=t.split(' ');let l='';for(const s of ws){if(x.measureText(l+s).width>w&&l){x.fillText(l,X,Yp);Yp+=lh;l=''}l+=s+' '}x.fillText(l,X,Yp);return Yp}
function makeCard(dr){const W=630,H=880,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d'),E=EL[dr.el],r=rarity(dr),[rn,rc]=RAR[r],f=fighter({...dr,hp:null},dr.boss?{hpMul:1.6}:{}),fr=dr.shiny?'#ffd84a':rc;
 const g=x.createLinearGradient(0,0,W,H);g.addColorStop(0,fr);g.addColorStop(.5,'#1a1a1a');g.addColorStop(1,fr);x.fillStyle=g;x.beginPath();x.roundRect(0,0,W,H,34);x.fill();
 x.fillStyle=E.stripe;x.beginPath();x.roundRect(18,18,W-36,H-36,24);x.fill();const g2=x.createLinearGradient(0,0,0,H);g2.addColorStop(0,'rgba(255,255,255,.08)');g2.addColorStop(1,'rgba(0,0,0,.45)');x.fillStyle=g2;x.fill();
 x.fillStyle='#f2ead8';x.font='900 40px Cinzel,Georgia,serif';x.textBaseline='alphabetic';x.fillText(dr.name.slice(0,16),40,76);x.textAlign='right';x.font='700 30px "Alegreya Sans",sans-serif';x.fillText('Lv '+dr.lvl,W-40,74);x.textAlign='left';
 const img=snapshot(dr,512);x.save();x.beginPath();x.roundRect(40,96,W-80,400,16);x.clip();x.drawImage(img,0,(img.height-img.width*400/(W-80))/2,img.width,img.width*400/(W-80),40,96,W-80,400);x.restore();x.strokeStyle=fr;x.lineWidth=4;x.beginPath();x.roundRect(40,96,W-80,400,16);x.stroke();
 x.fillStyle=E.glow;x.beginPath();x.arc(58,530,12,0,TAU);x.fill();x.fillStyle='#f2ead8';x.font='700 26px "Alegreya Sans",sans-serif';x.fillText(E.n+'drache · '+(dr.boss?'Bossdrache':STAGE_N[stageOf(dr.lvl)]),80,539);
 const st=[['LP',f.maxHp,400],['Angriff',Math.round(f.atk),60],['Abwehr',Math.round(f.def),60],['Tempo',Math.round(f.spd),20]];st.forEach(([n,v,mx],i)=>{const y=572+i*34;x.font='500 22px "Alegreya Sans",sans-serif';x.fillStyle='#d9d2c2';x.fillText(n,40,y+8);x.fillStyle='rgba(255,255,255,.15)';x.fillRect(150,y-8,250,16);x.fillStyle=E.glow;x.fillRect(150,y-8,250*Math.min(1,v/mx),16);x.fillStyle='#f2ead8';x.fillText(String(v),410,y+8)});
 x.font='500 20px "Alegreya Sans",sans-serif';x.fillStyle='#e8e0cc';const yy=wrap(x,E.kraft,40,722,370,25);const sk=dr.sk||[0,0,0];x.fillStyle='#bdb5a2';x.fillText(PATHS[dr.el].map((p,i)=>p+' '+sk[i]).join(' · '),40,Math.min(yy+30,800));
 const qc=drawQR(null,encodeDragon(dr),3);if(qc){x.fillStyle='#fff';x.fillRect(W-200,H-212,164,164);x.drawImage(qc,W-196,H-208,156,156)}
 x.font='800 22px "Alegreya Sans",sans-serif';x.fillStyle=fr;x.fillText((dr.shiny?'Schillernd · ':'')+rn,40,H-44);x.textAlign='right';x.fillStyle='#bdb5a2';x.font='500 17px "Alegreya Sans",sans-serif';x.fillText('Drachenwelt',W-40,H-32);return c}
function showCard(dr){const c=makeCard(dr),url=c.toDataURL('image/png');const fn=(dr.name||'Drache').replace(/[^\p{L}\p{N} _-]/gu,'')+' Karte.png';
 openPan('Sammelkarte: '+dr.name,'<div class="cardw"><img id="cardImg" alt="Sammelkarte von '+esc(dr.name)+'" src="'+url+'"></div><div class="pfoot2"><a class="btn pri" download="'+esc(fn)+'" href="'+url+'">Bild speichern</a><button data-a="share">Teilen</button></div><p class="note">Falls Speichern hier nicht geht: lange auf die Karte drücken oder rechte Maustaste, dann „Bild speichern“.</p>');G.cardBlob=c}

/* ================= Paket 8: Editor ================= */
let ED=null;
function toEdit(){const dr=D();ED={look:{b:0,u:0,w:0,pat:0,horn:0,sp:0,tip:0,bulk:0,ws:0,nk:0,...(dr.look||{})},name:dr.name};G.mode='edit';G.paused=true;closePan();ov('menu',false);SD.auto=1;SD.fly=0;SD.walk=0;edBuild();edPreview();show('edit');resize()}
function edPreview(){const dr=D();setStudio(dr.el,stageOf(dr.lvl),ED.look,dr.shiny);const d=lookDelta(ED.look),f=(v,u='%')=>(v>0?'+':'')+(Math.round(v*10)/10)+(u==='%'?' %':'');$('edStats').innerHTML='Lebenspunkte '+f(d.hp)+' · Tempo '+f(d.spd,'')+' · Abwehr '+f(d.def)+' · Angriff '+f(d.atk)}
function edBuild(){const L=ED.look,sw=(k)=>'<div class="sw">'+PAL.map((c,i)=>'<button data-a="edc" data-v="'+k+':'+i+'" class="'+(L[k]===i?'sel':'')+'" style="background:'+(c||'linear-gradient(135deg,#888 50%,#444 50%)')+'" aria-label="Farbe '+i+'"></button>').join('')+'</div>',
 opt=(k,arr)=>'<div class="opts">'+arr.map((n,i)=>'<button data-a="edo" data-v="'+k+':'+i+'" class="'+(L[k]===i?'sel':'')+'">'+n+'</button>').join('')+'</div>',sl=(k,n)=>'<label>'+n+' <input type="range" min="-2" max="2" step="1" data-a="eds" data-k="'+k+'" value="'+L[k]+'"></label>';
 $('edBody').innerHTML='<label for="edName">Name</label><input id="edName" maxlength="14" value="'+esc(ED.name)+'"><h3>Körperfarbe</h3>'+sw('b')+'<h3>Bauch</h3>'+sw('u')+'<h3>Flügel</h3>'+sw('w')+'<h3>Muster</h3>'+opt('pat',PATS)+'<h3>Hörner</h3>'+opt('horn',HORNS)+'<h3>Stacheln</h3>'+opt('sp',SPIKES)+'<h3>Schwanzspitze</h3>'+opt('tip',TIPS)+'<h3>Körperbau</h3>'+sl('bulk','schlank ↔ kräftig')+sl('ws','kleine ↔ große Flügel')+sl('nk','kurzer ↔ langer Hals')}

/* ================= Oberfläche: Titel, Auswahl, Galerie ================= */
let pickEl='feuer';
function buildPick(){$('plist').innerHTML=ELS.map(e=>{const E=EL[e];return '<button class="pe" data-e="'+e+'"><i class="dot" style="background:radial-gradient(circle at 35% 30%,'+E.glow+','+E.body+')"></i><b>'+E.n+'drache</b><small>'+E.kraft+'</small></button>'}).join('');selPick('feuer')}
function selPick(e){pickEl=e;document.querySelectorAll('.pe').forEach(b=>b.classList.toggle('sel',b.dataset.e===e));setStudio(e,1);const E=EL[e],weak=ELS.filter(x=>EL[x].beats.includes(e));
 $('pinfo').innerHTML='<b>Stark gegen</b> '+E.beats.map((b,i)=>EL[b].n+' ('+E.why[i]+')').join(', ')+'. <b>Schwach gegen</b> '+weak.map(x=>EL[x].n).join(' und ')+'.';const n=$('dname');if(!n.dataset.touched)n.value=E.nm}
function buildGal(){$('gEl').innerHTML=ELS.map(e=>'<button data-e="'+e+'">'+dot(e)+EL[e].n+'</button>').join('')}
function galSync(){document.querySelectorAll('#gEl button').forEach(b=>b.classList.toggle('sel',b.dataset.e===SD.el));$('gSt').value=SD.stage;$('gStN').textContent=STAGE_N[SD.stage];document.querySelectorAll('#gAct button').forEach(b=>b.classList.toggle('sel',(b.dataset.ga==='fly'&&SD.fly)||(b.dataset.ga==='walk'&&SD.walk)))}
function typesTable(){$('tTab').innerHTML='<table class="tt"><tr><th></th>'+ELS.map(e=>'<th>'+dot(e)+EL[e].n.slice(0,4)+'</th>').join('')+'</tr>'+ELS.map(a=>'<tr><th>'+dot(a)+EL[a].n+'</th>'+ELS.map(d=>{const m=tm(a,d);return '<td class="'+(m>1?'up':m<1?'dn':'')+'">'+(m>1?'×1,5':m<1?'×0,67':'·')+'</td>'}).join('')+'</tr>').join('')+'</table>';
 $('tList').innerHTML=ELS.map(e=>'<div><b>'+EL[e].n+'</b> '+EL[e].why.join(' und ')+'.</div>').join('')+'<div><b>Tag und Nacht:</b> tagsüber Feuer und Sand +10 %, nachts Schatten +15 % und Eis +10 %.</div><div><b>Wetter:</b> Regen schwächt Feuer, stärkt Wasser · Gewitter stärkt Blitz und Sturm · Schnee stärkt Eis · Sandsturm stärkt Sand · Ascheregen stärkt Feuer · Nebel stärkt Schatten.</div>'}
function toTitle(){G.mode='title';SD.auto=1;SD.fly=0;SD.walk=0;const dr=SAVE&&D();setStudio(dr?dr.el:'feuer',dr?Math.max(3,stageOf(dr.lvl)):4,dr&&dr.look,dr&&dr.shiny);$('bPlay').textContent=SAVE?'Weiterspielen':'Spielen';$('bNew').style.display=SAVE?'':'none';show('title');resize()}
function toPick(){G.mode='pick';SD.auto=1;SD.fly=0;SD.walk=0;$('dname').dataset.touched='';buildPick();show('pick');resize()}
function toGal(back){G.back=back;G.mode='gal';SD.auto=1;SD.fly=0;SD.walk=0;setStudio(SD.el,1);galSync();show('gal');ov('menu',false);resize()}
function newGame(){const dr={id:1,name:($('dname').value.trim()||EL[pickEl].nm).slice(0,14),el:pickEl,lvl:1,xp:0,hp:null,sk:[0,0,0],look:null,shiny:0};SAVE=fix(newSave(dr));PL.yaw=0;cleanupWorld();enterWorld();toast('Willkommen in der Drachenwelt, '+dr.name+'!');setTimeout(()=>{toast('Bauer Hinnerk in Moosgrund braucht Hilfe – folge dem Kompass.');SAVE.track='v:moos'},1800)}
function cleanupWorld(){for(const w of[...WILD])removeWild(w);if(PL.d){PL.d.dispose();PL.d=null}}
function backToWorld(){G.mode='explore';G.paused=false;show('hud');ov('menu',false);hudUpdate(true)}

/* ================= Paket 13–16: Stall, Tiere, Heilquellen, Schlafplätze, Ereignisse ================= */
const fade=on=>{$('fade').classList.toggle('on',on);return wait(650)};
const nearestOf=L=>L.reduce((a,b)=>Math.hypot(b.x-PL.pos.x,b.z-PL.pos.z)<Math.hypot(a.x-PL.pos.x,a.z-PL.pos.z)?b:a);
const FLAME=new THREE.MeshStandardMaterial({color:'#ffb238',emissive:'#ff7a1c',emissiveIntensity:1.6,flatShading:true});
const SPRW=new THREE.MeshStandardMaterial({color:'#6ff0d0',emissive:'#2fe0b0',emissiveIntensity:.8,transparent:true,opacity:.85,roughness:.1});
const SPRW2=new THREE.MeshStandardMaterial({color:'#3c6f66',transparent:true,opacity:.85,roughness:.1});
const sprLamp=new THREE.PointLight('#6fffd0',0,18),fireLamp=new THREE.PointLight('#ffa040',0,22);scene.add(sprLamp,fireLamp);

/* ---- Paket 13: Stall als Ort ---- */
const PADC={x:24,z:0},STALLS=[],PAD={list:[],sig:''};
function buildStall(){const mb=new MB(mulberry(77)),wood=C('#7a5232'),wood2=C('#9a6a40'),gate=k=>k===8;
 for(let k=0;k<16;k++){if(gate(k))continue;const a=k/16*TAU,x=Math.cos(a)*9,z=Math.sin(a)*9;mb.box(V(x,.6,z),.25,1.4,.25,wood);if(gate((k+1)%16))continue;
  const a2=(k+1)/16*TAU,x2=Math.cos(a2)*9,z2=Math.sin(a2)*9,mx=(x+x2)/2,mz=(z+z2)/2,len=Math.hypot(x2-x,z2-z),ry=Math.atan2(x2-x,z2-z);mb.box(V(mx,.95,mz),.1,.12,len,wood2,0,ry,0);mb.box(V(mx,.45,mz),.1,.12,len,wood2,0,ry,0)}
 hut(mb,6.5,0,-Math.PI/2,'#a0432c','#4a2a1a');for(let k=0;k<3;k++)mb.box(V(3.2,.35+k*.02,-5.2+k*1.1),1,.7,.9,C('#e2c35a'));mb.box(V(-2,.3,5.5),2.4,.5,.8,C('#6b4a2a'));mb.box(V(-2,.52,5.5),2.1,.08,.55,C('#4fb3e8'));
 mb.box(V(-9.6,1.6,2.2),.2,3.2,.2,wood);mb.box(V(-9.6,1.6,-2.2),.2,3.2,.2,wood);mb.box(V(-9.6,3.1,0),.25,.5,4.8,C('#8a5a2b'));
 const m=mesh(mb);m.position.set(PADC.x,2.4,PADC.z);scene.add(m);STRUCT.push({x:PADC.x+6.5,z:PADC.z,r:2.6});
 const spr=new THREE.Sprite(MARK.S);spr.scale.set(1.6,1.6,1);spr.position.set(PADC.x-9.6,2.4+4.4,PADC.z);scene.add(spr);STALLS.unshift({x:PADC.x-10,z:PADC.z,n:'Stall am Nest',spr})}
function refreshPaddock(){if(!SAVE||!worldReady)return;const others=SAVE.stall.filter((d,i)=>i!==SAVE.active).sort((a,b)=>b.lvl-a.lvl).slice(0,5),sig=others.map(d=>d.id+':'+stageOf(d.lvl)+':'+d.el+':'+JSON.stringify(d.look)).join(',');if(sig===PAD.sig)return;PAD.sig=sig;
 for(const p of PAD.list){p.d.dispose();p.sh.removeFromParent()}
 PAD.list=others.map((dr,k)=>{const d=new Dragon(dr.el,stageOf(dr.lvl),11+dr.id,{look:dr.look,shiny:dr.shiny,leg:dr.leg,el2:dr.el2,eq:dr.eq,scale:dr.leg?.78:.7}),a=k/Math.max(1,others.length)*TAU,pos=V(PADC.x-1+Math.cos(a)*3.5,2.4,PADC.z+Math.sin(a)*3.5);d.root.position.copy(pos);scene.add(d.root);const sh=mkShadow();sh.scale.setScalar(d.len*.55);sh.position.set(pos.x,2.46,pos.z);return{d,dr,pos,tgt:pos.clone(),tm:Math.random()*3,yaw:a,sh}})}
function updPaddock(dt){if(Math.hypot(PL.pos.x-PADC.x,PL.pos.z-PADC.z)>80)return;for(const p of PAD.list){p.tm-=dt;if(p.tm<=0){p.tm=2+Math.random()*4;if(Math.random()<.6){const a=Math.random()*TAU,r=Math.random()*4.5;p.tgt.set(PADC.x-1+Math.cos(a)*r,2.4,PADC.z+Math.sin(a)*r)}else if(Math.random()<.25)p.d.play('roar',1.2)}
 const dx=p.tgt.x-p.pos.x,dz=p.tgt.z-p.pos.z,dd=Math.hypot(dx,dz);let mvd=0;if(dd>.3){p.yaw=angLerp(p.yaw,Math.atan2(dx,dz),dt*3);const v=Math.min(1.1*dt,dd);p.pos.x+=Math.sin(p.yaw)*v;p.pos.z+=Math.cos(p.yaw)*v;mvd=1}
 p.d.spd=mvd?.3:0;p.d.mode='idle';p.d.root.position.copy(p.pos);p.d.root.rotation.y=p.yaw;p.sh.position.set(p.pos.x,2.46,p.pos.z);p.d.update(dt)}}

/* ---- Paket 13: Drachen im Kampf wechseln ---- */
const swapOpts=()=>SAVE.stall.map((d,i)=>({d,i})).filter(o=>o.i!==SAVE.active&&o.d.hp>=maxHp(o.d)*.1);
function swapPicker(forced){const e=BT.ef,o=swapOpts(),btns=o.map(({d,i})=>{const t=tm(d.el,e.el);return{t:d.name+' · Lv '+d.lvl+' · '+EL[d.el].n+' · '+Math.round(Math.min(d.hp,maxHp(d)))+'/'+maxHp(d)+' LP'+(t>1?' · stark':t<1?' · schwach':''),cls:t>1?'pri':'',fn:()=>BT.swapTo(i,forced)}});
 btns.push(forced?{t:'Aufgeben',fn:()=>BT.end('lose')}:{t:'Zurück',fn:()=>{BT.busy=false;renderMoves()}});
 dlg(forced?BT.pf.name+' kann nicht mehr':'Drachen wechseln','<p>'+(forced?'Wer aus deinem Stall kämpft weiter?':'Der Wechsel kostet deinen Zug: Der Gegner greift den neuen Drachen sofort an. „stark“ heißt: gutes Element gegen '+esc(e.name)+'.')+'</p>',btns)}
BT.swap=function(){if(this.busy||!this.on||!swapOpts().length)return;this.busy=true;renderMoves();swapPicker(false)};
BT.afterKO=function(){if(swapOpts().length&&this.kind!=='turnier'&&this.kind!=='daily'&&this.kind!=='duel')return swapPicker(true);return this.end('lose')};
BT.swapTo=async function(i,forced){const old=D();old.hp=forced?0:Math.max(1,Math.round(this.pf.hp));SAVE.active=i;this.swapped=1;const at=PL.d.root.position.clone();fx.ring(at,EL[old.el].glow,PL.d.len*.6);AU.whoosh();
 placePlayerDragon();PL.d.root.position.copy(at);fx.burst(D().el,PL.d.chest(),40,1.2);PL.d.play('roar',1.1);AU.roar(PL.d);
 this.pf=fighter(D());this.hp.p=this.pf.hp;bhud();renderMoves();hudUpdate(true);bmsg(D().name+' springt in den Kampf!');await wait(1100);
 if(!forced){const p=this.pf,e=this.ef,ev=act(e,p,aiPick(e,p,Math.random),Math.random);if(p.hp>0&&e.hp>0)ev.push(...endRound(p),...endRound(e));await this.play(ev);if(e.hp<=0&&p.hp>0)return this.end('win');if(p.hp<=0)return this.afterKO()}
 this.busy=false;bhud();renderMoves();bmsg('Was soll '+D().name+' tun?')};

/* ---- Paket 14: Tiere ---- */
const CRT={
 reh:{col:'#9a6a3e',bel:'#e8d6b8',L:1.1,H:.95,W:.3,nk:.55,hd:.3,ex:['geweih','ohren','stummel'],sp:1.6,run:7.5,flee:14,herd:3},
 schaf:{col:'#f2efe6',bel:'#e2ded2',L:.9,H:.42,W:.4,nk:.2,hd:.24,ex:['wolle','ohren'],sp:.8,run:4,flee:8,herd:4,headCol:'#3a3330',legCol:'#3a3330'},
 hase:{col:'#f4f6f8',bel:'#ffffff',L:.42,H:.16,W:.15,nk:.06,hd:.13,ex:['langohr','stummel'],sp:1.2,run:6.5,flee:9,hop:1,herd:2},
 pinguin:{col:'#1c2230',bel:'#f4f4f0',biped:1,sp:.6,run:1.8,flee:7,herd:4},
 kamel:{col:'#c99a5a',bel:'#e0bc85',L:1.5,H:1.2,W:.36,nk:.85,hd:.28,ex:['hoecker','ohren','stummel'],sp:1,run:4,flee:10,herd:2},
 eidechse:{col:'#c9682a',bel:'#e8a05a',L:.55,H:.09,W:.12,nk:.05,hd:.11,ex:['schwanz'],sp:1.4,run:6,flee:6},
 krabbe:{col:'#d8402a',bel:'#f0a080',crab:1,sp:.8,run:3,flee:6,herd:3},
 ziege:{col:'#d8d2c6',bel:'#a8a090',L:.75,H:.55,W:.25,nk:.35,hd:.22,ex:['hoerner','bart','ohren','stummel'],sp:1.1,run:6,flee:10,herd:3},
 bison:{col:'#5a3a24',bel:'#3a2416',L:1.6,H:.85,W:.52,nk:.12,hd:.38,ex:['buckel','hoerner','stummel'],sp:.8,run:4.5,flee:11,herd:3,headCol:'#3a2416'},
 wolf:{col:'#4a4a52',bel:'#8a8a90',L:.9,H:.6,W:.23,nk:.35,hd:.25,ex:['ohren','rute'],sp:1.4,run:7,flee:12,herd:2}};
const BCRT=[['reh','schaf'],['eidechse'],['hase','pinguin'],['kamel','eidechse'],['krabbe'],['ziege'],['bison'],['ziege','eidechse'],['wolf']];
const CGEO={};
function critGeo(t){if(CGEO[t])return CGEO[t];const T=CRT[t],mb=new MB(mulberry(hashStr(t))),c=C(T.col),b=C(T.bel),hc=C(T.headCol||T.col),dark=C('#1a1410'),R={body:null,leg:null,hips:[]};
 if(T.biped){mb.ell(V(0,.45,0),.22,.38,.2,c);mb.ell(V(0,.42,.07),.17,.31,.16,b);mb.ell(V(0,.88,.02),.14,.14,.14,c);mb.cone(V(0,.86,.13),V(0,-.2,1),.14,.04,C('#f0a030'),4);
  for(const s of[1,-1]){mb.fin(V(s*.21,.6,0),V(s,-.8,0).normalize(),V(0,-1,-.2).normalize(),.16,.3,c);mb.ell(V(s*.07,.92,.12),.025,.025,.02,dark,3,5)}
  const l=new MB();l.box(V(0,-.03,.05),.09,.06,.16,C('#f0a030'));R.leg=l.geo();R.hips=[[.08,.04,0],[-.08,.04,0]]}
 else if(T.crab){mb.ell(V(0,.16,0),.3,.1,.22,c);for(const s of[1,-1]){for(let k=0;k<3;k++)mb.cone(V(s*.2,.14,-.1+k*.1),V(s,-.7,0),.3,.03,c,3);mb.cone(V(s*.15,.18,.18),V(s*.4,.3,1),.22,.06,c,4);mb.ell(V(s*.24,.24,.34),.08,.06,.09,c,3,6);mb.loft([V(s*.07,.2,.15),V(s*.07,.32,.17)],.015,.015,dark,{rad:3});mb.ell(V(s*.07,.33,.17),.03,.03,.03,dark,3,5)}}
 else{const L=T.L,H=T.H,wd=T.W,rr=t==='schaf'?wd*1.1:wd*.95,by=H+rr*.75,ex=T.ex||[],hp=V(0,by+rr*.3+T.nk*.85,L/2+T.nk*.45);
  mb.ell(V(0,by,0),wd,rr,L/2,(u,a)=>Math.sin(a)<-.5?b:c,6,8);
  if(ex.includes('wolle'))for(let k=0;k<9;k++)mb.ell(V((k%3-1)*wd*.55,by+rr*.55,(Math.floor(k/3)-1)*L*.28),wd*.45,rr*.45,L*.18,c,4,6);
  if(ex.includes('hoecker'))mb.ell(V(0,by+rr*.85,-L*.05),wd*.75,rr*.75,L*.2,c,4,7);
  if(ex.includes('buckel'))mb.ell(V(0,by+rr*.55,L*.22),wd*1.05,rr*.95,L*.3,hc,5,8);
  if(T.nk>.08)mb.loft([V(0,by+rr*.2,L/2-.08),hp.clone().add(V(0,-T.hd*.2,-T.hd*.3))],[wd*.45,wd*.32],[wd*.5,wd*.36],c,{rad:6});
  const hz=t==='eidechse'?V(0,by,L/2+T.hd*.6):hp;mb.ell(hz.clone().add(V(0,0,T.hd*.35)),T.hd*.55,T.hd*.55,T.hd,hc,5,7);
  for(const s of[1,-1])mb.ell(hz.clone().add(V(s*T.hd*.45,T.hd*.2,T.hd*.6)),T.hd*.1,T.hd*.1,T.hd*.08,dark,3,5);
  for(const s of[1,-1]){const top=hz.clone().add(V(s*T.hd*.3,T.hd*.4,0));
   if(ex.includes('ohren'))mb.fin(top,V(s*.6,1,0).normalize(),V(0,0,-1),T.hd*.5,T.hd*.4,hc);
   if(ex.includes('langohr'))mb.fin(top,V(s*.25,1,-.2).normalize(),V(0,0,-1),T.hd*1.8,T.hd*.5,c);
   if(ex.includes('geweih')){const g0=top.clone().add(V(-s*.04,.05,-.04));mb.cone(g0,V(s*.4,1,-.35),.5,.03,C('#d8c8a0'),4);mb.cone(g0.clone().add(V(s*.1,.25,-.08)),V(s*.2,.6,.6),.22,.02,C('#d8c8a0'),3);mb.cone(g0.clone().add(V(s*.16,.38,-.14)),V(s*.8,.6,-.2),.2,.02,C('#d8c8a0'),3)}
   if(ex.includes('hoerner'))mb.cone(top.clone().add(V(-s*.04,0,-.02)),V(s*.35,.6,-1),T.hd*1.4,T.hd*.14,C('#cfc2a8'),4)}
  if(ex.includes('bart'))mb.cone(hz.clone().add(V(0,-T.hd*.5,T.hd*.6)),V(0,-1,.2),T.hd*.8,T.hd*.12,C('#e8e2d6'),4);
  if(ex.includes('schwanz'))mb.cone(V(0,by,-L/2+.02),V(0,-.15,-1),L*.95,wd*.7,c,5);
  if(ex.includes('rute'))mb.cone(V(0,by+rr*.2,-L/2+.05),V(0,-.5,-1),.5,.08,c,5);
  if(ex.includes('stummel'))mb.cone(V(0,by+rr*.3,-L/2+.02),V(0,.2,-1),.12,.05,b,4);
  const lr=Math.max(.025,wd*.22),lc=C(T.legCol||T.col),l=new MB();l.loft([V(0,.02,0),V(0,-H+.04,0)],[lr,lr*.7],[lr,lr*.7],lc,{rad:5,up:new V3(0,0,1)});l.box(V(0,-H+.03,0),lr*1.6,.06,lr*1.8,dark);R.leg=l.geo();
  for(const z of[L*.32,-L*.32])for(const s of[1,-1])R.hips.push([s*wd*.55,H,z])}
 R.body=mb.geo();CGEO[t]=R;return R}
class Critter{
 constructor(t,x,z,seed){const T=this.T=CRT[t],g=critGeo(t);this.t=t;this.root=new THREE.Group();this.inner=new THREE.Group();this.root.add(this.inner);if(T.crab)this.inner.rotation.y=Math.PI/2;
  this.inner.add(new THREE.Mesh(g.body,W.dmat));this.legs=[];if(g.leg)for(const h of g.hips){const p=new THREE.Group();p.position.set(h[0],h[1],h[2]);p.add(new THREE.Mesh(g.leg,W.dmat));this.inner.add(p);this.legs.push(p)}
  const r=mulberry(seed);this.rng=r;this.sc=(.85+.3*r())*1.35;this.root.scale.setScalar(this.sc);this.pos=V(x,0,z);this.home=V(x,0,z);this.tgt=V(x,0,z);this.yaw=r()*TAU;this.tm=r()*3;this.ph=r()*9;this.fleeT=0;
  this.root.traverse(o=>{if(o.isMesh)o.castShadow=true});scene.add(this.root);this.update(0)}
 update(dt){const T=this.T,P=PL.pos,dx0=this.pos.x-P.x,dz0=this.pos.z-P.z,pd=Math.hypot(dx0,dz0)||1,high=PL.fly&&P.y-gh(P.x,P.z)>8;
  if(G.mode==='explore'&&pd<T.flee*(high?.4:1)){if(this.fleeT<=0&&T.run>4&&Math.random()<.5)fx.burst('neutral',this.pos.clone().add(V(0,.3,0)),3,.3);this.fleeT=2.2;this.tgt.set(this.pos.x+dx0/pd*14,0,this.pos.z+dz0/pd*14)}
  this.tm-=dt;if(this.fleeT>0)this.fleeT-=dt;else if(this.tm<=0){this.tm=2+this.rng()*5;if(this.rng()<.45)this.tgt.copy(this.pos);else{const a=this.rng()*TAU,r=3+this.rng()*9;this.tgt.set(this.home.x+Math.cos(a)*r,0,this.home.z+Math.sin(a)*r)}}
  const dx=this.tgt.x-this.pos.x,dz=this.tgt.z-this.pos.z,dd=Math.hypot(dx,dz),sp=this.fleeT>0?T.run:T.sp;let mvd=0;
  if(dd>.3&&dt>0){this.yaw=angLerp(this.yaw,Math.atan2(dx,dz),dt*(this.fleeT>0?6:2.5));const v=Math.min(sp*dt,dd),nx=this.pos.x+Math.sin(this.yaw)*v,nz=this.pos.z+Math.cos(this.yaw)*v,h=gh(nx,nz),ok=T.crab?h>-.3&&h<2.5:h>.4;
   if(ok){this.pos.x=nx;this.pos.z=nz;mvd=sp;if(solidPush(this.pos,.22*this.sc,h+.3)&&this.fleeT<=0)this.tm=Math.min(this.tm,.6)}else{this.tgt.copy(this.home);this.fleeT=0}}
  this.ph+=dt*(mvd?2.4+mvd*1.5:0);const s=Math.sin(this.ph);let bob=0;
  if(T.hop){bob=mvd?Math.abs(Math.sin(this.ph*.8))*.35:0;for(const l of this.legs)l.rotation.x=mvd?-.5+.6*Math.sin(this.ph*1.6):0}
  else if(T.biped){this.inner.rotation.z=mvd?.2*s:0;this.legs.forEach((l,i)=>l.rotation.x=mvd?.5*Math.sin(this.ph+i*Math.PI):0)}
  else if(T.crab)bob=mvd?.03*Math.abs(s):0;
  else this.legs.forEach((l,i)=>l.rotation.x=mvd?Math.min(.9,.3+mvd*.08)*Math.sin(this.ph+(i===0||i===3?0:Math.PI)):0);
  this.root.position.set(this.pos.x,Math.max(gh(this.pos.x,this.pos.z),T.crab?-1:WATER)+bob*this.sc,this.pos.z);this.root.rotation.y=this.yaw}
 dispose(){this.root.removeFromParent()}}
const CRITS=[];
function spawnCritters(ch){ch.crDone=1;const r=mulberry(hash2(ch.cx,ch.cz,W.seed+555)*4e9),q=r(),n=q<.5?1:q<.75?2:0;
 for(let k=0;k<n;k++){const i=2+Math.floor(r()*(ch.N-4)),j=2+Math.floor(r()*(ch.N-4)),x=ch.x0+i*ch.st,z=ch.z0+j*ch.st,h=ch.hh[j*ch.N+i],L=BCRT[argmax(samp(x,z).w)],t=L[Math.floor(r()*L.length)],T=CRT[t];
  const good=(x,z)=>{const hh=gh(x,z);return T.crab?hh>-.3&&hh<2:hh>.6};if(!good(x,z)||Math.hypot(x,z)<22||W.flat.some(f=>Math.hypot(x-f.x,z-f.z)<f.R))continue;
  const m=T.herd?1+Math.floor(r()*T.herd):1;for(let q2=0;q2<m;q2++){const px=x+(r()-.5)*6,pz=z+(r()-.5)*6;if(!good(px,pz))continue;const c=new Critter(t,px,pz,Math.floor(r()*1e6));c.ck=ch.cx+','+ch.cz;CRITS.push(c)}}}
function manageCritters(){for(const ch of W.chunks.values())if(!ch.crDone&&Math.abs(ch.x0+CH/2-PL.pos.x)<CH*1.6&&Math.abs(ch.z0+CH/2-PL.pos.z)<CH*1.6)spawnCritters(ch);
 for(let i=CRITS.length-1;i>=0;i--){const c=CRITS[i];if(!W.chunks.has(c.ck)){c.dispose();CRITS.splice(i,1)}}}
const BIRDS=(()=>{const mat=new THREE.MeshLambertMaterial({color:'#2b2b33',side:THREE.DoubleSide}),wg=new THREE.BufferGeometry();wg.setAttribute('position',new THREE.Float32BufferAttribute([0,0,.15,0,0,-.15,.8,0,-.12],3));wg.computeVertexNormals();
 const bg=new THREE.SphereGeometry(.14,5,4);bg.scale(1,.8,2.2);const grp=new THREE.Group(),list=[];scene.add(grp);
 for(let i=0;i<12;i++){const b=new THREE.Group(),l=new THREE.Mesh(wg,mat),r=new THREE.Mesh(wg,mat);r.scale.x=-1;b.add(new THREE.Mesh(bg,mat),l,r);b.scale.setScalar(1.4);grp.add(b);list.push({b,l,r,off:i/12*TAU,rr:6+Math.random()*8,hh:Math.random()*4,sp:.9+Math.random()*.3})}
 return{grp,list,c:V(0,25,0),a:0,t:0}})();
function updBirds(dt){const B=BIRDS,on=CTX.day&&CTX.wx!=='gewitter'&&G.mode!=='battle';B.grp.visible=on;if(!on)return;B.t+=dt;B.a+=dt*.35;
 const tgt=V(PL.pos.x+30*Math.sin(B.t*.05),Math.max(gh(PL.pos.x,PL.pos.z),WATER)+24,PL.pos.z+30*Math.cos(B.t*.07));B.c.lerp(tgt,1-Math.exp(-dt*.3));
 for(const o of B.list){const a=B.a*o.sp+o.off,A=o.rr*1.6,Bz=o.rr;o.b.position.set(B.c.x+Math.cos(a)*A,B.c.y+o.hh+Math.sin(B.t+o.off),B.c.z+Math.sin(a)*Bz);o.b.rotation.y=Math.atan2(-Math.sin(a)*A,Math.cos(a)*Bz);const f=Math.sin(B.t*9+o.off*3)*.6;o.l.rotation.z=f;o.r.rotation.z=-f}}
const FF=(()=>{const n=70,p=new Float32Array(n*3).fill(-9999),g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));const m=new THREE.PointsMaterial({size:.28,map:DOT,color:'#d8ff6a',transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false});const s=new THREE.Points(g,m);s.frustumCulled=false;scene.add(s);return{s,p,n,m,ph:new Float32Array(n).map(()=>Math.random()*9)}})();
function updFF(dt){const on=!CTX.day&&(PL.bio===0||PL.bio===8)&&G.mode==='explore';FF.m.opacity=lerp(FF.m.opacity,on?.9:0,Math.min(1,dt*2));if(FF.m.opacity<.02)return;const P=PL.pos;
 for(let i=0;i<FF.n;i++){const k=i*3;if(Math.abs(FF.p[k]-P.x)>22||Math.abs(FF.p[k+2]-P.z)>22){FF.p[k]=P.x+(Math.random()-.5)*44;FF.p[k+2]=P.z+(Math.random()-.5)*44;FF.p[k+1]=gh(FF.p[k],FF.p[k+2])+.8+Math.random()*2.5}
  FF.ph[i]+=dt;FF.p[k]+=Math.sin(FF.ph[i]*.7+i)*dt*.6;FF.p[k+1]+=Math.sin(FF.ph[i]*1.3)*dt*.3;FF.p[k+2]+=Math.cos(FF.ph[i]*.6+i)*dt*.6}FF.s.geometry.attributes.position.needsUpdate=true}

/* ---- Paket 21: Objektkollision ---- */
// alle festen Dinge in der Nähe: fn(x,z,r,y,top,cr,cb) – r Stammradius, top Höhe, cr Kronenradius ab Höhe cb
function forSolids(x,z,R,fn){for(const ch of W.chunks.values()){if(Math.abs(ch.x0+CH/2-x)>CH/2+R||Math.abs(ch.z0+CH/2-z)>CH/2+R)continue;
  for(const c of ch.col)if(Math.abs(c.x-x)<R+3&&Math.abs(c.z-z)<R+3)fn(c.x,c.z,c.r,c.y,c.top,c.cr,c.cb);
  for(const o of ch.ob)if(Math.abs(o.x-x)<R+3&&Math.abs(o.z-z)<R+3)fn(o.x,o.z,2.2,o.m.position.y,3.5,0,9);
  for(const o of(ch.chests||[]))if(Math.abs(o.x-x)<R+2&&Math.abs(o.z-z)<R+2)fn(o.x,o.z,.75,o.h,1.1,0,9)}
 for(const st of STRUCT)if(Math.abs(st.x-x)<R+4&&Math.abs(st.z-z)<R+4){if(st.y==null)st.y=gh(st.x,st.z);fn(st.x,st.z,st.r,st.y-1,st.top||5.5,0,9)}
 for(const g of BUILT.values())if(g.userData.cols&&Math.abs(g.position.x-x)<R+8&&Math.abs(g.position.z-z)<R+8)for(const c of g.userData.cols)fn(c[0],c[1],c[2],g.position.y-.5,c[3],0,9);
 if(MERCH.o&&Math.abs(MERCH.o.x-x)<R+4&&Math.abs(MERCH.o.z-z)<R+4)fn(MERCH.o.x,MERCH.o.z,1.7,MERCH.o.pos.y-.5,3,0,9)}
// schiebt p seitlich aus allem heraus, was auf Höhe y im Weg ist (gleitet entlang statt hängen zu bleiben)
function solidPush(p,rad,y){let hit=0;forSolids(p.x,p.z,rad+3,(cx,cz,r,by,top,cr,cb)=>{const rel=y-by;if(rel>top||rel<-1.5)return;const rr=(cr&&rel>cb?cr:r);if(rr<=0)return;
  const R=rr+rad,dx=p.x-cx,dz=p.z-cz,d=Math.hypot(dx,dz);if(d<R){if(d<1e-4){p.x+=R;return}p.x=cx+dx/d*R;p.z=cz+dz/d*R;hit=1}});return hit}
const _pf=new V3();
function playerPush(d,sc,y){solidPush(PL.pos,.5*sc,y);const fl=d.len*.28;_pf.set(PL.pos.x+Math.sin(PL.yaw)*fl,0,PL.pos.z+Math.cos(PL.yaw)*fl);const ox=_pf.x,oz=_pf.z;
 if(solidPush(_pf,.35*sc,y)){PL.pos.x+=_pf.x-ox;PL.pos.z+=_pf.z-oz;solidPush(PL.pos,.5*sc,y)}}
// Kollision der Schlafplätze im Weltmaß: [x,z,r,Höhe]
function siteCols(s,rot){const L=[],c=Math.cos(rot),sn=Math.sin(rot),at=(x,z,r,h)=>L.push([s.x+x*c+z*sn,s.z-x*sn+z*c,r,h]);
 if(s.t==='spring')return L;
 if(s.st==='zelt'){at(-2.4,-1.2,1.9,2.6);at(1.2,1,.6,.6)}
 else if(s.st==='hoehle'){for(let k=0;k<9;k++){const a=Math.PI*(.02+.96*k/8);at(Math.cos(a)*3.4,-Math.sin(a)*3.4+.4,1,4)}}
 return L}
// Kamera-Durchsicht: Bäume zwischen Kamera und Drache werden halb durchsichtig
const GHOST=new Map(),GMAT=new Map();let ghostT=0;
const ghostMat=m=>{let g=GMAT.get(m);if(!g){g=m.isMeshBasicMaterial?new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.3,depthWrite:false}):new THREE.MeshStandardMaterial({vertexColors:true,flatShading:true,transparent:true,opacity:.28,depthWrite:false,roughness:.9});GMAT.set(m,g)}return g};
function ghostUpdate(a,b){const want=new Set(),bx=b.x-a.x,bz=b.z-a.z,L2=bx*bx+bz*bz||1;
 for(const ch of W.chunks.values()){if(Math.abs(ch.x0+CH/2-b.x)>CH||Math.abs(ch.z0+CH/2-b.z)>CH)continue;for(const c of ch.col){if(!c.parts||c.top<1.4)continue;
  const t=((c.x-a.x)*bx+(c.z-a.z)*bz)/L2;if(t<.02||t>.97)continue;const d=Math.hypot(c.x-a.x-bx*t,c.z-a.z-bz*t),yy=a.y+(b.y-a.y)*t;if(d<Math.max(c.r,c.cr)+.6&&yy<c.y+c.top+.6)want.add(c)}}
 for(const c of want)if(!GHOST.has(c)){const ms=[];for(const[im,i]of c.parts){const m=new THREE.Mesh(im.geometry,ghostMat(im.material));m.matrixAutoUpdate=false;m.matrix.copy(im.userData.pts[i][0]);m.renderOrder=3;scene.add(m);ms.push(m);im.setMatrixAt(i,ZERO);im.instanceMatrix.needsUpdate=true}GHOST.set(c,ms)}
 for(const[c,ms]of GHOST)if(!want.has(c))unghost(c,ms)}
function unghost(c,ms){for(const m of ms)m.removeFromParent();for(const[im,i]of c.parts){im.setMatrixAt(i,im.userData.pts[i][0]);im.instanceMatrix.needsUpdate=true}GHOST.delete(c)}
function ghostClear(){for(const[c,ms]of[...GHOST])unghost(c,ms)}

/* ---- Paket 15: Heilquellen und Schlafplätze ---- */
const SITES=new Map(),BUILT=new Map(),SLSTYLE=['zelt','hoehle','hoehle','zelt','horst','hoehle','zelt','hoehle','horst'],SLNAME={zelt:'Lagerplatz',hoehle:'Schlafhöhle',horst:'Drachenhorst'};
function sitesOf(i,j){const k=i+','+j;let s=SITES.get(k);if(s)return s;s={};const c=cellOf(i,j);
 const ok=(x,z)=>{const S=samp(x,z);if(S.h<1.2||argmax(S.w)!==c.b||S.flat||Math.hypot(x,z)<45||W.flat.some(f=>Math.hypot(x-f.x,z-f.z)<f.R+12))return null;const sl=Math.abs(samp(x+2.5,z).h-S.h)+Math.abs(samp(x,z+2.5).h-S.h);return sl<1.1?S.h:null};
 for(let t=0;t<16&&(!s.spring||!s.sleep);t++){const x=c.x+(hash2(i*13+t,j,W.seed+51)-.5)*170,z=c.z+(hash2(i,j*13+t,W.seed+52)-.5)*170,h=ok(x,z);if(h==null)continue;
  if(!s.spring)s.spring={t:'spring',x,z,y:h,key:'sp'+k,n:'Heilquelle'};else if(Math.hypot(x-s.spring.x,z-s.spring.z)>45)s.sleep={t:'sleep',x,z,y:h,key:'sl'+k,st:SLSTYLE[c.b],n:SLNAME[SLSTYLE[c.b]]}}
 SITES.set(k,s);return s}
function sitesNear(x,z,R){const out=[],ci=Math.round(x/CELL),cj=Math.round(z/CELL),n=Math.ceil(R/CELL);for(let a=-n;a<=n;a++)for(let b=-n;b<=n;b++){const s=sitesOf(ci+a,cj+b);for(const t of['spring','sleep'])if(s[t]&&Math.hypot(s[t].x-x,s[t].z-z)<R)out.push(s[t])}return out}
function springMesh(){const g=new THREE.Group(),mb=new MB(mulberry(3));for(let k=0;k<10;k++){const a=k/10*TAU;mb.bipyr(V(Math.cos(a)*2.7,.1,Math.sin(a)*2.7),V(Math.cos(a)*.3,1,Math.sin(a)*.3),.9+(k%3)*.3,.5,C(k%2?'#8a8f96':'#a7adb2'),5)}
 mb.loft([V(0,-.6,0),V(0,.05,0)],2.6,2.6,C('#5a5f66'),{rad:12,up:new V3(0,0,1)});for(let k=0;k<12;k++){const a=k/12*TAU+.2,r=3.4+(k%3)*.4;mb.ell(V(Math.cos(a)*r,.15,Math.sin(a)*r),.13,.1,.13,C(['#ff7ab0','#ffe05a','#9ad0ff'][k%3]),3,5)}
 g.add(mesh(mb));const w=new THREE.Mesh(GEO.sprw||(GEO.sprw=new THREE.CylinderGeometry(2.35,2.35,.1,20)),SPRW);w.position.y=.12;g.add(w);g.userData.water=w;return g}
function sleepMesh(st){const g=new THREE.Group(),mb=new MB(mulberry(hashStr(st))),straw=C('#d8b65a');
 if(st==='hoehle'){for(let k=0;k<9;k++){const a=Math.PI*(.02+.96*k/8);mb.bipyr(V(Math.cos(a)*3.4,0,-Math.sin(a)*3.4+.4),V(-Math.cos(a)*.25,1,.15),3.2+(k%2)*.8,1.1,C(k%2?'#6f675d':'#857c70'),5)}
  mb.ell(V(0,3,-1.2),3.8,.9,2.8,C('#7d756a'),4,8);mb.ell(V(0,.05,-1),2.6,.05,2,C('#2a2420'),3,8);mb.ell(V(0,.18,-1),1.5,.2,1,straw,4,8)}
 else if(st==='zelt'){mb.cone(V(-2.4,0,-1.2),V(0,1,0),2.6,2.1,C('#c9763a'),4);mb.box(V(-2.4,.9,.2),.5,1.6,.05,C('#4a3020'));mb.box(V(-.6,.12,-1.8),.8,.15,1.8,C('#4f7a9a'));
  for(let k=0;k<7;k++){const a=k/7*TAU;mb.bipyr(V(1.2+Math.cos(a)*.55,.08,1+Math.sin(a)*.55),Y,.25,.16,C('#7d756a'),4)}for(let k=0;k<3;k++)mb.box(V(1.2,.15,1),.12,.12,.9,C('#5a3d26'),0,k*1.05,0);
  for(const[x,z]of[[2.6,1.4],[1.2,2.6]])mb.box(V(x,.2,z),1,.3,.32,C('#6b4a2a'),0,Math.atan2(x-1.2,z-1),0);
  const fl=new THREE.Mesh(new MB().bipyr(V(0,0,0),Y,.9,.28,C('#ffb238'),5).geo(),FLAME);fl.position.set(1.2,.4,1);g.add(fl);g.userData.flame=fl}
 else{mb.loft([V(0,-.2,0),V(0,.35,0),V(0,.6,0)],[2.6,2.4,1.7],[2.6,2.4,1.7],(u,a)=>C(Math.sin(a*6)>0?'#c9a55a':'#a8843f'),{rad:14,up:new V3(0,0,1)});for(let k=0;k<6;k++){const a=k/6*TAU;mb.fin(V(Math.cos(a)*2.2,.55,Math.sin(a)*2.2),V(Math.cos(a),.6,Math.sin(a)).normalize(),V(-Math.sin(a),0,Math.cos(a)),.5,.7,C(k%2?'#e8e2d6':'#b45cff'))}mb.ell(V(.5,.6,.3),.3,.18,.3,C('#f2ede0'),3,6)}
 g.add(mesh(mb));return g}
function manageSites(){const near=sitesNear(PL.pos.x,PL.pos.z,240),keep=new Set();for(const s of near){keep.add(s.key);if(BUILT.has(s.key))continue;const g=s.t==='spring'?cached('spring',springMesh):cached('sleep'+s.st,()=>sleepMesh(s.st));g.position.set(s.x,s.y,s.z);g.rotation.y=hash2(s.x|0,s.z|0)*TAU;g.userData.site=s;g.userData.cols=siteCols(s,g.rotation.y);scene.add(g);BUILT.set(s.key,g)}
 for(const[k,g]of BUILT)if(!keep.has(k)&&Math.hypot(g.position.x-PL.pos.x,g.position.z-PL.pos.z)>320){g.removeFromParent();BUILT.delete(k)}}
function siteTick(dt){const P=PL.pos,now=Date.now();let ns=null,nd=1e9,nf=null,nfd=1e9;
 for(const g of BUILT.values()){const s=g.userData.site,d=Math.hypot(s.x-P.x,s.z-P.z);if(s.t==='spring'){if(d<nd){nd=d;ns=s}g.userData.water.material=(G.sprRest[s.key]||0)>now?SPRW2:SPRW}else{if(g.userData.flame)g.userData.flame.scale.set(1,.75+.5*Math.random(),1);if(s.st==='zelt'&&d<nfd){nfd=d;nf=s}}}
 sprLamp.intensity=ns&&nd<50?(CTX.day?4:12):0;if(ns)sprLamp.position.set(ns.x,ns.y+2,ns.z);fireLamp.intensity=nf&&nfd<60&&!CTX.day?25:0;if(nf)fireLamp.position.set(nf.x,nf.y+1.4,nf.z);
 if(!ns)return;const rest=(G.sprRest[ns.key]||0)>now;if(!rest&&nd<40&&Math.random()<dt*3)fx.burst('heal',V(ns.x+(Math.random()-.5)*3,ns.y+.3,ns.z+(Math.random()-.5)*3),2,.3);
 if(nd<3.4&&!PL.fly){const dr=D(),mx=maxHp();if(rest){if(!G.sprMsg){G.sprMsg=1;toast('Diese Quelle ruht noch – sie sammelt neue Kraft')}}
  else if(dr.hp<mx-.5){if(!G.sprMsg){G.sprMsg=1;toast(dr.name+' badet in der Heilquelle …')}dr.hp=Math.min(mx,dr.hp+mx*.3*dt);if(Math.random()<dt*8)fx.burst('heal',PL.d.chest(),3,.4);
   if(dr.hp>=mx-.5){dr.hp=mx;G.sprRest[ns.key]=now+120000;toast(dr.name+' ist wieder voll bei Kräften');AU.fanfare();const L=SAVE.stats.springs||(SAVE.stats.springs=[]);if(!L.includes(ns.key)){L.push(ns.key);if(L.length>=5)ach('quelle')}persist()}}}
 else G.sprMsg=0}
function sleepDlg(s){dlg(s.n,'<p>Hier kannst du dich mit deinen Drachen ausruhen. <b>Alle</b> Drachen im Stall werden geheilt, das Spiel wird gespeichert, und dieser Platz wird dein <b>Rückkehrpunkt</b>, falls du einen Kampf verlierst.</p>',[{t:'Bis zum Morgen schlafen',cls:'pri',fn:()=>sleepAt(s,.27)},{t:'Bis zur Nacht schlafen',fn:()=>sleepAt(s,.8)},{t:'Kurz ausruhen',fn:()=>sleepAt(s,(G.tod+.08)%1)},{t:'Weiter',fn:null}])}
async function sleepAt(s,tod){G.paused=true;await fade(true);G.tod=tod;for(const d of SAVE.stall)d.hp=maxHp(d);SAVE.home=[+s.x.toFixed(1),+s.z.toFixed(1)];G.sprRest={};await wait(900);await fade(false);G.paused=false;
 toast('Ausgeruht – alle Drachen sind wieder fit');setTimeout(()=>toast('Neuer Rückkehrpunkt: '+s.n),900);ach('schlaf');hudUpdate(true);persist()}
async function returnHome(){G.paused=true;await fade(true);const h=SAVE.home||[0,6];PL.pos.set(h[0]+2.5,0,h[1]+2.5);manageChunks(PL.pos.x,PL.pos.z,true);PL.pos.y=Math.max(gh(PL.pos.x,PL.pos.z),WATER);PL.fly=false;PL.d.root.position.copy(PL.pos);
 const dr=D();dr.hp=Math.max(dr.hp,Math.round(maxHp()*.5));PL.ward=4;camera.position.copy(PL.pos.clone().add(V(-Math.sin(PL.yaw)*12,8,-Math.cos(PL.yaw)*12)));await wait(500);await fade(false);G.paused=false;
 toast(dr.name+' hat sich am '+(SAVE.home?'Rückkehrpunkt':'Nest')+' erholt');hudUpdate(true);persist()}

/* ---- Paket 16: Schuppen, Truhen, Händler, Sternschnuppen, Dracheneier ---- */
const SCALEG=new MB().bipyr(V(0,0,0),Y,.7,.28,C('#ffffff'),3).geo(),SCALEM={};for(const e of ELS)SCALEM[e]=new THREE.MeshStandardMaterial({color:EL[e].glow,emissive:EL[e].glow,emissiveIntensity:.7,flatShading:true});
function chestMesh(){const g=new THREE.Group(),mb=new MB(mulberry(8)),gold=C('#d8b44a');mb.box(V(0,.35,0),1.2,.7,.8,C('#7a4a26'));mb.box(V(0,.35,0),1.24,.12,.84,gold);for(const x of[-.45,.45])mb.box(V(x,.35,0),.1,.74,.84,gold);g.add(mesh(mb));
 const lid=new THREE.Group();lid.position.set(0,.7,-.4);const lm=new MB(mulberry(9));lm.box(V(0,.15,.4),1.22,.3,.82,C('#8a5a2e'));lm.box(V(0,.08,.82),.22,.22,.06,C('#ffd84a'));lid.add(mesh(lm));g.add(lid);g.userData.lid=lid;return g}
function extras(ch){ch.chests=[];ch.scales=[];if(ch.cx===0&&ch.cz===0)return;const r=mulberry(hash2(ch.cx,ch.cz,W.seed+733)*4e9),pick=()=>{for(let t=0;t<8;t++){const i=2+Math.floor(r()*(ch.N-4)),j=2+Math.floor(r()*(ch.N-4)),x=ch.x0+i*ch.st,z=ch.z0+j*ch.st,h=ch.hh[j*ch.N+i];if(h>.6&&!W.flat.some(f=>Math.hypot(x-f.x,z-f.z)<f.R+4)&&!ch.col.some(c=>Math.hypot(c.x-x,c.z-z)<c.r+1.6))return{x,z,h}}return null};
 if(r()<.14){const key='c'+ch.cx+','+ch.cz,p=pick();if(p&&!SAVE.chest[key]){const m=cached('chest',chestMesh);m.position.set(p.x,p.h,p.z);m.rotation.y=r()*TAU;scene.add(m);ch.chests.push({key,...p,m})}}
 const ns=r()<.4?1+Math.floor(r()*2):0;for(let k=0;k<ns;k++){const key='s'+ch.cx+','+ch.cz+','+k,p=pick(),el=ELS[Math.floor(r()*8)];if(!p||SAVE.scl[key])continue;const m=new THREE.Mesh(SCALEG,SCALEM[el]);m.position.set(p.x,p.h+1,p.z);scene.add(m);ch.scales.push({key,el,...p,m})}}
function scaleTick(dt){const P=PL.pos,t=performance.now()/1000;for(const ch of W.chunks.values()){if(!ch.scales||!ch.scales.length||Math.abs(ch.x0+CH/2-P.x)>CH*1.5||Math.abs(ch.z0+CH/2-P.z)>CH*1.5)continue;
 for(let i=ch.scales.length-1;i>=0;i--){const s=ch.scales[i];s.m.rotation.y=t*2;s.m.position.y=s.h+1+.2*Math.sin(t*2+s.x);if(Math.hypot(s.x-P.x,s.z-P.z)<1.8+PL.d.len*.15&&Math.abs(P.y-s.h)<3.5){
  s.m.removeFromParent();ch.scales.splice(i,1);SAVE.scl[s.key]=1;SAVE.scales++;fx.burst(s.el,V(s.x,s.h+1,s.z),20,.8);AU.coin();toast('Drachenschuppe gefunden ('+SAVE.scales+')');if(SAVE.scales>=50)ach('schuppe50');hudUpdate(true)}}}}
function openChest(c,ch){if(SAVE.chest[c.key])return;SAVE.chest[c.key]=1;c.m.userData.lid.rotation.x=-1.2;fx.burst('gold',V(c.x,c.h+1,c.z),50,1.4);AU.coin();
 const g=15+Math.round(Math.hypot(c.x,c.z)/12)+Math.floor(Math.random()*20),sc=2+Math.floor(Math.random()*3),fr=Math.random()<.4,bt=Math.random()<.2,egg=Math.random()<.08,o=['+'+g+' Gold','+'+sc+' Schuppen'];
 SAVE.gold+=g;SAVE.scales+=sc;if(fr){SAVE.fruit++;o.push('eine Drachenfrucht')}if(bt){SAVE.bait++;o.push('eine Lockfrucht')}if(Math.random()<.15){const k=randItem(1);addItem(k);o.push(ITEMS[k].n)}toast('Schatztruhe: '+o.join(', '));if(egg)setTimeout(()=>giveEgg(),1200);
 ch.chests.splice(ch.chests.indexOf(c),1);setTimeout(()=>c.m.removeFromParent(),3000);hudUpdate(true);persist()}
const MERCH={o:null,t:45};
function merchMB(){const mb=new MB(mulberry(41)),red=C('#b8321f'),cream=C('#f2ead8');mb.box(V(0,.95,0),1.6,.8,2.6,C('#8a5a32'));for(const s of[1,-1])for(const z of[.85,-.85])mb.loft([V(s*.82,.45,z),V(s*.98,.45,z)],.45,.45,C('#4a3424'),{rad:10});
 for(const x of[-.7,.7])for(const z of[-1.15,1.15])mb.box(V(x,1.7,z),.08,1.1,.08,C('#5a3d26'));for(let k=0;k<5;k++)mb.box(V(0,2.3,-1.2+k*.6),1.8,.1,.6,k%2?red:cream);
 for(let k=0;k<4;k++)mb.box(V((k%2-.5)*.6,1.5,(Math.floor(k/2)-.5)*1),.45,.35,.45,C(['#c9a55a','#6b4a2a','#4fb3e8','#b45cff'][k]));
 mb.cone(V(1.6,0,.4),Y,1.4,.42,C('#2e6f4e'),6);mb.ell(V(1.6,1.55,.4),.24,.26,.24,C('#f1c9a5'),5,7);mb.cone(V(1.6,1.72,.4),Y,.55,.4,C('#6b2a7a'),6);return mb}
function spawnMerch(){for(let k=0;k<10;k++){const a=PL.yaw+(Math.random()-.5)*1.4,d=24+Math.random()*12,x=PL.pos.x+Math.sin(a)*d,z=PL.pos.z+Math.cos(a)*d,S=samp(x,z);if(S.h<1||S.flat)continue;let busy=0;forSolids(x,z,4,(cx,cz,r)=>{if(Math.hypot(cx-x,cz-z)<r+3)busy=1});if(busy)continue;
 const y=gh(x,z),m=new THREE.Group();m.add(cached('merch',()=>mesh(merchMB())));m.position.set(x,y,z);m.rotation.y=Math.atan2(PL.pos.x-x,PL.pos.z-z)-Math.PI/2;scene.add(m);const lab=document.createElement('div');lab.className='me';lab.textContent='Wandernder Händler';$('labels').append(lab);
 MERCH.o={x,z,m,t:240,lab,pos:V(x,y,z),far:1,stock:{egg:1,xp:2}};toast('Ein wandernder Händler ist in der Nähe!');return true}return false}
function merchTick(dt){const o=MERCH.o;if(o){o.t-=dt;if(o.t<=0||Math.hypot(o.x-PL.pos.x,o.z-PL.pos.z)>220){o.m.removeFromParent();o.lab.remove();MERCH.o=null;MERCH.t=120}return}
 MERCH.t-=dt;if(MERCH.t<=0){MERCH.t=60;if(Math.random()<.4&&!PL.fly)spawnMerch()}}
function merchDlg(){const o=MERCH.o;if(!o)return;const buy=(c,f)=>()=>{if(SAVE.gold<c)return;SAVE.gold-=c;f();AU.coin();ach('haendler');hudUpdate(true);persist();merchDlg()};
 dlg('Wandernder Händler','<p>Willkommen, Drachenfreund! Seltene Waren, nur kurz im Angebot. Du hast '+SAVE.gold+' Gold.</p>',[
  {t:'Drachenei (150 Gold)'+(o.stock.egg?'':' – ausverkauft'),dis:!o.stock.egg||SAVE.gold<150,fn:buy(150,()=>{o.stock.egg--;giveEgg()})},
  {t:'Erfahrungstrank (70 Gold)'+(o.stock.xp?'':' – ausverkauft'),dis:!o.stock.xp||SAVE.gold<70,fn:buy(70,()=>{o.stock.xp--;const ups=giveXp(D(),Math.round(xpNeed(D().lvl)*.6));toast(D().name+' trinkt den Trank – +Erfahrung!');if(ups)evolveCheck()})},
  {t:'3 Lockfrüchte (60 Gold)',dis:SAVE.gold<60,fn:buy(60,()=>{SAVE.bait+=3})},{t:'Drachenfrucht (15 Gold)',dis:SAVE.gold<15,fn:buy(15,()=>{SAVE.fruit++})},{t:'Tschüss',fn:null}])}
const STAR={t:0,cool:40,m:null,lt:0};
function shootStar(){const at=(x,y)=>{const q=V(x,y,.5).unproject(camera).sub(camera.position).normalize();return camera.position.clone().addScaledVector(q,260)},a=at(-.75,.82),e=at(.55,.45),dir=e.clone().sub(a);STAR.sp=dir.length()/1.3;dir.normalize();
 const g=new THREE.SphereGeometry(1,6,4);g.scale(1,1,30);const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:'#ffffff',transparent:true,blending:THREE.AdditiveBlending,fog:false,depthWrite:false,toneMapped:false}));m.position.copy(a);m.lookAt(a.clone().add(dir));scene.add(m);STAR.m=m;STAR.dir=dir;STAR.lt=0;STAR.t=9;AU.whoosh()}
function starTick(dt){if(STAR.m){STAR.lt+=dt;STAR.m.position.addScaledVector(STAR.dir,STAR.sp*dt);STAR.m.material.opacity=1-STAR.lt/1.6;if(STAR.lt>1.6){STAR.m.removeFromParent();STAR.m.geometry.dispose();STAR.m=null}}
 if(STAR.t>0)STAR.t-=dt;if(!CTX.day&&G.mode==='explore'){STAR.cool-=dt;if(STAR.cool<=0){STAR.cool=60+Math.random()*80;if(Math.random()<.65){shootStar();toast('Eine Sternschnuppe! Schnell etwas wünschen!')}}}}
function wishDlg(){STAR.t=0;ach('stern');dlg('Sternschnuppe','<p>Schnell, wünsch dir etwas!</p>',[{t:'Erfahrung für '+D().name,cls:'pri',fn:()=>{const ups=giveXp(D(),Math.round(xpNeed(D().lvl)*.4));toast('Dein Wunsch geht in Erfüllung: Erfahrung!');hudUpdate(true);if(ups)evolveCheck();persist()}},
 {t:'Gold',fn:()=>{const g=40+D().lvl*6;SAVE.gold+=g;AU.coin();toast('Dein Wunsch geht in Erfüllung: +'+g+' Gold');hudUpdate(true);persist()}},{t:'Glück beim Zähmen (2 Lockfrüchte)',fn:()=>{SAVE.bait+=2;toast('Dein Wunsch geht in Erfüllung: 2 Lockfrüchte');persist()}}])}
function giveEgg(el,o={}){el=el||ELS[Math.floor(Math.random()*8)];SAVE.eggs.push({el,w:0,leg:o.leg?1:0});buildNestUp();toast(o.leg?'Du hast ein legendäres Boss-Ei ('+EL[el].n+')! Es schlüpft nach 5 gewonnenen Kämpfen.':'Du hast ein '+EL[el].n+'-Drachenei! Es schlüpft nach 5 gewonnenen Kämpfen.');persist()}
function eggTick(){if(!SAVE.eggs.length)return;for(const e of SAVE.eggs)e.w++;const ready=SAVE.eggs.find(e=>e.w>=eggNeed());if(!ready)return;if(SAVE.stall.length>=12){toast('Ein Ei will schlüpfen, aber dein Stall ist voll');return}SAVE.eggs.splice(SAVE.eggs.indexOf(ready),1);setTimeout(()=>hatch(ready.el,ready.leg,ready.el2,ready.lv,ready.aur),700)}
function hatch(el,leg,el2,lv,aur){const shiny=!leg&&Math.random()<.08?1:0,lvl=aur?Math.max(10,Math.floor(D().lvl*.9)):leg?Math.max(10,Math.floor(D().lvl*.8)):el2?Math.max(1,lv||1):Math.max(1,Math.floor(D().lvl/2)),n={id:SAVE.nextId++,name:aur?'Aurion':leg&&!el2?LEGN[el]:el2?hybName(el,el2)+' '+(SAVE.stall.filter(s=>s.el2&&hybKey(s.el,s.el2)===hybKey(el,el2)).length+1):EL[el].nm+' '+(SAVE.stall.filter(s=>s.el===el).length+1),el,lvl,xp:0,hp:null,sk:[0,0,0],look:null,shiny};if(leg)n.leg=1;if(el2){n.el2=el2;if(!aur){SAVE.hyb[hybKey(el,el2)]=1;ach('zucht1');if(Object.keys(SAVE.hyb).length>=10)ach('zucht10')}}if(aur){SAVE.camp.st=7;ach('kampagne')}n.hp=maxHp(n);SAVE.stall.push(n);if(leg)ach('legende');buildNestUp();
 bookMark(el,stageOf(lvl),'t');ach('ei');checkStallAch();AU.fanfare();fx.burst(el,PL.d.chest(),50,1.4);persist();
 dlg('Ein Ei schlüpft!','<p>Aus dem Ei krabbelt ein '+(leg?'legendärer ':shiny?'schillernder ':'')+speciesName(n)+(el2?' – halb '+EL[el].n+', halb '+EL[el2].n:'')+' (Lv '+lvl+').'+(el2?' Sein zweiter Angriff ist '+MOVES[el2][1].name+', und er wehrt sich zum Teil wie ein '+EL[el2].n+'drache.':'')+(leg?' Legendäre Drachen haben mehr Lebenspunkte, Angriff und Abwehr.':'')+' Wie soll er heißen?</p><input id="hatchName" maxlength="14" value="'+esc(n.name)+'">',[{t:'Willkommen!',cls:'pri',fn:()=>{const v=$('hatchName').value.trim();if(v)n.name=v.slice(0,14);persist();refreshPaddock();toast(n.name+' wohnt jetzt in deinem Stall')}}])}
function shop(v){const job=SAVE.jobs[v.id],disc=Math.min(8,Math.floor(SAVE.rep.dorf/10)*2),pf=20-disc,pb=35-disc,L=BIO[argmax(samp(v.x,v.z).w)].wild;
 let jt='';if(job){jt=job.have>=job.n?'<p><b>Auftrag erfüllt!</b> Du hast '+job.n+' '+EL[job.el].n+'drachen besiegt.</p>':'<p>Auftrag: '+EL[job.el].n+'drachen besiegt: '+job.have+' von '+job.n+'.</p>'}
 const b=[];if(job&&job.have>=job.n)b.push({t:'Belohnung abholen',cls:'pri',fn:()=>{const g=25+5*job.lvl;SAVE.gold+=g;SAVE.rep.dorf+=2;const ups=giveXp(D(),20*job.lvl);delete SAVE.jobs[v.id];AU.coin();toast('+'+g+' Gold, Ruf im Dorf +2');hudUpdate(true);persist();if(ups)evolveCheck()}});
 else if(!job&&(SAVE.q[QUESTS.find(x=>x.v===v.id).id]||{}).st==='fertig')b.push({t:'Neuer Auftrag',fn:()=>{const el=L[Math.floor(Math.random()*L.length)];SAVE.jobs[v.id]={el,n:3,have:0,lvl:Math.max(1,Math.round(Math.hypot(v.x,v.z)/110))};toast('Auftrag: Besiege 3 '+EL[el].n+'drachen');persist()}});
 b.push({t:'Drachenfrucht ('+pf+' Gold)',dis:SAVE.gold<pf,fn:()=>{SAVE.gold-=pf;SAVE.fruit++;AU.coin();hudUpdate(true);shop(v)}},{t:'Lockfrucht ('+pb+' Gold)',dis:SAVE.gold<pb,fn:()=>{SAVE.gold-=pb;SAVE.bait++;AU.coin();hudUpdate(true);shop(v)}},{t:'Schuppen tauschen ('+SAVE.scales+')',fn:()=>scaleTrade(v)},{t:'Tschüss',fn:null});
 dlg(v.npc,'<p>Dein Ruf hier: <b>'+repName(SAVE.rep.dorf)+'</b> ('+SAVE.rep.dorf+'). Bei den Drachen: <b>'+repName(SAVE.rep.clan)+'</b> ('+SAVE.rep.clan+').</p>'+jt+'<p>Drachenfrüchte heilen im Kampf 40 %. Eine Lockfrucht erhöht die Chance, dass sich ein besiegter wilder Drache dir anschließt. Du hast '+SAVE.gold+' Gold, '+SAVE.fruit+' Drachenfrüchte, '+SAVE.bait+' Lockfrüchte und '+SAVE.scales+' Schuppen.</p>',b)}
function scaleTrade(v){const t=(n,txt,f)=>({t:n+' Schuppen → '+txt,dis:SAVE.scales<n,fn:()=>{SAVE.scales-=n;f();AU.coin();hudUpdate(true);persist();scaleTrade(v)}});
 dlg('Schuppen tauschen','<p>Du hast <b>'+SAVE.scales+'</b> Drachenschuppen. Sie glitzern überall in der Welt – einfach darüberlaufen oder tief darüberfliegen.</p>',[t(5,'Drachenfrucht',()=>{SAVE.fruit++}),t(10,'2 Lockfrüchte',()=>{SAVE.bait+=2}),t(25,'Drachenei',()=>giveEgg()),{t:'Zurück',fn:()=>shop(v)}])}

/* ---- gemeinsamer Takt für die neuen Dinge ---- */
let wt2=0;
/* ---- Paket 24: Nest ausbauen ---- */
const NESTUP=[
 {id:'pool',n:'Heilbecken',d:'Wer hineinsteigt, wird sofort geheilt – zusammen mit allen Drachen im Stall. Im Stall erholen sich Drachen doppelt so schnell.',cost:{g:250,s:8,u:0},pos:[-9,-14]},
 {id:'train',n:'Trainingsplatz',d:'Die Drachen im Stall lernen mit: Sie bekommen ein Drittel der Erfahrung aus jedem Sieg. Dazu Übungskämpfe gegen einen Golem.',cost:{g:400,s:15,u:0},pos:[8,-15],act:'Trainingsplatz: Übungskampf',ar:6},
 {id:'tro',n:'Trophäenhalle',d:'Jeder besiegte Bossdrache bekommt einen leuchtenden Kristall, jeder erwachte eine goldene Krone.',cost:{g:600,s:20,u:1},pos:[-15,9],act:'Trophäenhalle ansehen',ar:6},
 {id:'brut',n:'Brutstätte',d:'Eier schlüpfen schon nach 3 Siegen. Hier kannst du zwei Drachen kreuzen.',cost:{g:800,s:25,u:3},pos:[-19,-3],act:'Brutstätte',ar:5},
 {id:'smith',n:'Schmiede',d:'Hier entstehen Sättel, Rüstungen und Amulette für deine Drachen.',cost:{g:300,s:10,u:0},pos:[-3,17],act:'Schmiede: Ausrüstung herstellen',ar:6}];
const eggNeed=()=>SAVE&&SAVE.nest.brut?3:5;let NESTG=null,nestHealT=0;
function buildNestUp(){if(NESTG){NESTG.traverse(o=>o.geometry&&o.geometry.dispose());NESTG.removeFromParent()}for(let i=STRUCT.length-1;i>=0;i--)if(STRUCT[i].nest)STRUCT.splice(i,1);
 NESTG=new THREE.Group();scene.add(NESTG);if(!SAVE)return;const N=SAVE.nest,y=2.4,col=(x,z,r,top)=>STRUCT.push({x,z,r,top,nest:1,y:y});
 if(N.pool){const[x,z]=NESTUP[0].pos,mb=new MB(mulberry(5));for(let k=0;k<14;k++){const a=k/14*TAU;mb.bipyr(V(x+Math.cos(a)*3.3,y,z+Math.sin(a)*3.3),V(Math.cos(a)*.3,1,Math.sin(a)*.3),.7+(k%3)*.25,.45,C(k%2?'#c9c2b4':'#e0dacb'),5)}
  mb.loft([V(x,y-.5,z),V(x,y+.03,z)],3.1,3.1,C('#5a6a70'),{rad:14,up:new V3(0,0,1)});NESTG.add(mesh(mb));const w=new THREE.Mesh(new THREE.CylinderGeometry(2.95,2.95,.1,24),SPRW);w.position.set(x,y+.1,z);NESTG.add(w)}
 if(N.train){const[x,z]=NESTUP[1].pos,mb=new MB(mulberry(6)),wood=C('#7a5232'),sack=C('#c9a86a');mb.loft([V(x,y-.3,z),V(x,y+.04,z)],4.6,4.6,C('#d8c08a'),{rad:16,up:new V3(0,0,1)});
  for(const[dx,dz]of[[-1.8,0],[1.8,.6]]){const px=x+dx,pz=z+dz;mb.loft([V(px,y,pz),V(px,y+2.1,pz)],.12,.12,wood,{rad:5,up:new V3(0,0,1)});mb.box(V(px,y+1.6,pz),1.3,.12,.12,wood);mb.ell(V(px,y+1.15,pz),.42,.55,.42,sack,4,7);mb.ell(V(px,y+1.95,pz),.26,.26,.26,sack,3,6);col(px,pz,.55,2.3)}
  mb.box(V(x,y+.5,z-3.6),2.4,1,.15,wood);for(let k=0;k<4;k++)mb.loft([V(x-.9+k*.6,y,z-3.4),V(x-.9+k*.6,y+1.4,z-3.4)],.04,.04,C('#a9a9b0'),{rad:4,up:new V3(0,0,1)});NESTG.add(mesh(mb))}
 if(N.tro){const[x,z]=NESTUP[2].pos,mb=new MB(mulberry(7)),stone=C('#c9c2b4'),dark=C('#8f887c'),gm=new MB(mulberry(8)),gold=C('#ffd24a');mb.box(V(x,y+.2,z),9,.4,6.5,dark);
  for(const sx of[-1,1])for(const sz of[-1,0,1]){const px=x+sx*4,pz=z+sz*2.8;mb.loft([V(px,y+.4,pz),V(px,y+4.2,pz)],.32,.32,stone,{rad:8,up:new V3(0,0,1)});col(px,pz,.4,4.4)}
  mb.box(V(x,y+4.4,z),9.4,.35,7,stone);mb.loft([V(x,y+4.55,z),V(x,y+6.2,z)],[5.4,.1],[4.2,.1],C('#9a3b2a'),{rad:4,up:new V3(0,0,1),rot:Math.PI/4});
  BOSS.forEach((b,i)=>{const px=x-3+(i%4)*2,pz=z+(i<4?-1.3:1.3);mb.box(V(px,y+.9,pz),.8,1,.8,stone);if(SAVE.boss[b.el])gm.bipyr(V(px,y+1.45,pz),Y,1,.28,C(EL[b.el].glow),5);if(SAVE.wake[b.el])for(let k=0;k<5;k++){const a=k/5*TAU;mb.cone(V(px+Math.cos(a)*.3,y+2.55,pz+Math.sin(a)*.3),Y,.3,.07,gold,4)}});
  NESTG.add(mesh(mb));if(gm.p.length)NESTG.add(new THREE.Mesh(gm.geo(),MATS.glow))}
 if(N.smith){const[x,z]=NESTUP[4].pos,mb=new MB(mulberry(11)),gm=new MB(mulberry(12)),st=C('#8f887c'),dk=C('#4a4440');mb.box(V(x,y+.9,z),3,1.8,2.2,st);mb.box(V(x,y+1.85,z),3.2,.15,2.4,dk);mb.loft([V(x+.9,y+1.8,z-.5),V(x+.9,y+4.4,z-.5)],.4,.4,st,{rad:6,up:new V3(0,0,1)});
  gm.box(V(x,y+1.1,z+1.12),1.4,.7,.04,C('#ff8a2a'));gm.ell(V(x+.9,y+4.5,z-.5),.2,.15,.2,C('#ffb84a'),3,5);mb.box(V(x-2.4,y+.45,z+.6),.5,.9,.4,dk);mb.box(V(x-2.4,y+.95,z+.6),1,.22,.4,C('#6a6a72'));col(x,z,1.9,2.2);col(x-2.4,z+.6,.5,1.1);
  NESTG.add(mesh(mb));NESTG.add(new THREE.Mesh(gm.geo(),MATS.glow))}
 if(N.brut){const[x,z]=NESTUP[3].pos,mb=new MB(mulberry(9)),gm=new MB(mulberry(10));mb.ell(V(x,y+.15,z),2.4,.35,2.4,C('#c9a24a'),4,10);mb.ell(V(x,y+.3,z),1.7,.25,1.7,C('#a8822e'),3,9);
  for(let k=0;k<10;k++){const a=k/10*TAU;mb.bipyr(V(x+Math.cos(a)*2.6,y,z+Math.sin(a)*2.6),Y,.6,.35,C('#5a4a40'),5);gm.ell(V(x+Math.cos(a)*2.6,y+.42,z+Math.sin(a)*2.6),.12,.08,.12,C(k%2?'#ff8a2a':'#ffc04a'),3,5)}
  SAVE.eggs.slice(0,6).forEach((e,i)=>{const a=i/6*TAU+.4,ex=x+Math.cos(a)*.9,ez=z+Math.sin(a)*.9;mb.ell(V(ex,y+.6,ez),.3,.42,.3,C(EL[e.el].glow).lerp(C('#ffffff'),.35),4,8);if(e.leg)gm.ell(V(ex,y+.9,ez),.08,.08,.08,C('#ffd24a'),3,5)});
  NESTG.add(mesh(mb));NESTG.add(new THREE.Mesh(gm.geo(),MATS.glow))}}
/* ---- Paket 27: Drachenturm ---- */
const TWP=[10,14],TOWER={on:false,f:0,start:0};let TWG=null;
function buildTower(){if(TWG)return;const[x,z]=TWP,y=2.4,mb=new MB(mulberry(13)),gm=new MB(mulberry(14)),st=C('#9a948a'),st2=C('#7f7a72'),rf=C('#6a2a5a');
 for(let k=0;k<6;k++){const y0=y+k*3,r=2.6-k*.12;mb.loft([V(x,y0,z),V(x,y0+3,z)],[r,r-.1],[r,r-.1],k%2?st:st2,{rad:10,up:new V3(0,0,1)});mb.loft([V(x,y0+2.85,z),V(x,y0+3.1,z)],r+.15,r+.15,C('#cfc8ba'),{rad:10,up:new V3(0,0,1)});
  for(let w=0;w<3;w++){const a=w/3*TAU+k*.7;gm.box(V(x+Math.cos(a)*(r-.02),y0+1.6,z+Math.sin(a)*(r-.02)),.42,.8,.42,C('#ffc86a'),0,-a,0)}}
 for(let k=0;k<8;k++){const a=k/8*TAU;mb.box(V(x+Math.cos(a)*2,y+18.4,z+Math.sin(a)*2),.5,.7,.5,st)}mb.loft([V(x,y+18,z),V(x,y+22.5,z)],[2.3,.05],[2.3,.05],rf,{rad:10,up:new V3(0,0,1)});
 mb.loft([V(x,y+22.3,z),V(x,y+24.5,z)],.05,.05,C('#5a3d26'),{rad:4,up:new V3(0,0,1)});mb.box(V(x+.6,y+24,z),1.1,.6,.03,C('#e0402a'));mb.box(V(x+2.5,y+.9,z),.2,1.8,1.4,C('#4a3020'));
 TWG=new THREE.Group();TWG.add(mesh(mb));TWG.add(new THREE.Mesh(gm.geo(),MATS.glow));scene.add(TWG);STRUCT.push({x,z,r:2.8,top:24,y:y})}
function towerFloor(n){const r=mulberry(n*7919+3),el=ELS[Math.floor(r()*8)],boss=n%10===0,rule=n%3===0?DAILY_RULES[Math.floor(r()*DAILY_RULES.length)]:null,e2=n>25&&!boss?ELS.filter(e=>e!==el)[Math.floor(r()*7)]:null;
 return{n,el,el2:e2,lvl:3+Math.round(n*1.2),boss,rule,hpMul:(boss?1.8:1)+n*.004,name:boss?'Turmwächter '+['Ignar','Vaelis','Korrun','Sythra','Morgath'][n/10-1]:(e2?hybName(el,e2):EL[el].n)+'drache'}}
const TOWER_REW={5:'g',10:'i1',15:'g',20:'i2',25:'u',30:'i2',35:'g',40:'i3',45:'u',50:'end'};
function panTower(){G.panel=panTower;const T=SAVE.tower,cp=Math.floor(T.best/5)*5,next=towerFloor(Math.max(1,Math.min(50,cp+1)));
 const hist=T.hist.slice(0,5).map((h,i)=>'<div class="srow2"><div><b>'+(i+1)+'. Etage '+h.f+'</b><small>'+esc(h.n)+' · '+h.d+'</small></div></div>').join('')||'<p>Noch kein Lauf.</p>';
 openPan('Drachenturm','<p class="note">50 Etagen, jede mit einem neuen Gegner – ab Etage 26 auch Mischdrachen. Jede dritte Etage hat eine Sonderregel, jede zehnte bewacht ein Turmwächter. Dein Drache behält seine Lebenspunkte und heilt zwischen den Etagen 20 %; du darfst im Kampf wechseln. Belohnungen alle 5 Etagen (beim ersten Erreichen): Gold, Schuppen, Ausrüstung und Urschuppen.</p>'+
  '<div class="srow2"><div><b>Neuer Lauf ab Etage 1</b><small>Gegner Lv 4 · '+esc(EL[towerFloor(1).el].n)+'drache</small></div><div class="sbtn"><button data-a="tstart" data-v="1" class="pri">Betreten</button></div></div>'+
  (cp>0&&cp<50?'<div class="srow2"><div><b>Ab Etage '+(cp+1)+' (Zwischenstand)</b><small>Gegner Lv '+next.lvl+' · '+esc(next.name)+(next.rule?' · Regel: '+esc(next.rule.n):'')+'</small></div><div class="sbtn"><button data-a="tstart" data-v="'+(cp+1)+'">Weiter oben</button></div></div>':'')+
  '<h3>Beste Läufe</h3>'+hist)}
function towerStart(f){closePan();TOWER.on=true;TOWER.f=f;TOWER.start=f;SAVE.tower.runs++;const dr=D();dr.hp=maxHp(dr);toast('Drachenturm – Etage '+f);towerFight()}
function towerFight(){const F=towerFloor(TOWER.f);if(Math.hypot(PL.pos.x-TWP[0],PL.pos.z-TWP[1])<40){PL.pos.set(TWP[0]-14,0,TWP[1]+15);PL.pos.y=Math.max(WATER,gh(PL.pos.x,PL.pos.z));PL.yaw=Math.PI*.5}CTX.rule=F.rule?F.rule.id:null;if(F.rule&&F.rule.id==='nacht')CTX.day=false;if(F.rule&&['gewitter','regen','sandsturm'].includes(F.rule.id))CTX.wx=F.rule.id;
 if(F.rule)toast('Etage '+F.n+' – Regel: '+F.rule.n);BT.start({kind:'turm',foe:{name:F.name,el:F.el,el2:F.el2,lvl:F.lvl,hpMul:F.hpMul,boss:F.boss?1:0,leg:F.boss,scale:F.boss?1.25:1}})}
function towerReward(f){const T=SAVE.tower;if(T.got[f]||!TOWER_REW[f])return'';T.got[f]=1;const k=TOWER_REW[f];
 if(k==='g'){const g=f*30,s=Math.round(f/5)*2;SAVE.gold+=g;SAVE.scales+=s;return '+'+g+' Gold, +'+s+' Schuppen'}
 if(k==='u'){SAVE.ur+=3;return '+3 Urschuppen'}if(k[0]==='i'){const it=randItem(+k[1]);addItem(it);return ITEMS[it].n}
 addItem('urherz');SAVE.ur+=10;return 'das Urherz und 10 Urschuppen'}
function towerEnd(f){TOWER.on=false;CTX.rule=null;const T=SAVE.tower,reached=f;T.best=Math.max(T.best,reached);T.hist.push({f:reached,n:D().name,d:today()});T.hist.sort((a,b)=>b.f-a.f);T.hist=T.hist.slice(0,10);
 if(reached>=10)ach('turm10');if(reached>=25)ach('turm25');hudUpdate(true);persist()}
async function towerNext(res){const f=TOWER.f;CTX.rule=null;CTX.day=G.tod>.25&&G.tod<.75;
 if(res!=='win'){towerEnd(f-1);await result('Ende des Laufs','<p>'+esc(D().name)+' kommt bis Etage '+f+'. Geschafft: '+(f-1)+' Etage'+(f-1===1?'':'n')+'. Bester Lauf bisher: Etage '+SAVE.tower.best+'.</p>',[{t:'Weiter',cls:'pri'}]);return}
 const rew=towerReward(f);if(f>=50){towerEnd(50);ach('turm50');AU.fanfare();await result('Der Turm ist bezwungen!','<p>Alle 50 Etagen geschafft!'+(rew?' Belohnung: '+rew+'.':'')+'</p>',[{t:'Hurra!',cls:'pri'}]);return}
 const dr=D();dr.hp=Math.min(maxHp(dr),dr.hp+maxHp(dr)*.2);const nx=towerFloor(f+1);hudUpdate(true);persist();
 dlg('Etage '+f+' geschafft!','<p>'+(rew?'<b>Belohnung: '+rew+'.</b> ':'')+esc(dr.name)+' hat noch '+Math.round(dr.hp)+' von '+maxHp(dr)+' Lebenspunkten.</p><p>Nächste Etage '+(f+1)+': '+esc(nx.name)+' (Lv '+nx.lvl+')'+(nx.rule?' · Regel: '+esc(nx.rule.n)+' – '+esc(nx.rule.d):'')+(nx.boss?' · <b>Turmwächter!</b>':'')+'</p>',
  [{t:'Weiter nach oben',cls:'pri',fn:()=>{TOWER.f=f+1;setTimeout(towerFight,300)}},{t:'Aufhören',fn:()=>{towerEnd(f);toast('Lauf beendet – Etage '+f+' erreicht')}}])}

/* ---- Paket 30: Kampagne „Die Legende von Aurion“ ---- */
const RUINS=[{id:'aldor',n:'Ruinen von Aldor',cell:[0,0],off:[118,92]},{id:'glut',n:'Glutaltar',cell:[1,0],off:[-72,62],el:'feuer'},{id:'frost',n:'Frostsiegel',cell:[-1,0],off:[72,-42],el:'eis'},{id:'sand',n:'Sandschrein',cell:[0,1],off:[62,-72],el:'sand'},
 {id:'tor',n:'Tor der Wächter',cell:[1,-1],off:[62,62]},{id:'krater',n:'Krater des Ursprungs',cell:[-1,-1],off:[62,62]}];
const RB=id=>RUINS.find(r=>r.id===id);
// Ablauf: st 1 Aldor · 2 drei Runen · 3 Wächter · 4 Sternenrätsel · 5 Aurion · 6 Ei · 7 fertig
const CAMP=[null,{t:'Kapitel 1: Die Seherin',g:'Gehe zu den Ruinen von Aldor und sprich mit der Seherin Maren.'},{t:'Kapitel 2: Die drei Runen',g:'Öffne die Siegel am Glutaltar, am Frostsiegel und am Sandschrein – jedes braucht die passende Elementkraft.'},
 {t:'Kapitel 3: Der Wächter',g:'Besiege Solun, den Wächter am Tor der Wächter.'},{t:'Kapitel 4: Das Sternenrätsel',g:'Löse das Rätsel am Tor der Wächter.'},{t:'Kapitel 5: Aurion',g:'Stelle dich Aurion im Krater des Ursprungs.'},{t:'Epilog: Aurions Ei',g:'Aurions Ei liegt in deinem Stall – es schlüpft nach einigen Siegen.'},{t:'Die Legende ist erzählt',g:'Du hast die Kampagne abgeschlossen.'}];
let RUING=[];
function buildRuins(){if(RUING.length)return;for(const R of RUINS){const g=cached('ruin',()=>{const G0=new THREE.Group(),mb=new MB(mulberry(21)),st=C('#a39b8c'),st2=C('#8a8276');for(let k=0;k<8;k++){const a=k/8*TAU,h=[3.6,2.2,3.6,1.2,3.1,3.6,.8,2.6][k],x=Math.cos(a)*6,z=Math.sin(a)*6;
   mb.loft([V(x,0,z),V(x,h,z)],.45,.45,k%2?st:st2,{rad:7,up:new V3(0,0,1)});if(h>3)mb.box(V(x,h+.15,z),1.2,.3,1.2,st)}mb.box(V(0,.5,0),2.2,1,1.4,st2);mb.loft([V(0,-.2,0),V(0,.06,0)],4,4,C('#6e675c'),{rad:16,up:new V3(0,0,1)});G0.add(mesh(mb));return G0});
  const gm=new MB(mulberry(22));for(let k=0;k<6;k++){const a=k/6*TAU;gm.box(V(Math.cos(a)*3.2,.1,Math.sin(a)*3.2),.9,.05,.25,C('#c07bff'),0,-a,0)}gm.bipyr(V(0,1.6,0),Y,.9,.25,C(R.el?EL[R.el].glow:'#c07bff'),5);const gl=new THREE.Mesh(GEO['rg'+R.id]||(GEO['rg'+R.id]=gm.geo()),MATS.glow);g.add(gl);
  g.position.set(R.x,R.h,R.z);scene.add(g);RUING.push(g);for(let k=0;k<8;k++){const a=k/8*TAU;STRUCT.push({x:R.x+Math.cos(a)*6,z:R.z+Math.sin(a)*6,r:.55,top:3.6,y:R.h})}STRUCT.push({x:R.x,z:R.z,r:1.3,top:1.1,y:R.h})}}
function campTarget(){const c=SAVE.camp,st=c.st;if(st===1)return tg(RB('aldor'));if(st===2){const L=['glut','frost','sand'].filter(id=>!c.run[id]).map(RB);if(!L.length)return null;return tg(nearestOf(L))}if(st===3||st===4)return tg(RB('tor'));if(st===5)return tg(RB('krater'));return null}
const tg=R=>({x:R.x,z:R.z,n:R.n,r:R});
function campRow(){const c=SAVE.camp;if(!c.st)return allBoss()?'':'<h3>Kampagne</h3><div class="srow2"><div><b>Die Legende von Aurion</b><small>Beginnt, sobald alle acht Bossdrachen besiegt sind.</small></div></div>';const S=CAMP[c.st];
 return '<h3>Kampagne: Die Legende von Aurion</h3><div class="srow2"><div><b>'+S.t+'</b><small>'+S.g+(c.st===2?' ('+['glut','frost','sand'].filter(id=>c.run[id]).length+' von 3)':'')+'</small></div><div class="sbtn">'+(campTarget()?'<button data-a="trk" data-v="kap:1">Verfolgen</button>':'')+'</div></div>'}
function campStart(){SAVE.camp.st=1;SAVE.track='kap:1';persist();dlg('Die Erde bebt …','<p>Kaum ist der letzte der acht Urdrachen besiegt, geht ein tiefes Grollen durch Drachenwelt. Am Himmel flackert ein fremdes Licht, und alle Drachen im Stall heben gleichzeitig den Kopf.</p><p>Ein Bote bringt eine Nachricht: <i>„Komm zu den Ruinen von Aldor. Es geht um Aurion, den neunten Urdrachen. – Maren, die Seherin“</i></p><p>Der Kompass zeigt dir den Weg. Die Kampagne steht im Questbuch.</p>',[{t:'Auf zu den Ruinen!',cls:'pri',fn:null}])}
function riddle(title,q,opts,ok,fn){const sh=opts.map((t,i)=>({t,i})).sort(()=>Math.random()-.5);dlg(title,'<p>'+q+'</p>',sh.map(o=>({t:o.t,fn:()=>{if(o.i===ok){AU.fanfare();fn()}else{AU.click();toast('Das war es nicht – denk noch einmal nach.');setTimeout(()=>riddle(title,q,opts,ok,fn),400)}}})))}
function ruinAct(R){const c=SAVE.camp;
 if(c.st===1&&R.id==='aldor'){const w=['feuer','wasser','eis','sturm','sand','blitz','stein','schatten'][Math.floor(Math.random()*8)],good=ELS.filter(e=>EL[e].beats.includes(w)),bad=ELS.filter(e=>!EL[e].beats.includes(w)&&e!==w).slice(0,2);
  dlg('Die Seherin Maren','<p>Eine alte Frau mit leuchtenden Augen tritt zwischen den Säulen hervor. „Ich habe dich erwartet. Vor langer Zeit gab es neun Urdrachen. Der neunte, <b>Aurion</b>, trug die Kräfte aller Elemente in sich. Die acht anderen haben ihn tief in der Erde eingeschlossen – und mit ihrer Niederlage ist das Siegel schwach geworden.“</p><p>„Wer Aurion gegenübertreten will, muss die Elemente kennen. Beantworte mir eine Frage.“</p>',
   [{t:'Ich bin bereit',cls:'pri',fn:()=>riddle('Die Frage der Seherin','Welches Element ist stark gegen '+EL[w].n+'?',[EL[good[0]].n,...bad.map(e=>EL[e].n)],0,()=>{c.st=2;persist();dlg('Die drei Runen','<p>„Gut. Aurions Gefängnis hat drei Siegel – am <b>Glutaltar</b>, am <b>Frostsiegel</b> und am <b>Sandschrein</b>. Jedes öffnet nur die Kraft, die stärker ist als das Siegel selbst. Bring mir die drei Runen.“</p>',[{t:'Weiter',cls:'pri',fn:null}])})}])}
 else if(c.st===2&&R.el&&!c.run[R.id]){const need=ELS.filter(e=>EL[e].beats.includes(R.el)),has=SAVE.stall.filter(d=>need.includes(d.el)||need.includes(d.el2));
  if(!has.length){dlg(R.n,'<p>Ein Siegel aus '+EL[R.el].n+' versperrt die Rune. Es weicht nur einer Kraft, die stark gegen '+EL[R.el].n+' ist: <b>'+need.map(e=>EL[e].n).join(' oder ')+'</b>. Hole dir einen passenden Drachen – oder züchte einen.</p>',[{t:'Verstanden',fn:null}]);return}
  dlg(R.n,'<p>Ein Siegel aus '+EL[R.el].n+' versperrt die Rune. Welcher Drache soll seine Kraft einsetzen?</p>',has.slice(0,4).map(d=>({t:d.name+' ('+speciesName(d)+')',fn:()=>{c.run[R.id]=1;fx.burst(need.includes(d.el)?d.el:d.el2,V(R.x,R.h+1.6,R.z),60,1.8);AU.fanfare();const n=['glut','frost','sand'].filter(id=>c.run[id]).length;
   toast(d.name+' bricht das Siegel – Rune '+n+' von 3!');if(n===3){c.st=3;ach('kap3');setTimeout(()=>dlg('Alle Runen gefunden','<p>Die drei Runen glühen in deiner Tasche und weisen nach Norden, zum <b>Tor der Wächter</b>. Dort wacht Solun, Aurions letzter Diener.</p>',[{t:'Zum Tor!',cls:'pri',fn:null}]),900)}persist()}})).concat([{t:'Abbrechen',fn:null}]))}
 else if(c.st===3&&R.id==='tor'){const lv=D().lvl+4;dlg('Tor der Wächter','<p>Ein gewaltiger Drache aus Stein und Sturm erhebt sich vor dem Tor: <b>Solun, der Wächter</b> (Lv '+lv+'). „Niemand weckt meinen Meister!“ Er wechselt mitten im Kampf sein Element.</p>',[{t:'Kämpfen',cls:'pri',fn:()=>BT.start({kind:'camp',step:3,foe:{name:'Solun, der Wächter',el:'stein',el2:'sturm',lvl:lv,hpMul:2,boss:1,leg:1,scale:1.4,stage:5},phases:['sturm']})},{t:'Später',fn:null}])}
 else if(c.st===4&&R.id==='tor'){riddle('Das Sternenrätsel','Auf dem Tor stehen die Worte: <i>„Zuerst die Flamme, die die Nacht vertreibt, dann das Wasser, das die Flamme löscht, zuletzt der Frost, der das Wasser bindet.“</i> In welcher Reihenfolge drückst du die Runen?',['Feuer – Wasser – Eis','Wasser – Feuer – Eis','Eis – Wasser – Feuer'],0,()=>{c.st=5;persist();dlg('Das Tor öffnet sich','<p>Mit einem Donnern öffnet sich das Tor. Tief im Süden, im <b>Krater des Ursprungs</b>, regt sich etwas Gewaltiges. Bereite deine Drachen gut vor – Aurion beherrscht mehrere Elemente.</p>',[{t:'Weiter',cls:'pri',fn:null}])})}
 else if(c.st===5&&R.id==='krater'){const lv=D().lvl+5;dlg('Krater des Ursprungs','<p>Der Boden reißt auf, und <b>Aurion</b> steigt aus der Tiefe empor (Lv '+lv+'). Seine Schuppen schimmern in allen Farben. Er wechselt zweimal sein Element: Feuer, dann Eis, dann Schatten.</p><p>Tipp: Nimm verschiedene Drachen mit und wechsle im Kampf.</p>',[{t:'Aurion herausfordern',cls:'pri',fn:()=>BT.start({kind:'camp',step:5,foe:{name:'Aurion',el:'feuer',lvl:lv,hpMul:3,atkMul:1.2,boss:1,leg:1,scale:1.7,stage:5},phases:['eis','schatten']})},{t:'Noch nicht',fn:null}])}
 else dlg(R.n,'<p>Die alten Steine sind still. Hier gibt es gerade nichts zu tun.</p>',[{t:'OK',fn:null}])}
function campFightDone(res,o){const c=SAVE.camp;if(res!=='win'){toast('Das war noch nicht genug – heile deine Drachen und versuch es wieder');return}
 if(o.step===3&&c.st===3){c.st=4;SAVE.ur+=2;toast('Solun ist besiegt! +2 Urschuppen. Untersuche das Tor.');persist()}
 else if(o.step===5&&c.st===5){c.st=6;ach('aurion');SAVE.gold+=1000;SAVE.ur+=10;SAVE.eggs.push({el:'feuer',el2:'schatten',w:0,leg:1,aur:1});buildNestUp();persist();
  setTimeout(()=>dlg('Aurion ist besiegt!','<p>Aurion sinkt zu Boden – doch er ist nicht böse, nur uralt und müde. „Du bist stark, junger Drachenreiter. Nimm mein Ei. Mein Kind soll an deiner Seite fliegen.“</p><p><b>+1000 Gold, +10 Urschuppen und Aurions Ei!</b> Es schlüpft nach einigen Siegen.</p>',[{t:'Danke, Aurion',cls:'pri',fn:null}]),1500)}}

/* ---- Paket 29: Weltereignisse ---- */
const EV={t:200+Math.random()*160,cur:null};let METG=null,METM=null,STNM=null;
function evTarget(){const c=EV.cur;if(!c)return null;if(c.k==='raid')return{x:c.v.x,z:c.v.z,n:c.v.n+' (Angriff)'};if(c.k==='meteor'){const L=c.stones.filter(s=>!s.got);if(!L.length)return null;const o=nearestOf(L);return{x:o.x,z:o.z,n:'Sternenstein'}}return null}
function startEvent(k){if(EV.cur)return;const night=G.tod<.23||G.tod>.77,nv=VPOS.map(v=>({v,d:Math.hypot(v.x-PL.pos.x,v.z-PL.pos.z)})).sort((a,b)=>a.d-b.d)[0];
 k=k||(night&&Math.random()<.6?'meteor':nv&&nv.d<700&&Math.random()<.55?'raid':'flock');if(k==='raid'&&!nv)k='flock';
 if(k==='raid'){const v=nv.v,foes=[0,1,2].map(i=>{const d=new Dragon(i===2?'schatten':['schatten','feuer','sturm'][i],i===2?5:4,900+i,{el2:i===1?'schatten':i===0?null:'schatten',scale:i===2?1.3:1});d.mode='fly';d.flapRate=.5;scene.add(d.root);return d});
  EV.cur={k,v,t:420,foes,wave:0,ph:0,fx:0};toast('Alarm! Das Schattenheer greift '+v.n+' an – der Kompass zeigt den Weg.');SAVE.track='ev:1'}
 else if(k==='meteor'){EV.cur={k,t:300,stones:[],fall:[],n:6+Math.floor(Math.random()*3),spawn:0};toast('Ein Meteoritenschauer! Sammle die leuchtenden Sternensteine ein.');SAVE.track='ev:1'}
 else{const el=ELS[Math.floor(Math.random()*8)],a=Math.random()*TAU,dir=V(Math.cos(a),0,Math.sin(a)),start=PL.pos.clone().addScaledVector(dir,-160),side=V(-dir.z,0,dir.x),ds=[];
  for(let i=0;i<7;i++){const d=new Dragon(el,3+(i===0?2:Math.floor(Math.random()*2)),700+i,{});d.mode='fly';d.flapRate=.4;scene.add(d.root);const row=Math.ceil(i/2),sd=i===0?0:(i%2?1:-1);ds.push({d,off:V(0,0,0).addScaledVector(dir,-row*7).addScaledVector(side,sd*row*6)})}
  EV.cur={k:'flock',el,t:26,ds,pos:start,dir,landed:0};toast('Eine Drachenwanderung zieht über dich hinweg: '+EL[el].n+'drachen!');ach('wanderung')}}
function endEvent(msg){const c=EV.cur;if(!c)return;if(c.foes)c.foes.forEach(d=>d.dispose());if(c.ds)c.ds.forEach(o=>o.d.dispose());if(c.stones)c.stones.forEach(s=>s.m.removeFromParent());if(c.fall)c.fall.forEach(f=>f.m.removeFromParent());
 EV.cur=null;EV.t=300+Math.random()*240;if(SAVE.track==='ev:1')SAVE.track=null;if(msg)toast(msg)}
function evTick(dt){const c=EV.cur;if(!c){if(!worldReady||BT.on)return;EV.t-=dt;if(EV.t<=0)startEvent();return}c.t-=dt;
 if(c.k==='raid'){c.ph+=dt*.5;c.foes.forEach((d,i)=>{if(!d.root.visible)return;const a=c.ph+i*TAU/3,x=c.v.x+Math.cos(a)*16,z=c.v.z+Math.sin(a)*16;d.root.position.set(x,gh(c.v.x,c.v.z)+9+Math.sin(c.ph*2+i)*1.5,z);d.root.rotation.y=-a;d.spd=.6;d.update(dt)});
  c.fx-=dt;if(c.fx<=0){c.fx=1.2;fx.burst('schatten',V(c.v.x+(Math.random()-.5)*20,gh(c.v.x,c.v.z)+2,c.v.z+(Math.random()-.5)*20),14,1.4)}
  if(c.t<=0&&!BT.on)endEvent('Das Schattenheer ist von '+c.v.n+' abgezogen – diesmal ohne dich.')}
 else if(c.k==='meteor'){c.spawn-=dt;if(c.spawn<=0&&c.fall.length+c.stones.length<c.n){c.spawn=2.5+Math.random()*2;const a=PL.yaw+(Math.random()-.5)*2.4,d=35+Math.random()*70,x=PL.pos.x+Math.sin(a)*d,z=PL.pos.z+Math.cos(a)*d,g=Math.max(gh(x,z),WATER);
   if(!METG){METG=new THREE.ConeGeometry(.5,9,6);METG.rotateX(Math.PI/2);METM=new THREE.MeshBasicMaterial({color:'#ffd27a',transparent:true,opacity:.9,toneMapped:false});STNM=new THREE.MeshBasicMaterial({color:'#9ff0ff',toneMapped:false})}
   const m=new THREE.Mesh(METG,METM),from=V(x+30,g+90,z-20),to=V(x,g+.4,z);m.position.copy(from);m.lookAt(to);scene.add(m);c.fall.push({m,from,to,t:0,x,z,g})}
  for(const f of[...c.fall]){f.t+=dt/1.6;f.m.position.lerpVectors(f.from,f.to,Math.min(1,f.t));if(f.t>=1){f.m.removeFromParent();c.fall.splice(c.fall.indexOf(f),1);fx.burst('feuer',f.to,50,1.8);AU.whoosh();
    const sm=new THREE.Mesh(GEO.stone||(GEO.stone=new THREE.OctahedronGeometry(.55,0)),STNM);sm.position.set(f.x,f.g+.7,f.z);scene.add(sm);c.stones.push({m:sm,x:f.x,z:f.z,got:0})}}
  for(const s of c.stones){if(s.got)continue;s.m.rotation.y+=dt*2;s.m.position.y+=Math.sin(c.t*3)*.004;if(Math.hypot(s.x-PL.pos.x,s.z-PL.pos.z)<3&&!PL.fly){s.got=1;s.m.removeFromParent();SAVE.stones++;fx.burst('eis',V(s.x,s.m.position.y,s.z),30,1);AU.coin();
    if(Math.random()<.25){SAVE.ur++;toast('Sternenstein: eine Urschuppe!')}else{SAVE.scales+=3;SAVE.gold+=20;toast('Sternenstein: +3 Schuppen, +20 Gold')}if(c.stones.filter(x=>x.got).length>=5)ach('stern5');hudUpdate(true);persist()}}
  if(c.t<=0||(c.stones.length>=c.n&&c.stones.every(s=>s.got)))endEvent(c.t<=0?'Die Sternensteine sind verblasst.':'Alle Sternensteine gesammelt!')}
 else if(c.k==='flock'){c.pos.addScaledVector(c.dir,14*dt);const by=Math.max(gh(c.pos.x,c.pos.z),WATER)+18;for(const o of c.ds){const p=c.pos.clone().add(o.off);o.d.root.position.set(p.x,by+Math.sin(c.t*2+o.off.x)*1.2,p.z);o.d.root.rotation.y=Math.atan2(c.dir.x,c.dir.z);o.d.spd=.8;o.d.update(dt)}
  if(!c.landed&&c.t<14){c.landed=1;const a=PL.yaw+(Math.random()-.5),x=PL.pos.x+Math.sin(a)*24,z=PL.pos.z+Math.cos(a)*24,lvl=D().lvl+2,sh=Math.random()<.3;
   addWild({key:'wander'+Date.now(),ck:Math.floor(x/CH)+','+Math.floor(z/CH),el:c.el,lvl,alpha:false,shiny:sh?1:0,x,z,seed:Math.floor(Math.random()*1e6)});toast('Ein '+(sh?'schillernder ':'')+'Wanderdrache ist in deiner Nähe gelandet!')}
  if(c.t<=0)endEvent()}}
function raidDlg(){const c=EV.cur;dlg(c.v.n+' in Gefahr','<p>Drei Angreifer des Schattenheers kreisen über dem Dorf. Stell dich ihnen nacheinander – der letzte ist ihr Hauptmann. Zwischen den Kämpfen heilt dein Drache 25 %.</p><p>Noch '+Math.ceil(c.t/60)+' Minuten, bevor das Heer weiterzieht.</p>',[{t:'Verteidigen!',cls:'pri',fn:raidFight},{t:'Noch nicht',fn:null}])}
function raidFight(){const c=EV.cur;if(!c)return;const i=c.wave,lv=D().lvl+i,d=c.foes[i];d.root.visible=false;
 BT.start({kind:'raid',foe:{name:i===2?'Schattenhauptmann':'Schattenkrieger',el:i===2?'schatten':['schatten','feuer'][i],el2:i===1?'schatten':null,lvl:lv,hpMul:i===2?1.4:1,boss:i===2?1:0,scale:i===2?1.3:1,stage:i===2?5:4}})}
async function raidNext(res){const c=EV.cur;if(!c)return;if(res!=='win'){c.foes[c.wave].root.visible=true;toast('Das Schattenheer hält das Dorf noch – sammle Kräfte und versuch es erneut');return}
 c.wave++;if(c.wave<3){const dr=D();dr.hp=Math.min(maxHp(dr),dr.hp+maxHp(dr)*.25);hudUpdate(true);toast('Angreifer '+c.wave+' von 3 vertrieben!');setTimeout(raidFight,1100);return}
 const g=150+D().lvl*8;SAVE.gold+=g;SAVE.scales+=3;SAVE.rep.dorf=(SAVE.rep.dorf||0)+5;ach('retter');AU.fanfare();const v=c.v;endEvent();hudUpdate(true);persist();
 await result(v.n+' ist gerettet!','<p>Das Schattenheer flieht. Die Dorfbewohner jubeln: +'+g+' Gold, +3 Schuppen und +5 Ruf im Dorf.</p>',[{t:'Hurra!',cls:'pri'}])}

/* ---- Paket 26: Ausrüstung ---- */
function randItem(t){const L=Object.keys(ITEMS).filter(k=>ITEMS[k].t===t);return L[Math.floor(Math.random()*L.length)]}
function addItem(k,n=1){SAVE.inv[k]=(SAVE.inv[k]||0)+n}
const itemRow=k=>'<b>'+ITEMS[k].n+(ITEMS[k].t===3?' ✶':'')+'</b><small>'+SLOT_N[ITEMS[k].slot]+' · '+ITEMS[k].d+'</small>';
function panSmith(){G.panel=panSmith;const rows=Object.keys(ITEMS).map(k=>{const c=ITEM_COST[ITEMS[k].t];return '<div class="srow2"><div>'+itemRow(k)+'<small>Kosten: '+costTxt(c)+(SAVE.inv[k]?' · im Lager: '+SAVE.inv[k]:'')+'</small></div><div class="sbtn"><button data-a="craft" data-v="'+k+'"'+(canPay(c)?' class="pri"':' disabled')+'>Schmieden</button></div></div>'}).join('');
 openPan('Schmiede','<p class="note">Du hast '+SAVE.gold+' Gold, '+SAVE.scales+' Schuppen und '+SAVE.ur+' Urschuppen. Fertige Stücke legst du im Stall über „Ausrüstung“ an. Ausrüstung findest du manchmal auch in Truhen und bei den erwachten Urdrachen.</p>'+rows)}
function craft(k){const c=ITEM_COST[ITEMS[k].t];if(!canPay(c))return;SAVE.gold-=c.g;SAVE.scales-=c.s;SAVE.ur-=c.u;addItem(k);AU.coin();fx.burst('feuer',V(NESTUP[4].pos[0],3.4,NESTUP[4].pos[1]),30,1);toast(ITEMS[k].n+' ist fertig');hudUpdate(true);persist();panSmith()}
function panEquip(i){G.panel=()=>panEquip(i);const dr=SAVE.stall[i];if(!dr)return;dr.eq=dr.eq||{};const slot=sl=>{const cur=dr.eq[sl],own=Object.keys(SAVE.inv).filter(k=>SAVE.inv[k]>0&&ITEMS[k].slot===sl);
  return '<div class="srow2"><div><small>'+SLOT_N[sl]+'</small>'+(cur?itemRow(cur):'<b>– leer –</b>')+'</div><div class="sbtn">'+(cur?'<button data-a="uneq" data-v="'+i+':'+sl+'">Ablegen</button>':'')+own.map(k=>'<button data-a="doeq" data-v="'+i+':'+k+'">'+ITEMS[k].n+' ('+SAVE.inv[k]+')</button>').join('')+'</div></div>'};
 const q=eqBonus(dr),f=fighter(dr);openPan('Ausrüstung: '+dr.name,'<p class="note">Werte mit Ausrüstung: '+f.maxHp+' Lebenspunkte · Angriff '+Math.round(f.atk)+' · Abwehr '+Math.round(f.def)+' · Tempo '+f.spd+(q.walk?' · Welt-Tempo +'+Math.round(q.walk*100)+' %':'')+'</p>'+slot('s')+slot('r')+slot('a')+'<div class="pfoot2"><button data-a="back">Zurück zum Stall</button>'+(SAVE.nest.smith?'':'<small>Baue am Nest eine Schmiede, um selbst Ausrüstung herzustellen.</small>')+'</div>')}
function setEq(i,sl,k){const dr=SAVE.stall[i];dr.eq=dr.eq||{};const old=dr.eq[sl];if(old)addItem(old);if(k){if(!SAVE.inv[k])return;SAVE.inv[k]--;dr.eq[sl]=k}else delete dr.eq[sl];
 const mx=maxHp(dr);dr.hp=Math.min(dr.hp,mx);if(i===SAVE.active)placePlayerDragon();PAD.sig='';refreshPaddock();
 if(['s','r','a'].every(x=>dr.eq[x]))ach('ausr1');if(['s','r','a'].every(x=>dr.eq[x]&&ITEMS[dr.eq[x]].t===3))ach('ausrur');AU.click();persist();panEquip(i)}
function nestTick(dt){if(!SAVE.nest.pool)return;const[x,z]=NESTUP[0].pos;nestHealT-=dt;if(nestHealT>0||Math.hypot(PL.pos.x-x,PL.pos.z-z)>3.2||PL.fly)return;nestHealT=1;
 let any=0;for(const s of SAVE.stall){const m=maxHp(s);if(s.hp<m){s.hp=m;any=1}}if(any){fx.burst('wasser',PL.d.chest(),30,1);AU.coin();toast('Das Heilbecken stärkt alle deine Drachen');hudUpdate(true)}}
function canPay(c){return SAVE.gold>=c.g&&SAVE.scales>=c.s&&SAVE.ur>=c.u}
const costTxt=c=>c.g+' Gold · '+c.s+' Schuppen'+(c.u?' · '+c.u+' Urschuppe'+(c.u>1?'n':''):'');
function panNest(){G.panel=panNest;const rows=NESTUP.map(u=>{const has=SAVE.nest[u.id];return '<div class="srow2"><div><b>'+u.n+(has?' ✓':'')+'</b><small>'+u.d+(has?'':'<br>Kosten: '+costTxt(u.cost))+'</small></div><div class="sbtn">'+(has?'<span class="chip">gebaut</span>':'<button data-a="nbuild" data-v="'+u.id+'"'+(canPay(u.cost)?' class="pri"':' disabled')+'>Bauen</button>')+'</div></div>'}).join('');
 openPan('Nest ausbauen','<p class="note">Du hast '+SAVE.gold+' Gold, '+SAVE.scales+' Schuppen und '+SAVE.ur+' Urschuppen. Urschuppen gibt es bei den erwachten Urdrachen.</p>'+rows)}
function nestBuild(id){const u=NESTUP.find(x=>x.id===id);if(!u||SAVE.nest[id]||!canPay(u.cost))return;SAVE.gold-=u.cost.g;SAVE.scales-=u.cost.s;SAVE.ur-=u.cost.u;SAVE.nest[id]=1;buildNestUp();
 fx.burst('stein',V(u.pos[0],3,u.pos[1]),50,2);AU.fanfare();toast(u.n+' ist fertig!');if(NESTUP.every(x=>SAVE.nest[x.id]))ach('nestvoll');else ach('nest1');hudUpdate(true);persist();panNest()}
function u_act(u){if(u.id==='train')trainDlg();else if(u.id==='tro')panTro();else if(u.id==='brut')panBrut();else if(u.id==='smith')panSmith()}
function trainDlg(){const lv=D().lvl;dlg('Trainingsplatz','<p>Ein Übungsgolem aus Stein stellt sich deinem Drachen (Lv '+lv+'). Übungskämpfe geben etwas weniger Erfahrung und kein Gold – verlieren kostet nichts.</p>',[{t:'Übungskampf',cls:'pri',fn:()=>BT.start({kind:'training',foe:{name:'Übungsgolem',el:['stein','eis','sand','feuer','wasser','sturm','blitz','schatten'][Math.floor(Math.random()*8)],lvl:lv,hpMul:.85,scale:.9}})},{t:'Später',fn:null}])}
function panTro(){G.panel=panTro;const rows=BOSS.map(b=>'<div class="srow2"><div><b>'+dot(b.el)+esc(b.n)+(SAVE.wake[b.el]?' 👑':'')+'</b><small>'+(SAVE.boss[b.el]?'besiegt':'noch nicht besiegt')+(SAVE.wake[b.el]?' · erwacht '+SAVE.wake[b.el]+'× besiegt':'')+'</small></div></div>').join(''),legs=SAVE.stall.filter(d=>d.leg);
 openPan('Trophäenhalle','<p class="note">'+SAVE.stats.wins+' Siege · '+Object.keys(SAVE.ach||{}).length+' Erfolge · '+SAVE.stall.length+' Drachen im Stall'+(legs.length?' · legendär: '+legs.map(d=>esc(d.name)).join(', '):'')+'</p>'+rows)}
const eggName=e=>e.leg?'Boss-Ei ('+EL[e.el].n+') ♛':e.el2?hybName(e.el,e.el2)+'-Ei ('+EL[e.el].n+'/'+EL[e.el2].n+')':EL[e.el].n+'-Drachenei';
const BREED={g:200,s:5,day:3,lvl:10};
function panBrut(){G.panel=panBrut;const eg=SAVE.eggs.map(e=>'<div class="srow2"><div><b>'+dot(e.el)+eggName(e)+'</b><small>'+Math.min(eggNeed(),e.w)+' von '+eggNeed()+' Siegen</small></div></div>').join('')||'<p>Gerade liegt kein Ei in der Brutstätte.</p>';
 const ok=SAVE.stall.map((d,i)=>[d,i]).filter(([d])=>d.lvl>=BREED.lvl),opt=sel=>ok.map(([d,i])=>'<option value="'+i+'"'+(i===sel?' selected':'')+'>'+esc(d.name)+' · '+speciesName(d)+' · Lv '+d.lvl+'</option>').join(''),left=BREED.day-(SAVE.breed.d===today()?SAVE.breed.n:0);
 const a0=ok[0]?ok[0][1]:-1,b0=(ok.find(([d])=>ok[0]&&d.el!==ok[0][0].el)||[])[1]??-1;
 const form=ok.length<2?'<p>Für die Zucht brauchst du zwei Drachen ab Level '+BREED.lvl+'.</p>':'<div class="brd"><label>Kampf und Körper von<select id="brA">'+opt(a0)+'</select></label><label>Zweites Element von<select id="brB">'+opt(b0)+'</select></label><p id="brP" class="note"></p><button data-a="breed" class="pri"'+(left>0?'':' disabled')+'>Kreuzen ('+BREED.g+' Gold · '+BREED.s+' Schuppen)</button><small>Noch '+Math.max(0,left)+' Zucht'+(left===1?'':'en')+' heute. Die Eltern bleiben unverändert.</small></div>';
 openPan('Brutstätte','<p class="note">Eier schlüpfen hier schon nach 3 gewonnenen Kämpfen. Mischdrachen entdeckt: <b>'+Object.keys(SAVE.hyb).length+' von '+HYB_N+'</b>.</p>'+form+eg);brPrev()}
function brPrev(){const A=SAVE.stall[+($('brA')||{}).value],B=SAVE.stall[+($('brB')||{}).value],p=$('brP');if(!p)return;if(!A||!B)return;
 if(A===B||A.el===B.el){p.innerHTML='Wähle zwei Drachen mit verschiedenen Elementen.';return}
 const k=hybKey(A.el,B.el);p.innerHTML='Ergibt ein Ei mit einem <b>'+hybName(A.el,B.el)+'drachen</b> (Körper und Kampf: '+EL[A.el].n+', zweites Element: '+EL[B.el].n+', zweiter Angriff: '+MOVES[B.el][1].name+'). '+(SAVE.hyb[k]?'Schon entdeckt.':'<b>Neu!</b>')+' Startet mit Level '+Math.max(1,Math.floor((A.lvl+B.lvl)/4))+'.'}
function breed(){const A=SAVE.stall[+$('brA').value],B=SAVE.stall[+$('brB').value];if(!A||!B||A===B||A.el===B.el){toast('Wähle zwei Drachen mit verschiedenen Elementen');return}
 if(SAVE.breed.d!==today())SAVE.breed={d:today(),n:0};if(SAVE.breed.n>=BREED.day){toast('Für heute sind die Drachen müde – morgen geht es weiter');return}
 if(SAVE.gold<BREED.g||SAVE.scales<BREED.s){toast('Dafür fehlen Gold oder Schuppen');return}SAVE.gold-=BREED.g;SAVE.scales-=BREED.s;SAVE.breed.n++;
 SAVE.eggs.push({el:A.el,el2:B.el,w:0,lv:Math.max(1,Math.floor((A.lvl+B.lvl)/4))});buildNestUp();fx.burst(A.el,V(NESTUP[3].pos[0],3.4,NESTUP[3].pos[1]),40,1.4);fx.burst(B.el,V(NESTUP[3].pos[0],3.4,NESTUP[3].pos[1]),40,1.4);AU.fanfare();
 toast('Ein '+hybName(A.el,B.el)+'-Ei liegt in der Brutstätte!');hudUpdate(true);persist();panBrut()}
function worldTick(dt){wt2-=dt;if(wt2<=0){wt2=.5;manageCritters();manageSites();refreshPaddock()}
 for(const c of CRITS)if(Math.abs(c.pos.x-PL.pos.x)<90&&Math.abs(c.pos.z-PL.pos.z)<90)c.update(dt);
 updPaddock(dt);siteTick(dt);scaleTick(dt);merchTick(dt);starTick(dt);
 for(const s of STALLS)s.spr.visible=Math.hypot(s.x-PL.pos.x,s.z-PL.pos.z)<90;
 G.regT=(G.regT||0)+dt;if(G.regT>1){for(const s of SAVE.stall){if(s===D())continue;const m=maxHp(s);if(s.hp<m)s.hp=Math.min(m,s.hp+m*.02*(SAVE.nest.pool?2:1)*G.regT)}G.regT=0}
 nestTick(dt);evTick(dt);if(!SAVE.camp.st&&allBoss()&&!BT.on&&!G.paused&&!$('dlg').classList.contains('on'))campStart()}

/* ================= Klick-Verteilung ================= */
const A={
 duel:()=>panDuel(),duelload:()=>duelLoad($('codeIn').value),duelgo:()=>duelGo(),
 turm:()=>panTower(),tstart:v=>towerStart(+v),
 nbuild:v=>nestBuild(v),breed:()=>breed(),craft:v=>craft(v),eq:v=>panEquip(+v),back:()=>panStall(),doeq:v=>{const[i,k]=v.split(':');setEq(+i,ITEMS[k].slot,k)},uneq:v=>{const[i,sl]=v.split(':');setEq(+i,sl,null)},
 sw:v=>{SAVE.active=+v;placePlayerDragon();hudUpdate(true);persist();panStall();toast(D().name+' ist jetzt unterwegs')},
 card:v=>showCard(SAVE.stall[+v]),code:v=>panCode(+v),import:()=>panImport(),
 ren:v=>{const dr=SAVE.stall[+v];dlg('Neuer Name','<input id="renIn" maxlength="14" value="'+esc(dr.name)+'">',[{t:'Speichern',cls:'pri',fn:()=>{const n=$('renIn').value.trim();if(n)dr.name=n.slice(0,14);hudUpdate(true);persist();panStall()}},{t:'Abbrechen',fn:()=>panStall()}])},
 rel:v=>{const dr=SAVE.stall[+v];dlg(dr.name+' freilassen?','<p>'+esc(dr.name)+' kehrt in die Wildnis zurück. Das lässt sich nicht rückgängig machen.</p>',[{t:'Freilassen',cls:'pri',fn:()=>{const act=D();SAVE.stall.splice(+v,1);SAVE.active=SAVE.stall.indexOf(act);persist();panStall()}},{t:'Behalten',fn:()=>panStall()}])},
 buy:v=>{const dr=D();if(canBuy(dr,+v))return;dr.sk[+v]++;AU.fanfare();checkStallAch();hudUpdate(true);persist();panSkills()},
 respec:()=>{D().sk=[0,0,0];toast('Fähigkeitspunkte zurückgesetzt');hudUpdate(true);persist();panSkills()},
 trk:v=>{SAVE.track=v||null;closePan();toast(v?'Kompass gesetzt':'Kompass aus')},bcard:v=>{const b=BOSS.find(x=>x.el===v);showCard({name:b.n,el:b.el,lvl:b.lvl,sk:[5,5,5],look:null,shiny:0,boss:1})},
 daily:()=>startDaily(),turnier:()=>startTurnier(),
 copy:()=>{navigator.clipboard?.writeText($('codeT').textContent).then(()=>toast('Code kopiert'),()=>toast('Kopieren nicht möglich – bitte markieren und kopieren'))},
 doimport:()=>importCode($('codeIn').value),scan:()=>scanCam(),
 share:async()=>{try{const b=await new Promise(r=>G.cardBlob.toBlob(r));await navigator.share({files:[new File([b],'Drachenkarte.png',{type:'image/png'})],title:'Drachenwelt-Karte'})}catch(e){toast('Teilen ist hier nicht möglich – speichere das Bild')}},
 edc:v=>{const[k,i]=v.split(':');ED.look[k]=+i;edBuild();edPreview()},edo:v=>{const[k,i]=v.split(':');ED.look[k]=+i;edBuild();edPreview()},
 edSave:()=>{const dr=D(),L=ED.look,def=Object.values(L).every(x=>!x);dr.look=def?null:{...L};const n=$('edName').value.trim();if(n)dr.name=n.slice(0,14);persist();placePlayerDragon();backToWorld();toast(dr.name+' hat ein neues Aussehen')},
 edCancel:()=>backToWorld(),edReset:()=>{ED.look={b:0,u:0,w:0,pat:0,horn:0,sp:0,tip:0,bulk:0,ws:0,nk:0};edBuild();edPreview()}};
document.addEventListener('change',e=>{if(e.target.id==='qrFile'&&e.target.files[0])scanImage(e.target.files[0])});
document.addEventListener('change',e=>{if(e.target.id==='brA'||e.target.id==='brB')brPrev()});
document.addEventListener('input',e=>{const t=e.target;if(t.dataset.a==='eds'){ED.look[t.dataset.k]=+t.value;edPreview()}else if(t.id==='edName')ED.name=t.value;else if(t.id==='dname')t.dataset.touched='1';else if(t.id==='gSt'){setStudio(SD.el,+t.value);galSync()}});
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;AU.init();AU.click();const id=b.id;if(b.dataset.a&&A[b.dataset.a])return A[b.dataset.a](b.dataset.v,b);
 if(id==='bPlay'){if(SAVE)enterWorld();else toPick()}
 else if(id==='bNew')dlg('Neues Spiel?','<p>Deine bisherigen Drachen und dein Fortschritt werden überschrieben.</p>',[{t:'Ja, neu anfangen',cls:'pri',fn:toPick},{t:'Abbrechen'}]);
 else if(id==='bGal')toGal('title');else if(id==='bTyp'||id==='mTyp'||id==='bTyp2'){typesTable();ov('types',true)}else if(id==='tOk')ov('types',false);
 else if(id==='bPickBack')toTitle();else if(id==='bStart')newGame();else if(b.classList.contains('pe'))selPick(b.dataset.e);
 else if(b.parentElement?.id==='gEl'){setStudio(b.dataset.e,SD.stage);galSync()}
 else if(b.dataset.ga){const a=b.dataset.ga,d=SD.d;SD.auto=0;if(a==='fly'){SD.fly^=1;SD.walk=0}else if(a==='walk'){SD.walk^=1;SD.fly=0}else{SD.fly=0;SD.walk=0;
   if(a==='roar'){d.play('roar',1.4);AU.roar(d)}else if(a==='claw'){d.play('claw',.8,{dist:1});AU.whoosh()}else if(a==='breath'){d.play('breath',1.1);AU.el(d.el);galBreath(d,.5)}else if(a==='big'){d.play('big',1.5,{dist:.5});AU.roar(d);setTimeout(()=>{SD.fx.burst(d.el,d.mouthPos(),50,1.5);AU.el(d.el,1)},560)}}galSync()}
 else if(id==='bGalBack'){if(G.back==='explore')backToWorld();else toTitle()}
 else if(id==='bMenu'){G.paused=true;ov('menu',true)}else if(id==='mGo')backToWorld();else if(id==='mGal')toGal('explore');else if(id==='mEdit')toEdit();
 else if(id==='mStall'){ov('menu',false);panStall()}else if(id==='mSkill'){ov('menu',false);panSkills()}else if(id==='mQuest'){ov('menu',false);panQuests()}else if(id==='mBook'){ov('menu',false);panBook()}else if(id==='mAch'){ov('menu',false);panAch()}else if(id==='mMap'){ov('menu',false);panMap()}else if(id==='mMore'){ov('menu',false);panMore()}
 else if(b.dataset.q){setQuality(+b.dataset.q,true);document.querySelectorAll('#mQ button').forEach(x=>x.classList.toggle('sel',x===b))}else if(id==='mSnd'){AU.on=!AU.on;b.textContent='Ton: '+(AU.on?'an':'aus')}
 else if(id==='mTitle'){persist();ov('menu',false);G.paused=false;cleanupWorld();toTitle()}
 else if(id==='pX')closePan();else if(id==='bFlee')BT.choose(-1);else if(id==='bFruit')BT.choose(-2);else if(b.classList.contains('mv'))BT.choose(+b.dataset.i);
 else if(id==='tFly')toggleFly();else if(id==='act')interact();else if(id==='hMap')panMap();else if(id==='hSw')panStall();else if(id==='bSw')BT.swap()});
function galBreath(d,dur){const tgt={chest:()=>d.mouthPos().add(V(Math.sin(d.root.rotation.y),0,Math.cos(d.root.rotation.y)).multiplyScalar(5))};setTimeout(()=>{if(d.el==='blitz')SD.fx.bolt(d.mouthPos(),tgt.chest(),.45);else SD.fx.stream(d.el,d,tgt,dur)},170)}

/* ================= Eingabe ================= */
addEventListener('keydown',e=>{if(e.target.tagName==='INPUT')return;keys.add(e.code);AU.init();if(e.code==='Space'){e.preventDefault();toggleFly()}
 if(e.code==='Escape'){if($('pan').classList.contains('on'))closePan();else if(G.mode==='explore'){G.paused=!G.paused;ov('menu',G.paused)}}
 if(e.code==='KeyE'&&G.mode==='explore')interact();if(e.code==='KeyM'&&G.mode==='explore'&&!G.paused)panMap();if(e.code==='KeyT'&&G.mode==='explore'&&!G.paused)panStall();if(e.code==='Digit6'&&G.mode==='battle')BT.swap();
 if(G.mode==='battle'&&/^Digit[1-5]$/.test(e.code)){const n=+e.code[5];BT.choose(n===5?-2:n-1)}});
addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',()=>keys.clear());
let drag=null;cv.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY,id:e.pointerId};cv.setPointerCapture(e.pointerId);AU.init()});
cv.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;
 if(['title','pick','gal','edit'].includes(G.mode)){SD.auto=0;SD.yaw-=dx*.008;SD.pitch=clamp(SD.pitch+dy*.005,-.1,.9)}else if(G.mode==='explore'){PL.drag=1;PL.camYaw-=dx*.006;PL.camPitch=clamp(PL.camPitch+dy*.004,.05,1.1)}});
const endDrag=e=>{if(drag&&drag.id===e.pointerId){drag=null;PL.drag=0}};cv.addEventListener('pointerup',endDrag);cv.addEventListener('pointercancel',endDrag);
const jz=$('joy'),kn=$('knob');jz.addEventListener('pointerdown',e=>{joy.id=e.pointerId;jz.setPointerCapture(e.pointerId);jmove(e)});jz.addEventListener('pointermove',e=>{if(e.pointerId===joy.id)jmove(e)});
const jend=e=>{if(e.pointerId!==joy.id)return;joy.id=null;joy.x=joy.y=0;kn.style.transform=''};jz.addEventListener('pointerup',jend);jz.addEventListener('pointercancel',jend);
function jmove(e){const r=jz.getBoundingClientRect(),dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2),R=r.width/2-14,l=Math.min(R,Math.hypot(dx,dy)),a=Math.atan2(dy,dx),x=Math.cos(a)*l,y=Math.sin(a)*l;kn.style.transform='translate('+x+'px,'+y+'px)';joy.x=x/R;joy.y=-y/R}
for(const[id,k]of[['tUp','up'],['tDn','dn']]){const b=$(id);b.addEventListener('pointerdown',()=>hold[k]=1);for(const ev of['pointerup','pointerleave','pointercancel'])b.addEventListener(ev,()=>hold[k]=0)}
document.body.classList.toggle('touch',G.touch);

/* ================= Größe und Hauptschleife ================= */
function resize(){const w=innerWidth,h=innerHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();SD.cam.aspect=w/h;
 const nar=w<=720,m=G.mode,ox=(m==='pick'||m==='edit')&&!nar?.2:m==='title'&&!nar?-.14:0,oy=(m==='pick'||m==='edit')&&nar?.27:m==='gal'?(nar?.2:.12):m==='title'&&nar?.12:0;
 if(ox||oy)SD.cam.setViewOffset(w,h,ox*w,oy*h,w,h);else SD.cam.clearViewOffset();SD.cam.updateProjectionMatrix()}
addEventListener('resize',resize);
let last=performance.now(),fpsT=0,fpsN=0,slow=0,saveT=0,wildT=0,nearT=0;
function frame(now){requestAnimationFrame(frame);const dt=Math.min(.05,(now-last)/1000);last=now;
 if(G.lost)return;if(['title','pick','gal','edit'].includes(G.mode)){studioUpdate(dt);renderer.render(SD.scene,SD.cam);return}
 if(G.mode!=='explore'&&G.mode!=='battle')return;
 if(G.mode==='explore'&&!G.paused){explore(dt);manageChunks(PL.pos.x,PL.pos.z,false);wildT-=dt;if(wildT<=0){wildT=.5;manageWild();updLairs()}checkEncounter();saveT+=dt;if(saveT>10){saveT=0;persist()}hudUpdate(false);
  nearT-=dt;if(nearT<=0){nearT=.2;PL.near=nearest();const a=$('act');a.style.display=PL.near?'block':'none';if(PL.near)a.textContent=PL.near.t+(G.touch?'':'  (E)')}compass();worldTick(dt)}
 if(G.mode==='battle'){camera.position.lerp(BT.cam,1-Math.exp(-dt*2.5));_t.copy(BT.look);camera.lookAt(_t);PL.d.update(dt)}else if(!G.paused)PL.d.update(dt);
 if(!G.paused||G.mode==='battle'){for(const w of WILD){if(BT.w===w)w.d.update(dt);else if(!G.paused)updWild(w,dt)}for(const L of LAIR)if(L.d&&(BT.w===L||Math.hypot(L.x-PL.pos.x,L.z-PL.pos.z)<110))L.d.update(dt);if(BT.w&&BT.w.temp)BT.w.d.update(dt)}
 WIND.t.value+=dt;WIND.w.value+=((({sturm:.13,gewitter:.13,sandsturm:.12,regen:.07,schnee:.06})[G.wx]||.035)*(PL.bio===5?1.4:1)-WIND.w.value)*Math.min(1,dt*.5);updBirds(dt);updFF(dt);dayNight(dt);fx.update(dt);labels();water.position.set(Math.round(PL.pos.x/10)*10,WATER,Math.round(PL.pos.z/10)*10);
 if(G.lost)return;renderer.render(scene,camera);
 fpsT+=dt;fpsN++;if(fpsT>4){const fps=fpsN/fpsT;fpsT=0;fpsN=0;if(fps<24&&G.q>0&&!document.hidden&&G.mode==='explore'&&!G.paused){if(++slow>=2){slow=0;setQuality(G.q-1,true);toast('Grafik auf „'+QS[G.q].n+'“ gesenkt, damit es flüssig läuft')}}else slow=0}}

/* ---- Paket 22: Stabilität – 3D-Abbruch abfangen, beim Verlassen speichern ---- */
renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();G.lost=true;persist();
 // beim nächsten Start eine Stufe sparsamer, damit es nicht wieder passiert
 try{localStorage.setItem('drachenwelt.q2',Math.max(0,G.q-1))}catch(_){}$('glost').classList.add('on')},false);
renderer.domElement.addEventListener('webglcontextrestored',()=>{G.lost=false;$('glost').classList.remove('on');if(G.mode==='explore'||G.mode==='battle')setQuality(G.q,G.mode==='explore')},false);
document.addEventListener('visibilitychange',()=>{if(document.hidden)persist()});addEventListener('pagehide',()=>persist());

/* ================= Test-Schnittstelle ================= */
window.DW={RUINS,ruinAct,startEvent,EV,panDuel,duelLoad,encode:encodeDragon,towerStart,panTower,TOWER,towerFloor,nestBuild,buildNestUp,panNest,trainDlg,panTro,panBrut,loseGL(){const x=renderer.getContext().getExtension('WEBGL_lose_context');x.loseContext();setTimeout(()=>x.restoreContext(),800)},scene,camera,renderer,ghosts:()=>GHOST.size,solidPush,CRITS,SITES,BUILT,sitesNear,MERCH,spawnMerch,shootStar,STAR,giveEgg,hatch,PAD,STALLS,swapOpts,returnHome,snapshot,VERSION,G,PL,W,BT,SD,WILD,LAIR,VPOS,QPOS,EL,MOVES,BAL,CTX,simulate,fighter,get save(){return SAVE},setQuality,gh,samp,showCard,panStall,panSkills,panQuests,panBook,panAch,panMap,panMore,toEdit,interact,
 battle(el='eis',lvl=1){const a=PL.yaw,s={key:'test'+Math.random(),ck:Math.floor(PL.pos.x/CH)+','+Math.floor(PL.pos.z/CH),el,lvl,alpha:false,x:PL.pos.x+Math.sin(a)*6,z:PL.pos.z+Math.cos(a)*6,seed:42};addWild(s);BT.start({w:WILD[WILD.length-1],kind:'wild'})},
 tp(x,z){PL.pos.set(x,0,z);manageChunks(x,z,true);PL.pos.y=Math.max(gh(x,z),WATER);updLairs()},setLevel(l){const dr=D();dr.lvl=l;dr.xp=0;dr.hp=maxHp();placePlayerDragon();hudUpdate(true)},setTod(t){G.tod=t},setWx(w){G.wx=w;CTX.wx=w},
 give(o){Object.assign(SAVE,o);hudUpdate(true)},addDragon(el,lvl){const n={id:SAVE.nextId++,name:EL[el].nm,el,lvl,xp:0,hp:null,sk:[0,0,0],look:null,shiny:0};n.hp=maxHp(n);SAVE.stall.push(n);return n}};

/* ================= Start ================= */
function start(data){try{SAVE=fix(migrate(data&&data.save||JSON.parse(localStorage.getItem(SKEY)||'null')))}catch(e){SAVE=null}
 // Grafikstufe: Handys starten auf „Handy“; alte Einstellung (0–2) wird auf die neuen Stufen umgerechnet
 let q=G.touch?1:2;try{const s=localStorage.getItem('drachenwelt.q2'),o=localStorage.getItem('drachenwelt.q');if(s!==null)q=+s;else if(o!==null)q=G.touch?Math.min(1,[0,2,3][+o]):[0,2,3][+o]}catch(e){}setQuality(clamp(q,0,3),false);document.querySelectorAll('#mQ button').forEach(x=>x.classList.toggle('sel',+x.dataset.q===G.q));
 buildGal();toTitle();$('ver').textContent='Version '+VERSION;requestAnimationFrame(t=>{last=t;frame(t)})}
const hot=window.claude?.hot;hot?.snapshot?.(()=>({save:SAVE?{...SAVE,pos:PL.d?[PL.pos.x,PL.pos.z]:SAVE.pos}:null}));
hot?.ready?hot.ready(start):start(hot?.data??{});
if('serviceWorker' in navigator&&/^https?:/.test(location.protocol)&&!window.claude){navigator.serviceWorker.register('sw.js').then(reg=>{reg.addEventListener('updatefound',()=>{const n=reg.installing;n&&n.addEventListener('statechange',()=>{if(n.state==='installed'&&navigator.serviceWorker.controller)toast('Neue Version verfügbar – App neu starten')})})}).catch(()=>{})}
