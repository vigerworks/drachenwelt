// Drachenwelt – Spieldaten und Kampfregeln (ohne Grafik, in Node testbar)
import {clamp,lerp} from './util.js';

/* ---------- Elemente ---------- */
export const ELS=['feuer','wasser','eis','sturm','sand','blitz','stein','schatten'];
export const EL={
 feuer:{n:'Feuer',body:'#b8321f',belly:'#f0b54a',wc:'#e2752c',stripe:'#6e1a10',horn:'#2b1d18',glow:'#ff7b1c',sp:'cone',tip:'blade',bulk:1,ws:1,nk:1,tl:1,stats:[100,13,9,10],beats:['eis','schatten'],why:['schmilzt Eis','Licht vertreibt Schatten'],kraft:'Glutsturm setzt den Gegner drei Runden in Brand.',nm:'Funke'},
 wasser:{n:'Wasser',body:'#1f7ea8',belly:'#9fe0e6',wc:'#2fb3c4',stripe:'#0f4a6e',horn:'#e8f4f0',glow:'#39e0ff',sp:'fin',tip:'fan',bulk:1,ws:.9,nk:1.15,tl:1.2,stats:[106,11,11,9],beats:['feuer','stein'],why:['löscht Feuer','spült Stein aus'],kraft:'Quellheilung heilt und löscht Brand.',nm:'Perle'},
 eis:{n:'Eis',body:'#a9d6ef',belly:'#f2fbff',wc:'#7fc1e8',stripe:'#5d8fb7',horn:'#e9f8ff',glow:'#8ef0ff',sp:'crystal',tip:'crystal',bulk:1,ws:1,nk:1,tl:1,stats:[112,14,11,8],beats:['sturm','sand'],why:['lässt den Sturm erstarren','friert Sand fest'],kraft:'Frosthauch friert den Gegner eine Runde ein.',nm:'Frost'},
 sturm:{n:'Sturm',body:'#6d7290',belly:'#d8dbe8',wc:'#9aa4c8',stripe:'#3c3f58',horn:'#f0f0f5',glow:'#c9b8ff',sp:'feather',tip:'tuft',bulk:.85,ws:1.25,nk:1.1,tl:1.2,stats:[98,13,8,14],beats:['feuer','schatten'],why:['bläst Feuer aus','verweht Schatten'],kraft:'Handelt immer zuerst; Rückenwind lässt Angriffe oft ins Leere gehen.',nm:'Böe'},
 sand:{n:'Sand',body:'#c99a55',belly:'#f0d9a6',wc:'#b5793e',stripe:'#8a5a2b',horn:'#5b4022',glow:'#ffd36b',sp:'plate',tip:'spade',bulk:1.1,ws:.9,nk:1,tl:1,stats:[108,13,12,9],beats:['blitz','wasser'],why:['erdet Blitze','saugt Wasser auf'],kraft:'Sandschleier lässt den Gegner drei Runden schlechter treffen.',nm:'Düne'},
 blitz:{n:'Blitz',body:'#263a6b',belly:'#e8d35a',wc:'#3f5fa8',stripe:'#f5d63a',horn:'#f5d63a',glow:'#fff25e',sp:'cone',tip:'fork',bulk:.9,ws:1.1,nk:1,tl:1.05,stats:[106,15,8,12],beats:['wasser','sturm'],why:['schlägt ins Wasser','reitet den Sturm'],kraft:'Ladung markiert den Gegner; der nächste Blitztreffer springt über und macht 70 % mehr Schaden.',nm:'Zack'},
 stein:{n:'Stein',body:'#6b6158',belly:'#a89a86',wc:'#7d6f62',stripe:'#4a423b',horn:'#3a332d',glow:'#ff9a4a',sp:'rock',tip:'club',bulk:1.25,ws:.75,nk:.85,tl:.85,stats:[108,11,13,6],beats:['blitz','eis'],why:['leitet Blitze ab','zerschlägt Eis'],kraft:'Jeder erlittene Treffer verstärkt den Panzer; Felsenhaut verstärkt ihn sofort.',nm:'Granit'},
 schatten:{n:'Schatten',body:'#2a2236',belly:'#4b3d5e',wc:'#4a2b6b',stripe:'#120e18',horn:'#b9a6d6',glow:'#b45cff',sp:'cone',tip:'long',bulk:.95,ws:1.05,nk:1.05,tl:1.1,stats:[94,13,9,11],beats:['stein','sand'],why:['kriecht in jede Ritze','verschluckt die Wüste'],kraft:'Seelenraub stiehlt Leben und tarnt sich gegen den nächsten Angriff.',nm:'Nebel'}};
const M=(name,o)=>({name,pow:0,cost:0,cd:0,acc:95,el:0,anim:'claw',...o});
const CLAW=M('Klauenhieb',{pow:30});
export const MOVES={
 feuer:[CLAW,M('Feuerstoß',{pow:45,cost:20,el:1,anim:'breath'}),M('Glutsturm',{pow:25,cost:30,cd:3,el:1,eff:'burn',anim:'breath'}),M('Inferno',{pow:75,cost:50,cd:4,el:1,acc:85,anim:'big'})],
 wasser:[CLAW,M('Wasserstrahl',{pow:45,cost:20,el:1,anim:'breath'}),M('Quellheilung',{cost:30,cd:3,eff:'heal',self:1,anim:'buff'}),M('Flutwelle',{pow:70,cost:50,cd:4,el:1,acc:90,anim:'big'})],
 eis:[CLAW,M('Eissplitter',{pow:45,cost:20,el:1,anim:'breath'}),M('Frosthauch',{pow:20,cost:30,cd:4,el:1,acc:90,eff:'freeze',anim:'breath'}),M('Gletschersturz',{pow:75,cost:50,cd:4,el:1,acc:85,anim:'big'})],
 sturm:[CLAW,M('Windklinge',{pow:45,cost:20,el:1,anim:'breath'}),M('Rückenwind',{cost:25,cd:3,eff:'evade',self:1,anim:'buff'}),M('Orkan',{pow:70,cost:50,cd:4,el:1,acc:90,anim:'big'})],
 sand:[CLAW,M('Sandgeschoss',{pow:45,cost:20,el:1,anim:'breath'}),M('Sandschleier',{pow:10,cost:25,cd:3,el:1,acc:100,eff:'veil',anim:'breath'}),M('Treibsand',{pow:60,cost:50,cd:4,el:1,acc:90,eff:'slow',anim:'big'})],
 blitz:[CLAW,M('Blitzschlag',{pow:45,cost:20,el:1,anim:'breath'}),M('Ladung',{pow:30,cost:30,cd:3,el:1,eff:'charge',anim:'breath'}),M('Donnerkeil',{pow:80,cost:50,cd:4,el:1,acc:80,anim:'big'})],
 stein:[CLAW,M('Felsbrocken',{pow:45,cost:20,el:1,anim:'breath'}),M('Felsenhaut',{cost:25,cd:3,eff:'armor',self:1,anim:'buff'}),M('Erdbeben',{pow:70,cost:50,cd:4,el:1,acc:85,anim:'big'})],
 schatten:[CLAW,M('Schattenklaue',{pow:45,cost:20,el:1,anim:'claw'}),M('Seelenraub',{pow:35,cost:30,cd:4,el:1,eff:'drain',anim:'breath'}),M('Nachtschlag',{pow:75,cost:50,cd:4,el:1,acc:85,sure:1,anim:'big'})]};
