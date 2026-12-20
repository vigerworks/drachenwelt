// Drachenwelt – Hilfsfunktionen (ohne Three.js, auch in Node nutzbar)
export const TAU=Math.PI*2;
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const lerp=(a,b,t)=>a+(b-a)*t;
export const sstep=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
export const env=(p,a,b,c,d)=>sstep(a,b,p)*(1-sstep(c,d,p));
export const bump=p=>Math.sin(Math.PI*clamp(p,0,1));
export const angLerp=(a,b,t)=>{let d=(b-a)%TAU;if(d>Math.PI)d-=TAU;if(d<-Math.PI)d+=TAU;return a+d*clamp(t,0,1)};
export const wait=ms=>new Promise(r=>setTimeout(r,ms));
export function mulberry(s){s=s>>>0;return()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
export function hash2(x,z,s=0){let h=Math.imul(x|0,374761393)+Math.imul(z|0,668265263)+Math.imul(s|0,1442695041);h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296}
export function hashStr(str){let h=2166136261;for(const c of str){h^=c.codePointAt(0);h=Math.imul(h,16777619)}return h>>>0}
export function makeNoise(seed){const r=mulberry(seed),p=new Uint8Array(512),P=[...Array(256).keys()];for(let i=255;i>0;i--){const j=Math.floor(r()*(i+1));[P[i],P[j]]=[P[j],P[i]]}for(let i=0;i<512;i++)p[i]=P[i&255];
 const G=[[1,1],[-1,1],[1,-1],[-1,-1],[1,0],[-1,0],[0,1],[0,-1]],F=.5*(Math.sqrt(3)-1),Gc=(3-Math.sqrt(3))/6;
 const c=(x,y,g)=>{let t=.5-x*x-y*y;if(t<0)return 0;t*=t;const q=G[g&7];return t*t*(q[0]*x+q[1]*y)};
 return(x,y)=>{const s=(x+y)*F,i=Math.floor(x+s),j=Math.floor(y+s),t=(i+j)*Gc,x0=x-(i-t),y0=y-(j-t),i1=x0>y0?1:0,j1=1-i1,x1=x0-i1+Gc,y1=y0-j1+Gc,x2=x0-1+2*Gc,y2=y0-1+2*Gc,ii=i&255,jj=j&255;
  return 70*(c(x0,y0,p[ii+p[jj]])+c(x1,y1,p[ii+i1+p[jj+j1]])+c(x2,y2,p[ii+1+p[jj+1]]))}}
export const fbm=(n,x,z,o=4)=>{let a=1,f=1,s=0,m=0;for(let i=0;i<o;i++){s+=a*n(x*f,z*f);m+=a;a*=.5;f*=2}return s/m};
export const ridge=(n,x,z)=>{let a=1,f=1,s=0,m=0;for(let i=0;i<3;i++){s+=a*(1-Math.abs(n(x*f,z*f)));m+=a;a*=.5;f*=2}return s/m};
export const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
