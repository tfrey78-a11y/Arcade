/* Minigolf: Bahnen, Physik und Computergegner. Welt 960 x 600. */
(function(root){
'use strict';
var R=8,HR=13,W=960,H=600,MAXV=860,SINKV=330,MAXSTR=10;
var ZF={grass:[150,.55],sand:[420,1.6],ice:[45,.12]};
function rc(x0,y0,x1,y1){return [[x0,y0],[x1,y0],[x1,y1],[x0,y1]]}
var C=[
{n:'Einstieg',par:2,rect:[80,200,880,400],start:[140,300],hole:[800,300]},
{n:'Um die Ecke',par:3,rect:[80,100,880,500],walls:[[440,100,480,360]],start:[150,300],hole:[800,300]},
{n:'Zickzack',par:4,rect:[60,80,900,520],walls:[[230,80,260,400],[440,200,470,520],[650,80,680,400]],start:[120,300],hole:[830,300]},
{n:'Sandfalle',par:3,rect:[80,150,880,450],zones:[{k:'sand',c:[480,300,95]},{k:'sand',c:[800,300,58]}],start:[140,300],hole:[800,300]},
{n:'Teich',par:3,rect:[80,100,880,500],zones:[{k:'water',r:[400,100,560,255]},{k:'water',r:[400,345,560,500]}],start:[150,300],hole:[810,300]},
{n:'Flipperhalle',par:3,rect:[80,100,880,500],bump:[[400,200,26],[400,400,26],[520,300,30],[640,190,24],[640,410,24],[740,300,20]],start:[140,300],hole:[825,300]},
{n:'Windmühle',par:4,rect:[80,140,880,460],walls:[[380,140,410,215],[380,385,410,460],[550,140,580,215],[550,385,580,460]],bars:[{c:[480,300],len:78,w:1.3,th:6}],start:[140,300],hole:[800,300]},
{n:'Eisbahn',par:4,rect:[80,100,880,500],zones:[{k:'ice',r:[80,100,880,500]}],walls:[[300,200,330,500],[600,100,630,400]],start:[140,450],hole:[820,200]},
{n:'Pendel',par:4,rect:[60,120,900,480],walls:[[300,120,330,230],[300,370,330,480],[620,120,650,230],[620,370,650,480]],sl:[{a:[290,300],b:[340,300],mv:[0,55],per:3.2,ph:0,th:8},{a:[610,300],b:[660,300],mv:[0,55],per:3.2,ph:3.14,th:8}],start:[120,300],hole:[840,300]},
{n:'Beamer',par:3,rect:[80,100,880,500],walls:[[450,100,480,500]],zones:[{k:'water',r:[250,180,410,225]},{k:'water',r:[250,375,410,420]}],tp:[{a:[330,300],b:[600,200]}],bump:[[700,330,24]],start:[140,300],hole:[810,420]},
{n:'Turbo',par:4,rect:[60,80,900,520],zones:[{k:'water',r:[400,80,520,230]},{k:'water',r:[400,370,520,520]},{k:'boost',r:[200,265,360,335],d:[1,0]},{k:'boost',r:[540,265,700,335],d:[1,0]}],bump:[[770,300,28]],start:[110,300],hole:[840,440]},
{n:'Labyrinth',par:5,rect:[60,60,900,540],walls:[[60,200,720,225],[240,380,900,405]],zones:[{k:'sand',c:[480,300,45]}],start:[850,480],hole:[110,110]},
{n:'Doppelmühle',par:5,rect:[60,120,900,480],walls:[[250,120,280,215],[250,385,280,480],[380,120,410,215],[380,385,410,480],[550,120,580,215],[550,385,580,480],[680,120,710,215],[680,385,710,480]],bars:[{c:[330,300],len:80,w:1.5,th:6},{c:[630,300],len:80,w:-1.8,th:6}],start:[110,300],hole:[840,300]},
{n:'Eis und Wasser',par:4,rect:[60,100,900,500],zones:[{k:'ice',r:[60,100,900,500]},{k:'water',r:[300,100,380,250]},{k:'water',r:[300,350,380,500]},{k:'water',r:[560,200,640,400]}],walls:[[760,100,790,230],[760,370,790,500]],start:[120,300],hole:[840,300]},
{n:'Flipper-Express',par:4,rect:[60,60,900,540],bump:[[250,180,24],[250,420,24],[350,300,26],[470,130,22],[470,470,22],[560,300,24],[660,190,24],[660,410,24],[760,300,22]],sl:[{a:[480,170],b:[480,260],mv:[70,0],per:4,ph:0,th:7},{a:[480,340],b:[480,430],mv:[-70,0],per:4,ph:0,th:7}],start:[110,300],hole:[850,300]},
{n:'Beam-Kammer',par:5,rect:[60,60,900,540],walls:[[300,60,330,400],[620,200,650,540],[740,340,880,350],[740,490,880,500],[740,340,750,500],[870,340,880,500]],zones:[{k:'water',r:[360,380,590,430]},{k:'sand',c:[480,250,60]}],bars:[{c:[480,300],len:70,w:1.1,th:6}],tp:[{a:[480,130],b:[800,420]}],bump:[[760,200,24]],start:[110,300],hole:[840,430]},
{n:'Die Schlange',par:6,rect:[40,60,920,540],walls:[[40,150,760,175],[200,250,920,275],[40,350,760,375],[200,450,920,475]],sl:[{a:[400,177],b:[400,205],mv:[90,0],per:5,ph:0,th:7},{a:[500,448],b:[500,420],mv:[-90,0],per:5,ph:1,th:7}],start:[90,105],hole:[870,507]},
{n:'Der Gipfel',par:6,rect:[40,60,920,540],walls:[[780,60,810,230],[780,370,810,540]],zones:[{k:'water',r:[420,60,500,250]},{k:'water',r:[420,350,500,540]},{k:'boost',r:[370,270,420,330],d:[1,0]},{k:'sand',r:[500,250,620,350]},{k:'ice',r:[620,60,780,540]},{k:'sand',c:[860,300,45]}],bars:[{c:[250,300],len:90,w:1.6,th:7}],bump:[[700,190,24],[700,410,24]],start:[90,300],hole:[860,300]}
];
function segsOf(c){
  if(c._s)return c._s;var s=[];
  function poly(p){for(var i=0;i<p.length;i++){var a=p[i],b=p[(i+1)%p.length];s.push([a[0],a[1],b[0],b[1]])}}
  poly(rc.apply(0,c.rect));(c.walls||[]).forEach(function(w){poly(rc.apply(0,w))});(c.polys||[]).forEach(poly);
  c._s=s;return s;
}
function segDist(px,py,s){
  var dx=s[2]-s[0],dy=s[3]-s[1],l=dx*dx+dy*dy,t=l?((px-s[0])*dx+(py-s[1])*dy)/l:0;t=t<0?0:t>1?1:t;
  var qx=s[0]+dx*t,qy=s[1]+dy*t;return [Math.hypot(px-qx,py-qy),qx,qy];
}
function inZone(z,x,y){if(z.r)return x>=z.r[0]&&x<=z.r[2]&&y>=z.r[1]&&y<=z.r[3];return Math.hypot(x-z.c[0],y-z.c[1])<=z.c[2]}
function zoneAt(c,x,y){var z=c.zones;if(!z)return null;var r=null,pr={ice:1,sand:2,boost:3};for(var i=0;i<z.length;i++)if(inZone(z[i],x,y)){if(z[i].k==='water')return z[i];if(!r||pr[z[i].k]>pr[r.k])r=z[i]}return r}
function moverSegs(c,t){
  var o=[],i;
  (c.bars||[]).forEach(function(b){var an=(b.ph||0)+b.w*t,ca=Math.cos(an),sa=Math.sin(an);o.push({a:[b.c[0]-ca*b.len,b.c[1]-sa*b.len],b:[b.c[0]+ca*b.len,b.c[1]+sa*b.len],th:b.th,rot:b})});
  (c.sl||[]).forEach(function(s){var ph=2*Math.PI/s.per*t+(s.ph||0),o1=Math.sin(ph),vv=Math.cos(ph)*2*Math.PI/s.per;
    o.push({a:[s.a[0]+s.mv[0]*o1,s.a[1]+s.mv[1]*o1],b:[s.b[0]+s.mv[0]*o1,s.b[1]+s.mv[1]*o1],th:s.th,v:[s.mv[0]*vv,s.mv[1]*vv]})});
  return o;
}
/* Ein Ball, ein Zeitschritt. b: {x,y,vx,vy,st,...}. Liefert nichts, setzt b.ev. */
function ballStep(c,t,b,dt){
  var sp=Math.hypot(b.vx,b.vy),z,i,s,d;
  z=zoneAt(c,b.x,b.y);
  if(z&&z.k==='water'){b.st=3;b.wt=t;b.vx=b.vy=0;b.str++;b.ev|=8;return}
  if(b.st===1){
    var zf=z&&ZF[z.k]?ZF[z.k]:ZF.grass;
    if(z&&z.k==='boost'){b.vx+=z.d[0]*1100*dt;b.vy+=z.d[1]*1100*dt}
    sp=Math.hypot(b.vx,b.vy);
    if(sp>0){var dec=(zf[0]+zf[1]*sp)*dt;if(dec>=sp){b.vx=b.vy=0;sp=0}else{var f=(sp-dec)/sp;b.vx*=f;b.vy*=f;sp-=dec}}
    if(sp>1250){b.vx*=1250/sp;b.vy*=1250/sp;sp=1250}
    b.x+=b.vx*dt;b.y+=b.vy*dt;
  }
  var segs=segsOf(c);
  for(i=0;i<segs.length;i++){
    d=segDist(b.x,b.y,segs[i]);
    if(d[0]<R){
      var nx,ny;if(d[0]<1e-6){continue}nx=(b.x-d[1])/d[0];ny=(b.y-d[2])/d[0];
      b.x=d[1]+nx*R;b.y=d[2]+ny*R;
      var vn=b.vx*nx+b.vy*ny;if(vn<0){b.vx-=1.78*vn*nx;b.vy-=1.78*vn*ny;if(-vn>60)b.ev|=1}
    }
  }
  var ms=moverSegs(c,t);
  for(i=0;i<ms.length;i++){
    var m=ms[i];d=segDist(b.x,b.y,[m.a[0],m.a[1],m.b[0],m.b[1]]);
    if(d[0]<R+m.th){
      var mx,my;if(d[0]<1e-6){mx=0;my=-1}else{mx=(b.x-d[1])/d[0];my=(b.y-d[2])/d[0]}
      b.x=d[1]+mx*(R+m.th);b.y=d[2]+my*(R+m.th);
      var sx=0,sy=0;if(m.rot){sx=-m.rot.w*(d[2]-m.rot.c[1]);sy=m.rot.w*(d[1]-m.rot.c[0])}else if(m.v){sx=m.v[0];sy=m.v[1]}
      var rv=(b.vx-sx)*mx+(b.vy-sy)*my;
      if(rv<0){b.vx-=1.8*rv*mx;b.vy-=1.8*rv*my;b.ev|=1}
      if(b.st===0){b.st=1}
    }
  }
  var bp=c.bump||[];
  for(i=0;i<bp.length;i++){
    var u=bp[i],dx=b.x-u[0],dy=b.y-u[1],dd=Math.hypot(dx,dy);
    if(dd<R+u[2]&&dd>1e-6){
      var ux=dx/dd,uy=dy/dd;b.x=u[0]+ux*(R+u[2]);b.y=u[1]+uy*(R+u[2]);
      var v2=b.vx*ux+b.vy*uy;if(v2<0){b.vx-=2*v2*ux;b.vy-=2*v2*uy}
      var s2=Math.hypot(b.vx,b.vy),ns=Math.max(s2*1.12,260);b.vx=b.vx/(s2||1)*ns;b.vy=b.vy/(s2||1)*ns;b.st=1;b.ev|=2;
    }
  }
  var tp=c.tp||[];
  if(b.tcd>0)b.tcd-=dt;
  else for(i=0;i<tp.length;i++){if(Math.hypot(b.x-tp[i].a[0],b.y-tp[i].a[1])<14){b.x=tp[i].b[0];b.y=tp[i].b[1];b.tcd=.7;b.ev|=16;break}}
  sp=Math.hypot(b.vx,b.vy);
  var hd=Math.hypot(b.x-c.hole[0],b.y-c.hole[1]);
  if(hd<HR&&sp<SINKV){b.st=2;b.done=1;b.sc=Math.max(1,b.str);b.x=c.hole[0];b.y=c.hole[1];b.vx=b.vy=0;b.ev|=4;return}
  if(b.st===1&&sp<9&&!(z&&z.k==='boost')){b.vx=b.vy=0;b.st=0}
}
function newHole(idx,n,collide){
  var c=C[idx],balls=[];
  for(var i=0;i<n;i++){
    var col=i%2,row=Math.floor(i/2)-(Math.ceil(n/2)-1)/2;
    balls.push({x:c.start[0]-col*19,y:c.start[1]+row*19,vx:0,vy:0,st:0,str:0,done:0,sc:0,lx:0,ly:0,ev:0,tcd:0,wt:0});
    balls[i].lx=balls[i].x;balls[i].ly=balls[i].y;
  }
  return {idx:idx,c:c,t:0,balls:balls,collide:collide!==false,first:-1};
}
function step(S,dt){
  var c=S.c,B=S.balls,i,j;S.t+=dt;
  for(i=0;i<B.length;i++){
    var b=B[i];
    if(b.st===2||b.st===4)continue;
    if(b.st===3){if(S.t-b.wt>1.1){b.x=b.lx;b.y=b.ly;b.vx=b.vy=0;b.st=0;if(b.str>=MAXSTR){b.st=4;b.done=1;b.sc=MAXSTR}}continue}
    var was=b.st;b.ev=0;ballStep(c,S.t,b,dt);
    if(was===1&&b.st===0&&b.str>=MAXSTR&&!b.done){b.st=4;b.done=1;b.sc=MAXSTR}
  }
  if(S.collide){
    for(i=0;i<B.length;i++){var p=B[i];if(p.st>1)continue;
      for(j=i+1;j<B.length;j++){var q=B[j];if(q.st>1)continue;
        var dx=q.x-p.x,dy=q.y-p.y,d=Math.hypot(dx,dy);
        if(d<2*R&&d>1e-6){
          var nx=dx/d,ny=dy/d,ov=(2*R-d)/2;p.x-=nx*ov;p.y-=ny*ov;q.x+=nx*ov;q.y+=ny*ov;
          var rv=(q.vx-p.vx)*nx+(q.vy-p.vy)*ny;
          if(rv<0){var jm=-(1+.92)*rv/2;p.vx-=jm*nx;p.vy-=jm*ny;q.vx+=jm*nx;q.vy+=jm*ny;if(Math.hypot(p.vx,p.vy)>9)p.st=1;if(Math.hypot(q.vx,q.vy)>9)q.st=1;p.ev|=32;q.ev|=32}
        }
      }
    }
  }
  var all=true;for(i=0;i<B.length;i++)if(!B[i].done)all=false;
  S.allDone=all;
  if(S.first<0)for(i=0;i<B.length;i++)if(B[i].done){S.first=S.t;break}
}
function shoot(S,i,ang,pow){
  var b=S.balls[i];if(!b||b.st!==0||b.done)return false;
  pow=Math.max(.04,Math.min(1,pow));
  b.lx=b.x;b.ly=b.y;b.str++;b.vx=Math.cos(ang)*pow*MAXV;b.vy=Math.sin(ang)*pow*MAXV;b.st=1;b.ev|=64;return true;
}
/* ---- Entfernungsfeld und KI ---- */
var GS=10;
function field(c){
  if(c._f)return c._f;
  var nx=Math.ceil(W/GS)+1,ny=Math.ceil(H/GS)+1,d=new Float32Array(nx*ny).fill(9999),segs=segsOf(c),free=new Uint8Array(nx*ny),ix,iy,k;
  for(iy=0;iy<ny;iy++)for(ix=0;ix<nx;ix++){
    var x=ix*GS,y=iy*GS,ok=x>c.rect[0]+R&&x<c.rect[2]-R&&y>c.rect[1]+R&&y<c.rect[3]-R;
    if(ok)for(k=0;k<segs.length;k++)if(segDist(x,y,segs[k])[0]<R+1){ok=false;break}
    if(ok){var z=zoneAt(c,x,y);if(z&&z.k==='water')ok=false}
    if(ok&&c.bump)for(k=0;k<c.bump.length;k++)if(Math.hypot(x-c.bump[k][0],y-c.bump[k][1])<c.bump[k][2]+R)ok=false;
    free[iy*nx+ix]=ok?1:0;
  }
  var q=[],hi=Math.round(c.hole[0]/GS),hj=Math.round(c.hole[1]/GS);
  d[hj*nx+hi]=0;q.push(hj*nx+hi);
  var padA=[];(c.tp||[]).forEach(function(t){var a=[];for(iy=0;iy<ny;iy++)for(ix=0;ix<nx;ix++)if(Math.hypot(ix*GS-t.a[0],iy*GS-t.a[1])<16&&free[iy*nx+ix])a.push(iy*nx+ix);padA.push(a)});
  for(var h=0;h<q.length;h++){
    var cur=q[h],cx=cur%nx,cy=(cur/nx)|0,dv=d[cur];
    for(var oy=-1;oy<=1;oy++)for(var ox=-1;ox<=1;ox++){
      if(!ox&&!oy)continue;var X=cx+ox,Y=cy+oy;if(X<0||Y<0||X>=nx||Y>=ny)continue;var id=Y*nx+X;
      if(!free[id]||d[id]<=dv+1)continue;
      if(ox&&oy&&(!free[cy*nx+X]||!free[Y*nx+cx]))continue;
      d[id]=dv+1;q.push(id);
    }
    (c.tp||[]).forEach(function(t,ti){if(Math.hypot(cx*GS-t.b[0],cy*GS-t.b[1])<16)padA[ti].forEach(function(a){if(d[a]>dv+1){d[a]=dv+1;q.push(a)}})});
  }
  c._f={d:d,nx:nx,ny:ny};return c._f;
}
function fieldAt(c,x,y){var f=field(c),ix=Math.round(x/GS),iy=Math.round(y/GS);if(ix<0||iy<0||ix>=f.nx||iy>=f.ny)return 9999;return f.d[iy*f.nx+ix]}
function simShot(c,t0,x,y,ang,pow){
  var b={x:x,y:y,vx:Math.cos(ang)*pow*MAXV,vy:Math.sin(ang)*pow*MAXV,st:1,str:1,done:0,ev:0,tcd:0,wt:0,sc:0},t=t0,n=0,dt=1/120;
  while(n++<1800){t+=dt;b.ev=0;ballStep(c,t,b,dt);if(b.st!==1)break}
  return b;
}
var LV={leicht:{n:14,ang:.1,pw:.14},mittel:{n:55,ang:.035,pw:.06},schwer:{n:130,ang:.01,pw:.02}};
function aiShot(S,i,lvl){
  var b=S.balls[i],c=S.c,cf=LV[lvl]||LV.mittel,best=null,bs=1e9,cands=[],f=field(c),k,L;
  /* Kandidatenrichtungen: Abstieg im Feld, direkt zum Loch, zufällig */
  var ix=Math.round(b.x/GS),iy=Math.round(b.y/GS),px=ix,py=iy;
  var look=[3,5,8,12,18,26,38,55,80,110],path=[];
  for(k=0;k<140;k++){
    var bv=f.d[py*f.nx+px],nx2=px,ny2=py;
    for(var oy=-1;oy<=1;oy++)for(var ox=-1;ox<=1;ox++){var X=px+ox,Y=py+oy;if(X<0||Y<0||X>=f.nx||Y>=f.ny)continue;if(f.d[Y*f.nx+X]<bv){bv=f.d[Y*f.nx+X];nx2=X;ny2=Y}}
    if(nx2===px&&ny2===py)break;px=nx2;py=ny2;path.push([px*GS,py*GS]);
  }
  look.forEach(function(l){var p=path[Math.min(l,path.length)-1];if(p)cands.push(Math.atan2(p[1]-b.y,p[0]-b.x))});
  cands.push(Math.atan2(c.hole[1]-b.y,c.hole[0]-b.x));
  for(k=0;k<cf.n;k++){
    var a;if(k%2===0&&cands.length)a=cands[k%cands.length]+(Math.random()-.5)*.25;else a=Math.random()*6.2832;
    var pw=[.3,.45,.6,.75,.9,1][Math.floor(Math.random()*6)];
    var r=simShot(c,S.t,b.x,b.y,a,pw),sc;
    if(r.st===2)sc=-5000+r.str*0;else if(r.st===3)sc=1500;else sc=fieldAt(c,r.x,r.y);
    if(sc<bs){bs=sc;best={a:a,p:pw}}
  }
  if(!best)return {ang:0,pow:.5};
  return {ang:best.a+(Math.random()-.5)*2*cf.ang,pow:Math.max(.05,Math.min(1,best.p*(1+(Math.random()-.5)*2*cf.pw)))};
}
root.MG={C:C,R:R,HR:HR,W:W,H:H,MAXV:MAXV,MAXSTR:MAXSTR,newHole:newHole,step:step,shoot:shoot,aiShot:aiShot,segsOf:segsOf,moverSegs:moverSegs,zoneAt:zoneAt,fieldAt:fieldAt,ballStep:ballStep,segDist:segDist};
})(typeof module!=='undefined'?module.exports:(typeof window!=='undefined'?window:this));
if(typeof module!=='undefined'&&module.exports.MG)module.exports=module.exports.MG;
