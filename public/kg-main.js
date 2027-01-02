import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {Pass, FullScreenQuad} from 'three/addons/postprocessing/Pass.js';
import * as BGU from 'three/addons/utils/BufferGeometryUtils.js';

const KG=window.KG, $=id=>document.getElementById(id);
const Q=new URLSearchParams(location.search);
const SEG=KG.SEG, ROADW=KG.ROADW;

/* ---------- Höhennebel: Standard-Nebel um Höhenabhängigkeit erweitern ---------- */
THREE.ShaderChunk.fog_pars_vertex=`#ifdef USE_FOG
varying float vFogDepth; varying float vWY;
#endif`;
THREE.ShaderChunk.fog_vertex=`#ifdef USE_FOG
vFogDepth = - mvPosition.z;
vec4 wp_ = vec4( transformed, 1.0 );
#ifdef USE_INSTANCING
wp_ = instanceMatrix * wp_;
#endif
wp_ = modelMatrix * wp_; vWY = wp_.y;
#endif`;
THREE.ShaderChunk.fog_pars_fragment=`#ifdef USE_FOG
uniform vec3 fogColor; varying float vFogDepth; varying float vWY; uniform float fogDensity;
#endif`;
THREE.ShaderChunk.fog_fragment=`#ifdef USE_FOG
float hf_ = 0.32 + 0.68 * exp( - max( vWY - 2.0, 0.0 ) * 0.035 );
float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth * hf_ );
gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`;

/* ---------- Rauschen und prozedurale Texturen ---------- */
function hash(x,y){let n=Math.sin(x*127.1+y*311.7)*43758.5453;return n-Math.floor(n)}
function vnoise(x,y){const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf);
  return hash(xi,yi)*(1-u)*(1-v)+hash(xi+1,yi)*u*(1-v)+hash(xi,yi+1)*(1-u)*v+hash(xi+1,yi+1)*u*v}
function fbm(x,y,o=4){let a=.5,s=0,f=1;for(let i=0;i<o;i++){s+=a*vnoise(x*f,y*f);f*=2.03;a*=.5}return s}
function wrapNoise(u,v,f,seed=0){ // kachelbar
  const x=u*f,y=v*f,xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,fu=xf*xf*(3-2*xf),fv=yf*yf*(3-2*yf);
  const h=(a,b)=>hash((a%f+f)%f+seed,(b%f+f)%f+seed*1.7);
  return h(xi,yi)*(1-fu)*(1-fv)+h(xi+1,yi)*fu*(1-fv)+h(xi,yi+1)*(1-fu)*fv+h(xi+1,yi+1)*fu*fv;
}
function tfbm(u,v,f,o=4,seed=0){let a=.5,s=0;for(let i=0;i<o;i++){s+=a*wrapNoise(u,v,f,seed+i*3);f*=2;a*=.5}return s}
function mkTex(w,h,fn,srgb){
  const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d'),im=g.createImageData(w,h),d=im.data;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const r=fn(x/w,y/h,x,y),i=(y*w+x)*4;d[i]=r[0];d[i+1]=r[1];d[i+2]=r[2];d[i+3]=r[3]===undefined?255:r[3]}
  g.putImageData(im,0,0);
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;if(srgb)t.colorSpace=THREE.SRGBColorSpace;return t;
}
function mkNormal(w,h,hf,strength){
  const H=new Float32Array(w*h);for(let y=0;y<h;y++)for(let x=0;x<w;x++)H[y*w+x]=hf(x/w,y/h);
  return mkTex(w,h,(u,v,x,y)=>{
    const l=H[y*w+(x+w-1)%w],r=H[y*w+(x+1)%w],t=H[((y+h-1)%h)*w+x],b=H[((y+1)%h)*w+x];
    let nx=(l-r)*strength,ny=(t-b)*strength,nz=1,L=Math.hypot(nx,ny,nz);
    return [(nx/L*.5+.5)*255,(ny/L*.5+.5)*255,(nz/L*.5+.5)*255,255];
  });
}
const clamp01=x=>x<0?0:x>1?1:x;

const TEX={};
function roadTextures(wet){
  const key='road'+wet;if(TEX[key])return TEX[key];
  const W=512,Hh=1024,HALF=7.4,LEN=18; // Textur deckt 14,8 m Breite und 18 m Länge ab
  const mk=(fn)=>mkTex(W,Hh,fn,true);
  const col=mkTex(W,Hh,(u,v)=>{
    const xm=(u-.5)*HALF*2,ym=v*LEN;
    let g=.13+.09*tfbm(u,v,48,3)+.05*(hash(u*W|0,v*Hh|0)-.5);
    const track=Math.exp(-Math.pow(((Math.abs(xm)%4.6)-1.3)/.5,2))*.05; // Reifenspuren
    g-=track*(.8+.2*tfbm(u,v,12,2));
    const patch=tfbm(u,v,5,3,9);if(patch>.63)g+=.03;
    let r=g,gg=g,b=g*1.03,lane=0;
    const inDash=(ym%18)<3.0;
    for(const lx of[-2.3,2.3])if(Math.abs(xm-lx)<.07&&inDash)lane=1;
    for(const ex of[-6.75,6.75])if(Math.abs(xm-ex)<.09)lane=1;
    if(lane){const w=.78*(.85+.15*tfbm(u,v,64,2));r=gg=b=w;}
    const k=wet?.55:1;return [r*k*255,gg*k*255,b*k*255]
  },true);
  const nrm=mkNormal(W,Hh,(u,v)=>tfbm(u,v,96,4)*.9+.1*hash(u*W|0,v*Hh|0)+(tfbm(u,v,10,2,5)>.7?.5:0),wet?1.4:2.4);
  const rgh=mkTex(W,Hh,(u,v)=>{
    let r=wet?.2+.22*tfbm(u,v,40,3):.74+.22*tfbm(u,v,30,3);
    if(wet){const p=tfbm(u,v,7,3,4);if(p>.55)r=.03+.05*(1-clamp01((p-.55)*6))}
    return [r*255,r*255,r*255]});
  rgh.colorSpace=THREE.NoColorSpace;
  return TEX[key]={col,nrm,rgh};
}
function detailTextures(kind){
  const key='det'+kind;if(TEX[key])return TEX[key];
  const f=kind==='rock'?24:kind==='sand'?60:40;
  const col=mkTex(256,256,(u,v)=>{const g=.68+.32*tfbm(u,v,f/4,4,kind.length)+.08*(hash(u*256|0,v*256|0)-.5);return [g*255,g*255,g*255]},true);
  const nrm=mkNormal(256,256,(u,v)=>tfbm(u,v,f/2,4,3)*(kind==='rock'?1:.5),kind==='rock'?6:2.5);
  return TEX[key]={col,nrm};
}
function kerbTexture(){
  if(TEX.kerb)return TEX.kerb;
  return TEX.kerb=mkTex(64,64,(u,v)=>{const a=(v*2|0)%2;const n=.9+.1*hash(u*64|0,v*64|0);return a?[235*n,235*n,230*n]:[205*n,40*n,34*n]},true);
}
function labelTexture(lines,bg,fg,w=1024,h=256){
  const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');
  g.fillStyle=bg;g.fillRect(0,0,w,h);g.strokeStyle=fg;g.lineWidth=10;g.strokeRect(10,10,w-20,h-20);
  g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';
  if(lines.length===1){g.font='900 italic 120px Segoe UI,Arial';g.fillText(lines[0],w/2,h/2+6)}
  else{g.font='900 italic 86px Segoe UI,Arial';g.fillText(lines[0],w/2,h*.36);g.font='700 54px Segoe UI,Arial';g.fillText(lines[1],w/2,h*.74)}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;
}
function windowTexture(seed){
  return mkTex(128,256,(u,v,x,y)=>{
    const cx=(x/8|0),cy=(y/8|0),fx=x%8,fy=y%8;
    const lit=hash(cx+seed,cy*1.3)>.55,win=fx>1&&fx<7&&fy>1&&fy<6;
    if(!win)return[18,20,28];
    if(!lit)return[26,34,52];
    const t=hash(cx*3+seed,cy)>.5?[255,214,140]:[170,220,255];return t;
  },true);
}

/* ---------- Himmel ---------- */
const SKY_GLSL=`
float h21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n2(p);p*=2.03;a*=.5;}return s;}
vec3 skyCol(vec3 d){
  float h=d.y;
  vec3 col=mix(uHor,uMid,smoothstep(0.,.16,h)); col=mix(col,uTop,smoothstep(.08,.65,h));
  float sd=max(dot(d,uSun),0.);
  col+=uSunCol*(pow(sd,6.)*.22+pow(sd,40.)*.6);
  col+=uSunCol*smoothstep(uSunSize-.0008,uSunSize,sd)*uSunPow;
  if(h>0.){
    vec2 p=d.xz/(h+.22)*1.7+vec2(uTime*.012,uTime*.004);
    float c=fb(p); c=smoothstep(1.-uCloud,1.02-uCloud*.3,c);
    float lit=pow(sd,2.5);
    vec3 cc=mix(uMid*.5+uHor*.12,uSunCol*.62+uHor*.18,clamp(lit*1.2+.1,0.,1.));
    col=mix(col,cc,c*smoothstep(0.,.12,h)*.92);
  }
  if(uStars>0.){vec3 s=floor(d*210.);float st=step(.9972,h21(s.xy+s.z*1.7));col+=st*uStars*smoothstep(.04,.3,h)*(.5+.5*h21(s.xz));}
  if(h<0.)col=mix(col,uHor*.7,smoothstep(0.,-.08,h));
  return col;
}`;
function makeSky(){
  const mat=new THREE.ShaderMaterial({
    side:THREE.BackSide,depthWrite:false,fog:false,
    uniforms:{uSun:{value:new THREE.Vector3(0,.2,1)},uTop:{value:new THREE.Color()},uMid:{value:new THREE.Color()},uHor:{value:new THREE.Color()},uSunCol:{value:new THREE.Color()},
      uTime:{value:0},uStars:{value:0},uCloud:{value:.5},uSunSize:{value:.9993},uSunPow:{value:20}},
    vertexShader:`varying vec3 vDir;void main(){vDir=normalize(position);vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_Position.z=gl_Position.w;}`,
    fragmentShader:`varying vec3 vDir;uniform vec3 uSun,uTop,uMid,uHor,uSunCol;uniform float uTime,uStars,uCloud,uSunSize,uSunPow;${SKY_GLSL}
      void main(){gl_FragColor=vec4(skyCol(normalize(vDir)),1.);}`
  });
  const m=new THREE.Mesh(new THREE.SphereGeometry(900,48,24),mat);m.frustumCulled=false;m.renderOrder=-10;return m;
}