export const EFFTXT={burn:'Brand',heal:'Heilung',freeze:'Einfrieren',evade:'Ausweichen',veil:'Schleier',slow:'Bremst',charge:'Ladung',armor:'Panzer',drain:'Lebensraub'};
export const STAGE_N=['','Jungdrache','Junger Drache','Drache','Kampfdrache','Urdrache'];
export const stageOf=l=>l<5?1:l<10?2:l<15?3:l<20?4:5;
export const xpNeed=l=>30+25*(l-1);
export const tm=(a,d)=>a==='neutral'?1:EL[a].beats.includes(d)?1.5:EL[d].beats.includes(a)?.67:1;
// Mischdrachen wehren zu einem Drittel wie ihr zweites Element ab
const tmF=(a,f)=>f.el2?(2*tm(a,f.el)+tm(a,f.el2))/3:tm(a,f.el);

/* ---------- Paket 5: Fähigkeitsbaum ---------- */
export const PATHS={feuer:['Inferno','Glutpanzer','Phönix'],wasser:['Sturzflut','Korallenhaut','Quelle'],eis:['Frostbiss','Gletscherpanzer','Ewiger Winter'],sturm:['Orkan','Wirbelwind','Himmelsläufer'],sand:['Wüstensturm','Sandpanzer','Fata Morgana'],blitz:['Donner','Funkenschild','Gewitterherz'],stein:['Felssturz','Bergfestung','Urgestein'],schatten:['Nachtjäger','Schattenmantel','Seelenfresser']};
export const TIER_LVL=[2,5,9,13,17];
export const TREE=[
 [{c:1,t:()=>'Angriff +8 %',f:m=>{m.atk*=1.08}},{c:1,t:()=>'Klauenhieb +10 Stärke',f:m=>{m.pw[0]+=10}},{c:2,t:()=>'Kritische Treffer +8 % Chance',f:m=>{m.crit+=.08}},{c:2,t:e=>MOVES[e][3].name+' +15 Stärke und 10 Energie günstiger',f:m=>{m.pw[3]+=15;m.cs[3]-=10}},{c:3,t:()=>'Vernichter: kritische Treffer doppelt so stark, +7 % Chance',f:m=>{m.critM=2;m.crit+=.07}}],
 [{c:1,t:()=>'Lebenspunkte +10 %',f:m=>{m.hp*=1.1}},{c:1,t:()=>'Abwehr +8 %',f:m=>{m.def*=1.08}},{c:2,t:()=>'Lebenspunkte +10 %',f:m=>{m.hp*=1.1}},{c:2,t:()=>'Abwehr +12 %',f:m=>{m.def*=1.12}},{c:3,t:()=>'Dornenhaut: Angreifer erleiden 20 % ihres Schadens',f:m=>{m.thorns=.2}}],
 [{c:1,t:()=>'Startenergie +15',f:m=>{m.en0+=15}},{c:1,t:()=>'+5 Energie pro Runde',f:m=>{m.regen+=5}},{c:2,t:e=>MOVES[e][2].name+' eine Runde schneller wieder bereit',f:m=>{m.cdm[2]-=1}},{c:2,t:e=>MOVES[e][2].name+' wirkt 50 % stärker',f:m=>{m.core=1.5}},{c:3,t:()=>'Zweites Leben: einmal pro Kampf mit 30 % Lebenspunkten überstehen',f:m=>{m.life=1}}]];
export const skillPts=dr=>Math.max(0,dr.lvl-1)-spent(dr.sk);
export const spent=sk=>(sk||[0,0,0]).reduce((s,n,p)=>s+TREE[p].slice(0,n).reduce((a,x)=>a+x.c,0),0);
export function canBuy(dr,p){const sk=dr.sk||[0,0,0],t=sk[p];if(t>=5)return 'max';if(dr.lvl<TIER_LVL[t])return 'lvl';if(skillPts(dr)<TREE[p][t].c)return 'pts';return ''}
export function autoSkills(lvl,rng){const sk=[0,0,0],dr={lvl,sk};for(let k=0;k<40;k++){const o=[0,1,2].filter(p=>!canBuy(dr,p));if(!o.length)break;sk[o[Math.floor(rng()*o.length)]]++}return sk}

