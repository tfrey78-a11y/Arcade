'use strict';
/* Spielkern des Echtzeitstrategiespiels (Etappe 1: Volk "Die Union").
   Rein logisch (keine Grafik), 20 Ticks/s, Zufall nur über G.rng -> später für Mehrspieler (Lockstep) nutzbar. */
(function(root){
var T=32,TK=20,N=96,MAXSUP=120;
var DEF={
 /* Einheiten: spd px/s, rng px, cd s, bt Bauzeit s, sup Versorgung */
 worker:{n:'Arbeiter',hp:45,arm:0,spd:100,r:9,cost:[50,0],bt:12,sup:1,dmg:5,rng:12,cd:1,sight:220,bio:1,by:'hq',worker:1,key:'a',desc:'Sammelt Rohstoffe und baut Gebäude.'},
 trooper:{n:'Schütze',hp:55,arm:0,spd:92,r:9,cost:[50,0],bt:14,sup:1,dmg:8,rng:125,cd:.65,sight:240,bio:1,by:'barracks',key:'s',desc:'Günstiger Fernkämpfer.'},
 medic:{n:'Sanitäter',hp:60,arm:0,spd:100,r:9,cost:[50,25],bt:15,sup:1,heal:14,rng:55,sight:230,bio:1,by:'barracks',key:'d',desc:'Heilt Fußtruppen in der Nähe.'},
 rocketeer:{n:'Raketenschütze',hp:70,arm:1,spd:85,r:10,cost:[100,25],bt:19,sup:2,dmg:22,rng:150,cd:1.3,vsA:1.6,sight:250,bio:1,by:'barracks',req:'factory',key:'f',desc:'Stark gegen Panzer. Braucht eine Fabrik.'},
 tank:{n:'Belagerungspanzer',hp:170,arm:2,spd:72,r:15,cost:[150,100],bt:26,sup:3,dmg:38,rng:175,cd:1.5,spl:38,cls:'armored',sight:270,by:'factory',key:'a',desc:'Schwer gepanzert, Flächenschaden.'},
 /* Gebäude: w,h Kacheln */
 hq:{n:'Hauptquartier',b:1,w:4,h:4,hp:1300,arm:2,cost:[400,0],bt:50,prov:10,sight:320,trains:['worker'],key:'h',desc:'Produziert Arbeiter, nimmt Rohstoffe an (+10 Versorgung).'},
 depot:{n:'Versorgungsdepot',b:1,w:2,h:2,hp:350,arm:1,cost:[100,0],bt:20,prov:8,sight:200,key:'d',desc:'+8 Versorgung.'},
 barracks:{n:'Kaserne',b:1,w:3,h:3,hp:750,arm:1,cost:[150,0],bt:35,sight:230,trains:['trooper','medic','rocketeer'],key:'k',desc:'Bildet Fußtruppen aus.'},
 factory:{n:'Fabrik',b:1,w:3,h:3,hp:850,arm:1,cost:[150,100],bt:40,req:'barracks',sight:230,trains:['tank'],key:'f',desc:'Baut Panzer. Schaltet Raketenschützen frei.'},
 refinery:{n:'Raffinerie',b:1,w:2,h:2,hp:420,arm:1,cost:[75,0],bt:25,sight:200,key:'r',desc:'Fördert Gas aus einem Geysir.'},
 turret:{n:'Geschützturm',b:1,w:2,h:2,hp:320,arm:1,cost:[100,0],bt:22,req:'barracks',dmg:14,rng:205,cd:.75,sight:290,key:'t',desc:'Automatische Verteidigung.'}
};
var UK=['worker','trooper','medic','rocketeer','tank'],BK=['hq','depot','barracks','factory','refinery','turret'];
/* Trefferpunkte-Faktor: hoeher = laengere, besser lesbare Gefechte */
var HPMUL=2.2,BHPMUL=1.4;
UK.forEach(function(k){DEF[k].hp=Math.round(DEF[k].hp*HPMUL)});BK.forEach(function(k){DEF[k].hp=Math.round(DEF[k].hp*BHPMUL)});
for(var k in DEF){DEF[k].k=k}
function rngf(seed){var a=seed>>>0;return function(){a|=0;a=a+0x6D2B79F5|0;var t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
/* ---------- Karte ---------- */
function genMap(seed){
  var R=rngf(seed),H=N/2,q=new Uint8Array(H*H),terr=new Uint8Array(N*N);
  var res=[],spots=[];
  function qset(x,y,v){if(x>=0&&y>=0&&x<H&&y<H)q[y*H+x]=v}
  function free(x,y,r,cx,cy){return (x-cx)*(x-cx)+(y-cy)*(y-cy)<r*r}
  var zones=[[13,13,14],[13,37,11],[37,13,11]];
  function inZone(x,y){for(var i=0;i<zones.length;i++)if(free(x,y,zones[i][2],zones[i][0],zones[i][1]))return true;return false}
  /* Wälle und Wälder */
  var ridges=9+Math.floor(R()*4);
  for(var i=0;i<ridges;i++){
    var x=8+R()*38,y=8+R()*38,a=R()*6.28,len=14+R()*26,th=1+Math.floor(R()*2),v=R()<.5?1:2;
    for(var s=0;s<len;s++){
      a+=(R()-.5)*.5;x+=Math.cos(a);y+=Math.sin(a);
      for(var dx=-th;dx<=th;dx++)for(var dy=-th;dy<=th;dy++){var tx=Math.round(x)+dx,ty=Math.round(y)+dy;if(dx*dx+dy*dy<=th*th+1&&!inZone(tx,ty))qset(tx,ty,v)}
    }
  }
  /* Seen */
  for(i=0;i<2;i++){var lx=18+R()*22,ly=18+R()*22,lr=3+R()*3;
    for(x=Math.floor(lx-lr);x<=lx+lr;x++)for(y=Math.floor(ly-lr);y<=ly+lr;y++)if(free(x,y,lr,lx,ly)&&!inZone(x,y)&&x+y>40)qset(x,y,4)}
  /* Lichtungen und Dekoration */
  for(i=0;i<10;i++){var px=R()*48,py=R()*48,pr=2+R()*3;for(x=Math.floor(px-pr);x<=px+pr;x++)for(y=Math.floor(py-pr);y<=py+pr;y++)if(free(x,y,pr,px,py)&&x>=0&&y>=0&&x<H&&y<H&&q[y*H+x]===0)q[y*H+x]=3}
  /* Basen (Viertel-Koordinaten) */
  var qres=[];
  function mineralArc(cx,cy,a0,a1,rad,n){for(var j=0;j<n;j++){var a=a0+(a1-a0)*(n>1?j/(n-1):0.5);qres.push({k:'mineral',tx:Math.round(cx+Math.cos(a)*rad-.5+.5),ty:Math.round(cy+Math.sin(a)*rad-.5+.5)})}}
  mineralArc(13,13,Math.PI+.15,1.5*Math.PI-.15,7.5,8);
  qres.push({k:'geyser',tx:5,ty:19},{k:'geyser',tx:19,ty:5});
  mineralArc(13,37,.72*Math.PI,1.28*Math.PI,7.5,7);
  qres.push({k:'geyser',tx:14,ty:44},{k:'geyser',tx:14,ty:28});
  var nb=[];mineralArc(37,13,.72*Math.PI,1.28*Math.PI,7.5,7);
  /* natB = Transposition von natA */
  qres.length-=7;
  mineralArc(13,37,.72*Math.PI,1.28*Math.PI,7.5,7);
  var nat=qres.slice(-7);qres.push({k:'geyser',tx:28,ty:14},{k:'geyser',tx:44,ty:14});
  nat.forEach(function(r){qres.push({k:'mineral',tx:r.ty,ty:r.tx})});
  /* Freiräume um Ressourcen und Wege */
  function carve(x0,y0,x1,y1,th){var dx=x1-x0,dy=y1-y0,n=Math.max(Math.abs(dx),Math.abs(dy));for(var s=0;s<=n;s++){var cx=Math.round(x0+dx*s/n),cy=Math.round(y0+dy*s/n);for(var u=-th;u<=th;u++)for(var w=-th;w<=th;w++)qset(cx+u,cy+w,0)}}
  carve(13,13,44,44,2);carve(13,13,13,37,2);carve(13,13,37,13,2);carve(13,37,44,44,1);carve(37,13,44,44,1);
  for(x=36;x<48;x++)for(y=36;y<48;y++)if(q[y*H+x]!==3)q[y*H+x]=((x*7+y*13)%11===0&&x<44&&y<44)?1:0;
  zones.forEach(function(z){for(var x2=z[0]-z[2];x2<=z[0]+z[2];x2++)for(var y2=z[1]-z[2];y2<=z[1]+z[2];y2++)if(free(x2,y2,z[2],z[0],z[1])){var t=q[y2*H+x2];if(x2>=0&&y2>=0&&x2<H&&y2<H&&t!==3)q[y2*H+x2]=0}});
  /* spiegeln */
  for(y=0;y<H;y++)for(x=0;x<H;x++){var v2=q[y*H+x];terr[y*N+x]=v2;terr[y*N+(N-1-x)]=v2;terr[(N-1-y)*N+x]=v2;terr[(N-1-y)*N+(N-1-x)]=v2}
  var vars=[[0,0],[1,0],[0,1],[1,1]];
  vars.forEach(function(m){qres.forEach(function(r){
    var sz=r.k==='geyser'?2:1,tx=m[0]?N-sz-r.tx:r.tx,ty=m[1]?N-sz-r.ty:r.ty;
    for(var u=0;u<sz;u++)for(var w=0;w<sz;w++)terr[(ty+w)*N+tx+u]=0;
    res.push({k:r.k,tx:tx,ty:ty});
  })});
  /* HQ-Plätze: Start + Natürliche (links-oben Koordinaten der 4x4-Fläche) */
  var spq=[[11,11,1],[11,35,0],[35,11,0]];
  vars.forEach(function(m,vi){spq.forEach(function(s){spots.push({tx:m[0]?N-4-s[0]:s[0],ty:m[1]?N-4-s[1]:s[1],start:s[2]?vi+1:0})})});
  spots.forEach(function(s){for(var u=0;u<4;u++)for(var w=0;w<4;w++)terr[(s.ty+w)*N+s.tx+u]=0});
  /* Start-Reihenfolge: links-oben, rechts-unten, rechts-oben, links-unten */
  var st=[];[1,4,2,3].forEach(function(vi){spots.forEach(function(s){if(s.start===vi)st.push({tx:s.tx,ty:s.ty})})});
  return {terr:terr,res:res,spots:spots,starts:st};
}
/* ---------- Spielzustand ---------- */
function newGame(o){
  o=o||{};var seed=o.seed||((Math.random()*1e9)|0),M=genMap(seed),G={seed:seed,tick:0,N:N,T:T,terr:M.terr,spots:M.spots,starts:M.starts,bl:new Uint8Array(N*N),
    ents:[],byId:{},nid:1,rng:rngf(seed+7),players:[],ev:[],vis:new Uint8Array(N*N),expl:new Uint8Array(N*N),supc:[],over:null,alerts:{}};
  for(var i=0;i<N*N;i++)G.bl[i]=(M.terr[i]===1||M.terr[i]===2||M.terr[i]===4)?1:0;
  var nAI=Math.max(1,Math.min(3,o.ais||1)),total=o.aiOnly?Math.max(2,nAI):nAI+1;
  var diffs={leicht:{every:20,wt:12,wave:24,grow:6,mult:.85,exp:0,gasw:2},normal:{every:10,wt:20,wave:34,grow:8,mult:1,exp:1,gasw:3},schwer:{every:5,wt:28,wave:28,grow:8,mult:1.2,exp:1,gasw:3}};
  var cols=['#3aa0ff','#ff4b4b','#ffd23a','#6fe05a'],names=['Du','Gegner 1','Gegner 2','Gegner 3'];
  for(i=0;i<total;i++){
    var isAI=o.aiOnly||i>0,pd=diffs[o.diff]||diffs.normal;
    G.players.push({id:i,team:(o.aiOnly?(i%2):(i===0?0:1)),ai:isAI?{every:pd.every,wt:pd.wt,wave:pd.wave+(o.aiOnly?0:0),grow:pd.grow,mult:pd.mult,exp:pd.exp,gasw:pd.gasw,tgt:pd.wave,atk:false,wv:0,army:[],next:0,lastBuild:0,diff:o.diff}:null,
      res:[o.startM||100,0],col:cols[i],name:o.aiOnly?('KI '+(i+1)):names[i],mult:isAI?pd.mult:1,stats:{built:0,made:0,killed:0,lost:0,mm:0,mg:0},defeated:false,start:M.starts[i]});
  }
  M.res.forEach(function(r){
    if(r.k==='mineral'){var e=addRaw(G,-1,'mineral',(r.tx+.5)*T,(r.ty+.5)*T);e.tx=r.tx;e.ty=r.ty;e.amt=1500;e.hp=1;e.maxhp=1;rectOf(e,1,1);e.bw=1;e.bh=1;e.vr=Math.floor(G.rng()*3);G.bl[r.ty*N+r.tx]|=2}
    else{var g=addRaw(G,-1,'geyser',(r.tx+1)*T,(r.ty+1)*T);g.tx=r.tx;g.ty=r.ty;g.amt=2500;g.hp=1;g.maxhp=1;rectOf(g,2,2);g.bw=2;g.bh=2;for(var u=0;u<2;u++)for(var w=0;w<2;w++)G.bl[(r.ty+w)*N+r.tx+u]|=2}
  });
  G.players.forEach(function(p){
    var s=p.start,hq=makeBuilding(G,p.id,'hq',s.tx,s.ty,true);
    for(var j=0;j<4;j++){var w=addUnit(G,p.id,'worker',hq.x+(j-1.5)*26,hq.y+4*T/2+12);var n=findNode(G,w,'mineral');if(n)w.ord={t:'gather',id:n.id}}
    p.hq=hq.id;
  });
  updateFog(G,true);
  return G;
}
function addRaw(G,o,k,x,y){var e={id:G.nid++,o:o,k:k,x:x,y:y,px:x,py:y,hp:1,f:0,tf:0,cd:0,ord:null,path:null,pi:0,dead:false};G.ents.push(e);G.byId[e.id]=e;return e}
function rectOf(e,w,h){e.x0=e.tx*T;e.y0=e.ty*T;e.x1=(e.tx+w)*T;e.y1=(e.ty+h)*T}
function addUnit(G,o,k,x,y){var d=DEF[k],e=addRaw(G,o,k,x,y);e.hp=e.maxhp=d.hp;e.r=d.r;e.f=G.rng()*6.28;e.tf=e.f;e.carry=0;e.ct=0;e.tgt=0;G.players[o]&&G.players[o].stats.made++;return e}
function makeBuilding(G,o,k,tx,ty,done){
  var d=DEF[k],e=addRaw(G,o,k,(tx+d.w/2)*T,(ty+d.h/2)*T);e.b=1;e.tx=tx;e.ty=ty;e.bw=d.w;e.bh=d.h;rectOf(e,d.w,d.h);e.maxhp=d.hp;e.done=!!done;e.prog=0;e.hp=done?d.hp:Math.round(d.hp*.1);e.queue=[];e.rally=null;e.r=Math.max(d.w,d.h)*T/2;
  if(k!=='refinery')for(var u=0;u<d.w;u++)for(var w=0;w<d.h;w++)G.bl[(ty+w)*N+tx+u]|=2;
  if(k==='refinery'){for(var i=0;i<G.ents.length;i++){var g=G.ents[i];if(g.k==='geyser'&&g.tx===tx&&g.ty===ty){e.gey=g.id;g.ref=e.id}}}
  e.f=0;if(done&&G.players[o])G.players[o].stats.built++;return e;
}
/* ---------- Hilfsfunktionen ---------- */
function isEnemy(G,a,b){return a>=0&&b>=0&&G.players[a].team!==G.players[b].team}
function edgeDist(a,b){
  if(b.b||b.k==='mineral'||b.k==='geyser'){var dx=Math.max(b.x0-a.x,0,a.x-b.x1),dy=Math.max(b.y0-a.y,0,a.y-b.y1);return Math.hypot(dx,dy)-(a.r||0)}
  return Math.hypot(a.x-b.x,a.y-b.y)-(a.r||0)-(b.r||0);
}
function rr(e){return e.r||DEF[e.k]&&DEF[e.k].r||0}
function nodeOf(G,n){return n.k==='refinery'?G.byId[n.gey]:n}
function supply(G,p){var c=G.supc[p];if(c&&c.t===G.tick)return c;var used=0,cap=0,i,e;
  for(i=0;i<G.ents.length;i++){e=G.ents[i];if(e.o!==p||e.dead)continue;var d=DEF[e.k];if(!d)continue;
    if(e.b){if(e.done&&d.prov)cap+=d.prov;if(e.queue)for(var j=0;j<e.queue.length;j++)used+=DEF[e.queue[j].k].sup}else used+=d.sup}
  c={t:G.tick,used:used,cap:Math.min(MAXSUP,cap)};G.supc[p]=c;return c}
function hasBuilding(G,p,k){for(var i=0;i<G.ents.length;i++){var e=G.ents[i];if(e.o===p&&e.k===k&&e.done&&!e.dead)return true}return false}
function reqOk(G,p,k){var d=DEF[k];return !d.req||hasBuilding(G,p,d.req)}
function canPlace(G,k,tx,ty,p,opt){
  var d=DEF[k],i,j;opt=opt||{};
  if(tx<0||ty<0||tx+d.w>N||ty+d.h>N)return false;
  var onGey=null;
  if(k==='refinery'){for(i=0;i<G.ents.length;i++){var g=G.ents[i];if(g.k==='geyser'&&g.tx===tx&&g.ty===ty&&!g.ref&&!g.dead&&g.amt>0)onGey=g}if(!onGey)return false;return true}
  var m=opt.margin||0;
  for(j=-m;j<d.h+m;j++)for(i=-m;i<d.w+m;i++){var x=tx+i,y=ty+j;if(x<0||y<0||x>=N||y>=N)return false;if(G.bl[y*N+x])return false}
  if(k==='hq'){for(i=0;i<G.ents.length;i++){var r=G.ents[i];if(r.k==='mineral'||r.k==='geyser'){var dx=Math.max(tx*T-r.x,0,r.x-(tx+d.w)*T),dy=Math.max(ty*T-r.y,0,r.y-(ty+d.h)*T);if(Math.hypot(dx,dy)<3*T)return false}}}
  if(opt.units){for(i=0;i<G.ents.length;i++){var u=G.ents[i];if(u.b||u.o<0||u.dead)continue;if(u.x>tx*T-u.r&&u.x<(tx+d.w)*T+u.r&&u.y>ty*T-u.r&&u.y<(ty+d.h)*T+u.r&&!(opt.ign&&opt.ign.indexOf(u.id)>=0))return false}}
  return true;
}
/* ---------- Wegfindung ---------- */
var AS={g:new Float32Array(N*N),par:new Int32Array(N*N),st:new Uint32Array(N*N),cl:new Uint32Array(N*N),stamp:0};
var DX=[1,-1,0,0,1,1,-1,-1],DY=[0,0,1,-1,1,-1,1,-1];
function astar(G,s,g){
  var st=++AS.stamp,bl=G.bl,gx=g%N,gy=(g/N)|0,hf=[],hi=[],best=s,bh=1e9,exp=0;
  function h(i){var dx=Math.abs(i%N-gx),dy=Math.abs(((i/N)|0)-gy);return (dx+dy)+(1.414-2)*Math.min(dx,dy)}
  function push(i,f){var n=hf.length;hf.push(f);hi.push(i);while(n>0){var p=(n-1)>>1;if(hf[p]<=f)break;hf[n]=hf[p];hi[n]=hi[p];n=p}hf[n]=f;hi[n]=i}
  function pop(){var top=hi[0],lf=hf.pop(),li=hi.pop(),n=hf.length;if(n>0){var i=0;while(true){var c=2*i+1;if(c>=n)break;if(c+1<n&&hf[c+1]<hf[c])c++;if(hf[c]>=lf)break;hf[i]=hf[c];hi[i]=hi[c];i=c}hf[i]=lf;hi[i]=li}return top}
  AS.g[s]=0;AS.par[s]=-1;AS.st[s]=st;push(s,h(s));
  while(hf.length&&exp<6000){
    var cur=pop();if(AS.cl[cur]===st)continue;AS.cl[cur]=st;exp++;
    if(cur===g){best=g;break}
    var hh=h(cur);if(hh<bh){bh=hh;best=cur}
    var cx=cur%N,cy=(cur/N)|0;
    for(var d=0;d<8;d++){
      var nx=cx+DX[d],ny=cy+DY[d];if(nx<0||ny<0||nx>=N||ny>=N)continue;var ni=ny*N+nx;if(bl[ni])continue;
      if(d>=4&&(bl[cy*N+nx]||bl[ny*N+cx]))continue;
      var ng=AS.g[cur]+(d<4?1:1.414);
      if(AS.st[ni]!==st||ng<AS.g[ni]){AS.st[ni]=st;AS.g[ni]=ng;AS.par[ni]=cur;push(ni,ng+h(ni)*1.05)}
    }
  }
  var out=[],c=best;while(c>=0){out.push(c);c=AS.par[c]}out.reverse();return {path:out,reached:best===g};
}
function los(G,ax,ay,bx,by,r){
  var dx=bx-ax,dy=by-ay,l=Math.hypot(dx,dy),n=Math.ceil(l/8),bl=G.bl,nx=-dy/(l||1)*r,ny=dx/(l||1)*r;
  for(var i=0;i<=n;i++){var x=ax+dx*i/n,y=ay+dy*i/n;
    if(bl[((y/T)|0)*N+((x/T)|0)])return false;
    if(r>0){if(bl[(((y+ny)/T)|0)*N+(((x+nx)/T)|0)]||bl[(((y-ny)/T)|0)*N+(((x-nx)/T)|0)])return false}}
  return true;
}
function nearestFree(G,tx,ty,fx,fy){
  tx=Math.max(0,Math.min(N-1,tx));ty=Math.max(0,Math.min(N-1,ty));
  if(!G.bl[ty*N+tx])return ty*N+tx;
  var best=-1,bd=1e9;
  for(var r=1;r<=12&&best<0;r++){
    for(var dy=-r;dy<=r;dy++)for(var dx=-r;dx<=r;dx++){if(Math.max(Math.abs(dx),Math.abs(dy))!==r)continue;var x=tx+dx,y=ty+dy;if(x<0||y<0||x>=N||y>=N||G.bl[y*N+x])continue;
      var d=Math.hypot((x+.5)*T-fx,(y+.5)*T-fy);if(d<bd){bd=d;best=y*N+x}}
  }
  return best;
}
function setPath(G,e,x,y){
  var sx=Math.max(0,Math.min(N-1,(e.x/T)|0)),sy=Math.max(0,Math.min(N-1,(e.y/T)|0)),s=sy*N+sx;
  if(G.bl[s]){var f=nearestFree(G,sx,sy,e.x,e.y);if(f<0){e.path=null;return false}s=f}
  var gx=Math.max(0,Math.min(N-1,(x/T)|0)),gy=Math.max(0,Math.min(N-1,(y/T)|0)),g=nearestFree(G,gx,gy,e.x,e.y);
  if(g<0){e.path=null;return false}
  var pr=astar(G,s,g),pts=pr.path.map(function(i){return {x:(i%N+.5)*T,y:((i/N)|0)*T+T/2}}),out=[],cx=e.x,cy=e.y,i=0,rad=Math.min(DEF[e.k].r,11)*.9;
  if(pts.length<=1&&!pr.reached&&Math.hypot(pts[0].x-e.x,pts[0].y-e.y)<8){e.path=null;return false}
  while(i<pts.length){var j=pts.length-1;while(j>i&&!los(G,cx,cy,pts[j].x,pts[j].y,rad))j--;out.push(pts[j]);cx=pts[j].x;cy=pts[j].y;i=j+1}
  var gt=(gy*N+gx)===g&&pr.reached;
  if(gt&&out.length){var last=out[out.length-1];if(los(G,out.length>1?out[out.length-2].x:e.x,out.length>1?out[out.length-2].y:e.y,x,y,rad)){last.x=x;last.y=y}}
  e.path=out;e.pi=0;e.stuck=0;e.lx=e.x;e.ly=e.y;e.pt=G.tick;return true;
}
function walk(G,e,d,mult){
  var wp=e.path[e.pi];if(!wp)return 'arrived';
  var sp=d.spd/TK*(mult||1),dx=wp.x-e.x,dy=wp.y-e.y,dist=Math.hypot(dx,dy);
  if(dist<=sp+.01){e.x=wp.x;e.y=wp.y;e.pi++;if(e.pi>=e.path.length){e.path=null;return 'arrived'}}
  else{e.x+=dx/dist*sp;e.y+=dy/dist*sp}
  var ta=Math.atan2(dy,dx),df=ta-e.f;while(df>Math.PI)df-=6.2832;while(df<-Math.PI)df+=6.2832;e.f+=Math.max(-.35,Math.min(.35,df));
  if(((G.tick-e.pt)%12)===0&&G.tick!==e.pt){var moved=Math.hypot(e.x-e.lx,e.y-e.ly);e.lx=e.x;e.ly=e.y;
    if(moved<sp*12*.3){e.stuck++;if(e.stuck>=3){return 'stuck'}}else e.stuck=0}
  return 'moving';
}
/* Ziel erreichen (mit Neuplanung bei Hängenbleiben) */
function goTo(G,e,d,x,y,slack){
  if(!e.path){if(!setPath(G,e,x,y))return 'fail';e.rp=e.rp||0}
  var r=walk(G,e,d);
  if(r==='stuck'){e.rp=(e.rp||0)+1;e.path=null;if(e.rp>3||Math.hypot(e.x-x,e.y-y)<(slack||50)){e.rp=0;return 'arrived'}}
  if(r==='arrived')e.rp=0;
  return r;
}
function moveToEnt(G,e,d,t){
  if(!e.path||(G.tick+e.id)%25===0&&!t.b&&t.k!=='mineral'){if(!setPath(G,e,t.x,t.y)){return 'fail'}}
  var r=walk(G,e,d);if(r==='stuck'){e.path=null;e.rp=(e.rp||0)+1}
  if(r==='arrived')e.path=null;return r;
}
function resolveTerrain(G,e){
  var r=e.r||DEF[e.k].r,x0=Math.floor((e.x-r)/T),x1=Math.floor((e.x+r)/T),y0=Math.floor((e.y-r)/T),y1=Math.floor((e.y+r)/T);
  for(var ty=y0;ty<=y1;ty++)for(var tx=x0;tx<=x1;tx++){
    if(tx<0||ty<0||tx>=N||ty>=N){continue}
    if(!G.bl[ty*N+tx])continue;
    var cx=Math.max(tx*T,Math.min(e.x,tx*T+T)),cy=Math.max(ty*T,Math.min(e.y,ty*T+T)),dx=e.x-cx,dy=e.y-cy,dd=Math.hypot(dx,dy);
    if(dd<r){
      if(dd>.001){e.x+=dx/dd*(r-dd);e.y+=dy/dd*(r-dd)}
      else{var l=e.x-tx*T,rr2=tx*T+T-e.x,t2=e.y-ty*T,b2=ty*T+T-e.y,m=Math.min(l,rr2,t2,b2);if(m===l)e.x=tx*T-r;else if(m===rr2)e.x=tx*T+T+r;else if(m===t2)e.y=ty*T-r;else e.y=ty*T+T+r}
    }
  }
  e.x=Math.max(r,Math.min(N*T-r,e.x));e.y=Math.max(r,Math.min(N*T-r,e.y));
}
/* ---------- Schaden ---------- */
function damage(G,t,amt,src){
  if(t.dead)return;var d=DEF[t.k],red=Math.max(1,amt-(d.arm||0));
  t.hp-=red;t.hit=G.tick;
  if(t.o>=0&&src&&src.o>=0&&G.tick-(G.alerts[t.o]||-999)>200){G.alerts[t.o]=G.tick;G.ev.push({t:'alert',o:t.o,x:t.x,y:t.y})}
  if(t.hp<=0)kill(G,t,src);
  else if(!t.b&&t.o>=0&&!t.ord&&d.dmg&&!d.worker&&src&&!src.dead)t.tgt=src.id;
}
function kill(G,t,src){
  if(t.dead)return;t.dead=true;
  if(t.b&&t.k!=='refinery')for(var u=0;u<t.bw;u++)for(var w=0;w<t.bh;w++)G.bl[(t.ty+w)*N+t.tx+u]&=~2;
  if(t.k==='refinery'&&t.gey){var g=G.byId[t.gey];if(g)g.ref=0}
  if(t.k==='mineral')G.bl[t.ty*N+t.tx]&=~2;
  if(t.o>=0&&G.players[t.o]){G.players[t.o].stats.lost++;if(t.queue)t.queue.forEach(function(q){G.players[t.o].res[0]+=DEF[q.k].cost[0];G.players[t.o].res[1]+=DEF[q.k].cost[1]})}
  if(src&&src.o>=0&&G.players[src.o]&&t.o>=0)G.players[src.o].stats.killed++;
  G.ev.push({t:'die',k:t.k,x:t.x,y:t.y,o:t.o,b:t.b?1:0,r:t.r||14});
}
function fire(G,e,d,t){
  e.cd=Math.round(d.cd*TK);e.atk=G.tick;e.tf=Math.atan2(t.y-e.y,t.x-e.x);if(!e.b)e.f=e.tf;
  var dmg=d.dmg,tc=DEF[t.k];if(d.vsA&&tc&&tc.cls==='armored')dmg*=d.vsA;
  G.ev.push({t:'shot',k:e.k,x:e.x+Math.cos(e.tf)*(e.r||12),y:e.y+Math.sin(e.tf)*(e.r||12),tx:t.x,ty:t.y,o:e.o,id:e.id});
  if(d.spl){
    for(var i=0;i<G.ents.length;i++){var o=G.ents[i];if(o.dead||o.o<0||!isEnemy(G,e.o,o.o)||o.k==='mineral')continue;
      var dd=Math.hypot(o.x-t.x,o.y-t.y)-(o.r||0);if(dd<d.spl)damage(G,o,dmg*(1-Math.max(0,dd)/d.spl*.5),e)}
    G.ev.push({t:'boom',x:t.x,y:t.y,s:d.spl});
  }else damage(G,t,dmg,e);
  G.ev.push({t:'hit',x:t.x,y:t.y,k:e.k});
}
function findTarget(G,e,d){
  var rad=Math.max(d.rng+60,d.sight*.85),best=null,bs=1e9;
  for(var i=0;i<G.ents.length;i++){var o=G.ents[i];
    if(o.dead||o.o<0||!isEnemy(G,e.o,o.o))continue;
    var ed=edgeDist(e,o);if(ed>rad)continue;
    var od=DEF[o.k],sc=ed;if(od.dmg&&!od.worker)sc-=70;else if(o.b)sc+=90;else if(od.worker)sc+=0;
    if(!o.b&&od.heal)sc+=10;
    if(sc<bs){bs=sc;best=o}
  }
  return best;
}
function findNode(G,e,kind,excl){
  var best=null,bs=1e9,hq=null,i,o;
  for(i=0;i<G.ents.length;i++){o=G.ents[i];if(o.dead||o.o!==e.o||o.k!=='hq'||!o.done)continue;var dd=Math.hypot(o.x-e.x,o.y-e.y);if(!hq||dd<hq.d)hq={e:o,d:dd}}
  var ox=hq?hq.e.x:e.x,oy=hq?hq.e.y:e.y;
  for(i=0;i<G.ents.length;i++){o=G.ents[i];if(o===excl||o.dead)continue;
    var ok=false,nd=null;
    if(kind==='mineral'&&o.k==='mineral'&&o.amt>0){ok=true;nd=o}
    else if(kind==='gas'&&o.k==='refinery'&&o.o===e.o&&o.done){nd=G.byId[o.gey];ok=nd&&nd.amt>0}
    if(!ok)continue;
    var d1=Math.hypot(o.x-ox,o.y-oy);if(d1>720)continue;
    var sc=d1+Math.hypot(o.x-e.x,o.y-e.y)*.5+(o.mc||0)*140;
    if(sc<bs){bs=sc;best=o}
  }
  return best;
}
function nearestHQ(G,e){var b=null,bd=1e9;for(var i=0;i<G.ents.length;i++){var o=G.ents[i];if(o.dead||o.o!==e.o||o.k!=='hq'||!o.done)continue;var d=Math.hypot(o.x-e.x,o.y-e.y);if(d<bd){bd=d;b=o}}return b}
/* ---------- Einheiten-Logik ---------- */
function engage(G,e,d,t,chase){
  var ed=edgeDist(e,t);
  if(ed<=d.rng){
    e.path=null;var ta=Math.atan2(t.y-e.y,t.x-e.x);e.tf=ta;
    var df=ta-e.f;while(df>Math.PI)df-=6.2832;while(df<-Math.PI)df+=6.2832;e.f+=Math.max(-.3,Math.min(.3,df));
    if(e.cd<=0&&Math.abs(df)<.8)fire(G,e,d,t);
    return true;
  }
  if(!chase)return false;
  if(!e.path||(G.tick+e.id)%12===0){if(!setPath(G,e,t.x,t.y))return false}
  var r=walk(G,e,d);if(r==='stuck'||r==='arrived')e.path=null;
  return true;
}
function healTick(G,e,d){
  var best=null,bd=1e9;
  for(var i=0;i<G.ents.length;i++){var o=G.ents[i];if(o.dead||o.b||o.o!==e.o&&!(o.o>=0&&!isEnemy(G,e.o,o.o))||!DEF[o.k]||!DEF[o.k].bio||o===e||o.hp>=o.maxhp)continue;
    var ed=edgeDist(e,o);if(ed<=d.rng&&ed<bd){bd=ed;best=o}}
  if(best){best.hp=Math.min(best.maxhp,best.hp+d.heal/TK);e.healing=G.tick;if(G.tick%8===0)G.ev.push({t:'heal',x:best.x,y:best.y});e.tf=Math.atan2(best.y-e.y,best.x-e.x);return best}
  return null;
}
function stepUnit(G,e,d){
  if(e.cd>0)e.cd--;
  var o=e.ord,i,t;
  if(d.heal){var hb=healTick(G,e,d);if(hb&&(!o||o.auto)){e.path=null;return}}
  var canFight=d.dmg>0&&(!d.worker||(o&&(o.t==='attack'||o.t==='amove')));
  var combat=false;
  if(o&&o.t==='attack'){
    t=G.byId[o.id];if(!t||t.dead||!isEnemy(G,e.o,t.o)){e.ord=o=null}else combat=engage(G,e,d,t,true);
  }else if(canFight&&(!o||o.t==='amove'||o.t==='hold')){
    t=e.tgt?G.byId[e.tgt]:null;if(t&&(t.dead||!isEnemy(G,e.o,t.o)||edgeDist(e,t)>d.sight+40)){t=null;e.tgt=0}
    if(!t&&((G.tick+e.id)&3)===0){t=findTarget(G,e,d);e.tgt=t?t.id:0}
    if(t)combat=engage(G,e,d,t,!(o&&o.t==='hold'));
  }
  if(combat)return;
  e.building=false;
  if(!o){
    if(d.heal&&((G.tick+e.id)%10===0)){
      var bt=null,bd=1e9;
      for(i=0;i<G.ents.length;i++){var a=G.ents[i];if(a.dead||a.b||a===e||a.o!==e.o||!DEF[a.k].dmg||DEF[a.k].worker)continue;var dd=Math.hypot(a.x-e.x,a.y-e.y)-(a.hp<a.maxhp?300:0);if(dd<bd&&dd<420){bd=dd;bt=a}}
      if(bt&&Math.hypot(bt.x-e.x,bt.y-e.y)>60){e.ord={t:'move',x:bt.x,y:bt.y,auto:1}}
    }
    return;
  }
  switch(o.t){
  case 'move':case 'amove':{
    var r=goTo(G,e,d,o.x,o.y,o.t==='amove'?60:30);
    if(r==='arrived'||r==='fail'){e.ord=null;e.path=null}
    break}
  case 'gather':{
    var n=G.byId[o.id],node=n&&!n.dead?nodeOf(G,n):null;
    if(o.s===undefined)o.s=e.carry>0?2:0;
    if(o.s===0){
      if(!n||n.dead||!node||node.amt<=0||(n.k==='refinery'&&!n.done)){var nn=findNode(G,e,o.kind||(n&&n.k==='refinery'?'gas':'mineral'),n);if(!nn){e.ord=null;e.path=null;return}o.id=nn.id;e.path=null;return}
      o.kind=n.k==='refinery'?'gas':'mineral';
      if(edgeDist(e,n)<=18){
        var cap=n.k==='mineral'?2:3;
        if((node.mc||0)>=cap){var alt=findNode(G,e,o.kind,n);if(alt&&(alt.mc||0)<cap){o.id=alt.id;e.path=null}return}
        o.s=1;e.gt=n.k==='mineral'?34:42;e.mining=true;e.path=null;e.f=Math.atan2(n.y-e.y,n.x-e.x);return}
      var rr0=moveToEnt(G,e,d,n);if(rr0==='fail'){e.ord=null}
    }else if(o.s===1){
      e.gt--;if(n&&!n.dead)e.f=Math.atan2(n.y-e.y,n.x-e.x);
      if(!n||n.dead||!node||node.amt<=0){e.mining=false;o.s=0;return}
      if(e.gt<=0){var take=Math.min(node.amt,n.k==='mineral'?5:4);node.amt-=take;e.carry=take;e.ct=n.k==='mineral'?0:1;e.mining=false;o.s=2;e.path=null;
        if(n.k==='mineral'&&node.amt<=0)kill(G,n)}
    }else{
      var hq=nearestHQ(G,e);if(!hq){e.ord=null;return}
      if(edgeDist(e,hq)<=18){var P=G.players[e.o];P.res[e.ct]+=e.carry*P.mult;P.stats[e.ct?'mg':'mm']+=e.carry;e.carry=0;o.s=0;e.path=null;G.ev.push({t:'cash',x:e.x,y:e.y,c:e.ct})}
      else if(moveToEnt(G,e,d,hq)==='fail')e.ord=null;
    }
    break}
  case 'build':{
    var bd2=DEF[o.k];
    if(!o.bid){
      var cx=(o.tx+bd2.w/2)*T,cy=(o.ty+bd2.h/2)*T,dx=Math.max(o.tx*T-e.x,0,e.x-(o.tx+bd2.w)*T),dy=Math.max(o.ty*T-e.y,0,e.y-(o.ty+bd2.h)*T);
      if(Math.hypot(dx,dy)<=e.r+10){
        var P2=G.players[e.o];
        if(!canPlace(G,o.k,o.tx,o.ty,e.o)){G.ev.push({t:'fail',o:e.o,m:'Hier kann nicht gebaut werden'});e.ord=null;return}
        if(P2.res[0]<bd2.cost[0]||P2.res[1]<bd2.cost[1]){G.ev.push({t:'fail',o:e.o,m:'Nicht genug Rohstoffe'});e.ord=null;return}
        P2.res[0]-=bd2.cost[0];P2.res[1]-=bd2.cost[1];
        var nb=makeBuilding(G,e.o,o.k,o.tx,o.ty,false);o.bid=nb.id;G.ev.push({t:'place',x:nb.x,y:nb.y,o:e.o})}
      else{var rb=goTo(G,e,d,cx,cy,40);if(rb==='fail')e.ord=null}
    }else{
      var b=G.byId[o.bid];
      if(!b||b.dead){e.ord=null;e.building=false;return}
      if(b.done){e.building=false;e.ord=(b.k==='refinery'&&G.byId[b.gey])?{t:'gather',id:b.id}:null;e.path=null;return}
      if(edgeDist(e,b)<=14){e.path=null;e.building=true;e.f=Math.atan2(b.y-e.y,b.x-e.x);var tot=DEF[b.k].bt*TK;
        if(!(b.bw&&b.work===G.tick)){b.work=G.tick;b.prog++;b.hp=Math.min(b.maxhp,b.hp+(b.maxhp*.9)/tot);
          if(b.prog>=tot){b.done=true;b.hp=b.maxhp;G.players[b.o].stats.built++;G.ev.push({t:'built',x:b.x,y:b.y,o:b.o,k:b.k})}}}
      else if(moveToEnt(G,e,d,b)==='fail')e.ord=null;
    }
    break}
  }
}
function spawnPos(G,b,r){
  var cx=b.x,cy=b.y,rad=Math.max(b.bw,b.bh)*T/2+r+4,a0=b.rally?Math.atan2(b.rally.y-cy,b.rally.x-cx):Math.PI/2;
  for(var i=0;i<24;i++){var a=a0+((i&1)?1:-1)*Math.ceil(i/2)*.3,x=cx+Math.cos(a)*rad*(b.bw===b.bh?1.0:1.0),y=cy+Math.sin(a)*rad,tx=(x/T)|0,ty=(y/T)|0;
    if(tx>=0&&ty>=0&&tx<N&&ty<N&&!G.bl[ty*N+tx])return {x:x,y:y}}
  return {x:cx,y:cy+rad};
}
function stepBuilding(G,e,d){
  if(e.cd>0)e.cd--;
  if(!e.done)return;
  if(d.dmg){/* Turm */
    var t=e.tgt?G.byId[e.tgt]:null;if(t&&(t.dead||edgeDist(e,t)>d.rng+30)){t=null;e.tgt=0}
    if(!t&&((G.tick+e.id)&3)===0){t=findTarget(G,e,{rng:d.rng,sight:d.rng});e.tgt=t?t.id:0}
    if(t&&edgeDist(e,t)<=d.rng){e.tf=Math.atan2(t.y-e.y,t.x-e.x);if(e.cd<=0)fire(G,e,d,t)}
  }
  if(e.queue.length){
    var q=e.queue[0];q.left--;
    if(q.left<=0){
      e.queue.shift();var ud=DEF[q.k],sp=spawnPos(G,e,ud.r),u=addUnit(G,e.o,q.k,sp.x,sp.y);G.ev.push({t:'spawn',x:u.x,y:u.y,o:e.o,k:q.k});
      var rl=e.rally;
      if(rl&&rl.id&&G.byId[rl.id]&&!G.byId[rl.id].dead&&ud.worker){u.ord={t:'gather',id:rl.id}}
      else if(rl)u.ord={t:'move',x:rl.x+(G.rng()-.5)*50,y:rl.y+(G.rng()-.5)*50};
      else if(ud.worker){var nn=findNode(G,u,'mineral');if(nn)u.ord={t:'gather',id:nn.id}}
    }
  }
}
/* ---------- Befehle ---------- */
function cmd(G,p,c){
  var ents=(c.ids||[]).map(function(id){return G.byId[id]}).filter(function(e){return e&&!e.dead&&e.o===p});
  var units=ents.filter(function(e){return !e.b});
  function spread(i,n){if(n<2)return [0,0];var cols=Math.ceil(Math.sqrt(n)),row=Math.floor(i/cols),col=i%cols;return [(col-(cols-1)/2)*24,(row-(Math.ceil(n/cols)-1)/2)*24]}
  switch(c.a){
  case 'move':case 'amove':
    units.forEach(function(e,i){var s=spread(i,units.length);e.ord={t:c.a,x:Math.max(10,Math.min(N*T-10,c.x+s[0])),y:Math.max(10,Math.min(N*T-10,c.y+s[1]))};e.path=null;e.tgt=0;e.mining=false;e.rp=0});break;
  case 'stop':units.forEach(function(e){e.ord=null;e.path=null;e.tgt=0;e.mining=false});break;
  case 'hold':units.forEach(function(e){e.ord={t:'hold'};e.path=null;e.mining=false});break;
  case 'attack':{var t=G.byId[c.t];if(!t||t.dead)break;units.forEach(function(e){if(DEF[e.k].dmg||DEF[e.k].worker){e.ord={t:'attack',id:t.id};e.path=null;e.mining=false}});break}
  case 'gather':{var n=G.byId[c.t];if(!n||n.dead)break;units.forEach(function(e){if(DEF[e.k].worker){e.ord={t:'gather',id:n.id};e.path=null;e.mining=false;if(e.carry&&(e.ct===(n.k==='mineral'?0:1)));}})}break;
  case 'repair':break;
  case 'build':{
    var d=DEF[c.k];if(!d||!d.b)break;var ws=units.filter(function(e){return DEF[e.k].worker});if(!ws.length)break;
    if(!reqOk(G,p,c.k)){G.ev.push({t:'fail',o:p,m:'Benötigt: '+DEF[d.req].n});break}
    var P=G.players[p];if(P.res[0]<d.cost[0]||P.res[1]<d.cost[1]){G.ev.push({t:'fail',o:p,m:'Nicht genug Rohstoffe'});break}
    if(!canPlace(G,c.k,c.tx,c.ty,p,{units:true,ign:ws.map(function(w){return w.id})})){G.ev.push({t:'fail',o:p,m:'Hier kann nicht gebaut werden'});break}
    var w0=ws.sort(function(a,b){return Math.hypot(a.x-(c.tx+d.w/2)*T,a.y-(c.ty+d.h/2)*T)-Math.hypot(b.x-(c.tx+d.w/2)*T,b.y-(c.ty+d.h/2)*T)})[0];
    w0.ord={t:'build',k:c.k,tx:c.tx,ty:c.ty};w0.path=null;w0.mining=false;if(w0.carry&&false)w0.carry=0;break}
  case 'resume':{var b=G.byId[c.t];if(!b||b.dead||b.done||b.o!==p)break;var w1=units.filter(function(e){return DEF[e.k].worker});if(w1.length){w1[0].ord={t:'build',k:b.k,tx:b.tx,ty:b.ty,bid:b.id};w1[0].path=null}break}
  case 'train':{
    var b2=G.byId[c.id];if(!b2||b2.dead||b2.o!==p||!b2.done)break;var ud=DEF[c.k];if(!ud||DEF[b2.k].trains.indexOf(c.k)<0)break;
    if(b2.queue.length>=5)break;
    if(!reqOk(G,p,c.k)){G.ev.push({t:'fail',o:p,m:'Benötigt: '+DEF[ud.req].n});break}
    var P3=G.players[p];if(P3.res[0]<ud.cost[0]||P3.res[1]<ud.cost[1]){G.ev.push({t:'fail',o:p,m:'Nicht genug Rohstoffe'});break}
    var sp=supply(G,p);if(sp.used+ud.sup>sp.cap){G.ev.push({t:'fail',o:p,m:'Mehr Versorgungsdepots nötig'});break}
    P3.res[0]-=ud.cost[0];P3.res[1]-=ud.cost[1];b2.queue.push({k:c.k,left:Math.round(ud.bt*TK),tot:Math.round(ud.bt*TK)});G.supc[p]=null;break}
  case 'cancel':{var b3=G.byId[c.id];if(!b3||b3.dead||b3.o!==p)break;
    if(!b3.done){/* Bau abbrechen: 75 % zurück */var dd=DEF[b3.k];G.players[p].res[0]+=Math.floor(dd.cost[0]*.75);G.players[p].res[1]+=Math.floor(dd.cost[1]*.75);b3.hp=0;kill(G,b3,null);break}
    var q=b3.queue[c.i==null?b3.queue.length-1:c.i];if(!q)break;b3.queue.splice(b3.queue.indexOf(q),1);var ud2=DEF[q.k];G.players[p].res[0]+=ud2.cost[0];G.players[p].res[1]+=ud2.cost[1];G.supc[p]=null;break}
  case 'rally':{var b4=G.byId[c.id];if(!b4||b4.dead||b4.o!==p||!b4.b)break;b4.rally={x:c.x,y:c.y,id:c.t||0};break}
  }
}
/* ---------- Sicht ---------- */
var CIRC={};function circ(r){if(CIRC[r])return CIRC[r];var a=[];for(var y=-r;y<=r;y++)for(var x=-r;x<=r;x++)if(x*x+y*y<=r*r+r)a.push([x,y]);return CIRC[r]=a}
function updateFog(G,force){
  if(!force&&G.tick%3)return;var v=G.vis,ex=G.expl,me=0;v.fill(0);
  for(var i=0;i<G.ents.length;i++){var e=G.ents[i];if(e.dead||e.o!==me)continue;var s=DEF[e.k];if(!s||(e.b&&!e.done))continue;
    var cx=(e.x/T)|0,cy=(e.y/T)|0,c=circ(Math.round(s.sight/T));
    for(var j=0;j<c.length;j++){var x=cx+c[j][0],y=cy+c[j][1];if(x>=0&&y>=0&&x<N&&y<N){v[y*N+x]=1;ex[y*N+x]=1}}}
}
/* ---------- Hauptschritt ---------- */
function step(G){
  if(G.over)return;
  G.tick++;
  var i,e,d;
  for(i=0;i<G.ents.length;i++){e=G.ents[i];e.px=e.x;e.py=e.y;if(e.mc)e.mc=0}
  for(i=0;i<G.ents.length;i++){e=G.ents[i];if(e.mining&&e.ord&&e.ord.t==='gather'){var n=G.byId[e.ord.id];if(n)n.mc=(n.mc||0)+1}}
  var len=G.ents.length;
  for(i=0;i<len;i++){e=G.ents[i];if(e.dead||e.o<0)continue;d=DEF[e.k];if(e.b)stepBuilding(G,e,d);else stepUnit(G,e,d)}
  /* Abstoßen */
  var cells=G.cells||(G.cells=new Array(64*64)),cn=0;for(i=0;i<cells.length;i++)if(cells[i])cells[i].length=0;
  var mob=[];
  for(i=0;i<G.ents.length;i++){e=G.ents[i];if(e.dead||e.b||e.o<0)continue;var ci=Math.min(63,(e.y/48)|0)*64+Math.min(63,(e.x/48)|0);(cells[ci]||(cells[ci]=[])).push(e);mob.push(e)}
  for(i=0;i<mob.length;i++){e=mob[i];var cx=Math.min(63,(e.x/48)|0),cy=Math.min(63,(e.y/48)|0),er=e.r;
    for(var yy=Math.max(0,cy-1);yy<=Math.min(63,cy+1);yy++)for(var xx=Math.max(0,cx-1);xx<=Math.min(63,cx+1);xx++){var c2=cells[yy*64+xx];if(!c2)continue;
      for(var j=0;j<c2.length;j++){var o=c2[j];if(o.id<=e.id)continue;
        if(e.ord&&o.ord&&e.ord.t==='gather'&&o.ord.t==='gather')continue;
        var dx=o.x-e.x,dy=o.y-e.y,dd=Math.hypot(dx,dy),mn=er+o.r-1;
        if(dd<mn){if(dd<.01){dx=G.rng()-.5;dy=G.rng()-.5;dd=Math.hypot(dx,dy)}
          var push=Math.min(3,(mn-dd)*.5),ew=(e.path||(e.ord&&e.ord.t!=='hold'&&e.ord.t!=='gather'))?(o.path?.5:.25):(o.path?.75:.5);
          var nx=dx/dd*push,ny=dy/dd*push;
          e.x-=nx*(1-ew)*2*.5*(ew<.5?2*ew:1)*1;e.y-=ny*(1-ew)*2*.5*(ew<.5?2*ew:1)*1;
          o.x+=nx*ew*2*.5;o.y+=ny*ew*2*.5}}}}
  for(i=0;i<mob.length;i++)resolveTerrain(G,mob[i]);
  /* Aufräumen */
  var dead=false;for(i=0;i<G.ents.length;i++)if(G.ents[i].dead){dead=true;break}
  if(dead){G.ents=G.ents.filter(function(x){if(x.dead){delete G.byId[x.id];return false}return true});G.supc=[]}
  for(i=0;i<G.players.length;i++){var P=G.players[i];if(P.ai)aiStep(G,P)}
  updateFog(G);
  if(G.tick%20===0){
    G.players.forEach(function(P){if(P.defeated)return;var alive=false;for(var k=0;k<G.ents.length;k++){var x=G.ents[k];if(x.o===P.id&&x.b&&!x.dead){alive=true;break}}if(!alive){P.defeated=true;G.ev.push({t:'defeat',o:P.id})}});
    var h=G.players[0];var teams={};G.players.forEach(function(P){if(!P.defeated)teams[P.team]=1});
    if(Object.keys(teams).length<=1){G.over={win:!h.defeated||G.players.every(function(P){return P.team===h.team||P.defeated}),tick:G.tick,team:Object.keys(teams)[0]|0}}
    else if(h.defeated&&!G.players[0].ai){G.over={win:false,tick:G.tick}}
  }
  if(G.ev.length>700)G.ev.splice(0,G.ev.length-500);
}
/* ---------- Computergegner ---------- */
function aiStep(G,P){
  var A=P.ai;if(G.tick<A.next||P.defeated)return;A.next=G.tick+A.every;
  var p=P.id,i,e,mine=[],workers=[],army=[],B={hq:[],depot:[],barracks:[],factory:[],refinery:[],turret:[]},Bt={hq:0,depot:0,barracks:0,factory:0,refinery:0,turret:0};
  for(i=0;i<G.ents.length;i++){e=G.ents[i];if(e.dead||e.o!==p)continue;
    if(e.b){Bt[e.k]++;if(e.done)B[e.k].push(e)}else if(DEF[e.k].worker)workers.push(e);else army.push(e)}
  var sup=supply(G,p),dif=A.diff||'normal',hq=B.hq[0];
  if(!hq){return}
  var builders=workers.filter(function(w){return w.ord&&w.ord.t==='build'}),pend=builders.length;
  var constructing=0;for(i=0;i<G.ents.length;i++){e=G.ents[i];if(e.o===p&&e.b&&!e.done&&!e.dead)constructing++}
  function builderWorker(){var b=null,bs=1e9;workers.forEach(function(w){if(w.ord&&w.ord.t==='build')return;var s=(w.carry?-0:0)+(w.ord?0:-50)+Math.hypot(w.x-hq.x,w.y-hq.y)*.01;if(s<bs){bs=s;b=w}});return b}
  function spot(k,near,rmin,rmax){
    var d=DEF[k],cx=near.x/T,cy=near.y/T;
    for(var r=rmin;r<=rmax;r+=1.5)for(var a=0;a<12;a++){
      var ang=(a*2.399+r*.7+G.rng()*.3),tx=Math.round(cx+Math.cos(ang)*r-d.w/2),ty=Math.round(cy+Math.sin(ang)*r-d.h/2);
      var okMin=true;for(var j=0;j<G.ents.length;j++){var m=G.ents[j];if(m.k==='mineral'&&Math.hypot(m.x/T-(tx+d.w/2),m.y/T-(ty+d.h/2))<7.5){okMin=false;break}}
      if(!okMin)continue;
      if(canPlace(G,k,tx,ty,p,{margin:1}))return {tx:tx,ty:ty}}
    return null;
  }
  function tryBuild(k,near,rmin,rmax){
    var d=DEF[k];if(P.res[0]<d.cost[0]||P.res[1]<d.cost[1]||!reqOk(G,p,k))return false;
    var w=builderWorker();if(!w)return false;var s=spot(k,near||hq,rmin||6,rmax||16);if(!s)return false;
    cmd(G,p,{a:'build',ids:[w.id],k:k,tx:s.tx,ty:s.ty});return true;
  }
  function tryRefinery(){
    if(P.res[0]<75)return false;
    var geys=G.ents.filter(function(g){return g.k==='geyser'&&!g.ref&&!g.dead&&g.amt>0&&Math.hypot(g.x-hq.x,g.y-hq.y)<420}).sort(function(a,b){return Math.hypot(a.x-hq.x,a.y-hq.y)-Math.hypot(b.x-hq.x,b.y-hq.y)});
    if(!geys.length)return false;var w=builderWorker();if(!w)return false;cmd(G,p,{a:'build',ids:[w.id],k:'refinery',tx:geys[0].tx,ty:geys[0].ty});return true;
  }
  /* Rohstoffe verteilen */
  var gasN={};workers.forEach(function(w){if(w.ord&&w.ord.t==='gather'){gasN[w.ord.id]=(gasN[w.ord.id]||0)+1}});
  B.refinery.forEach(function(r){var gey=G.byId[r.gey];if(!gey||gey.amt<=0)return;var want=A.gasw,have=gasN[r.id]||0;
    for(var k=have;k<want;k++){var c=workers.filter(function(w){return !w.ord||(w.ord.t==='gather'&&G.byId[w.ord.id]&&G.byId[w.ord.id].k==='mineral'&&!w.carry)}).sort(function(a,b){return Math.hypot(a.x-r.x,a.y-r.y)-Math.hypot(b.x-r.x,b.y-r.y)})[0];
      if(!c)break;c.ord={t:'gather',id:r.id};c.path=null;c.mining=false;gasN[r.id]=(gasN[r.id]||0)+1}});
  workers.forEach(function(w){if(!w.ord){var n=findNode(G,w,'mineral');if(n)w.ord={t:'gather',id:n.id}}});
  /* Arbeiter produzieren */
  var wt=A.wt*(Bt.hq>1?1.6:1);
  B.hq.forEach(function(h){if(workers.length+h.queue.length<wt&&h.queue.length<2&&P.res[0]>=50)cmd(G,p,{a:'train',id:h.id,k:'worker'})});
  /* Gebäude */
  var free=sup.cap-sup.used,nW=workers.length;
  if(pend<1){
    var did=false;
    if(!did&&free<=3+Bt.barracks*2+Bt.factory*2&&Bt.depot*8+10*Bt.hq<MAXSUP&&constructing<2&&(Bt.depot+Bt.hq)*8+2>=sup.cap-0){did=tryBuild('depot',hq,7,18)}
    if(!did&&Bt.barracks<1&&nW>=9)did=tryBuild('barracks',hq,6,16);
    if(!did&&Bt.refinery<1&&Bt.barracks>=1&&nW>=11)did=tryRefinery();
    if(!did&&Bt.factory<1&&B.barracks.length&&nW>=14&&P.res[1]>=100)did=tryBuild('factory',hq,6,16);
    if(!did&&Bt.barracks<2&&Bt.factory>=1&&nW>=15)did=tryBuild('barracks',hq,6,16);
    if(!did&&Bt.refinery<2&&Bt.barracks>=2)did=tryRefinery();
    if(!did&&A.exp&&Bt.hq<2&&nW>=A.wt-4&&P.res[0]>=420&&G.tick>20*60*(dif==='schwer'?3.5:5.5)){
      var sp=G.spots.filter(function(s){return !s.start&&canPlace(G,'hq',s.tx,s.ty,p,{})}).sort(function(a,b){return Math.hypot(a.tx*T-hq.x,a.ty*T-hq.y)-Math.hypot(b.tx*T-hq.x,b.ty*T-hq.y)})[0];
      if(sp&&Math.hypot(sp.tx*T-hq.x,sp.ty*T-hq.y)<1500){var w=builderWorker();if(w){cmd(G,p,{a:'build',ids:[w.id],k:'hq',tx:sp.tx,ty:sp.ty});did=true}}}
    if(!did&&Bt.barracks<3&&Bt.factory>=1&&P.res[0]>380&&dif!=='leicht')did=tryBuild('barracks',hq,6,16);
    if(!did&&Bt.factory<2&&Bt.barracks>=2&&P.res[0]>350&&P.res[1]>150&&dif!=='leicht')did=tryBuild('factory',hq,6,16);
    if(!did&&Bt.barracks<(dif==='schwer'?5:4)&&dif!=='leicht'&&P.res[0]>750)did=tryBuild('barracks',hq,6,18);
    if(!did&&Bt.turret<(dif==='leicht'?0:2+(dif==='schwer'?2:0))&&Bt.barracks>=1&&P.res[0]>450&&G.tick>20*60*6)did=tryBuild('turret',hq,8,14);
  }
  /* Einheiten */
  var armySup=0;army.forEach(function(u){armySup+=DEF[u.k].sup});
  B.barracks.forEach(function(b){
    if(b.queue.length>=2)return;
    if(!b.rally)b.rally={x:hq.x+(hq.x<N*T/2?1:-1)*190,y:hq.y+(hq.y<N*T/2?1:-1)*190,id:0};
    var r=G.rng(),k='trooper',nm=army.filter(function(u){return u.k==='medic'}).length,nr=army.filter(function(u){return u.k==='rocketeer'}).length,nt=army.length;
    if(B.factory.length&&P.res[1]>=25&&r<.35&&nr<nt*.4+1)k='rocketeer';
    else if(P.res[1]>=25&&nm<nt*.15&&r<.5&&nt>5)k='medic';
    if(P.res[0]>=DEF[k].cost[0]&&P.res[1]>=DEF[k].cost[1])cmd(G,p,{a:'train',id:b.id,k:k})});
  B.factory.forEach(function(b){if(b.queue.length>=1)return;if(!b.rally)b.rally={x:hq.x+(hq.x<N*T/2?1:-1)*220,y:hq.y+(hq.y<N*T/2?1:-1)*200,id:0};
    if(P.res[0]>=150&&P.res[1]>=100)cmd(G,p,{a:'train',id:b.id,k:'tank'})});
  /* Heer */
  var rallyX=hq.x+(hq.x<N*T/2?1:-1)*200,rallyY=hq.y+(hq.y<N*T/2?1:-1)*200;
  var threat=null;
  for(i=0;i<G.ents.length;i++){e=G.ents[i];if(e.dead||e.o<0||!isEnemy(G,p,e.o)||e.b)continue;
    for(var j=0;j<B.hq.length&&!threat;j++){if(Math.hypot(e.x-B.hq[j].x,e.y-B.hq[j].y)<620)threat=e}
    if(threat)break}
  var soldiers=army;
  if(threat&&!A.atk){soldiers.forEach(function(u){if(!u.ord||u.ord.auto||(u.ord.t==='move')||(u.ord.t==='amove'&&u.ord.def!==1)){u.ord={t:'amove',x:threat.x,y:threat.y,def:1};u.path=null}});A.def=true}
  else if(A.def&&!threat){A.def=false;soldiers.forEach(function(u){if(u.ord&&u.ord.def){u.ord={t:'move',x:rallyX+(G.rng()-.5)*120,y:rallyY+(G.rng()-.5)*120};u.path=null}})}
  var combatReady=armySup>=A.tgt&&!A.atk&&!threat;
  function enemyTarget(){var best=null,bd=1e9;for(var k=0;k<G.ents.length;k++){var x=G.ents[k];if(x.dead||x.o<0||!x.b||!isEnemy(G,p,x.o))continue;var dd=Math.hypot(x.x-hq.x,x.y-hq.y)-(x.k==='hq'?400:0);if(dd<bd){bd=dd;best=x}}return best}
  if(combatReady){var tg=enemyTarget();if(tg){A.atk=true;A.wv++;A.start=armySup;A.tgt=A.wave+A.grow*A.wv;soldiers.forEach(function(u){u.ord={t:'amove',x:tg.x,y:tg.y,atk:1};u.path=null});A.tx=tg}}
  else if(A.atk){
    var idle=soldiers.filter(function(u){return !u.ord||u.ord.t==='move'});
    var tg2=enemyTarget();
    if(!tg2){A.atk=false}
    else{
      var active=soldiers.filter(function(u){return u.ord&&u.ord.atk});
      var as=0;active.forEach(function(u){as+=DEF[u.k].sup});
      if(A.start&&as<A.start*.28&&active.length<6){A.atk=false;soldiers.forEach(function(u){u.ord={t:'move',x:rallyX,y:rallyY};u.path=null})}
      else{
        soldiers.forEach(function(u){if(!u.ord||(u.ord.t==='amove'&&u.ord.atk&&!u.path&&Math.hypot(u.ord.x-u.x,u.ord.y-u.y)<80)){u.ord={t:'amove',x:tg2.x,y:tg2.y,atk:1};u.path=null}});
        if(idle.length>=8&&idle.length*1>=armySup*.25)idle.forEach(function(u){u.ord={t:'amove',x:tg2.x,y:tg2.y,atk:1};u.path=null})}
    }
  }
}
root.RTS={T:T,TK:TK,N:N,DEF:DEF,UK:UK,BK:BK,MAXSUP:MAXSUP,newGame:newGame,step:step,cmd:cmd,canPlace:canPlace,supply:supply,reqOk:reqOk,isEnemy:isEnemy,edgeDist:edgeDist,findNode:findNode,hasBuilding:hasBuilding,genMap:genMap,rngf:rngf};
if(typeof module!=='undefined')module.exports=root.RTS;
})(typeof window!=='undefined'?window:globalThis);