/* ---------- Wasser ---------- */
function makeWater(){
  const mat=new THREE.ShaderMaterial({
    fog:false,
    uniforms:{uSun:{value:new THREE.Vector3()},uTop:{value:new THREE.Color()},uMid:{value:new THREE.Color()},uHor:{value:new THREE.Color()},uSunCol:{value:new THREE.Color()},
      uTime:{value:0},uStars:{value:0},uCloud:{value:.5},uSunSize:{value:.9993},uSunPow:{value:20},uFogCol:{value:new THREE.Color()},uFogD:{value:.004},
      uDeep:{value:new THREE.Color(.01,.07,.1)},uShal:{value:new THREE.Color(.05,.32,.36)}},
    vertexShader:`varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader:`varying vec3 vW;uniform vec3 uSun,uTop,uMid,uHor,uSunCol,uFogCol,uDeep,uShal;uniform float uTime,uStars,uCloud,uSunSize,uSunPow,uFogD;${SKY_GLSL}
      vec2 wv(vec2 p,float t){
        float dx=0.,dz=0.;
        dx+=cos(p.x*.09+p.y*.03+t*.8)*.09*.09*2.; dz+=cos(p.x*.09+p.y*.03+t*.8)*.03*.09*2.;
        dx+=cos(p.x*.23-p.y*.17+t*1.3)*.23*.05; dz+=-cos(p.x*.23-p.y*.17+t*1.3)*.17*.05;
        dx+=cos(p.x*.61+p.y*.53-t*1.9)*.61*.022; dz+=cos(p.x*.61+p.y*.53-t*1.9)*.53*.022;
        float q=n2(p*.9+t*.3)-.5,r=n2(p*1.9-t*.4)-.5; dx+=q*.05;dz+=r*.05;
        dx+=(n2(p*4.+t)-.5)*.02;dz+=(n2(p*4.3-t)-.5)*.02;
        return vec2(dx,dz);
      }
      void main(){
        vec3 V=normalize(cameraPosition-vW); float dist=length(cameraPosition-vW);
        vec2 g=wv(vW.xz,uTime); vec3 n=normalize(vec3(-g.x*(1.+.6*smoothstep(400.,0.,dist)),1.,-g.y*(1.+.6*smoothstep(400.,0.,dist))));
        vec3 R=reflect(-V,n); R.y=abs(R.y)*.98+.02;
        vec3 refl=skyCol(normalize(R));
        float fr=.03+.97*pow(1.-clamp(dot(n,V),0.,1.),5.);
        float shal=smoothstep(30.,600.,dist);
        vec3 body=mix(uDeep,uShal,shal*.5+.5*n2(vW.xz*.015+uTime*.02));
        float spec=pow(max(dot(R,normalize(uSun)),0.),700.)*8.;
        vec3 col=mix(body,refl,fr)+uSunCol*spec*uSunPow*.035;
        float f=1.-exp(-uFogD*uFogD*dist*dist*.8);
        col=mix(col,uFogCol,f);
        gl_FragColor=vec4(col,1.);
      }`
  });
  const m=new THREE.Mesh(new THREE.PlaneGeometry(1600,1600,1,1).rotateX(-Math.PI/2),mat);m.frustumCulled=false;m.renderOrder=-5;return m;
}

/* ---------- Partikel ---------- */
class Particles{
  constructor(n,additive){
    this.n=n;this.i=0;this.pos=new Float32Array(n*3);this.col=new Float32Array(n*4);this.size=new Float32Array(n);
    this.vel=new Float32Array(n*3);this.life=new Float32Array(n);this.max=new Float32Array(n);this.grow=new Float32Array(n);this.s0=new Float32Array(n);this.c0=new Float32Array(n*4);this.drag=new Float32Array(n);this.gr=new Float32Array(n);
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(this.pos,3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aCol',new THREE.BufferAttribute(this.col,4).setUsage(THREE.DynamicDrawUsage));g.setAttribute('aSize',new THREE.BufferAttribute(this.size,1).setUsage(THREE.DynamicDrawUsage));
    this.mat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:additive?THREE.AdditiveBlending:THREE.NormalBlending,fog:false,
      uniforms:{uScale:{value:600}},
      vertexShader:`attribute vec4 aCol;attribute float aSize;varying vec4 vC;uniform float uScale;void main(){vC=aCol;vec4 mv=modelViewMatrix*vec4(position,1.);vC.a*=smoothstep(2.,7.,-mv.z);gl_PointSize=min(aSize*uScale/max(-mv.z,.5),180.);gl_Position=projectionMatrix*mv;}`,
      fragmentShader:`varying vec4 vC;void main(){float d=length(gl_PointCoord-.5)*2.;float a=vC.a*smoothstep(1.,.15,d);if(a<.004)discard;gl_FragColor=vec4(vC.rgb,a);}`});
    this.obj=new THREE.Points(g,this.mat);this.obj.frustumCulled=false;this.obj.renderOrder=5;this.geo=g;
    for(let k=0;k<n;k++){this.life[k]=0;this.pos[k*3+1]=-999}
  }
  emit(x,y,z,vx,vy,vz,life,size,grow,r,g,b,a,drag=1.2,gr=0){
    const k=this.i++%this.n,j=k*3,c=k*4;
    this.pos[j]=x;this.pos[j+1]=y;this.pos[j+2]=z;this.vel[j]=vx;this.vel[j+1]=vy;this.vel[j+2]=vz;
    this.life[k]=life;this.max[k]=life;this.s0[k]=size;this.grow[k]=grow;this.c0[c]=r;this.c0[c+1]=g;this.c0[c+2]=b;this.c0[c+3]=a;this.drag[k]=drag;this.gr[k]=gr;
  }
  update(dt){
    for(let k=0;k<this.n;k++){
      if(this.life[k]<=0){this.col[k*4+3]=0;continue}
      this.life[k]-=dt;const t=1-this.life[k]/this.max[k],j=k*3,c=k*4,d=Math.max(0,1-this.drag[k]*dt);
      this.vel[j]*=d;this.vel[j+1]=this.vel[j+1]*d-this.gr[k]*dt;this.vel[j+2]*=d;
      this.pos[j]+=this.vel[j]*dt;this.pos[j+1]+=this.vel[j+1]*dt;this.pos[j+2]+=this.vel[j+2]*dt;
      this.size[k]=this.s0[k]*(1+this.grow[k]*t);
      const fade=t<.12?t/.12:1-(t-.12)/.88;
      this.col[c]=this.c0[c];this.col[c+1]=this.c0[c+1];this.col[c+2]=this.c0[c+2];this.col[c+3]=this.c0[c+3]*Math.max(0,fade);
      if(this.life[k]<=0)this.col[c+3]=0;
    }
    this.geo.attributes.position.needsUpdate=true;this.geo.attributes.aCol.needsUpdate=true;this.geo.attributes.aSize.needsUpdate=true;
  }
}
function makeRain(n){
  const pos=new Float32Array(n*6),tail=new Float32Array(n*2);
  for(let i=0;i<n;i++){const x=Math.random()*60,y=Math.random()*40,z=Math.random()*60;for(let k=0;k<2;k++){pos[i*6+k*3]=x;pos[i*6+k*3+1]=y;pos[i*6+k*3+2]=z;tail[i*2+k]=k}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('aT',new THREE.BufferAttribute(tail,1));
  const mat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false,
    uniforms:{uCam:{value:new THREE.Vector3()},uVel:{value:new THREE.Vector3(0,-22,0)},uTime:{value:0},uI:{value:1}},
    vertexShader:`attribute float aT;uniform vec3 uCam,uVel;uniform float uTime;varying float vA;
      void main(){vec3 box=vec3(60.,40.,60.);vec3 p=mod(position-uCam-uVel*uTime,box)-box*.5;vec3 w=uCam+p;w-=uVel*.035*aT;vA=(1.-aT)*.5+.08;
      vec4 mv=viewMatrix*vec4(w,1.);gl_Position=projectionMatrix*mv;}`,
    fragmentShader:`varying float vA;uniform float uI;void main(){gl_FragColor=vec4(vec3(.7,.78,.9)*uI,vA*.45*uI);}`});
  const l=new THREE.LineSegments(g,mat);l.frustumCulled=false;l.renderOrder=6;return l;
}

/* ---------- Fahrzeuge ---------- */
const DBGCAM=new URLSearchParams(location.search).get('cam');
const MAT={};
function carMaterials(){
  if(MAT.tire)return MAT;
  MAT.tire=new THREE.MeshStandardMaterial({color:0x121214,roughness:.9});
  MAT.rim=new THREE.MeshStandardMaterial({color:0xf2f4f8,metalness:1,roughness:.06,envMapIntensity:2.2});
  MAT.glass=new THREE.MeshPhysicalMaterial({color:0x0a1219,metalness:.2,roughness:.04,clearcoat:1,envMapIntensity:1.6,transparent:true,opacity:.82});
  MAT.dark=new THREE.MeshStandardMaterial({color:0x101114,roughness:.6,metalness:.3});
  MAT.chrome=new THREE.MeshStandardMaterial({color:0xffffff,metalness:1,roughness:.035,envMapIntensity:2.4});
  MAT.head=new THREE.MeshStandardMaterial({color:0xfff6dd,emissive:0xfff0c0,emissiveIntensity:2.2,roughness:.2});
  MAT.tail=new THREE.MeshStandardMaterial({color:0x400000,emissive:0xff1a10,emissiveIntensity:1.4,roughness:.3});
  MAT.road=null;return MAT;
}
function profileBody(len,hDeck,hNose,hTail,hMid){
  const s=new THREE.Shape(),L=len/2;
  s.moveTo(-L,.26);s.lineTo(-L,hTail);s.quadraticCurveTo(-L,hTail+.16,-L+.4,hDeck);s.lineTo(-.15,hMid);s.lineTo(L-1.1,hMid-.02);
  s.quadraticCurveTo(L-.2,hMid-.08,L,hNose);s.lineTo(L,.3);s.quadraticCurveTo(L-.1,.22,L-.35,.22);s.lineTo(-L+.35,.22);s.quadraticCurveTo(-L,.2,-L,.26);
  return s;
}

/* Rennwagen: gelofteter Karosseriekörper aus Superellipsen-Querschnitten */
function racerBody(len,Wh,paint){
  const N=56,M=36,pos=[],idx=[],sm=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
  for(let i=0;i<=N;i++){
    const t=i/N;
    /* Hoehe der Oberlinie: Heck hoch, Schulter, lange Haube flach abfallend */
    let ht=.80-.05*sm(0,.2,t)+.0*t; ht=ht*(1-sm(.52,1,t))+(.5)*sm(.52,1,t); ht=Math.max(ht,.46);
    ht+=.06*Math.sin(Math.PI*Math.min(1,t/.35))*(t<.35?1:0);
    let y0=.27+.05*sm(.82,1,t)+.04*(1-sm(0,.1,t));
    let w=Wh*(.86+.14*Math.sin(Math.PI*Math.min(1,t*1.15)));            // Taille
    w*=1-.34*sm(.62,1,t);                                                // Nase schmaler
    w*=1-.16*(1-sm(0,.18,t));                                            // Heck leicht schmaler
    w+=.06*Math.exp(-Math.pow((t-.29)*9,2))+.06*Math.exp(-Math.pow((t-.71)*9,2)); // Kotfluegel
    let end=1; if(t<.02)end=Math.sqrt(Math.max(0,1-Math.pow((.02-t)/.02,2))); if(t>.985)end=Math.sqrt(Math.max(0,1-Math.pow((t-.985)/.015,2)));
    const z=(t-.5)*len, ym=y0+.36*(ht-y0);
    for(let j=0;j<M;j++){
      const a=j/M*Math.PI*2,c=Math.cos(a),sn=Math.sin(a),e=.5;
      const x=w*end*Math.sign(c)*Math.pow(Math.abs(c),e);
      const yy=sn>=0?(ym+(ht-ym)*Math.pow(sn,.62)):(ym-(ym-y0)*Math.pow(-sn,.5));
      pos.push(x,y0+(yy-y0)*(.15+.85*end),z);
    }
  }
  for(let i=0;i<N;i++)for(let j=0;j<M;j++){const a=i*M+j,b=i*M+(j+1)%M,c=(i+1)*M+j,d=(i+1)*M+(j+1)%M;idx.push(a,c,b,b,c,d)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();
  return g;
}
function makeRacer(color){
  const M=carMaterials(),g=new THREE.Group(),wheels=[],parts={};
  const paint=new THREE.MeshPhysicalMaterial({color,metalness:.8,roughness:.2,clearcoat:1,clearcoatRoughness:.03,envMapIntensity:2.0,side:THREE.DoubleSide});
  const glass=new THREE.MeshPhysicalMaterial({color:0x05090d,metalness:.9,roughness:.03,clearcoat:1,envMapIntensity:2.6});
  const len=4.6,W=1.9,wr=.35,wz=1.42;
  const mk=(geo,mat,x=0,y=0,z=0)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;g.add(m);return m};
  mk(racerBody(len,W/2-.04,paint),paint);
  /* Kanzel: verglaste Kuppel */
  const can=new THREE.SphereGeometry(1,28,18);can.scale(.5,.27,.85);
  mk(can,glass,0,.83,-.3);
  /* Dachstreifen und Kanzelrahmen in Chrom */
  const fr=new THREE.TorusGeometry(1,.022,8,40);fr.scale(.5,.27,.85);fr.rotateX(Math.PI/2);
  const ring=mk(fr,M.chrome,0,.83,-.3);ring.scale.set(1,1,1);
  /* Kotfluegel ueber den Raedern */
  [[-1,1],[1,1],[-1,-1],[1,-1]].forEach(([sx,sz])=>{const f=new THREE.SphereGeometry(1,16,12);f.scale(.2,.2,.58);mk(f,paint,sx*(W/2-.08),wr+.2,sz*wz)});
  /* Lufteinlaesse und Zierleisten in Chrom */
  [-1,1].forEach(sx=>{
    mk(new THREE.BoxGeometry(.04,.07,1.0),M.chrome,sx*(W/2-.05),.55,.0);
    mk(new THREE.BoxGeometry(.04,.05,.7),M.dark,sx*(W/2-.06),.66,-.05);
    const mir=mk(new THREE.SphereGeometry(.09,12,8),M.chrome,sx*.72,.93,.55);mir.scale.set(1.3,.8,.9);
    mk(new THREE.BoxGeometry(.12,.025,.02),M.chrome,sx*.64,.9,.56);
  });
  /* Front: Splitter, Kuehlergrill, Scheinwerfer */
  mk(new THREE.BoxGeometry(W*.78,.04,.5),M.dark,0,.27,len/2-.2);
  mk(new THREE.BoxGeometry(W*.42,.05,.03),M.chrome,0,.42,len/2-.04);
  mk(new THREE.BoxGeometry(W*.42,.05,.03),M.chrome,0,.36,len/2-.05);
  const hl=new THREE.SphereGeometry(.13,14,10);hl.scale(1.7,.55,.9);
  const hm=M.head.clone();hm.emissiveIntensity=.9;mk(hl,hm,-.56,.53,len/2-.42);mk(hl,hm,.56,.53,len/2-.42);
  /* Heck: Leuchten, Auspuff, Diffusor, Fluegel */
  parts.brake=[mk(new THREE.BoxGeometry(.62,.1,.1),M.tail.clone(),-.56,.7,-len/2+.1),mk(new THREE.BoxGeometry(.62,.1,.1),M.tail.clone(),.56,.7,-len/2+.1)];
  [-.38,.38].forEach(x=>mk(new THREE.CylinderGeometry(.07,.08,.3,16).rotateX(Math.PI/2),M.chrome,x,.36,-len/2-.02));
  mk(new THREE.BoxGeometry(W*.7,.07,.35),M.dark,0,.3,-len/2+.05);
  mk(new THREE.BoxGeometry(W*.98,.045,.46),paint,0,1.08,-len/2+.22);
  [-1,1].forEach(sx=>{mk(new THREE.BoxGeometry(.04,.2,.5),paint,sx*(W*.49),1.02,-len/2+.22);mk(new THREE.CylinderGeometry(.03,.035,.3,10),M.chrome,sx*.5,.93,-len/2+.24)});
  [[-1,1],[1,1],[-1,-1],[1,-1]].forEach(([sx,sz])=>wheels.push(wheel(sx*(W/2-.02),wr,sz*wz,wr,.3,g,M,sz>0)));
  g.userData={wheels,parts,kind:'racer',W,len};
  return g;
}
function makeCar(color,kind){
  if(kind==='racer')return makeRacer(color);
  const M=carMaterials(),g=new THREE.Group(),wheels=[],parts={};
  const paint=new THREE.MeshPhysicalMaterial({color,metalness:.55,roughness:.28,clearcoat:1,clearcoatRoughness:.05,envMapIntensity:1.4});
  const mk=(geo,mat,x=0,y=0,z=0)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;g.add(m);return m};
  let W=1.78,len=4.35,wr=.34,wz=1.36;
  if(kind==='truck'){
    len=9;W=2.4;wz=3.1;wr=.5;
    mk(new THREE.BoxGeometry(2.4,.3,8.2),M.dark,0,.62,-.3);
    const cargo=mk(new THREE.BoxGeometry(2.45,2.6,5.6,1,1,1),new THREE.MeshStandardMaterial({color:new THREE.Color(color).multiplyScalar(.9),roughness:.55,metalness:.15}),0,2.1,-1.6);
    const cab=mk(new THREE.BoxGeometry(2.3,2.0,2.2),paint,0,1.75,3.0);
    mk(new THREE.BoxGeometry(2.2,.8,.1),M.glass,0,2.15,4.1);
    mk(new THREE.BoxGeometry(2.3,.1,.4),M.dark,0,.95,4.25);
    parts.brake=[mk(new THREE.BoxGeometry(.5,.25,.08),M.tail.clone(),-.85,.9,-4.22),mk(new THREE.BoxGeometry(.5,.25,.08),M.tail.clone(),.85,.9,-4.22)];
    [[-1.2,-2.6],[1.2,-2.6],[-1.2,-3.6],[1.2,-3.6],[-1.2,3.2],[1.2,3.2]].forEach(([x,z])=>{wheels.push(wheel(x,wr,z,wr,.42,g,M,x<0))});
  }else{
    const sed=kind==='sedan';
    const shape=sed?profileBody(len,.95,.62,.86,.88):profileBody(len,.83,.5,.66,.74);
    const geo=new THREE.ExtrudeGeometry(shape,{depth:W-.3,bevelEnabled:true,bevelThickness:.15,bevelSize:.14,bevelSegments:5,curveSegments:10});
    geo.translate(0,0,-(W-.3)/2);geo.rotateY(-Math.PI/2);
    mk(geo,paint,0,0,0);
    /* Kabine (verjüngter Block) */
    const cw=W*.82,cl=sed?2.2:1.85,ch=sed?.52:.46;
    const cab=new THREE.BoxGeometry(cw,ch,cl,3,2,5),p=cab.attributes.position;
    for(let i=0;i<p.count;i++){const y=p.getY(i),z=p.getZ(i);if(y>0){p.setX(i,p.getX(i)*.78);p.setZ(i,z*(z>0?.72:.62)+(sed?0:-.12))}}
    cab.computeVertexNormals();
    mk(cab,M.glass,0,(sed?.9:.76)+ch/2-.02,sed?-.2:-.35);
    mk(new THREE.BoxGeometry(cw*.76,.05,cl*.6),paint,0,(sed?.9:.76)+ch-.02,sed?-.3:-.45); // Dach
    /* Lichter */
    const hl=new THREE.SphereGeometry(.14,12,8);hl.scale(1.5,.7,.8);
    mk(hl,M.head,-.62,sed?.62:.52,len/2-.08);mk(hl,M.head,.62,sed?.62:.52,len/2-.08);
    parts.brake=[mk(new THREE.BoxGeometry(.6,.14,.08),M.tail.clone(),-.55,sed?.84:.72,-len/2-.06),mk(new THREE.BoxGeometry(.6,.14,.08),M.tail.clone(),.55,sed?.84:.72,-len/2-.06)];
    mk(new THREE.BoxGeometry(W*.9,.16,.1),M.dark,0,.32,len/2+.08);
    mk(new THREE.BoxGeometry(W*.9,.14,.1),M.dark,0,.28,-len/2-.08);
    if(!sed){ // Heckspoiler
      mk(new THREE.BoxGeometry(W*.96,.05,.42),paint,0,1.0,-len/2+.1);
      mk(new THREE.BoxGeometry(.06,.22,.2),M.dark,-.6,.9,-len/2+.15);mk(new THREE.BoxGeometry(.06,.22,.2),M.dark,.6,.9,-len/2+.15);
      [-.4,.4].forEach(x=>mk(new THREE.CylinderGeometry(.05,.06,.18,10).rotateX(Math.PI/2),M.chrome,x,.3,-len/2-.12));
    }
    [[-1,1],[1,1],[-1,-1],[1,-1]].forEach(([sx,sz])=>wheels.push(wheel(sx*(W/2-.02),wr,sz*wz,wr,.27,g,M,sz>0)));
  }
  g.userData={wheels,parts,kind,W,len};
  return g;
}
function wheel(x,y,z,r,w,g,M,front){
  const pivot=new THREE.Group();pivot.position.set(x,y,z);g.add(pivot);
  const spin=new THREE.Group();pivot.add(spin);
  const tire=new THREE.Mesh(new THREE.CylinderGeometry(r,r,w,28).rotateZ(Math.PI/2),M.tire);tire.castShadow=true;spin.add(tire);
  const rim=new THREE.Mesh(new THREE.CylinderGeometry(r*.68,r*.68,w*1.02,20).rotateZ(Math.PI/2),M.rim);spin.add(rim);
  for(let i=0;i<5;i++){const sp=new THREE.Mesh(new THREE.BoxGeometry(w*1.06,r*.12,r*1.3),M.dark);sp.rotation.x=i/5*Math.PI;spin.add(sp)}
  return {pivot,spin,front,r};
}

/* ---------- Umgebungsdefinitionen ---------- */
const ENV={
  coast:{yBase:24,exposure:.9,
    sun:[.32,.075,.94],sunCol:[1.0,.55,.24],sunInt:3.4,sunPow:38,top:[.14,.2,.46],mid:[.55,.4,.5],hor:[1.,.52,.26],cloud:.52,stars:0,
    fog:[.7,.34,.17],hemiSky:[.5,.4,.42],hemiGnd:[.62,.42,.22],hemiInt:1.1,
    grade:{lift:[.02,.0,.03],gain:[1.08,.98,.9],sat:1.18,con:1.08,vig:.55,grain:.05,ca:.0022,tint:[1,.93,.85]},bloom:[.85,.6,.82]},
  rain:{yBase:10,exposure:.95,
    sun:[-.35,.3,.88],sunCol:[.65,.75,.9],sunInt:.7,sunPow:4,top:[.16,.2,.24],mid:[.28,.33,.36],hor:[.42,.47,.5],cloud:.95,stars:0,
    fog:[.38,.44,.46],hemiSky:[.38,.44,.5],hemiGnd:[.12,.18,.12],hemiInt:1.3,
    grade:{lift:[0,.02,.02],gain:[.94,1.02,1.02],sat:.86,con:1.12,vig:.7,grain:.07,ca:.0026,tint:[.92,1,1]},bloom:[.7,.55,.9]},
  night:{yBase:4,exposure:.85,
    sun:[-.3,.34,.8],sunCol:[.55,.65,1.],sunInt:.42,sunPow:3,top:[.008,.014,.05],mid:[.03,.04,.11],hor:[.11,.1,.2],cloud:.22,stars:1.1,
    fog:[.06,.07,.15],hemiSky:[.1,.12,.25],hemiGnd:[.07,.06,.08],hemiInt:.9,
    grade:{lift:[.01,.0,.035],gain:[.95,1.0,1.18],sat:1.15,con:1.15,vig:.75,grain:.06,ca:.003,tint:[.9,.95,1.1]},bloom:[.5,.45,.75]}
};

/* ---------- Szene, Renderer, Nachbearbeitung ---------- */
const canvas=$('gl');
let renderer;
try{renderer=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'})}
catch(e){$('err').textContent='Dein Browser kann WebGL nicht starten. Bitte einen aktuellen Browser mit Hardwarebeschleunigung nutzen.';throw e}
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;
const scene=new THREE.Scene();
const camera=new THREE.PerspectiveCamera(64,1,.3,1800);
const sky=makeSky();sky.name='sky';scene.add(sky);
const sunLight=new THREE.DirectionalLight(0xffffff,3);sunLight.castShadow=true;sunLight.shadow.bias=-.0004;sunLight.shadow.normalBias=.06;
scene.add(sunLight,sunLight.target);
const hemi=new THREE.HemisphereLight(0xffffff,0x886644,1);scene.add(hemi);
const head=new THREE.SpotLight(0xfff1d0,0,110,.5,.6,1.4);head.castShadow=false;scene.add(head,head.target);
const lampLights=[];for(let i=0;i<4;i++){const l=new THREE.PointLight(0xffc98a,0,34,1.6);scene.add(l);lampLights.push(l)}
const world=new THREE.Group();scene.add(world);
let water=null;
const spray=new Particles(900,false),fire=new Particles(400,true);scene.add(spray.obj,fire.obj);
const rain=makeRain(2600);rain.visible=false;scene.add(rain);

let QLEVEL=Q.has('q')?+Q.get('q'):(+localStorage.getItem('kg_q')||1);
const SETT=[{dpr:.7,shadow:1024,bloom:false,ao:false,msaa:0,grass:.35,trees:.5},{dpr:1,shadow:2048,bloom:true,ao:false,msaa:4,grass:.7,trees:.8},{dpr:Math.min(window.devicePixelRatio||1,1.75),shadow:4096,bloom:true,ao:true,msaa:4,grass:1,trees:1}];
let composer,bloomPass,aoPass,fxPass,outPass,renderPass;

/* SSAO-ähnliches Abdunkeln von Ecken aus dem Tiefenpuffer */
class AOPass extends Pass{
  constructor(camera){super();this.camera=camera;this.quad=new FullScreenQuad(new THREE.ShaderMaterial({
    uniforms:{tDiffuse:{value:null},tDepth:{value:null},uNear:{value:camera.near},uFar:{value:camera.far},uRes:{value:new THREE.Vector2(1,1)},uR:{value:1.6},uI:{value:.9}},
    vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`varying vec2 vUv;uniform sampler2D tDiffuse,tDepth;uniform float uNear,uFar,uR,uI;uniform vec2 uRes;
      float lin(float d){float z=d*2.-1.;return 2.*uNear*uFar/(uFar+uNear-z*(uFar-uNear));}
      float rnd(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
      void main(){
        vec4 c=texture2D(tDiffuse,vUv);float d0=texture2D(tDepth,vUv).x;
        if(d0>=.99999){gl_FragColor=c;return;}
        float z0=lin(d0);float rad=uR*uRes.y*.012/max(z0*.09,1.0);rad=clamp(rad,2.,48.);
        float ao=0.;float ang=rnd(vUv*uRes)*6.2831;
        for(int i=0;i<12;i++){
          float a=ang+float(i)*2.39996;float r=(float(i)+1.)/12.;vec2 o=vec2(cos(a),sin(a))*r*rad/uRes;
          float z=lin(texture2D(tDepth,vUv+o).x);float dz=z0-z;
          ao+=smoothstep(.02,.35,dz)*(1.-smoothstep(1.,2.6,dz/ max(r*rad*.06*z0*.1+.3,.3)));
        }
        ao=1.-clamp(ao/12.*uI*1.6,0.,.75);
        gl_FragColor=vec4(c.rgb*ao,c.a);}`}));}
  render(renderer,writeBuffer,readBuffer){
    const u=this.quad.material.uniforms;u.tDiffuse.value=readBuffer.texture;u.tDepth.value=readBuffer.depthTexture;
    u.uNear.value=this.camera.near;u.uFar.value=this.camera.far;u.uRes.value.set(readBuffer.width,readBuffer.height);
    renderer.setRenderTarget(this.renderToScreen?null:writeBuffer);this.quad.render(renderer);
  }
}
const FX={
  uniforms:{tDiffuse:{value:null},uTime:{value:0},uSpeed:{value:0},uSun:{value:new THREE.Vector3(.5,.5,0)},uGod:{value:0},uRes:{value:new THREE.Vector2(1,1)},
    uLift:{value:new THREE.Vector3()},uGain:{value:new THREE.Vector3(1,1,1)},uSat:{value:1},uCon:{value:1},uVig:{value:.5},uGrain:{value:.05},uCA:{value:.002},uTint:{value:new THREE.Vector3(1,1,1)},uCrash:{value:0},uFocus:{value:new THREE.Vector2(.5,.46)},uRainLens:{value:0}},
  vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 vUv;uniform sampler2D tDiffuse;uniform float uTime,uSpeed,uGod,uSat,uCon,uVig,uGrain,uCA,uCrash,uRainLens;uniform vec2 uRes,uFocus;uniform vec3 uSun,uLift,uGain,uTint;
    float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
    void main(){
      vec2 uv=vUv;vec2 dir=uv-uFocus;float dl=length(dir);
      /* Bewegungsunschärfe: radial vom Fluchtpunkt, stärker am Rand */
      float bl=uSpeed*uSpeed*.055*smoothstep(.08,.7,dl)+uCrash*.03;
      vec3 col=vec3(0.);float ws=0.;
      for(int i=0;i<9;i++){float t=float(i)/8.;float k=1.-bl*t*1.;vec2 p=uFocus+dir*k;float w=1.-t*.5;
        vec3 s;s.r=texture2D(tDiffuse,p+dir*uCA*(1.+dl)).r;s.g=texture2D(tDiffuse,p).g;s.b=texture2D(tDiffuse,p-dir*uCA*(1.+dl)).b;col+=s*w;ws+=w;}
      col/=ws;
      /* Lichtstrahlen (Screen-Space): radial zur Sonne, nur helle Bildteile */
      if(uGod>0.){
        vec2 sd=uSun.xy-uv;float sl=length(sd);vec3 acc=vec3(0.);float decay=1.;
        for(int i=0;i<18;i++){vec2 p=uv+sd*(float(i)/18.)*.95;vec3 s=texture2D(tDiffuse,p).rgb;float lum=dot(s,vec3(.3,.6,.1));s=min(s,vec3(4.))*smoothstep(1.3,3.5,lum);acc+=s*decay;decay*=.93;}
        col+=acc/18.*uGod*.22*uSun.z*smoothstep(1.4,0.,sl);
      }
      /* Farbkorrektur */
      col=col*uTint;col=col*uGain+uLift;
      float l=dot(col,vec3(.2126,.7152,.0722));col=mix(vec3(l),col,uSat);
      col=(col-.18)*uCon+.18;col=max(col,0.);
      float v=smoothstep(.95,.25,dl*1.25);col*=mix(1.-uVig,1.,v);
      col+=(h(uv*uRes+fract(uTime)*97.)-.5)*uGrain;
      col=mix(col,col*vec3(1.2,.6,.5),uCrash*.3);
      gl_FragColor=vec4(max(col,0.),1.);}`
};
function buildComposer(){
  const S=SETT[QLEVEL],w=Math.floor(innerWidth*S.dpr),h=Math.floor(innerHeight*S.dpr);
  renderer.setPixelRatio(1);renderer.setSize(w,h,false);canvas.style.width='100%';canvas.style.height='100%';
  const rt=new THREE.WebGLRenderTarget(w,h,{type:THREE.HalfFloatType,samples:S.msaa,depthTexture:new THREE.DepthTexture(w,h)});
  composer=new EffectComposer(renderer,rt);
  renderPass=new RenderPass(scene,camera);composer.addPass(renderPass);
  aoPass=new AOPass(camera);aoPass.enabled=S.ao;composer.addPass(aoPass);
  bloomPass=new UnrealBloomPass(new THREE.Vector2(w/2,h/2),.85,.6,.82);bloomPass.enabled=S.bloom;composer.addPass(bloomPass);
  fxPass=new ShaderPass(FX);composer.addPass(fxPass);
  outPass=new OutputPass();composer.addPass(outPass);
  composer.setSize(w,h);
  sunLight.shadow.mapSize.set(S.shadow,S.shadow);if(sunLight.shadow.map){sunLight.shadow.map.dispose();sunLight.shadow.map=null}
  fxPass.uniforms.uRes.value.set(w,h);
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
  $('qInfo').textContent=['Niedrig: kein Bloom, keine Umgebungsverdunklung, kleinere Schatten, 70 % Auflösung.','Mittel: Bloom, weiche Schatten, Kantenglättung.','Hoch: zusätzlich Umgebungsverdunklung, größte Schatten, volle Auflösung.'][QLEVEL];
  document.querySelectorAll('#qRow button').forEach(b=>b.classList.toggle('on',+b.dataset.q===QLEVEL));
}
addEventListener('resize',()=>{if(composer)buildComposer()});

/* ---------- Szenenaufbau je Etappe ---------- */
let S=null; // aktuelle Etappe: {T,env,objs,...}
function clearWorld(){
  while(world.children.length){const o=world.children.pop();o.traverse(c=>{if(c.geometry)c.geometry.dispose()})}
  if(water){scene.remove(water);water=null}
}
const rnd0=KG.mulberry;
function terrainDy(envId,side,d,s,seed){
  const n=fbm(s*.012+seed,d*.02+side*3.3,4);
  const e=Math.max(0,d-12.4);
  if(envId==='coast'){
    if(side>0)return -(e*.44+e*e*.0026)+ (n-.5)*Math.min(7,e*.2);
    return e*.3+(e*e)*.0022+(n-.35)*Math.min(26,e*.42)+Math.max(0,fbm(s*.03,d*.05,3)-.55)*e*.5;
  }
  if(envId==='rain'){return (e>0&&e<4?-1.2*Math.min(1,e/2):-1.2)-e*.03+(n-.4)*Math.min(24,e*.4)}
  return -.3-Math.min(e,30)*.0+(n-.5)*Math.min(1.2,e*.02);
}
function buildStage(G){
  clearWorld();
  const id=G.stage,T=G.T,E=ENV[id],rnd=rnd0(G.def.seed*97+5),yB=E.yBase;
  S={id,T,E,yB,rnd,lamps:[],cpGates:[],traffic:new Map(),tl:[]};
  const sunDir=new THREE.Vector3(...E.sun).normalize();S.sunDir=sunDir;
  /* Himmel-Uniformen */
  const su=sky.material.uniforms;su.uSun.value.copy(sunDir);su.uTop.value.setRGB(...E.top);su.uMid.value.setRGB(...E.mid);su.uHor.value.setRGB(...E.hor);su.uSunCol.value.setRGB(...E.sunCol);su.uStars.value=E.stars;su.uCloud.value=E.cloud;su.uSunPow.value=E.sunPow;
  /* Umgebungslicht aus dem Himmel (wie ein HDRI) */
  const envScene=new THREE.Scene();const es=makeSky();es.material=sky.material.clone();es.material.uniforms=THREE.UniformsUtils.clone(sky.material.uniforms);
  es.material.uniforms.uSunPow.value=E.sunPow*.15;envScene.add(es);
  const pm=new THREE.PMREMGenerator(renderer);if(scene.environment)scene.environment.dispose();
  scene.environment=pm.fromScene(envScene,0,.1,2000).texture;pm.dispose();scene.environmentIntensity=id==='night'?.5:id==='rain'?.7:.95;
  scene.background=null;
  scene.fog=new THREE.FogExp2(new THREE.Color(...E.fog),G.def.fog);
  hemi.color.setRGB(...E.hemiSky);hemi.groundColor.setRGB(...E.hemiGnd);hemi.intensity=E.hemiInt*.9;
  sunLight.color.setRGB(...E.sunCol);sunLight.intensity=E.sunInt;
  Object.assign(sunLight.shadow.camera,{left:-70,right:70,top:70,bottom:-70,near:1,far:320});sunLight.shadow.camera.updateProjectionMatrix();
  renderer.toneMappingExposure=E.exposure;
  head.intensity=id==='night'?3.2:id==='rain'?2.4:0;head.color.setHex(0xffeccb);
  const gr=E.grade,U=fxPass.uniforms;U.uLift.value.set(...gr.lift);U.uGain.value.set(...gr.gain);U.uSat.value=gr.sat;U.uCon.value=gr.con;U.uVig.value=gr.vig;U.uGrain.value=gr.grain;U.uCA.value=gr.ca;U.uTint.value.set(...gr.tint);
  bloomPass.strength=E.bloom[0];bloomPass.radius=E.bloom[1];bloomPass.threshold=E.bloom[2];
  rain.visible=id==='rain';
  const wet=G.def.wet;

  /* Straße */
  const rt=roadTextures(wet>.5?1:wet>.2?1:0);
  const roadMat=new THREE.MeshPhysicalMaterial({map:rt.col,normalMap:rt.nrm,normalScale:new THREE.Vector2(.7,.7),roughnessMap:rt.rgh,roughness:1,metalness:0,clearcoat:wet>.5?1:wet>.2?.6:0,clearcoatRoughness:.08,envMapIntensity:wet>.2?1.6:.6});
  const kerbTex=kerbTexture();kerbTex.repeat.set(1,1);
  const kerbMat=new THREE.MeshStandardMaterial({map:kerbTex,roughness:wet?.35:.75});
  const det=detailTextures(id==='coast'?'sand':id==='rain'?'moss':'rock'),detR=detailTextures('rock');
  const terrMat=new THREE.MeshStandardMaterial({vertexColors:true,map:det.col,normalMap:det.nrm,normalScale:new THREE.Vector2(1,1),roughness:wet>.5?.55:.92,metalness:0,envMapIntensity:.6,side:THREE.DoubleSide});
  det.col.repeat.set(1,1);
  const total=T.n*SEG,STEP=2;
  const roadY=s=>KG.roadAt(T,s).y+yB;
  const place=(s,x)=>{const r=KG.roadAt(T,s);const rx=-Math.cos(r.hd),rz=Math.sin(r.hd);return new THREE.Vector3(r.x+rx*x,r.y+yB,r.z+rz*x)};
  S.place=place;S.roadY=roadY;
  /* Geländeprofil */
  const offs=id==='coast'?[12.4,15,19,26,36,50,70,95,130,180]:[12.4,15,19,26,38,56,85,130,190];
  function terrainHeight(s,x){const r=KG.roadAt(T,s);const d=Math.abs(x),side=x>=0?1:-1;if(d<=12.4)return r.y+yB-.05;return r.y+yB+terrainDy(id,side,d,s,G.def.seed)}
  S.terrainHeight=terrainHeight;
  function colorAt(side,d,y,s){
    const n=fbm(s*.05,d*.07,3);
    if(id==='coast'){
      if(side>0){ if(y<.8)return[.62,.52,.36]; if(y<2.2)return[.83,.72,.5]; if(y<5)return[.58,.5,.3].map((v,i)=>v*(.85+n*.3)); return[.34,.36,.17].map(v=>v*(.7+n*.6)) }
      const rk=fbm(s*.03,d*.04,3);return rk>.52?[.45,.34,.26].map(v=>v*(.7+n*.6)):[.38,.4,.2].map(v=>v*(.7+n*.6));
    }
    if(id==='rain'){return[.07,.17,.07].map(v=>v*(.6+n*1.0))}
    return [.16,.16,.19].map(v=>v*(.7+n*.6));
  }
  const g=new THREE.Group();world.add(g);
  const CH=60; // Segmente pro Teilstück (je 2 m Schritt)
  for(let c0=0;c0<total;c0+=CH*SEG){
    const c1=Math.min(total,c0+CH*SEG);
    const rows=Math.ceil((c1-c0)/STEP)+1;
    /* Fahrbahn */
    const pr=[],uv=[],ix=[],nm=[];
    const kp=[],kuv=[],kix=[];
    for(let i=0;i<rows;i++){
      const s=c0+i*STEP,a=place(s,-HALFR),b=place(s,HALFR);
      pr.push(a.x,a.y,a.z,b.x,b.y,b.z);uv.push(0,s/18,1,s/18);
      if(i<rows-1){const k=i*2;ix.push(k,k+1,k+2,k+1,k+3,k+2)}
      for(const sd of[-1,1]){const p1=place(s,sd*HALFR),p2=place(s,sd*(HALFR+1.0));
        kp.push(p1.x,p1.y+.02,p1.z,p2.x,p2.y+.02,p2.z);kuv.push(0,s/2,1,s/2)}
      if(i<rows-1){const k=i*4;kix.push(k,k+1,k+4,k+1,k+5,k+4,k+2,k+6,k+3,k+3,k+6,k+7)}
    }
    const rg=new THREE.BufferGeometry();rg.setAttribute('position',new THREE.Float32BufferAttribute(pr,3));rg.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));rg.setIndex(ix);rg.computeVertexNormals();
    const rm=new THREE.Mesh(rg,roadMat);rm.receiveShadow=true;g.add(rm);
    const kg=new THREE.BufferGeometry();kg.setAttribute('position',new THREE.Float32BufferAttribute(kp,3));kg.setAttribute('uv',new THREE.Float32BufferAttribute(kuv,2));kg.setIndex(kix);kg.computeVertexNormals();
    const km=new THREE.Mesh(kg,kerbMat);km.receiveShadow=true;g.add(km);
    /* Gelände beidseitig */
    for(const sd of[-1,1]){
      const tp=[],tc=[],tu=[],ti=[],cols=offs.length+1;
      for(let i=0;i<rows;i++){
        const s=c0+i*STEP;
        const e0=place(s,sd*(HALFR+1.0));
        tp.push(e0.x,e0.y+.0,e0.z);const c=colorAt(sd,8,e0.y,s);tc.push(c[0],c[1],c[2]);tu.push(0,s*.2);
        for(let j=0;j<offs.length;j++){
          const d=offs[j],p=place(s,sd*d);let y=terrainHeight(s,sd*d);
          if(id==='coast'&&sd>0&&j===offs.length-1)y=-8;
          tp.push(p.x,y,p.z);const cc=colorAt(sd,d,y,s);tc.push(cc[0],cc[1],cc[2]);tu.push(d*.2*sd,s*.2);
        }
        if(i<rows-1){for(let j=0;j<offs.length;j++){const a=i*cols+j,b=a+1,c2=a+cols,d2=c2+1;if(sd>0)ti.push(a,c2,b,b,c2,d2);else ti.push(a,b,c2,b,d2,c2)}}
      }
      const tg=new THREE.BufferGeometry();tg.setAttribute('position',new THREE.Float32BufferAttribute(tp,3));tg.setAttribute('color',new THREE.Float32BufferAttribute(tc,3));tg.setAttribute('uv',new THREE.Float32BufferAttribute(tu,2));tg.setIndex(ti);tg.computeVertexNormals();
      const tm=new THREE.Mesh(tg,terrMat);tm.receiveShadow=true;tm.castShadow=false;g.add(tm);
    }
  }
  /* Leitplanken */
  const RAIL=ROADW+5.2;
  const postsGeo=new THREE.BoxGeometry(.12,.85,.12);
  const posts=new THREE.InstancedMesh(postsGeo,new THREE.MeshStandardMaterial({color:0x8a8f96,metalness:.6,roughness:.45}),Math.floor(total/4)*2+2);
  let pi=0;const dm=new THREE.Object3D();
  const beamMat=new THREE.MeshStandardMaterial({color:0xb7bcc4,metalness:.85,roughness:.32,side:THREE.DoubleSide});
  for(const sd of[-1,1]){
    const bp=[],bi=[];let k=0;
    for(let s=0;s<=total;s+=4){
      const p=place(s,sd*RAIL);
      bp.push(p.x,p.y+.92,p.z,p.x,p.y+.5,p.z);
      if(k>0){const q=(k-1)*2;bi.push(q,q+1,q+2,q+1,q+3,q+2)}k++;
      dm.position.set(p.x,p.y+.42,p.z);dm.rotation.set(0,KG.roadAt(T,s).hd,0);dm.updateMatrix();posts.setMatrixAt(pi++,dm.matrix);
    }
    const bg=new THREE.BufferGeometry();bg.setAttribute('position',new THREE.Float32BufferAttribute(bp,3));bg.setIndex(bi);bg.computeVertexNormals();
    const bm=new THREE.Mesh(bg,beamMat);bm.castShadow=true;bm.receiveShadow=true;g.add(bm);
  }
  posts.count=pi;posts.castShadow=true;g.add(posts);
  /* Bögen: Start, Checkpoints, Weiche */
  const gateMat=new THREE.MeshStandardMaterial({color:0x2b2f38,metalness:.5,roughness:.5});
  function arch(s,xc,w,label,emis){
    const grp=new THREE.Group();const r=KG.roadAt(T,s),p=place(s,xc);
    const tex=labelTexture(label,emis?'#1a1026':'#101626',emis||'#ffd86b');
    const top=new THREE.Mesh(new THREE.BoxGeometry(w,1.6,.5),new THREE.MeshStandardMaterial({map:tex,emissive:0xffffff,emissiveMap:tex,emissiveIntensity:id==='night'?1.3:.55,roughness:.5}));top.position.y=6.8;top.castShadow=true;grp.add(top);
    for(const sx of[-1,1]){const p2=new THREE.Mesh(new THREE.BoxGeometry(.5,7,.5),gateMat);p2.position.set(sx*w/2,3.5,0);p2.castShadow=true;grp.add(p2)}
    grp.position.copy(p);grp.rotation.y=r.hd;g.add(grp);return grp;
  }
  arch(14,0,ROADW*2+2,['START']);
  for(let s=G.def.cpEvery;s<total-200;s+=G.def.cpEvery)arch(s,0,ROADW*2+2,['CHECKPOINT','+'+G.def.cpBonus+' Sekunden']);
  const nx=G.def.next;
  if(nx.length){
    const s0=total-360;
    arch(total-30,-ROADW/2-.3,ROADW-.6,[STAGE_NAME[nx[0]].toUpperCase(),'◀ links halten'],'#ff9d3a');
    arch(total-30,ROADW/2+.3,ROADW-.6,[STAGE_NAME[nx[1]].toUpperCase(),'rechts halten ▶'],'#6fd4ff');
    /* Trennwand der Weiche */
    const wp=[],wi=[];let k=0;
    for(let s=s0+60;s<=total-12;s+=4){const a=place(s,-.35),b=place(s,.35),hgt=Math.min(1,(s-s0-60)/40)*1.2;
      wp.push(a.x,a.y,a.z,a.x,a.y+hgt,a.z,b.x,b.y+hgt,b.z,b.x,b.y,b.z);if(k>0){const q=(k-1)*4;for(const [u,v] of[[0,1],[1,2],[2,3]])wi.push(q+u,q+u+4,q+v,q+u+4,q+v+4,q+v)}k++}
    const wg=new THREE.BufferGeometry();wg.setAttribute('position',new THREE.Float32BufferAttribute(wp,3));wg.setIndex(wi);wg.computeVertexNormals();
    const wm=new THREE.Mesh(wg,new THREE.MeshStandardMaterial({color:0xcfd2d8,roughness:.6,side:THREE.DoubleSide}));wm.castShadow=true;g.add(wm);
  }else{arch(total-30,0,ROADW*2+2,['ZIEL'],'#8dff9e')}

  /* Instanzen entlang der Strecke */
  const S_=SETT[QLEVEL];
  function scatter(geo,mat,n,fn,shadow=true){
    const im=new THREE.InstancedMesh(geo,mat,n);let c=0;const o=new THREE.Object3D();
    for(let i=0;i<n;i++){if(fn(o,i)===false)continue;o.updateMatrix();im.setMatrixAt(c++,o.matrix)}
    im.count=c;im.castShadow=shadow;im.receiveShadow=true;im.instanceMatrix.needsUpdate=true;g.add(im);return im;
  }
  const sideAt=(sd,dmin,dmax)=>sd*(dmin+rnd()*(dmax-dmin));
  if(id==='coast'){
    /* Palmen: Stamm + Fiederblätter */
    const trunk=new THREE.CylinderGeometry(.16,.3,7.5,8,6);trunk.translate(0,3.75,0);
    const tp=trunk.attributes.position;for(let i=0;i<tp.count;i++){const y=tp.getY(i);tp.setX(i,tp.getX(i)+Math.pow(y/7.5,2)*1.4)}trunk.computeVertexNormals();
    const leaves=[];for(let i=0;i<9;i++){const l=new THREE.PlaneGeometry(.7,4.2,1,5);const p=l.attributes.position;for(let j=0;j<p.count;j++){const y=p.getY(j)+2.1;p.setY(j,y);p.setZ(j,-Math.pow(y/4.2,2)*1.7);p.setX(j,p.getX(j)*(1-Math.abs(y/4.2-.35)*.9))}l.rotateX(-.9);l.rotateY(i/9*Math.PI*2);l.translate(1.4,7.4,0);leaves.push(l)}
    const leafG=BGU.mergeGeometries(leaves.map(l=>{const c=l.clone();c.translate(0,0,0);return c}));
    const palmMat=new THREE.MeshStandardMaterial({color:0x6b5137,roughness:.9,normalMap:detR.nrm}),leafMat=new THREE.MeshStandardMaterial({color:0x3b7a2a,roughness:.55,side:THREE.DoubleSide,emissive:0x1d3a08,emissiveIntensity:.25});
    const np=Math.floor(total/14*S_.trees);
    const pos=[];for(let i=0;i<np;i++){const s=rnd()*total,sd=rnd()<.6?1:-1,d=13+rnd()*16,y=terrainHeight(s,sd*d);if(sd>0&&y<1.6)continue;const p=place(s,sd*d);pos.push([p.x,y,p.z,rnd()*6.28,.7+rnd()*.7])}
    const mk=(geo,mat)=>scatter(geo,mat,pos.length,(o,i)=>{const q=pos[i];o.position.set(q[0],q[1],q[2]);o.rotation.set(0,q[3],0);o.scale.setScalar(q[4])});
    mk(trunk,palmMat);mk(leafG,leafMat);
    /* Felsen */
    const rockG=new THREE.IcosahedronGeometry(1,2);const rp=rockG.attributes.position;for(let i=0;i<rp.count;i++){const n=1+.45*vnoise(rp.getX(i)*2.3+5,rp.getY(i)*2.3+rp.getZ(i)*1.7);rp.setXYZ(i,rp.getX(i)*n,rp.getY(i)*n*.8,rp.getZ(i)*n)}rockG.computeVertexNormals();
    scatter(rockG,new THREE.MeshStandardMaterial({color:0x8a7866,roughness:.95,map:detR.col,normalMap:detR.nrm,normalScale:new THREE.Vector2(1.6,1.6)}),220,(o,i)=>{
      const s=rnd()*total,sd=rnd()<.7?-1:1,d=14+rnd()*45,y=terrainHeight(s,sd*d);if(sd>0&&y<1)return false;const p=place(s,sd*d),sc=.8+rnd()*3.2;
      o.position.set(p.x,y+sc*.15,p.z);o.rotation.set(rnd()*3,rnd()*6,rnd()*3);o.scale.set(sc*(1+rnd()*.6),sc,sc*(1+rnd()*.6))});
  }else if(id==='rain'){
    const tr=new THREE.CylinderGeometry(.22,.34,3,7);tr.translate(0,1.5,0);
    const cones=[];for(let i=0;i<4;i++){const c=new THREE.ConeGeometry(2.7-i*.55,3.4,9,1,true);c.translate(0,3.2+i*1.85,0);cones.push(c)}
    const crown=BGU.mergeGeometries(cones);
    const trunkMat=new THREE.MeshStandardMaterial({color:0x3b2a1c,roughness:.95}),crownMat=new THREE.MeshStandardMaterial({color:0x173a1c,roughness:.7,side:THREE.DoubleSide,emissive:0x0a2a0e,emissiveIntensity:.3}); // dünnes Laub: leicht durchscheinend (Näherung)
    const nt=Math.floor(2600*S_.trees),pos=[];
    for(let i=0;i<nt;i++){const s=rnd()*total,sd=rnd()<.5?1:-1,d=14+Math.pow(rnd(),1.6)*70,p=place(s,sd*d),y=terrainHeight(s,sd*d);pos.push([p.x,y-.2,p.z,rnd()*6.28,1.3+rnd()*1.9])}
    const fn=(o,i)=>{const q=pos[i];o.position.set(q[0],q[1],q[2]);o.rotation.set(0,q[3],0);o.scale.setScalar(q[4])};
    scatter(tr,trunkMat,pos.length,fn);scatter(crown,crownMat,pos.length,fn);
    /* Farn/Gras */
  }else{
    /* Nacht: Gebäude mit leuchtenden Fenstern, Laternen, Neonschilder */
    const variants=[[14,46,14],[18,80,16],[12,30,20],[22,62,18]];
    variants.forEach((v,vi)=>{
      const bg=new THREE.BoxGeometry(v[0],v[1],v[2]);const p=bg.attributes.position,uv=bg.attributes.uv;
      for(let i=0;i<uv.count;i++){ // Fenster-Raster pro Fläche
        const nx=bg.attributes.normal.getX(i),ny=bg.attributes.normal.getY(i);
        if(Math.abs(ny)>.5)uv.setXY(i,0,0);else{const w=Math.abs(nx)>.5?v[2]:v[0];uv.setXY(i,uv.getX(i)*w/6.4,uv.getY(i)*v[1]/6.4)}}
      const wt=windowTexture(vi*17);wt.repeat.set(1,1);
      const mat=new THREE.MeshStandardMaterial({color:0x202430,map:wt,emissiveMap:wt,emissive:0xffffff,emissiveIntensity:.8,roughness:.55,metalness:.35});
      bg.translate(0,v[1]/2,0);
      scatter(bg,mat,Math.floor(90*S_.trees),(o,i)=>{
        const s=rnd()*total,sd=rnd()<.5?1:-1,d=24+rnd()*60,p=place(s,sd*d),y=terrainHeight(s,sd*d);
        o.position.set(p.x,y-.2,p.z);o.rotation.set(0,KG.roadAt(T,s).hd,0);o.scale.set(1,.7+rnd()*.9,1)});
    });
    /* Laternen */
    const pole=new THREE.CylinderGeometry(.09,.13,9,8);pole.translate(0,4.5,0);const arm=new THREE.BoxGeometry(2.6,.12,.12);arm.translate(-1.3,9,0);
    const poleG=BGU.mergeGeometries([pole,arm]);
    const bulb=new THREE.SphereGeometry(.32,10,8);bulb.scale(1.6,.5,1);bulb.translate(-2.5,8.9,0);
    const lampAll=[];for(let s=40;s<total;s+=32)for(const sd of[-1,1])lampAll.push([s,sd]);
    const lfn=(o,i)=>{const [s,sd]=lampAll[i];const p=place(s,sd*(ROADW+1.8));o.position.set(p.x,p.y,p.z);o.rotation.set(0,KG.roadAt(T,s).hd+(sd>0?Math.PI:0),0)};
    scatter(poleG,new THREE.MeshStandardMaterial({color:0x2a2e36,metalness:.6,roughness:.5}),lampAll.length,lfn);
    scatter(bulb,new THREE.MeshStandardMaterial({color:0xffe2b0,emissive:0xffc070,emissiveIntensity:3}),lampAll.length,lfn,false);
    S.lampAll=lampAll;
    /* Neonschilder */
    const neon=new THREE.PlaneGeometry(6,2.2);const nc=[0xff3aa8,0x39e6ff,0xffb020,0x7dff6a];
    for(let k=0;k<nc.length;k++){scatter(neon,new THREE.MeshStandardMaterial({color:0x000000,emissive:nc[k],emissiveIntensity:1.5,side:THREE.DoubleSide}),24,(o,i)=>{
      const s=rnd()*total,sd=rnd()<.5?1:-1,d=17+rnd()*10,p=place(s,sd*d);o.position.set(p.x,p.y+6+rnd()*8,p.z);o.rotation.set(0,KG.roadAt(T,s).hd+Math.PI/2*(rnd()<.5?1:-1)*0.3+(sd>0?-1:1)*1.2,0)},false)}
  }
  /* Gras-Büschel (instanziert, mit Wind im Vertex-Shader) */
  if(id!=='night'){
    const blade=new THREE.PlaneGeometry(.22,.9,1,3);blade.translate(0,.45,0);const bp=blade.attributes.position;for(let i=0;i<bp.count;i++){bp.setZ(i,Math.pow(bp.getY(i)/.9,2)*.18)}
    const tuft=BGU.mergeGeometries([0,1,2].map(k=>{const b=blade.clone();b.rotateY(k*1.05);b.translate((k-1)*.1,0,(k%2)*.1);return b}));
    const gm=new THREE.MeshStandardMaterial({color:id==='coast'?0x8b8a3e:0x2f6b33,roughness:.8,side:THREE.DoubleSide,emissive:id==='coast'?0x2a2a06:0x0c2a10,emissiveIntensity:.3});
    const uT={value:0};S.grassU=uT;
    gm.onBeforeCompile=sh=>{sh.uniforms.uT=uT;sh.vertexShader='uniform float uT;\n'+sh.vertexShader.replace('#include <begin_vertex>',`vec3 transformed=vec3(position);
      vec4 iw=instanceMatrix*vec4(0.,0.,0.,1.);float sw=sin(uT*1.7+iw.x*.35+iw.z*.27)*.5+sin(uT*3.1+iw.z*.6)*.25;transformed.x+=sw*position.y*position.y*.35;transformed.z+=sw*.5*position.y*position.y*.25;`)};
    const ng=Math.floor(9000*S_.grass);
    scatter(tuft,gm,ng,(o,i)=>{const s=rnd()*total,sd=rnd()<.5?1:-1,d=12.6+Math.pow(rnd(),2)*18,y=terrainHeight(s,sd*d);if(id==='coast'&&sd>0&&y<2.4)return false;const p=place(s,sd*d);
      o.position.set(p.x,y,p.z);o.rotation.set(0,rnd()*6.28,0);o.scale.set(1+rnd(),.6+rnd()*1.1,1+rnd())},false);
  }
  /* Meer (nur Küste) */
  if(id==='coast'){water=makeWater();scene.add(water);const wu=water.material.uniforms;wu.uSun.value.copy(sunDir);wu.uTop.value.setRGB(...E.top);wu.uMid.value.setRGB(...E.mid);wu.uHor.value.setRGB(...E.hor);wu.uSunCol.value.setRGB(...E.sunCol);wu.uCloud.value=E.cloud;wu.uSunPow.value=E.sunPow;wu.uFogCol.value.setRGB(...E.fog);wu.uFogD.value=G.def.fog}
  /* Wetter-Stimmung */
  S.wet=wet;
}
const HALFR=7.4;
const STAGE_NAME={coast:'Küstenglut',rain:'Regenwald',night:'Nachtlichter'};

/* ---------- Spielerauto und Verkehr ---------- */
let carMesh=null;
function ensurePlayer(){if(carMesh)scene.remove(carMesh);carMesh=makeCar(0xd91e1e,'racer');scene.add(carMesh)}
const trafficMeshes=new Map();
function syncTraffic(G){
  G.traffic.forEach(c=>{
    let m=trafficMeshes.get(c.id);
    if(!m){m=makeCar(new THREE.Color(c.col).getHex(),c.truck?'truck':(c.id%3===0?'sport':'sedan'));scene.add(m);trafficMeshes.set(c.id,m)}
    const near=Math.abs(c.s-G.s)<620;m.visible=near;if(!near)return;
    const r=KG.roadAt(G.T,c.s),p=S.place(c.s,c.x);
    m.position.copy(p);
    const steerYaw=Math.atan2(c.lx-c.x,Math.max(c.v,6))*1.2;
    m.rotation.set(-Math.atan(r.slope),r.hd-steerYaw,0,'YXZ');
    const b=m.userData.parts.brake;if(b)b.forEach(x=>x.material.emissiveIntensity=c.brake?5:1);
    m.userData.wheels.forEach(w=>{w.spin.rotation.x+=c.v*.016/w.r});
    if(c.hit>1.7&&Math.random()<.6)smokeAt(p.x,p.y+1,p.z,.8);
  });
}
function clearTraffic(){trafficMeshes.forEach(m=>{scene.remove(m);m.traverse(o=>{if(o.geometry)o.geometry.dispose()})});trafficMeshes.clear()}
function smokeAt(x,y,z,k=1){spray.emit(x+(Math.random()-.5),y,z+(Math.random()-.5),(Math.random()-.5)*2,2+Math.random()*2,(Math.random()-.5)*2,1.6,1.6*k,2.2,.16,.16,.17,.55,.4,-.5)}
function explode(p,k=1){
  for(let i=0;i<30*k;i++){const a=Math.random()*6.28,e=Math.random()*1.2,sp=4+Math.random()*9;
    fire.emit(p.x,p.y+.6,p.z,Math.cos(a)*sp*Math.cos(e),Math.sin(e)*sp+3,Math.sin(a)*sp*Math.cos(e),.5+Math.random()*.6,1.3+Math.random()*1.2,.6,4,1.5+Math.random()*1.2,.3,.9,2.4,-3)}
  for(let i=0;i<22*k;i++){const a=Math.random()*6.28,sp=2+Math.random()*5;
    spray.emit(p.x,p.y+.5,p.z,Math.cos(a)*sp,2+Math.random()*4,Math.sin(a)*sp,1.2+Math.random()*1.2,1.2+Math.random()*1.4,2.4,.1,.1,.11,.6,1,-1)}
  for(let i=0;i<26*k;i++){const a=Math.random()*6.28,sp=6+Math.random()*12;
    fire.emit(p.x,p.y+.5,p.z,Math.cos(a)*sp,3+Math.random()*7,Math.sin(a)*sp,.5+Math.random()*.7,.22,0,5,3.2,1,1,.3,18)} // Funken und Trümmer
}

/* ---------- Eingabe ---------- */
const keys={};
addEventListener('keydown',e=>{keys[e.code]=true;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault();if(e.code==='KeyP'||e.code==='Escape')togglePause()});
addEventListener('keyup',e=>{keys[e.code]=false});
const touchS={L:0,R:0,G:0,B:0};
if(matchMedia('(pointer:coarse)').matches)$('touch').style.display='block';
[['tL','L'],['tR','R'],['tG','G'],['tB','B']].forEach(([id,k])=>{const el=$(id);const on=v=>e=>{e.preventDefault();touchS[k]=v};el.addEventListener('touchstart',on(1),{passive:false});el.addEventListener('touchend',on(0),{passive:false});el.addEventListener('touchcancel',on(0),{passive:false});el.addEventListener('mousedown',on(1));addEventListener('mouseup',()=>{touchS[k]=0})});
let steerS=0;
function readInput(dt){
  const l=keys.ArrowLeft||keys.KeyA||touchS.L,r=keys.ArrowRight||keys.KeyD||touchS.R;
  const tgt=(r?1:0)-(l?1:0);steerS+=(tgt-steerS)*Math.min(1,dt*(tgt===0?9:6));
  return {thr:(keys.ArrowUp||keys.KeyW||touchS.G)?1:0,brk:(keys.ArrowDown||keys.KeyS||keys.Space||touchS.B)?1:0,steer:steerS};
}

/* ---------- Audio ---------- */
let AC=null,eng=null;
function audioInit(){
  if(AC)return;try{AC=new (window.AudioContext||window.webkitAudioContext)()}catch(e){return}
  const master=AC.createGain();master.gain.value=.4;master.connect(AC.destination);
  const o1=AC.createOscillator(),o2=AC.createOscillator(),o3=AC.createOscillator(),f=AC.createBiquadFilter(),gn=AC.createGain();
  o1.type='sawtooth';o2.type='square';o3.type='triangle';f.type='lowpass';f.frequency.value=700;f.Q.value=2;gn.gain.value=.0;
  o1.connect(f);o2.connect(f);o3.connect(f);f.connect(gn);gn.connect(master);o1.start();o2.start();o3.start();
  const nb=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate),nd=nb.getChannelData(0);for(let i=0;i<nd.length;i++)nd[i]=Math.random()*2-1;
  const ns=AC.createBufferSource();ns.buffer=nb;ns.loop=true;const nf=AC.createBiquadFilter();nf.type='bandpass';nf.frequency.value=900;const ng=AC.createGain();ng.gain.value=0;ns.connect(nf);nf.connect(ng);ng.connect(master);ns.start();
  const sq=AC.createBufferSource();sq.buffer=nb;sq.loop=true;const sf=AC.createBiquadFilter();sf.type='bandpass';sf.frequency.value=2600;sf.Q.value=6;const sg=AC.createGain();sg.gain.value=0;sq.connect(sf);sf.connect(sg);sg.connect(master);sq.start();
  eng={o1,o2,o3,f,gn,nf,ng,sg,master};
}
function audioUpdate(G,run){
  if(!eng)return;const t=AC.currentTime;
  const on=run&&state==='play'?1:0;
  const gear=Math.min(5,1+Math.floor(G.kmh/58)),g0=(gear-1)*58,rpm=.16+.84*Math.min(1,(G.kmh-g0)/64+.06);
  const fr=38+rpm*150;eng.o1.frequency.setTargetAtTime(fr,t,.05);eng.o2.frequency.setTargetAtTime(fr*.5,t,.05);eng.o3.frequency.setTargetAtTime(fr*2.01,t,.05);
  eng.f.frequency.setTargetAtTime(380+rpm*1600,t,.08);eng.gn.gain.setTargetAtTime(on*(.08+.12*rpm),t,.1);
  eng.ng.gain.setTargetAtTime(on*Math.min(.16,G.v/500)*(1+(S&&S.wet?.5:0)),t,.2);eng.nf.frequency.setTargetAtTime(300+G.v*22,t,.2);
  eng.sg.gain.setTargetAtTime(on*(G.slide&&G.v>12?.05:0),t,.05);
}
function thump(){if(!AC)return;const o=AC.createOscillator(),g=AC.createGain();o.type='sawtooth';o.frequency.setValueAtTime(140,AC.currentTime);o.frequency.exponentialRampToValueAtTime(30,AC.currentTime+.5);g.gain.setValueAtTime(.5,AC.currentTime);g.gain.exponentialRampToValueAtTime(.001,AC.currentTime+.55);o.connect(g);g.connect(eng.master);o.start();o.stop(AC.currentTime+.6)}
function beep(f,d=.15,v=.2){if(!AC)return;const o=AC.createOscillator(),g=AC.createGain();o.type='square';o.frequency.value=f;g.gain.setValueAtTime(v,AC.currentTime);g.gain.exponentialRampToValueAtTime(.001,AC.currentTime+d);o.connect(g);g.connect(eng.master);o.start();o.stop(AC.currentTime+d+.02)}