/* ---------- Aussehen (Editor) ---------- */
export const PAL=['','#b8321f','#e2752c','#f0b54a','#e8d35a','#6cc24a','#2e8b57','#1f7ea8','#39b5d6','#a9d6ef','#f2f2ee','#6d7290','#4a2b6b','#b45cff','#c96a9a','#6b6158','#2a2236','#c99a55'];
export const HORNS=['Element','Bogenhörner','Gerade Hörner','Krone','Kristall','Keine'];
export const SPIKES=['Element','Kegel','Flossen','Kristalle','Federn','Platten','Felsen'];
export const SPK_KEY=[null,'cone','fin','crystal','feather','plate','rock'];
export const TIPS=['Element','Flammenklinge','Flossenfächer','Eiskristalle','Federfächer','Skorpionstachel','Blitzgabel','Felskeule','Schattensichel'];
export const TIP_KEY=[null,'blade','fan','crystal','tuft','spade','fork','club','long'];
export const PATS=['Element','Streifen','Flecken','Ohne'];
export function lookDelta(L){if(!L)return{hp:0,spd:0,def:0,atk:0};return{hp:4*(L.bulk||0),spd:-.5*(L.bulk||0)+.5*(L.ws||0),def:-2*(L.ws||0)+(L.bulk||0),atk:2*(L.nk||0)}}

/* ---------- Paket 6: Tag, Nacht, Wetter ---------- */
export const CTX={day:true,wx:'klar',rule:null};
export const WX={klar:{n:'Klar',mul:{}},regen:{n:'Regen',mul:{feuer:.8,wasser:1.15}},gewitter:{n:'Gewitter',mul:{blitz:1.2,sturm:1.1}},schnee:{n:'Schneefall',mul:{eis:1.15,feuer:.9}},sandsturm:{n:'Sandsturm',mul:{sand:1.15},acc:.9,ex:'sand'},asche:{n:'Ascheregen',mul:{feuer:1.15,wasser:.9}},nebel:{n:'Nebel',mul:{schatten:1.1},acc:.9,ex:'schatten'}};
export function envMul(el){if(el==='neutral')return 1;let m=1;if(CTX.day){if(el==='feuer'||el==='sand')m*=1.1}else{if(el==='schatten')m*=1.15;if(el==='eis')m*=1.1}const w=WX[CTX.wx];if(w&&w.mul[el])m*=w.mul[el];return m}
export function envText(){const o=[CTX.day?'Tag: Feuer und Sand +10 %':'Nacht: Schatten +15 %, Eis +10 %'];const w=WX[CTX.wx];if(w&&CTX.wx!=='klar'){const p=Object.entries(w.mul).map(([e,v])=>EL[e].n+' '+(v>1?'+':'−')+Math.round(Math.abs(v-1)*100)+' %');if(w.acc)p.push('alle außer '+EL[w.ex].n+' treffen schlechter');o.push(w.n+': '+p.join(', '))}return o}

/* ---------- Kampfregeln ---------- */
export const BAL={lvlMix:0,lvlF:.045,healCore:.4,burnCore:.6,heal:.29,armor:.09,armorAdd:2,veil:.7,evade:.5,sturmEv:.9,burn:.08,chain:1.7,drain:.35};
export function mods(dr){const m={atk:1,def:1,hp:1,spd:0,en0:40,regen:15,crit:.05,critM:1.5,pw:[0,0,0,0],cs:[0,0,0,0],cdm:[0,0,0,0],core:1,thorns:0,life:0};
 const sk=dr.sk||[0,0,0];for(let p=0;p<3;p++)for(let t=0;t<sk[p];t++)TREE[p][t].f(m);
 const d=lookDelta(dr.look);m.hp*=1+d.hp/100;m.spd+=d.spd;m.def*=1+d.def/100;m.atk*=1+d.atk/100;return m}
export function fighter(dr,o={}){const [hp,a,df,sp]=EL[dr.el].stats,k=1+.09*(dr.lvl-1),m=mods(dr),lg=dr.leg?1.08:1,q=eqBonus(dr);m.crit+=q.crit;m.en0+=q.en0;let mx=Math.round(hp*k*m.hp*(o.hpMul||1)*(dr.leg?1.1:1)*(1+q.hp));
 const f={name:dr.name,el:dr.el,el2:dr.el2||null,lvl:dr.lvl,maxHp:mx,hp:(dr.hp==null||o.full)?mx:clamp(Math.round(dr.hp),1,mx),atk:a*k*m.atk*(o.atkMul||1)*lg*(1+q.atk),def:df*k*m.def*lg*(1+q.def),spd:sp+m.spd+q.spd,en:m.en0,cd:[0,0,0,0],st:{},m,boss:!!o.boss};
 if(CTX.rule==='energie')f.en=100;if(CTX.rule==='glas'){f.atk*=1.5;f.maxHp=Math.round(f.maxHp*.6);f.hp=Math.min(f.hp,f.maxHp)}
 return f}
