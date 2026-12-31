/* Minigolf: Bahnen, Physik und Computergegner. Welt 960 x 600. */
(function(root){
'use strict';
var R=8,HR=13,W=1500,H=900,MAXV=960,SINKV=340;
var ZF={grass:[150,.55],sand:[420,1.6],ice:[45,.12]};
function rc(x0,y0,x1,y1){return [[x0,y0],[x1,y0],[x1,y1],[x0,y1]]}
var C=[
{n:'Anstoß',par:2,rect:[100,300,1300,600],walls:[[650,300,690,430],[900,470,940,600]],start:[170,450],hole:[1230,450]},
{n:'Zwei Ecken',par:4,rect:[100,150,1300,750],walls:[[400,150,440,560],[860,340,900,750]],start:[170,250],hole:[1230,620]},
{n:'Sandbank',par:3,rect:[100,250,1300,650],zones:[{k:'sand',c:[500,450,110]},{k:'sand',c:[900,450,90]},{k:'sand',c:[1210,450,62]}],walls:[[700,250,730,380],[700,520,730,650]],start:[170,450],hole:[1210,450]},
{n:'Teichlandschaft',par:4,rect:[100,150,1300,750],zones:[{k:'water',r:[350,150,520,380]},{k:'water',r:[350,520,520,750]},{k:'water',r:[760,150,930,300]},{k:'water',r:[760,450,930,750]},{k:'water',r:[1100,300,1200,600]}],start:[170,450],hole:[1250,450]},
{n:'Bumper-Allee',par:4,rect:[100,150,1300,750],walls:[[600,150,630,380],[600,520,630,750],[1000,150,1030,300],[1000,600,1030,750]],bump:[[300,300,26],[300,600,26],[420,450,28],[780,250,26],[780,650,26],[820,450,30],[1130,350,26],[1130,550,26]],start:[170,450],hole:[1240,450]},
{n:'Windmühle',par:4,rect:[100,200,1300,700],walls:[[560,200,600,330],[560,570,600,700],[800,200,840,330],[800,570,840,700]],bars:[{c:[700,450],len:115,w:1.2,th:7}],bump:[[1100,450,30]],start:[170,450],hole:[1240,450]},
{n:'Eispalast',par:5,rect:[100,150,1300,750],zones:[{k:'ice',r:[100,150,1300,750]}],walls:[[400,350,440,750],[800,150,840,550],[1100,350,1140,750]],start:[170,650],hole:[1240,250]},
{n:'Pendel-Tore',par:5,rect:[100,200,1300,700],walls:[[380,200,410,340],[380,560,410,700],[700,200,730,340],[700,560,730,700],[1020,200,1050,340],[1020,560,1050,700]],sl:[{a:[368,450],b:[428,450],mv:[0,70],per:3.4,ph:0,th:8},{a:[688,450],b:[748,450],mv:[0,70],per:3.4,ph:2.1,th:8},{a:[1008,450],b:[1068,450],mv:[0,70],per:3.4,ph:4.2,th:8}],zones:[{k:'sand',c:[1180,450,55]}],start:[170,450],hole:[1240,450]},
{n:'Beamer-Land',par:5,rect:[100,150,1300,750],walls:[[660,150,700,750],[1000,350,1040,750]],zones:[{k:'water',r:[250,250,500,330]},{k:'water',r:[250,570,500,650]},{k:'sand',c:[1170,560,70]}],tp:[{a:[420,450],b:[860,250]}],bump:[[1120,250,28]],start:[170,450],hole:[1250,620]},
{n:'Turbo-Schlucht',par:5,rect:[100,150,1300,750],zones:[{k:'water',r:[500,150,700,330]},{k:'water',r:[500,570,700,750]},{k:'boost',r:[250,380,470,520],d:[1,0]},{k:'water',r:[900,150,1050,420]},{k:'water',r:[900,540,1050,750]},{k:'boost',r:[720,400,880,500],d:[1,0]}],bump:[[1180,300,32],[1180,600,32]],start:[170,450],hole:[1250,450]},
{n:'Serpentine',par:6,rect:[100,120,1300,780],walls:[[100,260,1100,290],[300,420,1300,450],[100,580,1100,610]],bump:[[600,355,22],[900,515,22],[500,190,20],[800,190,20],[500,690,20]],sl:[{a:[600,620],b:[600,680],mv:[160,0],per:5,ph:0,th:8}],start:[170,190],hole:[1230,700]},
{n:'Labyrinth',par:7,rect:[100,100,1400,800],walls:[[100,300,1050,330],[350,520,1400,550],[700,330,730,450]],zones:[{k:'sand',c:[500,425,70]},{k:'water',r:[900,360,1000,500]}],start:[1330,690],hole:[170,200]},
{n:'Doppelmühle',par:6,rect:[100,200,1400,700],walls:[[380,200,410,320],[380,580,410,700],[540,200,570,320],[540,580,570,700],[800,200,830,320],[800,580,830,700],[960,200,990,320],[960,580,990,700]],bars:[{c:[475,450],len:125,w:1.4,th:7},{c:[895,450],len:125,w:-1.7,th:7}],bump:[[1150,350,28],[1150,550,28]],start:[150,450],hole:[1330,450]},
{n:'Eis und Wasser',par:6,rect:[100,150,1400,750],zones:[{k:'ice',r:[100,150,1400,750]},{k:'water',r:[350,150,450,380]},{k:'water',r:[350,520,450,750]},{k:'water',r:[700,300,820,600]},{k:'water',r:[1000,150,1100,330]},{k:'water',r:[1000,570,1100,750]}],walls:[[1200,150,1230,380],[1200,520,1230,750]],start:[170,450],hole:[1330,450]},
{n:'Flipper-Express',par:6,rect:[100,100,1400,800],bump:[[300,300,26],[300,600,26],[450,450,30],[600,200,24],[600,700,24],[750,330,26],[750,570,26],[900,450,30],[1050,250,26],[1050,650,26],[1200,450,28]],sl:[{a:[680,150],b:[680,260],mv:[90,0],per:4,ph:0,th:8},{a:[680,640],b:[680,750],mv:[-90,0],per:4,ph:0,th:8}],walls:[[1300,100,1330,330],[1300,570,1330,800]],start:[170,450],hole:[1350,450]},
{n:'Beam-Kammer',par:7,rect:[100,100,1400,800],walls:[[400,100,430,550],[900,350,930,800],[1150,500,1330,512],[1150,700,1330,712],[1150,500,1162,712],[1318,500,1330,712]],zones:[{k:'water',r:[470,520,860,600]},{k:'sand',c:[650,330,80]}],bars:[{c:[650,430],len:100,w:1.1,th:7}],tp:[{a:[650,160],b:[1200,610]}],bump:[[1050,250,28]],start:[170,450],hole:[1260,610]},
{n:'Die große Schlange',par:9,rect:[60,80,1440,820],walls:[[60,180,1280,208],[220,300,1440,328],[60,420,1280,448],[220,540,1440,568],[60,660,1280,688]],sl:[{a:[500,215],b:[500,255],mv:[110,0],per:5,ph:0,th:8},{a:[900,490],b:[900,530],mv:[-110,0],per:5,ph:1,th:8},{a:[700,335],b:[700,375],mv:[120,0],per:4.6,ph:2,th:8}],start:[110,130],hole:[1380,760]},
{n:'Der Gipfel',par:8,rect:[60,100,1440,800],walls:[[1160,100,1190,360],[1160,540,1190,800]],zones:[{k:'water',r:[600,100,720,380]},{k:'water',r:[600,520,720,800]},{k:'boost',r:[520,420,600,480],d:[1,0]},{k:'sand',r:[720,380,900,520]},{k:'ice',r:[900,100,1160,800]},{k:'sand',c:[1350,450,70]}],bars:[{c:[330,450],len:130,w:1.6,th:8}],bump:[[1030,280,28],[1030,620,28]],start:[120,450],hole:[1350,450]}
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
    if(b.st===3){if(S.t-b.wt>1.1){b.x=b.lx;b.y=b.ly;b.vx=b.vy=0;b.st=0;}continue}
    b.ev=0;ballStep(c,S.t,b,dt);
  }
  if(S.collide){
    for(i=0;i<B.length;i++){var p=B[i];if(p.st>1||p.str===0)continue;
      for(j=i+1;j<B.length;j++){var q=B[j];if(q.st>1||q.str===0)continue;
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
root.MG={C:C,R:R,HR:HR,W:W,H:H,MAXV:MAXV,newHole:newHole,step:step,shoot:shoot,aiShot:aiShot,segsOf:segsOf,moverSegs:moverSegs,zoneAt:zoneAt,fieldAt:fieldAt,ballStep:ballStep,segDist:segDist};
})(typeof module!=='undefined'?module.exports:(typeof window!=='undefined'?window:this));
if(typeof module!=='undefined'&&module.exports.MG)module.exports=module.exports.MG;