/* ---------- Spielablauf ---------- */
let G=null,state='menu',stateT=0,paused=false,camYaw=0,shake=0,msgT=0,auto=Q.has('auto'),fpsAcc=0,fpsN=0,lowFpsT=0,lastT=0,simT=0;
function msg(t,sub,dur=1.6){const m=$('msg');m.innerHTML=t+(sub?'<small>'+sub+'</small>':'');m.classList.add('on');msgT=dur}
function startRun(){
  clearTraffic();
  G=KG.newRun(Math.floor(Math.random()*1e6));
  if(Q.has('stage'))KG.jump(G,Q.get('stage'));
  buildStage(G);ensurePlayer();
  state='count';stateT=Q.has('fast')?.3:3.4;$('hud').classList.add('on');['scrMenu','scrEnd','scrPause'].forEach(i=>$(i).classList.remove('on'));
  G.v=0;steerS=0;audioInit();if(AC&&AC.state==='suspended')AC.resume();
  camYaw=0;simT=0;stageIntro(G);
}
function stageIntro(G){msg(G.def.name,G.def.sub,2.4)}
let transBuilt=true;
function transition(G){
  state='trans';stateT=2.1;transBuilt=false;const f=$('fade');f.innerHTML=STAGE_NAME[G.stage]+'<small>'+G.def.sub+'</small>';f.style.opacity=1;
}
function togglePause(){if(state!=='play'&&!paused)return;paused=!paused;$('scrPause').classList.toggle('on',paused)}
$('bGo').onclick=startRun;$('bAgain').onclick=startRun;$('bRes').onclick=togglePause;$('bQuit').onclick=()=>{paused=false;state='menu';['hud'].forEach(i=>$(i).classList.remove('on'));$('scrPause').classList.remove('on');$('scrMenu').classList.add('on')};
document.querySelectorAll('#qRow button').forEach(b=>b.onclick=()=>{QLEVEL=+b.dataset.q;localStorage.setItem('kg_q',QLEVEL);buildComposer();if(S&&G)buildStage(G)});
function finish(won){
  state='end';$('hud').classList.remove('on');$('scrEnd').classList.add('on');
  $('eSub').textContent=won?'Ziel erreicht':'Zeit abgelaufen';$('eT').textContent=won?'GESCHAFFT!':'ZU LANGSAM';
  $('eB').innerHTML='Strecke: '+G.path.map(p=>STAGE_NAME[p]).join(' → ')+'<br>Punkte: <b>'+Math.round(G.score).toLocaleString('de-DE')+'</b> · Überholt: '+G.passed+' · Unfälle: '+G.crashes+(won?'<br>Restzeit: '+G.time.toFixed(1)+' s':'');
  const b=+localStorage.getItem('kg_best')||0;if(G.score>b)localStorage.setItem('kg_best',Math.round(G.score));
}