export const mv=(f,i)=>{const h=f.el2&&i===1,b=h?{...MOVES[f.el2][1],elx:f.el2}:MOVES[f.el][i],m=f.m;return{...b,pow:b.pow?b.pow+m.pw[i]:0,cost:Math.max(0,b.cost+m.cs[i]),cd:b.cd?Math.max(b.self?3:1,b.cd+m.cdm[i]):0}};
const rawUse=(f,i)=>f.cd[i]<=0&&f.en>=mv(f,i).cost;
export const usable=(f,i)=>{if(CTX.rule==='keinKlaue'&&i===0)return ![1,2,3].some(j=>rawUse(f,j));return rawUse(f,i)};
function hurt(d,x,ev){if(d.hp-x<=0&&d.m.life&&!d.st.lifeUsed){d.st.lifeUsed=1;d.hp=Math.round(d.maxHp*.3);ev.push({t:'life',w:d,hp:d.hp});return}d.hp=Math.max(0,d.hp-x)}
export function act(a,d,i,rng){const ev=[],m=mv(a,i),core=i===2?a.m.core:1;
 if(a.st.frozen){a.st.frozen=0;ev.push({t:'frozen',w:a});return ev}
 a.en-=m.cost;if(m.cd)a.cd[i]=m.cd+1;ev.push({t:'use',w:a,m,i});
 if(m.self){
  if(m.eff==='heal'){const x=Math.round(a.maxHp*BAL.heal*(1+(core-1)*BAL.healCore));a.hp=Math.min(a.maxHp,a.hp+x);const b=a.st.burn;a.st.burn=0;ev.push({t:'heal',w:a,x,hp:a.hp});if(b)ev.push({t:'st',w:a,s:'cure'})}
  else if(m.eff==='evade'){a.st.evade=2;a.st.evP=1-(1-BAL.evade)*core;ev.push({t:'st',w:a,s:'evade'})}
  else if(m.eff==='armor'){a.st.armor=Math.min(8,(a.st.armor||0)+Math.round(BAL.armorAdd*core));const x=Math.round(a.maxHp*.1);a.hp=Math.min(a.maxHp,a.hp+x);ev.push({t:'st',w:a,s:'armor'});ev.push({t:'heal',w:a,x,hp:a.hp})}
  return ev}
 if(d.st.stealth){d.st.stealth=0;ev.push({t:'stealth',w:d});return ev}
 const w=WX[CTX.wx];let acc=m.acc/100;if(a.st.veil)acc*=a.st.veilP||BAL.veil;if(d.st.evade&&!m.sure)acc*=d.st.evP||BAL.evade;if(d.el==='sturm'&&!m.sure)acc*=BAL.sturmEv;if(w&&w.acc&&a.el!==w.ex)acc*=w.acc;
 if(rng()>=acc){ev.push({t:'miss',w:d});return ev}
 const el=m.el?(m.elx||a.el):'neutral',mult=tmF(el,d),arm=1+BAL.armor*(d.st.armor||0),crit=rng()<a.m.crit;
 let x=m.pow*a.atk/(a.atk+d.def*arm)*(1+.09*(lerp(d.lvl,a.lvl,BAL.lvlMix)-1))*mult*envMul(el)*(.9+.2*rng())*clamp(1+BAL.lvlF*(a.lvl-d.lvl),.4,1.8)*(crit?a.m.critM:1),chain=false;
 if(d.st.charged&&a.el==='blitz'&&m.el&&m.eff!=='charge'){x*=d.st.chM||BAL.chain;d.st.charged=0;chain=true}
 x=Math.max(1,Math.round(x));hurt(d,x,ev);ev.push({t:'dmg',w:d,x,mult,chain,crit,el,hp:d.hp});
 if(d.m.thorns&&d.hp>0){const tx=Math.max(1,Math.round(x*d.m.thorns));a.hp=Math.max(0,a.hp-tx);ev.push({t:'thorn',w:a,x:tx,hp:a.hp})}
 if(d.el==='stein'&&d.hp>0&&(d.st.armor||0)<8)d.st.armor=(d.st.armor||0)+1;
 if(d.hp>0){
  if(m.eff==='burn'){d.st.burn=3;d.st.burnM=1+(core-1)*BAL.burnCore;ev.push({t:'st',w:d,s:'burn'})}
  else if(m.eff==='freeze'){if(!d.st.fimm){d.st.frozen=1;d.st.fimm=3;if(core>1)d.en=Math.max(0,d.en-20);ev.push({t:'st',w:d,s:'freeze'})}else ev.push({t:'st',w:d,s:'fimm'})}
  else if(m.eff==='veil'){d.st.veil=3;d.st.veilP=1-(1-BAL.veil)*core;ev.push({t:'st',w:d,s:'veil'})}
  else if(m.eff==='slow'){d.st.slow=2;ev.push({t:'st',w:d,s:'slow'})}
  else if(m.eff==='charge'){d.st.charged=1;d.st.chM=1+(BAL.chain-1)*core;ev.push({t:'st',w:d,s:'charge'})}}
 if(m.eff==='drain'){const h=Math.round(x*BAL.drain*core);a.hp=Math.min(a.maxHp,a.hp+h);a.st.stealth=1;ev.push({t:'heal',w:a,x:h,hp:a.hp});ev.push({t:'st',w:a,s:'stealth'})}
 if(a.hp<=0)ev.push({t:'ko',w:a});if(d.hp<=0)ev.push({t:'ko',w:d});
 return ev}
export function useFruit(f){const x=Math.round(f.maxHp*.4);f.hp=Math.min(f.maxHp,f.hp+x);return[{t:'fruit',w:f},{t:'heal',w:f,x,hp:f.hp}]}
export function endRound(f){const ev=[];if(f.hp<=0)return ev;
 if(f.st.burn>0){const x=Math.max(1,Math.round(f.maxHp*BAL.burn*(f.st.burnM||1)));hurt(f,x,ev);f.st.burn--;ev.push({t:'burn',w:f,x,hp:f.hp});if(f.hp<=0)ev.push({t:'ko',w:f})}
 for(const k of['veil','evade','slow','fimm'])if(f.st[k]>0)f.st[k]--;
 f.en=Math.min(100,f.en+f.m.regen);f.cd=f.cd.map(c=>Math.max(0,c-1));return ev}
const prio=(f,r)=>f.spd+(f.el==='sturm'?100:0)-(f.st.slow?200:0)+r()*.5;
export function round(p,e,pi,ei,rng){const ev=[],o=prio(p,rng)>=prio(e,rng)?[[p,e,pi],[e,p,ei]]:[[e,p,ei],[p,e,pi]];
 for(const[a,d,i]of o){if(a.hp<=0||d.hp<=0)break;if(i===-2)ev.push(...useFruit(a));else ev.push(...act(a,d,i,rng))}
 if(p.hp>0&&e.hp>0){ev.push(...endRound(p));if(p.hp>0)ev.push(...endRound(e))}
 return ev}