/* ---------- Kamera und Darstellung ---------- */
const tmpV=new THREE.Vector3(),sunScr=new THREE.Vector3();
function updateCamera(dt){
  const T=G.T,r=KG.roadAt(T,G.s),back=8.4+G.v*.012;
  const cs=Math.max(0,G.s-back),rc=KG.roadAt(T,cs);
  const lat=G.x*.78;
  const pos=S.place(cs,lat);pos.y+=2.55+Math.min(.5,G.v*.004)+Math.sin(simT*40)*.008*G.v/80;
  const look=S.place(G.s+16,G.x*.35);look.y+=.9;
  camera.position.lerp(pos,1-Math.pow(.0008,dt));camera.position.x=pos.x;camera.position.z=pos.z;camera.position.y+= (pos.y-camera.position.y)*Math.min(1,dt*9);
  camera.up.set(0,1,0);camera.lookAt(look);
  const roll=-(G.vx*.0025)+(shake>0?Math.sin(simT*70)*.012*shake:0);camera.rotateZ(roll);
  if(DBGCAM&&carMesh){const o=DBGCAM==='side'?[5.5,1.1,.5]:DBGCAM==='front'?[-2.5,1.0,6.5]:[-3.6,1.7,-5.5];const q=new THREE.Vector3(o[0],o[1],o[2]).applyAxisAngle(new THREE.Vector3(0,1,0),carMesh.rotation.y);camera.position.copy(carMesh.position).add(q);camera.lookAt(carMesh.position.x,carMesh.position.y+.5,carMesh.position.z)}
  if(shake>0){camera.position.x+=Math.sin(simT*83)*.06*shake;camera.position.y+=Math.cos(simT*71)*.05*shake;shake=Math.max(0,shake-dt*2.2)}
  const fov=60+Math.min(22,G.v*.27)+(G.crash>0?4:0);if(Math.abs(camera.fov-fov)>.05){camera.fov+=(fov-camera.fov)*Math.min(1,dt*3);camera.updateProjectionMatrix()}
}
function updatePlayerMesh(dt){
  const r=KG.roadAt(G.T,G.s),p=S.place(G.s,G.x);
  carMesh.position.copy(p);
  const yaw=r.hd-G.yaw*.9+(G.crash>0?G.spin:0);
  carMesh.rotation.set(-Math.atan(r.slope)*1.0,yaw,-G.vx*.012+(G.crash>0?Math.sin(G.spin)*.25:0),'YXZ');
  carMesh.userData.wheels.forEach(w=>{w.spin.rotation.x+=G.v*dt/w.r;if(w.front)w.pivot.rotation.y=-steerS*.4});
  const braking=keys.ArrowDown||keys.KeyS||keys.Space||touchS.B;
  carMesh.userData.parts.brake.forEach(b=>b.material.emissiveIntensity=braking?6:1.2);
  /* Scheinwerfer */
  const fw=new THREE.Vector3(Math.sin(r.hd),0,Math.cos(r.hd));
  head.position.copy(p).add(new THREE.Vector3(0,.9,0)).addScaledVector(fw,1.8);head.target.position.copy(p).addScaledVector(fw,30).add(new THREE.Vector3(0,-.5,0));
  /* Gischt / Staub / Funken */
  const wet=S.wet,off=Math.abs(G.x)>ROADW+.4,sp=G.v;
  if(sp>12){
    const n=Math.floor((wet>.5?3.2:off?2.5:wet>.2?.8:.15)*sp/30*(dt*60)+Math.random());
    const back=new THREE.Vector3(-fw.x,0,-fw.z),right=new THREE.Vector3(-fw.z,0,fw.x);
    for(let i=0;i<n;i++){
      const sd=Math.random()<.5?-1:1,o=p.clone().addScaledVector(back,1.5).addScaledVector(right,sd*.85);
      const c=wet>.5?[.72,.78,.85,.3]:off?(S.id==='coast'?[.7,.6,.42,.45]:[.3,.25,.18,.45]):[.75,.75,.78,.15];
      spray.emit(o.x,o.y+.15,o.z,back.x*sp*.1+right.x*sd*(1+Math.random()*2)+(Math.random()-.5),1.2+Math.random()*2.2,back.z*sp*.1+right.z*sd*(1+Math.random()*2)+(Math.random()-.5),.7+Math.random()*.5,.55+Math.random()*.5,3.2,c[0],c[1],c[2],c[3],1.6,-.6);
    }
  }
}
function updateHud(){
  $('tmv').textContent=Math.ceil(G.time);$('tm').classList.toggle('low',G.time<10);
  $('scv').textContent=Math.round(G.score).toLocaleString('de-DE');
  $('spv').textContent=Math.round(G.kmh);$('stn').textContent=G.def.name+' ('+(G.stageIdx+1)+'/2)';
  const gear=Math.min(5,1+Math.floor(G.kmh/58)),g0=(gear-1)*58,rpm=.14+.86*Math.min(1,(G.kmh-g0)/64+.06);
  $('grv').textContent=G.kmh<2?'N':gear;document.querySelector('#rpm i').style.width=(rpm*100)+'%';
  document.querySelector('#pr i').style.width=Math.min(100,G.s/(G.T.n*SEG)*100)+'%';
  const fk=$('fk');if(G.fork&&G.s>G.fork.s0+80){fk.style.display='flex';const nx=G.def.next;$('fkl').textContent='◀ '+STAGE_NAME[nx[0]];$('fkr').textContent=STAGE_NAME[nx[1]]+' ▶';$('fkl').classList.toggle('on',G.x<=0);$('fkr').classList.toggle('on',G.x>0)}else fk.style.display='none';
  if(msgT>0){msgT-=1/60;if(msgT<=0)$('msg').classList.remove('on')}
}
function updateFX(dt){
  const U=fxPass.uniforms,E=S.E;U.uTime.value=simT;U.uSpeed.value=Math.min(1,G.v/KG.VMAX);
  U.uCrash.value=G.crash>0?Math.min(1,G.crash):0;
  /* Sonne im Bild → Lichtstrahlen */
  sunScr.copy(camera.position).addScaledVector(S.sunDir,800).project(camera);
  const vis=sunScr.z<1?Math.max(0,1-Math.max(Math.abs(sunScr.x),Math.abs(sunScr.y))*.7):0;
  U.uSun.value.set(sunScr.x*.5+.5,sunScr.y*.5+.5,vis);U.uGod.value=QLEVEL>0&&S.id==='coast'?.9:S.id==='night'?0:QLEVEL>0?.25:0;
  sky.position.copy(camera.position);sky.material.uniforms.uTime.value=simT;
  if(water){water.position.set(Math.round(camera.position.x/50)*50,0,Math.round(camera.position.z/50)*50);water.material.uniforms.uTime.value=simT}
  if(S.grassU)S.grassU.value=simT;
  /* Sonnenlicht folgt dem Spieler (Schattenausschnitt) */
  const p=carMesh.position;sunLight.position.copy(p).addScaledVector(S.sunDir,140);sunLight.target.position.copy(p);
  if(S.id==='night'&&S.lampAll){
    const idx=Math.floor(Math.max(0,G.s-20)/32);
    for(let i=0;i<4;i++){const li=Math.min(S.lampAll.length-1,idx*2+i*2+(i%2));const L=S.lampAll[li];const q=S.place(L[0],L[1]*(ROADW+3.6));lampLights[i].position.set(q.x,q.y+8.2,q.z);lampLights[i].intensity=22}
  }else lampLights.forEach(l=>l.intensity=0);
  if(rain.visible){const u=rain.material.uniforms;u.uCam.value.copy(camera.position);u.uTime.value=simT;
    const r=KG.roadAt(G.T,G.s);u.uVel.value.set(-Math.sin(r.hd)*G.v*.9+6,-24,-Math.cos(r.hd)*G.v*.9)}
  spray.mat.uniforms.uScale.value=fire.mat.uniforms.uScale.value=innerHeight*.9/(2*Math.tan(camera.fov*Math.PI/360))*(SETT[QLEVEL].dpr);
}