export function aiPick(a,d,rng){const o=[];MOVES[a.el].forEach((b,i)=>{if(!usable(a,i))return;const m=mv(a,i);let s;
  if(m.self){if(m.eff==='heal')s=a.hp<a.maxHp*.5?5:a.st.burn?2.5:.15;else if(m.eff==='evade')s=a.st.evade?.1:2.2;else s=(a.st.armor||0)>=5?.2:2.2}
  else{s=m.pow/30*tm(m.el?a.el:'neutral',d.el)*envMul(m.el?a.el:'neutral');if(m.eff==='burn')s+=d.st.burn?-.4:1.2;if(m.eff==='freeze')s=d.st.fimm?.3:s+1.6;if(m.eff==='veil')s=d.st.veil?.1:s+1.8;if(m.eff==='charge')s+=d.st.charged?-.3:1;if(m.eff==='drain')s+=a.hp<a.maxHp*.65?1.6:.4;if(m.eff==='slow')s+=.4;if(a.boss&&i===3)s*=1.5}
  o.push([i,Math.max(.05,s)**2])});
 if(!o.length)return 0;let r=rng()*o.reduce((t,x)=>t+x[1],0);for(const[i,w]of o){r-=w;if(r<=0)return i}return o[0][0]}
export function simulate(n=200,lvl=10,opt={}){const res={},rng=Math.random;for(const a of ELS){let w=0,t=0;for(const b of ELS){if(a===b)continue;for(let k=0;k<n;k++){
  const ska=opt.skills?autoSkills(lvl,rng):[0,0,0],skb=opt.skills?autoSkills(opt.lvlB||lvl,rng):[0,0,0];
  if(opt.env){CTX.day=rng()<.6;const ws=Object.keys(WX);CTX.wx=rng()<.5?'klar':ws[Math.floor(rng()*ws.length)]}
  const A=fighter({name:'A',el:a,lvl,sk:ska}),B=fighter({name:'B',el:b,lvl:opt.lvlB||lvl,sk:skb});let out=.5;
  for(let r=0;r<60;r++){round(A,B,aiPick(A,B,rng),aiPick(B,A,rng),rng);if(B.hp<=0&&A.hp>0){out=1;break}if(A.hp<=0){out=B.hp<=0?.5:0;break}}w+=out;t++}}res[a]=Math.round(w/t*1000)/10}
 CTX.day=true;CTX.wx='klar';return res}

/* ---------- Paket 8: Drachen-Code ---------- */
const B32='0123456789ABCDEFGHJKMNPQRSTVWXYZ';
export function encodeDragon(dr){const L=dr.look||{},sk=dr.sk||[0,0,0],nm=[...new TextEncoder().encode((dr.name||'Drache').slice(0,14))].slice(0,30);
 const b=[2,ELS.indexOf(dr.el),clamp(dr.lvl|0,1,99),(dr.shiny?1:0)|(dr.leg?2:0)|((dr.el2?ELS.indexOf(dr.el2)+1:0)<<2),L.b||0,L.u||0,L.w||0,L.pat||0,L.horn||0,L.sp||0,L.tip||0,(L.bulk||0)+2,(L.ws||0)+2,(L.nk||0)+2,sk[0]|sk[1]<<3,sk[2],nm.length,...nm];
 const IK=Object.keys(ITEMS),eq=dr.eq||{},ev=['s','r','a'].map(k=>IK.indexOf(eq[k])+1);if(ev.some(x=>x>0)){b[0]=3;b.push(...ev)}
 let c=0x5A;for(const x of b)c=(c*31+x+7)&255;b.push(c);
 let bits=0,val=0,out='';for(const x of b){val=((val<<8)|x)&0xFFFF;bits+=8;while(bits>=5){out+=B32[(val>>(bits-5))&31];bits-=5}}if(bits)out+=B32[(val<<(5-bits))&31];
 return 'DW-'+out.match(/.{1,4}/g).join('-')}
export function decodeDragon(code){let s=String(code||'').toUpperCase().replace(/^\s*DW/,'').replace(/[^0-9A-Z]/g,'').replace(/[IL]/g,'1').replace(/O/g,'0');if(s.length<20)return null;
 const b=[];let bits=0,val=0;for(const ch of s){const v=B32.indexOf(ch);if(v<0)return null;val=((val<<5)|v)&0xFFFF;bits+=5;if(bits>=8){b.push((val>>(bits-8))&255);bits-=8}}
 if((b[0]!==2&&b[0]!==3)||b.length<18)return null;const n=b[16],ex=b[0]===3?3:0;if(b.length<18+n+ex)return null;let c=0x5A;for(let i=0;i<17+n+ex;i++)c=(c*31+b[i]+7)&255;if(c!==b[17+n+ex])return null;
 const el=ELS[b[1]];if(!el)return null;let name='Drache';try{name=new TextDecoder().decode(new Uint8Array(b.slice(17,17+n)))}catch(e){}
 const cl=(v,mx)=>clamp(v|0,0,mx);const look={b:cl(b[4],PAL.length-1),u:cl(b[5],PAL.length-1),w:cl(b[6],PAL.length-1),pat:cl(b[7],3),horn:cl(b[8],5),sp:cl(b[9],6),tip:cl(b[10],8),bulk:cl(b[11],4)-2,ws:cl(b[12],4)-2,nk:cl(b[13],4)-2};
 const sk=[cl(b[14]&7,5),cl(b[14]>>3&7,5),cl(b[15],5)];const e2=ELS[((b[3]>>2)&15)-1],o={name,el,lvl:clamp(b[2],1,99),shiny:b[3]&1,look,sk,xp:0,hp:null};if(b[3]&2)o.leg=1;if(e2&&e2!==el)o.el2=e2;if(ex){const IK=Object.keys(ITEMS),q={};['s','r','a'].forEach((k,j)=>{const it=IK[b[17+n+j]-1];if(it&&ITEMS[it].slot===k)q[k]=it});if(Object.keys(q).length)o.eq=q}return o}

/* ---------- Paket 7: Dörfer, Quests, Bosse ---------- */
export const BIOME_EL=[null,'feuer','eis','sand','wasser','sturm','blitz','stein','schatten'];
export const VIL=[
 {id:'moos',n:'Moosgrund',cell:[0,0],off:[46,-38],npc:'Bauer Hinnerk'},
 {id:'glut',n:'Glutheim',cell:[1,0],off:[-75,62],npc:'Schmiedin Asche'},
 {id:'frost',n:'Frostweiler',cell:[-1,0],off:[72,-58],npc:'Jägerin Ylva'},
 {id:'duene',n:'Dünenrast',cell:[0,1],off:[62,-72],npc:'Karawanenführer Sahir'},
 {id:'moewe',n:'Möwenbucht',cell:[0,-1],off:[-55,72],npc:'Leuchtturmwärter Ole'},
 {id:'nebel',n:'Nebelhain',cell:[-1,-1],off:[72,72],npc:'Kräuterfrau Morla'}];
export const QUESTS=[
 {id:'q1',v:'moos',t:'Der Brückenwächter',obj:'fels',site:[30,-28],tier:1,
  intro:'Ein mürrischer Steindrache hat sich mitten auf den Weg zur alten Brücke gelegt. Seitdem kommt niemand mehr zum Markt.',
  ways:{kampf:{t:'Den Steindrachen vertreiben',foe:{el:'stein',lvl:1}},kraft:{t:'Einen Umweg freilegen',els:['wasser','blitz'],how:'spült die Felsen beiseite'},rede:{t:'Zwei Drachenfrüchte anbieten – er ist nur hungrig',need:{fruit:2}}},
  done:'Die Brücke ist frei! Morgen ist wieder Markt in Moosgrund.'},
 {id:'q2',v:'glut',t:'Der Lavastrom',obj:'lava',site:[-34,30],tier:2,
  intro:'Ein Lavastrom wälzt sich auf Glutheim zu. Ein wilder Feuerdrache stochert im Krater herum und macht alles schlimmer.',
  ways:{kampf:{t:'Den Feuerdrachen stellen',foe:{el:'feuer',lvl:7,alpha:1}},kraft:{t:'Die Lava abkühlen',els:['eis','wasser'],how:'lässt die Lava zu schwarzem Stein erstarren'},rede:{t:'Den Feuerclan um Hilfe bitten (Ruf bei den Drachen 8)',need:{clan:8}}},
  done:'Die Lava ist erstarrt. Glutheim ist gerettet!'},
 {id:'q3',v:'frost',t:'Verschüttet',obj:'schnee',site:[32,-30],tier:2,
  intro:'Eine Lawine hat die Hütte des alten Fallenstellers verschüttet. Zwei Eisdrachen bewachen den Schneehaufen.',
  ways:{kampf:{t:'Die Eisdrachen verjagen',foe:{el:'eis',lvl:8}},kraft:{t:'Den Schnee wegschmelzen oder wegräumen',els:['feuer','stein'],how:'räumt den Schnee beiseite'},rede:{t:'Helfer aus dem Dorf bezahlen (30 Gold)',need:{gold:30}}},
  done:'Der Fallensteller ist frei und schenkt dir seinen Dank – und warme Socken.'},
 {id:'q4',v:'duene',t:'Die verschwundene Karawane',obj:'sand',site:[-30,34],tier:3,
  intro:'Ein Sandsturm hat die Karawane verschluckt. Ein Sanddrache plündert die verschütteten Wagen.',
  ways:{kampf:{t:'Den Plünderer vertreiben',foe:{el:'sand',lvl:11,alpha:1}},kraft:{t:'Den Sand fortwehen',els:['sturm','sand'],how:'legt die Wagen frei'},rede:{t:'Mit Wasser handeln – zwei Drachenfrüchte gegen den Weg',need:{fruit:2}}},
  done:'Die Karawane ist wieder da. Sahir verspricht dir Rabatt auf Lebenszeit.'},
 {id:'q5',v:'moewe',t:'Das Leuchtfeuer',obj:'turm',site:[36,26],tier:3,
  intro:'Das Leuchtfeuer ist erloschen. Ein Schattendrache hat das Licht gestohlen, und die Fischer finden nachts nicht nach Hause.',
  ways:{kampf:{t:'Den Schattendrachen besiegen',foe:{el:'schatten',lvl:12}},kraft:{t:'Das Feuer neu entzünden',els:['feuer','blitz'],how:'entzündet das Leuchtfeuer'},rede:{t:'Lampenöl beim Händler kaufen (40 Gold)',need:{gold:40}}},
  done:'Das Leuchtfeuer brennt wieder hell über der Bucht.'},
 {id:'q6',v:'nebel',t:'Der Fluch des Waldes',obj:'baum',site:[-30,-34],tier:4,
  intro:'Im Herzen des Schattenwaldes steht ein verfluchter Baum. Ein Alpha-Schattendrache nährt sich von seiner Dunkelheit.',
  ways:{kampf:{t:'Den Alpha herausfordern',foe:{el:'schatten',lvl:16,alpha:1}},kraft:{t:'Den Baum mit Licht reinigen',els:['blitz','feuer'],how:'durchflutet den Baum mit Licht'},rede:{t:'Den Schattenclan überzeugen (Ruf bei den Drachen 20)',need:{clan:20}}},
  done:'Der Baum treibt grüne Blätter. Der Nebel lichtet sich.'}];
export const WAYREW={kampf:{xp:70,gold:20,dorf:2,clan:4},kraft:{xp:55,gold:30,dorf:5,clan:1},rede:{xp:35,gold:15,dorf:4,clan:4,fruit:2}};
export const BOSS=[
 {el:'wasser',n:'Tiefenkönigin',cell:[0,-1],off:[62,-60],lvl:10},
 {el:'sand',n:'Dünenkaiser',cell:[0,1],off:[-60,60],lvl:12},
 {el:'feuer',n:'Aschenfürst',cell:[1,0],off:[38,-28],lvl:14},
 {el:'eis',n:'Frostkrone',cell:[-1,0],off:[-62,60],lvl:16},
 {el:'blitz',n:'Donnergrimm',cell:[1,1],off:[-40,-50],lvl:18},
 {el:'sturm',n:'Himmelsbrecher',cell:[1,-1],off:[-40,50],lvl:20},
 {el:'stein',n:'Bergherz',cell:[-1,1],off:[50,-45],lvl:23},
 {el:'schatten',n:'Nachtschlund',cell:[-1,-1],off:[-55,-50],lvl:26}];