/* ---------- Hauptschleife ---------- */
function frame(ts){
  requestAnimationFrame(frame);
  const dt=Math.min(.05,(ts-lastT)/1000||.016);lastT=ts;
  if(!composer)return;
  if(G&&state!=='menu'&&state!=='end'){
    if(!paused){
      simT+=dt;
      if(state==='count'){
        stateT-=dt;const n=Math.ceil(stateT);
        if(n!==frame.n&&n>0&&n<=3){frame.n=n;msg(String(n),'',.9);beep(520,.12)}
        if(stateT<=0){state='play';msg('LOS!','',.8);beep(880,.3,.25);frame.n=0}
        const inp={thr:0,brk:0,steer:0};KG.step(G,0,inp);
      }else if(state==='play'){
        const inp=auto?KG.autopilot(G,.95):readInput(dt);
        let acc=dt,n=0;while(acc>1e-6&&n++<4){const h=Math.min(acc,1/60);KG.step(G,h,inp);acc-=h;
          for(const e of G.events){
            if(e.t==='cp'){msg('CHECKPOINT','+'+e.add+' Sekunden',1.8);beep(990,.2);setTimeout(()=>beep(1320,.25),130)}
            else if(e.t==='crash'||e.t==='rail'){shake=1;thump();const p=carMesh.position;explode(p,e.t==='crash'?1:.5)}
            else if(e.t==='stage'&&G.stageIdx>0){transition(G)}
            else if(e.t==='fork'){}
            else if(e.t==='win'){finish(true)}
            else if(e.t==='timeout'){finish(false)}
          }
          if(state!=='play')break}
      }else if(state==='trans'){
        stateT-=dt;
        if(!transBuilt&&stateT<1.5){clearTraffic();buildStage(G);transBuilt=true;camera.position.copy(S.place(0,0)).add(new THREE.Vector3(0,3,0))}
        if(stateT<1.0)$('fade').style.opacity=0;
        if(stateT<=0){state='play';stageIntro(G)}
      }
      if(state!=='end'&&!(state==='trans'&&!transBuilt)){
        syncTraffic(G);updatePlayerMesh(dt);updateCamera(dt);updateFX(dt);spray.update(dt);fire.update(dt);updateHud();audioUpdate(G,true);
      }
    }
  }else if(S&&carMesh&&G){ // Menü: Kamera bleibt im Rückblick
    simT+=dt;
  }
  if(state==='menu'&&S){
    sky.position.copy(camera.position);sky.material.uniforms.uTime.value=simT;
    if(water){water.position.set(Math.round(camera.position.x/50)*50,0,Math.round(camera.position.z/50)*50);water.material.uniforms.uTime.value=simT}
    if(S.grassU)S.grassU.value=simT;
    sunLight.position.copy(carMesh.position).addScaledVector(S.sunDir,140);sunLight.target.position.copy(carMesh.position);
    fxPass.uniforms.uTime.value=simT;
    sunScr.copy(camera.position).addScaledVector(S.sunDir,800).project(camera);
    fxPass.uniforms.uSun.value.set(sunScr.x*.5+.5,sunScr.y*.5+.5,sunScr.z<1?1:0);fxPass.uniforms.uGod.value=QLEVEL>0?.9:0;
  }
  /* Adaptive Qualität */
  fpsAcc+=dt;fpsN++;if(fpsAcc>3){const f=fpsN/fpsAcc;$('fps').textContent=Math.round(f)+' fps';
    if(state==='play'&&f<26&&QLEVEL>0&&!Q.has('q')){lowFpsT++;if(lowFpsT>=2){QLEVEL--;localStorage.setItem('kg_q',QLEVEL);buildComposer();lowFpsT=0}}else lowFpsT=0;fpsAcc=0;fpsN=0}
  if(G&&S&&carMesh)composer.render();
  else{renderer.setClearColor(0x120a14);renderer.clear()}
}
window.__kg={get G(){return G},get S(){return S},THREE,scene,camera,renderer,get composer(){return composer},startRun,keys,get state(){return state}};
buildComposer();
/* Menü-Hintergrund: Küstenszene mit ruhiger Kamera */
(function idle(){
  const g0=KG.newRun(7);G=g0;buildStage(g0);ensurePlayer();S.E=ENV.coast;
  const p=S.place(60,0);carMesh.position.copy(p);const r=KG.roadAt(g0.T,60);carMesh.rotation.y=r.hd;
  const c=S.place(52,2.5);camera.position.set(c.x,c.y+2.0,c.z);const l=S.place(120,-1);camera.lookAt(l.x,l.y+3,l.z);
  fxPass.uniforms.uSun.value.set(.7,.4,1);fxPass.uniforms.uGod.value=QLEVEL>0?.8:0;
  state='menu';
})();
requestAnimationFrame(frame);
if(Q.has('go'))startRun();