// Paket 23: Erwachte Urdrachen – zweite Gestalt bei halben Lebenspunkten, legendäre Jungdrachen aus Boss-Eiern
export const WAKE={wasser:'eis',sand:'stein',feuer:'blitz',eis:'sturm',blitz:'feuer',sturm:'schatten',stein:'sand',schatten:'feuer'};
export const LEGN={wasser:'Tiefenkind',sand:'Dünenprinz',feuer:'Aschenerbe',eis:'Frostfunke',blitz:'Donnerkind',sturm:'Himmelssohn',stein:'Bergkern',schatten:'Nachtsplitter'};
export const WAKE_HP=2.6,WAKE_ATK=1.25;
// Paket 25: Mischdrachen – Name je Elementpaar (Reihenfolge egal)
const HYB0={'feuer+wasser':'Dampf','feuer+eis':'Frostfeuer','feuer+sturm':'Glutwind','feuer+sand':'Glas','feuer+blitz':'Plasma','feuer+stein':'Magma','feuer+schatten':'Höllen',
 'wasser+eis':'Gletscher','wasser+sturm':'Taifun','wasser+sand':'Schlamm','wasser+blitz':'Gewitter','wasser+stein':'Korallen','wasser+schatten':'Tiefsee',
 'eis+sturm':'Blizzard','eis+sand':'Tundra','eis+blitz':'Polarlicht','eis+stein':'Permafrost','eis+schatten':'Nordnacht',
 'sturm+sand':'Sandsturm','sturm+blitz':'Donnersturm','sturm+stein':'Gipfel','sturm+schatten':'Nebel',
 'sand+blitz':'Fulgurit','sand+stein':'Canyon','sand+schatten':'Mumien','blitz+stein':'Erz','blitz+schatten':'Irrlicht','stein+schatten':'Obsidian'};
// Paket 26: Ausrüstung – Slot s Sattel, r Rüstung, a Amulett; t Stufe 1–3 (3 = Ur-Ausrüstung)
export const ITEMS={
 sattel1:{slot:'s',t:1,n:'Ledersattel',walk:.1,d:'+10 % Tempo in der Welt'},
 sattel2:{slot:'s',t:2,n:'Reitsattel',walk:.2,spd:1,d:'+20 % Tempo in der Welt, +1 Kampftempo'},
 sattel3:{slot:'s',t:3,n:'Drachenreitersattel',walk:.3,spd:2,en0:10,d:'+30 % Tempo, +2 Kampftempo, +10 Start-Energie'},
 panzer1:{slot:'r',t:1,n:'Schuppenpanzer',def:.08,d:'+8 % Abwehr'},
 panzer2:{slot:'r',t:2,n:'Eisenpanzer',def:.14,hp:.05,d:'+14 % Abwehr, +5 % Lebenspunkte'},
 panzer3:{slot:'r',t:3,n:'Urpanzer',def:.2,hp:.1,d:'+20 % Abwehr, +10 % Lebenspunkte'},
 leben:{slot:'a',t:1,n:'Lebensstein',hp:.12,gem:'#5fe07a',d:'+12 % Lebenspunkte'},
 kraft:{slot:'a',t:2,n:'Kraftstein',atk:.1,gem:'#ff6a3a',d:'+10 % Angriff'},
 glueck:{slot:'a',t:2,n:'Glücksstein',crit:.08,gem:'#ffd24a',d:'+8 % Chance auf kritische Treffer'},
 energie:{slot:'a',t:1,n:'Energiestein',en0:25,gem:'#5ab4ff',d:'+25 Start-Energie'},
 urherz:{slot:'a',t:3,n:'Urherz',hp:.1,atk:.1,crit:.05,gem:'#c07bff',d:'+10 % Lebenspunkte, +10 % Angriff, +5 % kritische Treffer'}};
export const ITEM_COST=[null,{g:150,s:5,u:0},{g:400,s:15,u:0},{g:700,s:20,u:3}];
export const SLOT_N={s:'Sattel',r:'Rüstung',a:'Amulett'};
export function eqBonus(dr){const o={hp:0,atk:0,def:0,spd:0,crit:0,en0:0,walk:0};for(const k of Object.values(dr.eq||{})){const it=ITEMS[k];if(!it)continue;for(const x in o)o[x]+=it[x]||0}return o}
export const hybKey=(a,b)=>ELS.indexOf(a)<ELS.indexOf(b)?a+'+'+b:b+'+'+a;
export const hybName=(a,b)=>HYB0[hybKey(a,b)]||'Misch';
export const HYB_N=Object.keys(HYB0).length;
export const speciesName=dr=>dr.el2?hybName(dr.el,dr.el2)+'drache':EL[dr.el].n+'drache';
export const OBST={eiswand:{n:'Eiswand',els:['feuer','stein']},dornen:{n:'Dornenhecke',els:['feuer','schatten']},fels:{n:'Felsblock',els:['stein','blitz']},lava:{n:'Lavafeld',els:['eis','wasser']},sandberg:{n:'Sandverwehung',els:['sturm','sand']},wirbel:{n:'Wirbelbarriere',els:['sturm','blitz']},kristall:{n:'Dunkelkristall',els:['blitz','feuer']},riff:{n:'Korallenriff',els:['wasser','eis']}};
export const BIOME_OBST=[['dornen','fels'],['lava','fels'],['eiswand'],['sandberg'],['riff'],['wirbel','eiswand'],['wirbel','fels'],['fels'],['kristall','dornen']];
export const DAILY_RULES=[{id:'energie',n:'Volle Kraft',d:'Beide Drachen starten mit 100 Energie.'},{id:'glas',n:'Glaskanonen',d:'Alle treffen 50 % härter, haben aber 40 % weniger Lebenspunkte.'},{id:'keinKlaue',n:'Nur Elemente',d:'Klauenhieb ist gesperrt, solange eine Elementkraft bereit ist.'},{id:'nacht',n:'Mondfinsternis',d:'Der Kampf findet bei Nacht statt.'},{id:'gewitter',n:'Unwetter',d:'Es tobt ein Gewitter.'},{id:'regen',n:'Wolkenbruch',d:'Strömender Regen.'},{id:'sandsturm',n:'Sandsturm',d:'Ein Sandsturm nimmt die Sicht.'}];

/* ---------- Paket 11: Erfolge ---------- */
export const ACH=[
 {id:'sieg1',n:'Erster Sieg',d:'Gewinne deinen ersten Kampf.'},{id:'sieg10',n:'Kampferprobt',d:'Gewinne 10 Kämpfe.'},{id:'sieg50',n:'Drachenbändiger',d:'Gewinne 50 Kämpfe.'},{id:'sieg150',n:'Legende',d:'Gewinne 150 Kämpfe.'},
 {id:'stufe3',n:'Erwachsen',d:'Ein Drache erreicht die Stufe „Drache“.'},{id:'stufe5',n:'Urgewalt',d:'Ein Drache erreicht die Stufe „Urdrache“.'},
 {id:'zahm1',n:'Neuer Freund',d:'Zähme deinen ersten wilden Drachen.'},{id:'zahm8',n:'Alle Elemente',d:'Habe Drachen aller acht Elemente im Stall.'},
 {id:'alpha',n:'Alphatier',d:'Besiege einen Alpha-Drachen.'},{id:'boss1',n:'Hortstürmer',d:'Besiege einen Bossdrachen.'},{id:'boss8',n:'Herr der Horte',d:'Besiege alle acht Bossdrachen.'},{id:'erwacht1',n:'Urzeitjäger',d:'Besiege einen erwachten Urdrachen.'},{id:'erwacht8',n:'Bezwinger der Urzeit',d:'Besiege alle acht erwachten Urdrachen.'},{id:'legende',n:'Legendärer Hüter',d:'Brüte einen legendären Drachen aus einem Boss-Ei aus.'},{id:'nest1',n:'Baumeister',d:'Baue dein Nest zum ersten Mal aus.'},{id:'nestvoll',n:'Drachenburg',d:'Baue alle vier Teile des Nests.'},{id:'zucht1',n:'Züchter',d:'Brüte deinen ersten Mischdrachen aus.'},{id:'zucht10',n:'Meisterzüchter',d:'Entdecke 10 verschiedene Mischdrachen.'},{id:'ausr1',n:'Gut gerüstet',d:'Rüste einen Drachen in allen drei Plätzen aus.'},{id:'ausrur',n:'Urzeitrüstung',d:'Rüste einen Drachen mit drei Ur-Stücken aus.'},{id:'turm10',n:'Turmläufer',d:'Erreiche Etage 10 im Drachenturm.'},{id:'turm25',n:'Turmstürmer',d:'Erreiche Etage 25 im Drachenturm.'},{id:'turm50',n:'Herr des Turms',d:'Bezwinge alle 50 Etagen des Drachenturms.'},{id:'duell1',n:'Herausforderer',d:'Gewinne ein Duell gegen einen Drachen-Code.'},{id:'duell10',n:'Duellmeister',d:'Gewinne 10 Duelle.'},{id:'retter',n:'Retter des Dorfes',d:'Wehre einen Angriff des Schattenheers ab.'},{id:'stern5',n:'Sternensammler',d:'Sammle 5 Sternensteine aus einem Meteoritenschauer.'},{id:'wanderung',n:'Zugvogel',d:'Erlebe eine Drachenwanderung.'},{id:'kap3',n:'Runenleser',d:'Finde alle drei Elementrunen der Kampagne.'},{id:'aurion',n:'Bezwinger Aurions',d:'Besiege Aurion, den neunten Urdrachen.'},{id:'kampagne',n:'Legende von Drachenwelt',d:'Schließe die Kampagne ab und brüte Aurions Ei aus.'},
 {id:'quest1',n:'Helfer in der Not',d:'Schließe eine Dorfquest ab.'},{id:'quest6',n:'Held der Dörfer',d:'Schließe alle sechs Dorfquests ab.'},{id:'wege3',n:'Viele Wege',d:'Löse Quests auf allen drei Wegen: Kampf, Kraft und Gespräch.'},
 {id:'hind5',n:'Wegbereiter',d:'Räume fünf Hindernisse mit Elementkraft aus dem Weg.'},{id:'biome',n:'Weltenbummler',d:'Besuche alle neun Gebiete.'},
 {id:'nacht',n:'Nachtschwärmer',d:'Gewinne einen Kampf bei Nacht.'},{id:'wetter',n:'Wetterfest',d:'Gewinne einen Kampf bei Gewitter, Schnee oder Sandsturm.'},
 {id:'shiny',n:'Glitzerfund',d:'Begegne einem schillernden Drachen.'},{id:'buch20',n:'Forscher',d:'Trage 20 Einträge ins Drachenbuch ein.'},{id:'buch40',n:'Drachenkundler',d:'Vervollständige alle 40 Einträge im Drachenbuch.'},
 {id:'turnier',n:'Turniersieger',d:'Gewinne das Drachenturnier.'},{id:'daily7',n:'Treue Seele',d:'Schaffe die Tägliche Herausforderung an 7 Tagen.'},{id:'code',n:'Tauschpartner',d:'Hole einen Drachen per Drachen-Code in deinen Stall.'},
 {id:'skill5',n:'Meisterschaft',d:'Schalte die letzte Fähigkeit eines Pfades frei.'},
 {id:'schlaf',n:'Gute Nacht',d:'Ruhe dich an einem Schlafplatz aus.'},{id:'quelle',n:'Quellenkundig',d:'Erhole dich an fünf verschiedenen Heilquellen.'},{id:'schuppe50',n:'Schuppensammler',d:'Sammle 50 Drachenschuppen.'},
 {id:'ei',n:'Schlüpfstunde',d:'Lass ein Drachenei schlüpfen.'},{id:'stern',n:'Sternenkind',d:'Wünsch dir etwas bei einer Sternschnuppe.'},{id:'haendler',n:'Guter Kunde',d:'Kaufe etwas beim wandernden Händler.'},{id:'wechsel',n:'Teamwork',d:'Gewinne einen Kampf, in dem du den Drachen gewechselt hast.'}];
