'use strict';
/* Grafikmodul des Echtzeitstrategiespiels. Alles Optische steckt hier:
   - THEME: Farben und Grundwerte (zum Nachjustieren)
   - GFX.draw.<art>(ctx,e,c): eine Zeichenfunktion pro Einheit/Gebäude (einzeln austauschbar)
   - Effekte (Partikel), Nebel des Krieges, Minikarte */
(function(root){
var T=32,N=96,TAU=Math.PI*2;
var THEME={
  grass:[[92,152,64],[88,148,62],[96,156,66],[90,150,64]],
  dirt:[150,118,76],rockA:[96,98,112],rockB:[58,60,74],rockTop:[138,142,158],
  treeA:[34,104,58],treeB:[52,132,70],water:[34,120,190],waterDeep:[20,78,150],
  mineral:'#52d6ff',mineralDark:'#1478b8',gas:'#7dff8a',
  fogUnseen:'rgba(6,10,20,.94)',fogSeen:'rgba(6,10,20,.46)',
  hpGood:'#4cd964',hpMid:'#ffcc33',hpBad:'#ff4d4d',
  selOwn:'#5dff8a',selEnemy:'#ff5d5d',selNeutral:'#ffe27a',
  worker:'#f5a623',shadow:'rgba(0,0,0,.30)'
};
function rgb(c,a){return 'rgb('+(c[0]|0)+','+(c[1]|0)+','+(c[2]|0)+')'}
function mix(c,d,f){return [c[0]+(d[0]-c[0])*f,c[1]+(d[1]-c[1])*f,c[2]+(d[2]-c[2])*f]}
function hexRGB(h){var n=parseInt(h.slice(1),16);return [n>>16,(n>>8)&255,n&255]}
function shade(h,f){var c=hexRGB(h);return f>=0?rgb(mix(c,[255,255,255],f)):rgb(mix(c,[0,0,0],-f))}
function hash(x,y,s){var h=(x*374761393+y*668265263+(s||0)*2147483647)|0;h=(h^(h>>>13))*1274126177|0;return ((h^(h>>>16))>>>0)/4294967296}
var G_=null,terrain=null,mini=null,fogC=null,fogX=null,fogTick=-9,parts=[],hooks={};
/* ---------- Gelände ---------- */
var tctx=null,waterTiles=[],causT=null,cloudP=null,lightSp={},LIGHTS=[],QUAL=2;
function vn(x,y,s){var xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf),a=hash(xi,yi,s),b=hash(xi+1,yi,s),c=hash(xi,yi+1,s),d=hash(xi+1,yi+1,s);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v}
function fbm(x,y,s){return vn(x,y,s)*.5+vn(x*2,y*2,s+1)*.25+vn(x*4,y*4,s+2)*.15+vn(x*8,y*8,s+3)*.1}
function lightSprite(col){if(lightSp[col])return lightSp[col];var cv=document.createElement('canvas');cv.width=cv.height=64;var g=cv.getContext('2d'),gr=g.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba('+col+',1)');gr.addColorStop(.35,'rgba('+col+',.45)');gr.addColorStop(1,'rgba('+col+',0)');g.fillStyle=gr;g.fillRect(0,0,64,64);return lightSp[col]=cv}
function buildTerrain(G){
  var cv=document.createElement('canvas');cv.width=cv.height=N*T;var c=cv.getContext('2d'),x,y,i;tctx=c;
  var terr=G.terr;function at(x,y){return (x<0||y<0||x>=N||y>=N)?1:terr[y*N+x]}
  /* Grundboden: Rauschen + Reliefschatten (Normal-Map-Look) */
  var S=1024,px=N*T/S,im=document.createElement('canvas');im.width=im.height=S;var ix=im.getContext('2d'),id=ix.createImageData(S,S),d=id.data,H=new Float32Array(S*S),Cn=new Float32Array(S*S*3);
  for(y=0;y<S;y++)for(x=0;x<S;x++){
    var wx=x*px,wy=y*px,n=fbm(wx/320,wy/320,7),m=fbm(wx/70,wy/70,11),dt=vn(wx/11,wy/11,13),h=m*.6+dt*.4,t=Math.max(0,Math.min(1,n*1.5-.2+(m-.5)*.5)),dry=Math.max(0,fbm(wx/500,wy/500,21)-.58)*4;
    var r=74+40*t,g=118+40*t,b=56+18*t;r+=dry*60;g+=dry*28;b-=dry*8;
    H[y*S+x]=h;var o=(y*S+x)*3;Cn[o]=r;Cn[o+1]=g;Cn[o+2]=b;}
  for(y=0;y<S;y++)for(x=0;x<S;x++){var o2=(y*S+x)*3,hx=H[y*S+Math.min(S-1,x+1)]-H[y*S+Math.max(0,x-1)],hy=H[Math.min(S-1,y+1)*S+x]-H[Math.max(0,y-1)*S+x],sh=1+(-(hx+hy))*0.9,j=(y*S+x)*4;
    d[j]=Cn[o2]*sh;d[j+1]=Cn[o2+1]*sh;d[j+2]=Cn[o2+2]*sh;d[j+3]=255}
  ix.putImageData(id,0,0);c.imageSmoothingEnabled=true;c.drawImage(im,0,0,N*T,N*T);
  /* weiche Lichtflecken */
  for(i=0;i<900;i++){var bx=hash(i,1,3)*N*T,by=hash(i,2,3)*N*T,br=50+hash(i,3,3)*110,gg=c.createRadialGradient(bx,by,0,bx,by,br),lt=hash(i,4,3)<.5;
    gg.addColorStop(0,lt?'rgba(210,250,140,.09)':'rgba(8,40,30,.10)');gg.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=gg;c.fillRect(bx-br,by-br,br*2,br*2)}
  /* Erde */
  for(y=0;y<N;y++)for(x=0;x<N;x++)if(terr[y*N+x]===3){
    for(i=0;i<6;i++){var ex=(x+hash(x,y,10+i))*T,ey=(y+hash(x,y,20+i))*T,er=16+hash(x,y,30+i)*20,eg=c.createRadialGradient(ex,ey,2,ex,ey,er);
      eg.addColorStop(0,'rgba(138,106,66,.85)');eg.addColorStop(.6,'rgba(150,118,76,.45)');eg.addColorStop(1,'rgba(150,118,76,0)');c.fillStyle=eg;c.beginPath();c.arc(ex,ey,er,0,TAU);c.fill()}
    for(i=0;i<5;i++){c.fillStyle='rgba(90,66,40,.45)';c.beginPath();c.arc((x+hash(x,y,40+i))*T,(y+hash(x,y,50+i))*T,1+hash(x,y,60+i)*2,0,TAU);c.fill()}
  }
  /* Wasser mit weichem Uferschatten */
  waterTiles=[];
  c.save();c.shadowColor='rgba(0,22,40,.55)';c.shadowBlur=22;
  for(y=0;y<N;y++)for(x=0;x<N;x++)if(terr[y*N+x]===4){c.fillStyle='rgb(26,92,150)';c.fillRect(x*T,y*T,T,T)}
  c.restore();
  for(y=0;y<N;y++)for(x=0;x<N;x++)if(terr[y*N+x]===4){
    waterTiles.push(x,y);
    var wg=c.createLinearGradient(0,y*T,0,y*T+T);wg.addColorStop(0,rgb(mix(THEME.water,THEME.waterDeep,.3)));wg.addColorStop(1,rgb(mix(THEME.water,THEME.waterDeep,.3)));
    c.fillStyle=wg;c.fillRect(x*T,y*T,T+1,T+1);
  }
  /* Uferschaum und flache Ränder */
  for(y=0;y<N;y++)for(x=0;x<N;x++)if(terr[y*N+x]===4){
    function edge(x0,y0,x1,y1,gx,gy){var gr=c.createLinearGradient(x0,y0,x0+gx,y0+gy);gr.addColorStop(0,'rgba(190,235,255,.75)');gr.addColorStop(1,'rgba(120,200,240,0)');c.fillStyle=gr;c.fillRect(Math.min(x0,x1),Math.min(y0,y1),Math.abs(x1-x0)||10,Math.abs(y1-y0)||10)}
    if(at(x,y-1)!==4)edge(x*T,y*T,x*T+T,y*T+10,0,10);
    if(at(x,y+1)!==4){var gr2=c.createLinearGradient(0,y*T+T,0,y*T+T-10);gr2.addColorStop(0,'rgba(190,235,255,.75)');gr2.addColorStop(1,'rgba(120,200,240,0)');c.fillStyle=gr2;c.fillRect(x*T,y*T+T-10,T,10)}
    if(at(x-1,y)!==4){var gr3=c.createLinearGradient(x*T,0,x*T+10,0);gr3.addColorStop(0,'rgba(190,235,255,.75)');gr3.addColorStop(1,'rgba(120,200,240,0)');c.fillStyle=gr3;c.fillRect(x*T,y*T,10,T)}
    if(at(x+1,y)!==4){var gr4=c.createLinearGradient(x*T+T,0,x*T+T-10,0);gr4.addColorStop(0,'rgba(190,235,255,.75)');gr4.addColorStop(1,'rgba(120,200,240,0)');c.fillStyle=gr4;c.fillRect(x*T+T-10,y*T,10,T)}
  }
  /* Ambient Occlusion und Schatten der Felsen/Bäume */
  for(y=0;y<N;y++)for(x=0;x<N;x++){var tt=terr[y*N+x];if(tt!==1&&tt!==2)continue;
    var ox=x*T+T/2,oy=y*T+T/2,ao=c.createRadialGradient(ox,oy,T*.3,ox,oy,T*1.5);ao.addColorStop(0,'rgba(0,0,0,.5)');ao.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=ao;c.fillRect(ox-T*1.5,oy-T*1.5,T*3,T*3);
    c.fillStyle='rgba(0,0,0,.20)';c.beginPath();c.ellipse(ox+8,oy+11,T*.62,T*.5,0,0,TAU);c.fill()}
  /* Felsen */
  for(y=0;y<N;y++)for(x=0;x<N;x++)if(terr[y*N+x]===1){
    var nr=3+((hash(x,y,70)*3)|0);
    c.fillStyle=rgb(THEME.rockB);c.fillRect(x*T,y*T,T,T);
    for(i=0;i<nr;i++){var rx=(x+hash(x,y,71+i)*.8+.1)*T,ry=(y+hash(x,y,81+i)*.8+.1)*T,rr=T*(.34+hash(x,y,91+i)*.3);
      var rg=c.createRadialGradient(rx-rr*.35,ry-rr*.4,1,rx,ry,rr);rg.addColorStop(0,rgb(THEME.rockTop));rg.addColorStop(.5,rgb(THEME.rockA));rg.addColorStop(1,rgb(THEME.rockB));
      c.fillStyle=rg;c.beginPath();for(var a2=0;a2<8;a2++){var an=a2/8*TAU,rad=rr*(.8+hash(x,y,100+i*8+a2)*.35);c.lineTo(rx+Math.cos(an)*rad,ry+Math.sin(an)*rad)}c.closePath();c.fill();
      c.strokeStyle='rgba(16,18,30,.55)';c.lineWidth=1.5;c.stroke();
      c.strokeStyle='rgba(255,255,255,.14)';c.lineWidth=1.2;c.beginPath();c.arc(rx,ry,rr*.78,3.5,4.9);c.stroke();
      if(hash(x,y,300+i)<.3){c.strokeStyle='rgba(20,22,34,.5)';c.beginPath();c.moveTo(rx-rr*.3,ry-rr*.2);c.lineTo(rx+rr*.1,ry+rr*.3);c.stroke()}}
    if(hash(x,y,310)<.3){c.fillStyle='rgba(80,140,70,.45)';c.beginPath();c.ellipse((x+.5)*T,(y+.85)*T,T*.4,T*.12,0,0,TAU);c.fill()}
  }
  /* Bäume */
  for(y=0;y<N;y++)for(x=0;x<N;x++)if(terr[y*N+x]===2){
    c.fillStyle='rgba(6,34,22,.92)';c.fillRect(x*T+3,y*T+3,T-6,T-6);
    for(i=0;i<5;i++){var tx=(x+.15+hash(x,y,110+i)*.7)*T,ty=(y+.15+hash(x,y,120+i)*.7)*T,tr=T*(.32+hash(x,y,130+i)*.2);
      var tg=c.createRadialGradient(tx-tr*.3,ty-tr*.4,1,tx,ty,tr);tg.addColorStop(0,rgb(mix(THEME.treeB,[190,240,120],.2)));tg.addColorStop(.6,rgb(THEME.treeB));tg.addColorStop(1,rgb(THEME.treeA));
      c.fillStyle=tg;c.beginPath();c.arc(tx,ty,tr,0,TAU);c.fill();c.strokeStyle='rgba(4,26,14,.6)';c.lineWidth=1.2;c.stroke();
      c.fillStyle='rgba(220,255,170,.22)';c.beginPath();c.arc(tx-tr*.3,ty-tr*.35,tr*.35,0,TAU);c.fill()}
  }
  /* Grashalme, Kiesel, Blumen (vorgebackene Kleinteile) */
  c.lineWidth=1.3;
  for(i=0;i<16000;i++){var gx=hash(i,5,4)*N*T,gy=hash(i,6,4)*N*T;if(at((gx/T)|0,(gy/T)|0)!==0&&at((gx/T)|0,(gy/T)|0)!==3)continue;var l=hash(i,7,4);c.strokeStyle=l<.5?'rgba(34,96,44,.45)':'rgba(200,245,140,.38)';c.beginPath();c.moveTo(gx,gy);c.lineTo(gx+(hash(i,8,4)-.5)*5,gy-3-hash(i,9,4)*5);c.stroke()}
  for(i=0;i<2600;i++){var qx=hash(i,15,5)*N*T,qy=hash(i,16,5)*N*T;if(at((qx/T)|0,(qy/T)|0)!==0)continue;var kk=hash(i,17,5);
    if(kk<.45){var pr=1.6+hash(i,18,5)*2.4;c.fillStyle='rgba(0,0,0,.3)';c.beginPath();c.ellipse(qx+1.5,qy+2,pr,pr*.7,0,0,TAU);c.fill();var pg=c.createRadialGradient(qx-pr*.3,qy-pr*.3,.5,qx,qy,pr);pg.addColorStop(0,'#d9dae0');pg.addColorStop(1,'#7c7f8e');c.fillStyle=pg;c.beginPath();c.arc(qx,qy,pr,0,TAU);c.fill()}
    else if(kk<.75){var fc=['#fff6a8','#ffffff','#ffb4d6','#ffd27a'][(hash(i,19,5)*4)|0];c.fillStyle='rgba(20,60,20,.5)';c.beginPath();c.arc(qx+1,qy+1.5,2.4,0,TAU);c.fill();c.fillStyle=fc;for(var pt=0;pt<5;pt++){c.beginPath();c.arc(qx+Math.cos(pt*1.256)*1.7,qy+Math.sin(pt*1.256)*1.7,1.2,0,TAU);c.fill()}c.fillStyle='#e8a020';c.beginPath();c.arc(qx,qy,.9,0,TAU);c.fill()}
    else{c.strokeStyle='rgba(30,100,40,.7)';c.lineWidth=1.6;for(var bl=0;bl<6;bl++){c.beginPath();c.moveTo(qx,qy);c.lineTo(qx+(bl-2.5)*2.2,qy-7-hash(i,20+bl,5)*5);c.stroke()}c.lineWidth=1.3}}
  terrain=cv;
  /* Wasser-Lichtmuster (Kaustik), nahtlos */
  var cs=128,cc=document.createElement('canvas');cc.width=cc.height=cs;var cx2=cc.getContext('2d'),ci=cx2.createImageData(cs,cs),pts=[],cell=16,gn=cs/cell;
  for(y=0;y<gn;y++)for(x=0;x<gn;x++)pts.push([x*cell+hash(x,y,90)*cell,y*cell+hash(x,y,91)*cell]);
  for(y=0;y<cs;y++)for(x=0;x<cs;x++){var f1=1e9,f2=1e9,gx2=(x/cell)|0,gy2=(y/cell)|0;
    for(var u=-1;u<=1;u++)for(var w=-1;w<=1;w++){var cxg=(gx2+u+gn)%gn,cyg=(gy2+w+gn)%gn,p=pts[cyg*gn+cxg],ddx=p[0]+((gx2+u<0)?-cs:(gx2+u>=gn)?cs:0)-x,ddy=p[1]+((gy2+w<0)?-cs:(gy2+w>=gn)?cs:0)-y,dd=Math.hypot(ddx,ddy);if(dd<f1){f2=f1;f1=dd}else if(dd<f2)f2=dd}
    var v=Math.pow(Math.max(0,1-(f2-f1)/5),3),j2=(y*cs+x)*4;ci.data[j2]=210;ci.data[j2+1]=245;ci.data[j2+2]=255;ci.data[j2+3]=v*255}
  cx2.putImageData(ci,0,0);causT=document.createElement('canvas');causT.width=causT.height=cs*2;var ct=causT.getContext('2d');for(y=0;y<2;y++)for(x=0;x<2;x++)ct.drawImage(cc,x*cs,y*cs);
  /* Wolkenschatten */
  var wc=document.createElement('canvas');wc.width=wc.height=256;var wx2=wc.getContext('2d'),wi=wx2.createImageData(256,256);
  for(y=0;y<256;y++)for(x=0;x<256;x++){var v2=(vn(x/40,y/40,31)*.55+vn(x/20,y/20,32)*.3+vn(x/10,y/10,33)*.15);v2=Math.max(0,Math.min(1,(v2-.52)*3.2));var j3=(y*256+x)*4;wi.data[j3]=10;wi.data[j3+1]=20;wi.data[j3+2]=40;wi.data[j3+3]=v2*80}
  wx2.putImageData(wi,0,0);cloudP=c.createPattern(wc,'repeat');
  /* Minikarte */
  mini=document.createElement('canvas');mini.width=mini.height=N;var m=mini.getContext('2d');
  for(y=0;y<N;y++)for(x=0;x<N;x++){var t=terr[y*N+x];m.fillStyle=t===1?'#585a6c':t===2?'#245c3a':t===4?'#2a78bd':t===3?'#8a7048':'#5c9a46';m.fillRect(x,y,1,1)}
  fogC=document.createElement('canvas');fogC.width=fogC.height=N;fogX=fogC.getContext('2d');fogTick=-9;
}
/* Dauerhafte Spuren ins Gelände einbrennen */
function bake(x,y,r,k){if(!tctx)return;var g=tctx.createRadialGradient(x,y,r*.1,x,y,r);
  if(k==='crater'){g.addColorStop(0,'rgba(18,12,6,.62)');g.addColorStop(.6,'rgba(30,22,12,.34)');g.addColorStop(1,'rgba(30,22,12,0)')}else{g.addColorStop(0,'rgba(10,8,6,.4)');g.addColorStop(1,'rgba(10,8,6,0)')}
  tctx.fillStyle=g;tctx.beginPath();tctx.arc(x,y,r,0,TAU);tctx.fill()}
/* ---------- Zeichenfunktionen je Art ---------- */
function shadowEll(c,x,y,rx,ry){var g=c.createRadialGradient(x+3,y+5,1,x+3,y+5,rx*1.25);g.addColorStop(0,'rgba(0,0,0,.5)');g.addColorStop(.6,'rgba(0,0,0,.25)');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.beginPath();c.ellipse(x+3,y+5,rx*1.3,ry*1.3,0,0,TAU);c.fill()}
function bodyGrad(c,col,r){var g=c.createRadialGradient(-r*.3,-r*.35,1,0,0,r*1.2);g.addColorStop(0,shade(col,.45));g.addColorStop(.55,col);g.addColorStop(1,shade(col,-.45));return g}
function walkPh(e,ix,iy){return (ix+iy)*.09}
function moving(e,ix,iy){return Math.abs(e.x-e.px)+Math.abs(e.y-e.py)>.05}
function human(c,e,ctx_,opt){
  var r=e.r,col=ctx_.col,mv=moving(e,ctx_.ix,ctx_.iy),ph=walkPh(e,ctx_.ix,ctx_.iy),sw=mv?Math.sin(ph*2.2)*r*.55:0;
  c.rotate(e.f);
  /* Beine */
  c.fillStyle='#262a36';c.beginPath();c.ellipse(sw,-r*.45,r*.4,r*.28,0,0,TAU);c.fill();c.beginPath();c.ellipse(-sw,r*.45,r*.4,r*.28,0,0,TAU);c.fill();
  /* Rucksack */
  if(opt.pack){c.fillStyle=opt.pack;c.beginPath();c.roundRect?c.roundRect(-r*1.05,-r*.55,r*.6,r*1.1,3):c.rect(-r*1.05,-r*.55,r*.6,r*1.1);c.fill()}
  /* Körper */
  c.fillStyle=bodyGrad(c,opt.suit,r);c.beginPath();c.ellipse(-r*.05,0,r*.78,r*1.02,0,0,TAU);c.fill();c.strokeStyle='rgba(0,0,0,.55)';c.lineWidth=1.4;c.stroke();
  /* Schulterpanzer in Teamfarbe */
  if(opt.shoulder){c.fillStyle=bodyGrad(c,col,r*.5);c.strokeStyle='rgba(0,0,0,.5)';c.lineWidth=1;c.beginPath();c.arc(r*.0,-r*.95,r*.42,0,TAU);c.fill();c.stroke();c.beginPath();c.arc(r*.0,r*.95,r*.42,0,TAU);c.fill();c.stroke()}
  /* Waffe */
  var kick=(ctx_.now/1000-(e.atk||-9)/20)<.12?-2:0;
  if(opt.gun==='rifle'){c.fillStyle='#2c313f';c.fillRect(r*.2+kick,r*.28,r*1.5,r*.28);c.fillStyle='#8a93a8';c.fillRect(r*.2+kick,r*.28,r*1.5,r*.08)}
  if(opt.gun==='rocket'){c.fillStyle='#4a5064';c.fillRect(-r*.4+kick,-r*.95,r*2.1,r*.5);c.fillStyle='#ff8a3d';c.fillRect(r*1.55+kick,-r*.95,r*.15,r*.5);c.fillStyle='#9aa3ba';c.fillRect(-r*.4+kick,-r*.95,r*2.1,r*.12)}
  if(opt.gun==='tool'){c.strokeStyle='#cfd6e6';c.lineWidth=2.4;c.beginPath();c.moveTo(r*.3,r*.55);c.lineTo(r*1.2,r*.9);c.stroke();c.fillStyle='#ff7a2a';c.beginPath();c.arc(r*1.25,r*.92,2.4,0,TAU);c.fill()}
  /* Kopf */
  var hg=c.createRadialGradient(r*.2,-r*.15,1,r*.3,0,r*.65);hg.addColorStop(0,'#ffffff');hg.addColorStop(.5,opt.helm||'#cfd5e6');hg.addColorStop(1,'#707a92');
  c.fillStyle=hg;c.beginPath();c.arc(r*.3,0,r*.55,0,TAU);c.fill();c.strokeStyle='rgba(0,0,0,.5)';c.lineWidth=1.2;c.stroke();
  c.fillStyle='rgba(20,40,70,.92)';c.beginPath();c.ellipse(r*.58,0,r*.22,r*.36,0,0,TAU);c.fill();c.fillStyle='rgba(140,220,255,.75)';c.beginPath();c.ellipse(r*.62,-r*.12,r*.08,r*.14,0,0,TAU);c.fill();
  c.fillStyle=col;c.fillRect(r*.12,-r*.5,r*.12,r);
  if(opt.cross){c.rotate(-e.f);c.fillStyle='#fff';c.beginPath();c.arc(0,0,r*.55,0,TAU);c.fill();c.fillStyle='#e23a3a';c.fillRect(-r*.4,-r*.12,r*.8,r*.24);c.fillRect(-r*.12,-r*.4,r*.24,r*.8)}
  if(opt.carry){c.rotate(e.f?0:0);c.fillStyle=opt.carry;c.shadowColor=opt.carry;c.shadowBlur=8;c.beginPath();c.arc(-r*.9,0,r*.38,0,TAU);c.fill();c.shadowBlur=0}
}
var DRAW={
  worker:function(c,e,k){shadowEll(c,k.ix,k.iy,e.r*1.05,e.r*.8);c.save();c.translate(k.ix,k.iy);
    human(c,e,k,{suit:THEME.worker,shoulder:false,pack:'#7a5a2a',gun:'tool',helm:'#ffe08a',carry:e.carry>0?(e.ct?THEME.gas:THEME.mineral):null});c.restore();
    if(e.building||e.mining){c.save();c.translate(k.ix,k.iy);var s=Math.sin(k.now/60)*3;c.fillStyle='rgba(255,220,120,.9)';c.globalCompositeOperation='lighter';c.beginPath();c.arc(Math.cos(e.f)*(e.r+6)+s*.3,Math.sin(e.f)*(e.r+6),3+Math.abs(s)*.5,0,TAU);c.fill();c.restore()}},
  trooper:function(c,e,k){shadowEll(c,k.ix,k.iy,e.r*1.1,e.r*.85);c.save();c.translate(k.ix,k.iy);human(c,e,k,{suit:'#46506a',shoulder:true,gun:'rifle',helm:'#d6dcf0'});c.restore()},
  medic:function(c,e,k){shadowEll(c,k.ix,k.iy,e.r*1.05,e.r*.8);c.save();c.translate(k.ix,k.iy);human(c,e,k,{suit:'#e9eef8',shoulder:false,pack:'#c7d2e6',helm:'#ffffff',cross:true});c.restore()},
  rocketeer:function(c,e,k){shadowEll(c,k.ix,k.iy,e.r*1.2,e.r*.95);c.save();c.translate(k.ix,k.iy);human(c,e,k,{suit:'#5b4a46',shoulder:true,gun:'rocket',helm:'#e8d6c0',pack:'#3a3030'});c.restore()},
  tank:function(c,e,k){
    var r=e.r,mv=moving(e,k.ix,k.iy),ph=k.ix*.2+k.iy*.2;shadowEll(c,k.ix,k.iy,r*1.5,r*1.2);c.save();c.translate(k.ix,k.iy);c.rotate(e.f);
    /* Ketten */
    for(var s=-1;s<=1;s+=2){c.fillStyle='#232733';c.beginPath();c.roundRect?c.roundRect(-r*1.25,s*r*.62-r*.3,r*2.5,r*.6,5):c.rect(-r*1.25,s*r*.62-r*.3,r*2.5,r*.6);c.fill();
      c.strokeStyle='#4b5166';c.lineWidth=1.5;for(var j=-6;j<=6;j++){var tx=((j*r*.2+(mv?ph*r*.9:0))%(r*2.4)+r*2.4)%(r*2.4)-r*1.2;c.beginPath();c.moveTo(tx,s*r*.62-r*.28);c.lineTo(tx,s*r*.62+r*.28);c.stroke()}}
    /* Wanne */
    c.fillStyle=bodyGrad(c,k.col,r*1.3);c.strokeStyle='rgba(0,0,0,.6)';c.lineWidth=1.6;c.beginPath();c.roundRect?c.roundRect(-r*1.1,-r*.72,r*2.2,r*1.44,7):c.rect(-r*1.1,-r*.72,r*2.2,r*1.44);c.fill();c.stroke();
    c.fillStyle='rgba(255,255,255,.18)';c.fillRect(-r*.9,-r*.6,r*1.6,r*.18);c.fillStyle='#1b2030';c.fillRect(-r*1.05,-r*.2,r*.28,r*.4);
    c.restore();
    /* Turm */
    c.save();c.translate(k.ix,k.iy);c.rotate(e.tf);var rec=((k.now/1000-(e.atk||-9)/20)<.14)?-4:0;
    c.fillStyle='#3a4156';c.fillRect(r*.2+rec,-r*.14,r*1.45,r*.28);c.fillStyle='#8791ad';c.fillRect(r*.2+rec,-r*.14,r*1.45,r*.07);c.fillStyle='#202534';c.fillRect(r*1.6+rec,-r*.2,r*.22,r*.4);
    c.fillStyle=bodyGrad(c,shade(k.col,.1),r*.9);c.strokeStyle='rgba(0,0,0,.6)';c.lineWidth=1.5;c.beginPath();c.arc(0,0,r*.68,0,TAU);c.fill();c.stroke();
    c.fillStyle='rgba(255,255,255,.35)';c.beginPath();c.arc(-r*.2,-r*.2,r*.22,0,TAU);c.fill();c.restore()}
};
/* ---------- Gebäude ---------- */
function bevel(c,x,y,w,h,col,r){
  var g=c.createLinearGradient(x,y,x,y+h);g.addColorStop(0,shade(col,.28));g.addColorStop(1,shade(col,-.38));
  c.fillStyle=g;c.strokeStyle='rgba(0,0,0,.65)';c.lineWidth=2;c.beginPath();if(c.roundRect)c.roundRect(x,y,w,h,r||6);else c.rect(x,y,w,h);c.fill();c.stroke();
  c.strokeStyle='rgba(255,255,255,.28)';c.lineWidth=1.5;c.beginPath();c.moveTo(x+3,y+h-3);c.lineTo(x+3,y+3);c.lineTo(x+w-3,y+3);c.stroke();
}
function windows(c,x,y,w,h,n,now,col){c.fillStyle=col||'#ffe9a0';c.shadowColor=col||'#ffd060';c.shadowBlur=6;for(var i=0;i<n;i++){c.globalAlpha=.65+.35*Math.sin(now/500+i*2);c.fillRect(x+i*(w/n),y,Math.max(3,w/n-5),h)}c.globalAlpha=1;c.shadowBlur=0}
var BDRAW={
  hq:function(c,e,k,w,h){
    bevel(c,-w/2+6,-h/2+6,w-12,h-12,'#59627f',10);bevel(c,-w/2+16,-h/2+16,w-32,h-32,'#7683a8',8);
    c.fillStyle=k.col;c.fillRect(-w/2+16,-6,w-32,12);c.fillStyle=shade(k.col,.4);c.fillRect(-w/2+16,-6,w-32,3);
    windows(c,-w/2+26,-h/2+22,w-52,7,6,k.now);windows(c,-w/2+26,h/2-30,w-52,7,6,k.now);
    c.save();c.translate(w*.2,-h*.2);c.fillStyle='#2c3246';c.beginPath();c.arc(0,0,20,0,TAU);c.fill();c.rotate(k.now/900);c.fillStyle='#c6cee6';c.beginPath();c.ellipse(0,0,19,7,0,0,TAU);c.fill();c.strokeStyle='#e8ecf8';c.lineWidth=2;c.beginPath();c.moveTo(0,0);c.lineTo(22,0);c.stroke();c.fillStyle='#ff5252';c.beginPath();c.arc(0,0,3,0,TAU);c.fill();c.restore();
    c.fillStyle='rgba(120,220,255,.9)';c.shadowColor='#6fe0ff';c.shadowBlur=14;c.beginPath();c.arc(-w*.18,h*.05,9+Math.sin(k.now/300)*1.5,0,TAU);c.fill();c.shadowBlur=0},
  depot:function(c,e,k,w,h){
    bevel(c,-w/2+3,-h/2+3,w-6,h-6,'#6a7490',6);
    for(var i=0;i<2;i++)for(var j=0;j<2;j++){var bx=-w/2+8+i*(w/2-6),by=-h/2+8+j*(h/2-6);bevel(c,bx,by,w/2-10,h/2-10,i===j?'#c9a64a':'#a98a38',3);c.fillStyle=k.col;c.fillRect(bx+2,by+(h/2-10)/2-2,w/2-14,4)}
    c.fillStyle='#fff';c.globalAlpha=.85;c.font='700 16px system-ui';c.textAlign='center';c.fillText('+8',0,5);c.globalAlpha=1},
  barracks:function(c,e,k,w,h){
    bevel(c,-w/2+4,-h/2+4,w-8,h-8,'#566079',8);bevel(c,-w/2+12,-h/2+12,w-24,h*.45,'#6d7a9c',5);
    c.fillStyle='#1a1f2e';c.fillRect(-w*.18,h*.12,w*.36,h*.34);c.fillStyle='rgba(255,170,60,.25)';c.fillRect(-w*.18,h*.12,w*.36,h*.34);
    c.strokeStyle='rgba(255,255,255,.18)';c.lineWidth=2;for(var i=1;i<5;i++){c.beginPath();c.moveTo(-w*.18,h*.12+i*h*.068);c.lineTo(w*.18,h*.12+i*h*.068);c.stroke()}
    c.fillStyle=k.col;c.fillRect(-w/2+12,-h/2+h*.46+14,w-24,7);windows(c,-w/2+20,-h/2+22,w-40,6,5,k.now);
    c.fillStyle='#d9dff0';c.fillRect(w/2-20,-h/2+8,3,22);c.fillStyle=k.col;c.beginPath();c.moveTo(w/2-17,-h/2+8);c.lineTo(w/2-4,-h/2+14);c.lineTo(w/2-17,-h/2+20);c.fill()},
  factory:function(c,e,k,w,h){
    bevel(c,-w/2+3,-h/2+3,w-6,h-6,'#5a5f70',8);bevel(c,-w/2+10,-h/2+10,w-20,h*.5,'#737a90',4);
    c.fillStyle='#232838';c.fillRect(-w*.24,h*.14,w*.48,h*.3);c.strokeStyle='#ffb43c';c.lineWidth=3;c.setLineDash([8,6]);c.strokeRect(-w*.24,h*.14,w*.48,h*.3);c.setLineDash([]);
    c.fillStyle=k.col;c.fillRect(-w/2+10,-h/2+h*.5+14,w-20,6);
    c.save();c.translate(w*.28,-h*.28);c.fillStyle='#3b4052';c.fillRect(-9,-9,18,18);c.rotate(k.now/700);c.strokeStyle='#ffb43c';c.lineWidth=3;c.beginPath();c.arc(0,0,11,0,TAU);c.stroke();for(var i=0;i<6;i++){c.rotate(TAU/6);c.fillStyle='#ffb43c';c.fillRect(10,-2,5,4)}c.restore();
    windows(c,-w/2+18,-h/2+16,w*.5,6,4,k.now,'#9fe8ff')},
  refinery:function(c,e,k,w,h){
    bevel(c,-w/2+3,-h/2+3,w-6,h-6,'#4c5368',6);
    [[-w*.2,-h*.15],[w*.2,-h*.15],[0,h*.2]].forEach(function(p,i){var g=c.createRadialGradient(p[0]-5,p[1]-5,2,p[0],p[1],15);g.addColorStop(0,'#e3e8f5');g.addColorStop(1,'#6e7894');c.fillStyle=g;c.beginPath();c.arc(p[0],p[1],14,0,TAU);c.fill();c.strokeStyle='rgba(0,0,0,.6)';c.lineWidth=1.5;c.stroke();c.fillStyle=k.col;c.fillRect(p[0]-10,p[1]-2,20,4)});
    if(e.done){var f=1+Math.sin(k.now/90)*.25;c.fillStyle='rgba(125,255,138,.8)';c.shadowColor=THEME.gas;c.shadowBlur=14;c.beginPath();c.ellipse(0,h*.38,4*f,7*f,0,0,TAU);c.fill();c.shadowBlur=0}},
  turret:function(c,e,k,w,h){
    bevel(c,-w/2+4,-h/2+4,w-8,h-8,'#566079',10);c.fillStyle='#2b3144';c.beginPath();c.arc(0,0,18,0,TAU);c.fill();
    c.save();c.rotate(e.tf);var rec=((k.now/1000-(e.atk||-9)/20)<.12)?-3:0;c.fillStyle='#8c96b0';c.fillRect(2+rec,-4,28,8);c.fillStyle='#2b3144';c.fillRect(26+rec,-5,6,10);c.fillStyle=k.col;c.beginPath();c.arc(0,0,13,0,TAU);c.fill();c.strokeStyle='rgba(0,0,0,.6)';c.lineWidth=2;c.stroke();c.fillStyle='rgba(255,255,255,.3)';c.beginPath();c.arc(-3,-4,5,0,TAU);c.fill();c.restore()}
};
function drawMineral(c,e,k){
  var x=e.x,y=e.y;c.fillStyle='rgba(0,0,0,.3)';c.beginPath();c.ellipse(x+4,y+10,18,9,0,0,TAU);c.fill();
  var s=Math.max(.45,Math.min(1,e.amt/1500+.3));
  for(var i=0;i<4;i++){var a=i*1.7+e.vr,ox=Math.cos(a)*7*s,oy=Math.sin(a)*5*s,hh=(16+i*3+e.vr*2)*s;
    c.save();c.translate(x+ox,y+oy);c.rotate((i-1.5)*.22);var g=c.createLinearGradient(-6,-hh,6,4);g.addColorStop(0,'#c8f4ff');g.addColorStop(.45,THEME.mineral);g.addColorStop(1,THEME.mineralDark);
    c.fillStyle=g;c.strokeStyle='rgba(6,50,90,.8)';c.lineWidth=1.3;c.beginPath();c.moveTo(0,-hh);c.lineTo(7*s,-hh*.35);c.lineTo(5*s,5);c.lineTo(-5*s,5);c.lineTo(-7*s,-hh*.35);c.closePath();c.fill();c.stroke();
    c.fillStyle='rgba(255,255,255,.6)';c.beginPath();c.moveTo(-1,-hh+3);c.lineTo(-4*s,-hh*.35);c.lineTo(-2,-2);c.closePath();c.fill();c.restore()}
  var tw=(Math.sin(k.now/400+e.id)+1)/2;c.globalCompositeOperation='lighter';c.fillStyle='rgba(180,240,255,'+(.25+tw*.4)+')';c.beginPath();c.arc(x-4,y-12,3+tw*2,0,TAU);c.fill();c.globalCompositeOperation='source-over';
}
function drawGeyser(c,e,k){
  var x=e.x,y=e.y;c.fillStyle='rgba(0,0,0,.35)';c.beginPath();c.ellipse(x+3,y+5,30,24,0,0,TAU);c.fill();
  var g=c.createRadialGradient(x,y,4,x,y,30);g.addColorStop(0,'#2a3a2a');g.addColorStop(.6,'#4a5a48');g.addColorStop(1,'#6a7a68');c.fillStyle=g;c.beginPath();c.arc(x,y,29,0,TAU);c.fill();c.strokeStyle='rgba(0,0,0,.55)';c.lineWidth=2;c.stroke();
  c.fillStyle='rgba(125,255,138,'+(.55+.25*Math.sin(k.now/350))+')';c.shadowColor=THEME.gas;c.shadowBlur=18;c.beginPath();c.arc(x,y,12+Math.sin(k.now/300+e.id)*2,0,TAU);c.fill();c.shadowBlur=0;
  for(var i=0;i<3;i++){var t=((k.now/1400+i/3)%1);c.fillStyle='rgba(170,255,180,'+(.4*(1-t))+')';c.beginPath();c.arc(x+Math.sin(t*6+i)*6,y-t*30,5+t*8,0,TAU);c.fill()}
}
/* ---------- Partikel ---------- */
function P(o){parts.push(o)}
function consume(G,cb){
  var ev=G.ev;for(var i=0;i<ev.length;i++){var e=ev[i],j,a;
    switch(e.t){
    case 'shot':
      if(e.k==='tank'){P({t:'shell',x:e.x,y:e.y,tx:e.tx,ty:e.ty,life:.22,max:.22});for(j=0;j<7;j++){a=Math.atan2(e.ty-e.y,e.tx-e.x)+(Math.random()-.5)*.6;P({t:'spark',x:e.x,y:e.y,vx:Math.cos(a)*160,vy:Math.sin(a)*160,life:.25,max:.25,c:'255,200,100',s:2.5})}P({t:'flash',x:e.x,y:e.y,life:.12,max:.12,s:26,c:'255,200,120'})}
      else if(e.k==='rocketeer'){P({t:'rocket',x:e.x,y:e.y,tx:e.tx,ty:e.ty,life:.35,max:.35})}
      else if(e.k==='turret'){P({t:'tracer',x:e.x,y:e.y,tx:e.tx,ty:e.ty,life:.1,max:.1,c:'255,230,120'});P({t:'flash',x:e.x,y:e.y,life:.1,max:.1,s:18,c:'255,230,140'})}
      else{P({t:'tracer',x:e.x,y:e.y,tx:e.tx,ty:e.ty,life:.09,max:.09,c:e.k==='worker'?'255,255,255':'255,240,150'});if(e.k!=='worker')P({t:'flash',x:e.x,y:e.y,life:.08,max:.08,s:12,c:'255,240,170'})}
      cb&&cb('shot',e);break;
    case 'hit':for(j=0;j<3;j++)P({t:'spark',x:e.tx||e.x,y:e.ty||e.y,vx:(Math.random()-.5)*110,vy:(Math.random()-.5)*110,life:.25,max:.25,c:'255,210,120',s:2});break;
    case 'boom':P({t:'ring',x:e.x,y:e.y,life:.35,max:.35,s:e.s*1.3,c:'255,170,70'});P({t:'flash',x:e.x,y:e.y,life:.18,max:.18,s:e.s*1.8,c:'255,190,100'});break;
    case 'die':
      var big=e.b?1:0,n=big?36:10,rad=big?(e.r||60):e.r;
      P({t:'flash',x:e.x,y:e.y,life:big?.45:.25,max:big?.45:.25,s:big?rad*2.6:34,c:'255,190,100'});P({t:'ring',x:e.x,y:e.y,life:big?.7:.35,max:big?.7:.35,s:big?rad*1.6:34,c:'255,160,60'});
      for(j=0;j<n;j++){a=Math.random()*TAU;var sp=(big?60:40)+Math.random()*(big?200:90);P({t:'spark',x:e.x+(Math.random()-.5)*(big?rad:6),y:e.y+(Math.random()-.5)*(big?rad:6),vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,life:.5+Math.random()*.6,max:1.1,c:Math.random()<.5?'255,160,60':'255,90,40',s:big?4:2.5})}
      for(j=0;j<(big?12:3);j++){a=Math.random()*TAU;var fr=Math.random()*(big?rad*.7:8);P({t:'fire',x:e.x+Math.cos(a)*fr,y:e.y+Math.sin(a)*fr,vx:Math.cos(a)*14,vy:-26-Math.random()*30,life:.6+Math.random()*.7,max:1.3,s:(big?30:14)+Math.random()*14})}
      for(j=0;j<(big?18:4);j++){a=Math.random()*TAU;var spd=60+Math.random()*190;P({t:'debris',x:e.x,y:e.y,vx:Math.cos(a)*spd,vy:Math.sin(a)*spd*.6,z:4,vz:120+Math.random()*220,rot:Math.random()*6,vr:(Math.random()-.5)*14,s:(big?4:2.5)+Math.random()*(big?6:3),col:Math.random()<.4?'#ffb04a':Math.random()<.5?'#6b7088':'#3a3e50',life:1.6,max:1.6})}
      bake(e.x,e.y,big?rad*1.5:e.r*3,big?'crater':'scorch');
      for(j=0;j<(big?18:5);j++)P({t:'smoke',x:e.x+(Math.random()-.5)*(big?rad*1.2:10),y:e.y+(Math.random()-.5)*(big?rad*1.2:10),vx:(Math.random()-.5)*20,vy:-20-Math.random()*25,life:1.2+Math.random()*1.4,max:2.6,s:big?22:10});
      cb&&cb('die',e);break;
    case 'heal':for(j=0;j<2;j++)P({t:'plus',x:e.x+(Math.random()-.5)*14,y:e.y-4,vy:-28,life:.8,max:.8});break;
    case 'cash':P({t:'pop',x:e.x,y:e.y-10,life:.5,max:.5,c:e.c?'125,255,138':'120,220,255'});break;
    case 'spawn':P({t:'ring',x:e.x,y:e.y,life:.45,max:.45,s:26,c:'140,220,255'});cb&&cb('spawn',e);break;
    case 'place':P({t:'ring',x:e.x,y:e.y,life:.5,max:.5,s:50,c:'255,255,255'});cb&&cb('place',e);break;
    case 'built':P({t:'ring',x:e.x,y:e.y,life:.8,max:.8,s:90,c:'130,255,170'});for(j=0;j<14;j++){a=Math.random()*TAU;P({t:'spark',x:e.x,y:e.y,vx:Math.cos(a)*90,vy:Math.sin(a)*90,life:.8,max:.8,c:'160,255,190',s:3})}cb&&cb('built',e);break;
    case 'alert':case 'fail':case 'defeat':cb&&cb(e.t,e);break;
    }
  }
  ev.length=0;
}
function drawParts(c,dt,now){
  var keep=[];
  for(var i=0;i<parts.length;i++){var p=parts[i];p.life-=dt;if(p.life<=0)continue;keep.push(p);var f=p.life/p.max;
    switch(p.t){
    case 'spark':p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=.94;p.vy*=.94;c.globalCompositeOperation='lighter';c.fillStyle='rgba('+p.c+','+f+')';c.beginPath();c.arc(p.x,p.y,p.s*f+.5,0,TAU);c.fill();c.globalCompositeOperation='source-over';break;
    case 'smoke':p.x+=p.vx*dt;p.y+=p.vy*dt;c.fillStyle='rgba(40,40,48,'+(.35*f)+')';c.beginPath();c.arc(p.x,p.y,p.s*(1.6-f*.6),0,TAU);c.fill();break;
    case 'ring':c.strokeStyle='rgba('+p.c+','+f+')';c.lineWidth=3*f+1;c.beginPath();c.arc(p.x,p.y,p.s*(1-f)+4,0,TAU);c.stroke();break;
    case 'flash':{if(QUAL>=1)LIGHTS.push({x:p.x,y:p.y,r:p.s*2.6,c:p.c,a:.9*f});c.globalCompositeOperation='lighter';var g=c.createRadialGradient(p.x,p.y,0,p.x,p.y,p.s);g.addColorStop(0,'rgba('+p.c+','+f+')');g.addColorStop(1,'rgba('+p.c+',0)');c.fillStyle=g;c.beginPath();c.arc(p.x,p.y,p.s,0,TAU);c.fill();c.globalCompositeOperation='source-over';break}
    case 'tracer':c.globalCompositeOperation='lighter';c.strokeStyle='rgba('+p.c+','+f+')';c.lineWidth=2;c.beginPath();var q=1-f;c.moveTo(p.x+(p.tx-p.x)*Math.max(0,q-.35),p.y+(p.ty-p.y)*Math.max(0,q-.35));c.lineTo(p.x+(p.tx-p.x)*q,p.y+(p.ty-p.y)*q);c.stroke();c.globalCompositeOperation='source-over';break;
    case 'shell':case 'rocket':{var qq=1-f,sx=p.x+(p.tx-p.x)*qq,sy=p.y+(p.ty-p.y)*qq;if(QUAL>=1)LIGHTS.push({x:sx,y:sy,r:50,c:'255,170,80',a:.8});if(p.t==='rocket'&&Math.random()<.9)P({t:'smoke',x:sx,y:sy,vx:0,vy:0,life:.5,max:.5,s:5});
      c.globalCompositeOperation='lighter';var g2=c.createRadialGradient(sx,sy,0,sx,sy,p.t==='shell'?9:7);g2.addColorStop(0,'rgba(255,240,180,1)');g2.addColorStop(1,'rgba(255,120,30,0)');c.fillStyle=g2;c.beginPath();c.arc(sx,sy,p.t==='shell'?9:7,0,TAU);c.fill();c.globalCompositeOperation='source-over';break}
    case 'plus':p.y+=p.vy*dt;c.fillStyle='rgba(120,255,160,'+f+')';c.fillRect(p.x-1.5,p.y-5,3,10);c.fillRect(p.x-5,p.y-1.5,10,3);break;
    case 'pop':c.fillStyle='rgba('+p.c+','+f+')';c.beginPath();c.arc(p.x,p.y-(1-f)*12,3,0,TAU);c.fill();break;
    case 'fire':{p.x+=p.vx*dt;p.y+=p.vy*dt;p.s*=1+dt*.5;var fl=lightSprite(f>.55?'255,190,80':f>.25?'255,110,40':'90,40,20');c.globalCompositeOperation='lighter';c.globalAlpha=Math.min(1,f*1.4);c.drawImage(fl,p.x-p.s,p.y-p.s,p.s*2,p.s*2);c.globalAlpha=1;c.globalCompositeOperation='source-over';if(f>.3&&QUAL>=1)LIGHTS.push({x:p.x,y:p.y,r:p.s*3,c:'255,150,60',a:.7*f});break}
    case 'debris':{p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.vz-=620*dt;if(p.z<0){p.z=0;p.vz*=-.35;p.vx*=.6;p.vy*=.6;p.vr*=.6}p.rot+=p.vr*dt;
      c.fillStyle='rgba(0,0,0,.3)';c.beginPath();c.ellipse(p.x+2,p.y+3,p.s,p.s*.6,0,0,TAU);c.fill();c.save();c.translate(p.x,p.y-p.z*.5);c.rotate(p.rot);c.fillStyle=p.col;c.globalAlpha=Math.min(1,f*2.5);c.beginPath();c.moveTo(-p.s,-p.s*.6);c.lineTo(p.s*.8,-p.s);c.lineTo(p.s,p.s*.5);c.lineTo(-p.s*.4,p.s);c.closePath();c.fill();c.restore();c.globalAlpha=1;break}
    case 'scorch':c.fillStyle='rgba(0,0,0,'+(.3*Math.min(1,f*3))+')';c.beginPath();c.ellipse(p.x,p.y,p.s,p.s*.7,0,0,TAU);c.fill();break;
    }
  }
  parts=keep;if(parts.length>1400)parts.splice(0,parts.length-1000);
}

/* =================== Vorgerenderte Sprites (2,5D, 24 Richtungen) =================== */
if(!CanvasRenderingContext2D.prototype.roundRect){CanvasRenderingContext2D.prototype.roundRect=function(x,y,w,h,r){r=Math.min(r||0,w/2,h/2);this.moveTo(x+r,y);this.arcTo(x+w,y,x+w,y+h,r);this.arcTo(x+w,y+h,x,y+h,r);this.arcTo(x,y+h,x,y,r);this.arcTo(x,y,x+w,y,r);this.closePath()}}
var NDIR=24,SPC={},OL='rgba(0,0,0,.62)';
function lightV(ang){var lx=-.55,ly=-.8,ca=Math.cos(-ang),sa=Math.sin(-ang);return [lx*ca-ly*sa,lx*sa+ly*ca]}
function ballG(c,ang,x,y,r,col,hi){var l=lightV(ang),g=c.createRadialGradient(x+l[0]*r*.55,y+l[1]*r*.55,r*.04,x,y,r*1.2);g.addColorStop(0,shade(col,hi==null?.6:hi));g.addColorStop(.45,col);g.addColorStop(1,shade(col,-.58));return g}
function boxG(c,ang,x0,y0,x1,y1,col){var l=lightV(ang),cx=(x0+x1)/2,cy=(y0+y1)/2,e=Math.max(Math.abs(x1-x0),Math.abs(y1-y0))/2+.01,g=c.createLinearGradient(cx+l[0]*e,cy+l[1]*e,cx-l[0]*e,cy-l[1]*e);g.addColorStop(0,shade(col,.42));g.addColorStop(.45,col);g.addColorStop(1,shade(col,-.5));return g}
function rb(c,ang,x,y,w,h,r,col,ol){c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=boxG(c,ang,x,y,x+w,y+h,col);c.fill();if(ol!==false){c.strokeStyle=ol||OL;c.lineWidth=.8;c.stroke()}}
function poly(c,ang,pts,col,ol){c.beginPath();var x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;pts.forEach(function(p,i){c[i?'lineTo':'moveTo'](p[0],p[1]);x0=Math.min(x0,p[0]);y0=Math.min(y0,p[1]);x1=Math.max(x1,p[0]);y1=Math.max(y1,p[1])});c.closePath();c.fillStyle=boxG(c,ang,x0,y0,x1,y1,col);c.fill();if(ol!==false){c.strokeStyle=ol||OL;c.lineWidth=.8;c.stroke()}}
function ball(c,ang,x,y,r,col,hi,ol){c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=ballG(c,ang,x,y,r,col,hi);c.fill();if(ol!==false){c.strokeStyle=ol||OL;c.lineWidth=.8;c.stroke()}}
function glow(c,x,y,r,col){c.save();c.shadowColor=col;c.shadowBlur=r*2.2;c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,TAU);c.fill();c.restore()}
function paintInf(c,ang,fr,col,r,o){
  var sw=Math.sin(fr/4*TAU)*r*.55,bob=Math.abs(Math.sin(fr/4*TAU*1))*.0;
  [[sw,-1],[-sw,1]].forEach(function(b){var bx=b[0],by=b[1]*r*.5;rb(c,ang,bx-r*.46,by-r*.22,r*.92,r*.44,r*.2,'#2b3142');c.fillStyle='rgba(255,255,255,.28)';c.fillRect(bx-r*.2,by-r*.14,r*.4,r*.08);ball(c,ang,bx+r*.1,by,r*.17,'#59627c')});
  /* Rucksack */
  if(o.pack==='thruster'){rb(c,ang,-r*1.3,-r*.56,r*.72,r*1.12,r*.2,'#5b657f');c.strokeStyle='rgba(0,0,0,.55)';c.lineWidth=.8;for(var i=0;i<3;i++){c.beginPath();c.moveTo(-r*1.2,-r*.35+i*r*.3);c.lineTo(-r*.7,-r*.35+i*r*.3);c.stroke()}glow(c,-r*1.32,-r*.28,r*.13,'#5fe0ff');glow(c,-r*1.32,r*.28,r*.13,'#5fe0ff')}
  else if(o.pack==='tank'){ball(c,ang,-r*1.0,-r*.34,r*.38,'#e8eef8');ball(c,ang,-r*1.0,r*.34,r*.38,'#e8eef8');c.fillStyle='#3be37a';c.beginPath();c.ellipse(-r*1.0,-r*.34,r*.2,r*.22,0,0,TAU);c.ellipse(-r*1.0,r*.34,r*.2,r*.22,0,0,TAU);c.fill();rb(c,ang,-r*.95,-r*.2,r*.4,r*.4,2,'#aab4c8')}
  else if(o.pack==='ammo'){rb(c,ang,-r*1.35,-r*.7,r*.85,r*1.4,r*.18,'#4b4540');rb(c,ang,-r*1.25,-r*.55,r*.3,r*1.1,2,'#7a6c58');c.fillStyle='#ffb347';for(var j=0;j<3;j++)c.fillRect(-r*.9,-r*.45+j*r*.34,r*.26,r*.14)}
  else if(o.pack==='cargo'){rb(c,ang,-r*1.4,-r*.62,r*.9,r*1.24,r*.15,'#8a6a2e');c.strokeStyle='rgba(0,0,0,.55)';c.lineWidth=1;c.beginPath();c.moveTo(-r*1.4,0);c.lineTo(-r*.5,0);c.stroke();rb(c,ang,-r*1.25,-r*.45,r*.4,r*.9,2,'#c9a04a')}
  /* Torso */
  rb(c,ang,-r*.78,-r*.86,r*1.56,r*1.72,r*.5,o.suit);
  rb(c,ang,-r*.05,-r*.58,r*.78,r*1.16,r*.32,o.chest||shade(col,-.1));
  c.strokeStyle='rgba(255,255,255,.22)';c.lineWidth=.8;c.beginPath();c.moveTo(r*.05,-r*.3);c.lineTo(r*.6,-r*.3);c.stroke();c.fillStyle='rgba(0,0,0,.28)';c.fillRect(-r*.4,-r*.08,r*.5,r*.16);
  /* Arme */
  c.lineCap='round';c.strokeStyle='#323a50';c.lineWidth=r*.34;
  c.beginPath();c.moveTo(r*.1,-r*.82);c.lineTo(r*1.05,-r*.55);c.stroke();c.beginPath();c.moveTo(r*.1,r*.82);c.lineTo(r*.95,r*.38);c.stroke();
  /* Waffe */
  if(o.weapon==='rifle'){rb(c,ang,r*.3,r*.12,r*.55,r*.42,r*.1,'#38405a');rb(c,ang,r*.8,r*.14,r*1.05,r*.4,r*.1,'#4b5470');c.fillStyle='#aeb7cc';c.fillRect(r*1.8,r*.24,r*.95,r*.18);c.fillStyle='#e6ecf8';c.fillRect(r*1.8,r*.24,r*.95,r*.05);c.fillStyle='#161a26';c.fillRect(r*2.6,r*.19,r*.2,r*.28);glow(c,r*1.3,r*.08,r*.1,'#5fe0ff');rb(c,ang,r*1.1,r*.5,r*.28,r*.42,2,'#242a3a')}
  else if(o.weapon==='launcher'){rb(c,ang,-r*.3,-r*1.5,r*2.7,r*.56,r*.24,'#555d75');rb(c,ang,-r*.3,-r*.98,r*2.7,r*.5,r*.24,'#4a5168');c.fillStyle='#ff8a3d';c.fillRect(r*2.25,-r*1.46,r*.18,r*.48);c.fillRect(r*2.25,-r*.94,r*.18,r*.42);c.fillStyle='rgba(255,255,255,.3)';c.fillRect(-r*.2,-r*1.46,r*2.4,r*.08);rb(c,ang,r*.4,r*.1,r*.9,r*.42,r*.1,'#3a4158')}
  else if(o.weapon==='syringe'){rb(c,ang,r*.6,r*.14,r*.9,r*.34,r*.12,'#e8eef8');c.fillStyle='#3be37a';c.fillRect(r*1.5,r*.22,r*.6,r*.16);glow(c,r*2.1,r*.3,r*.1,'#6bffa5')}
  else if(o.weapon==='torch'){c.strokeStyle='#b8c0d4';c.lineWidth=r*.2;c.beginPath();c.moveTo(r*.9,r*.4);c.lineTo(r*1.7,r*.8);c.stroke();glow(c,r*1.78,r*.84,r*.17,'#ffb050');rb(c,ang,r*.7,-r*.3,r*.5,r*.3,2,'#6a7088')}
  /* Hände */
  ball(c,ang,r*1.05,-r*.55,r*.2,'#20242f');ball(c,ang,r*.95,r*.38,r*.2,'#20242f');
  /* Schulterpanzer */
  [[-1],[1]].forEach(function(sd){var y=sd[0]*r*.95;ball(c,ang,r*.02,y,r*(o.sh||.4),col,.6);c.strokeStyle='rgba(255,255,255,.3)';c.lineWidth=.8;c.beginPath();c.arc(r*.02,y,r*(o.sh||.4)*.72,3.6,5.2);c.stroke();c.fillStyle='rgba(0,0,0,.28)';c.fillRect(-r*.2,y-r*.06,r*.45,r*.12)});
  if(o.cross){c.fillStyle='#fff';c.fillRect(-r*.28,-r*.95-r*.1,r*.56,r*.2);c.fillRect(-r*.1,-r*.95-r*.28,r*.2,r*.56);c.fillStyle='#e23a3a';c.fillRect(-r*.24,-r*.95-r*.06,r*.48,r*.12);c.fillRect(-r*.06,-r*.95-r*.24,r*.12,r*.48)}
  /* Kopf */
  ball(c,ang,r*.2,0,r*.54,o.helm||'#c9d3e8',.7);
  if(o.visor==='goggles'){ball(c,ang,r*.55,-r*.2,r*.2,'#ffd34d',.8);ball(c,ang,r*.55,r*.2,r*.2,'#ffd34d',.8);c.strokeStyle='#2a2a32';c.lineWidth=1.3;c.beginPath();c.moveTo(r*.4,-r*.5);c.lineTo(r*.4,r*.5);c.stroke()}
  else{var vg=c.createLinearGradient(r*.35,-r*.4,r*.75,r*.4);vg.addColorStop(0,'#0c1a30');vg.addColorStop(.5,'#2a7ab8');vg.addColorStop(1,'#09121f');c.fillStyle=vg;c.beginPath();c.ellipse(r*.6,0,r*.22,r*.4,0,0,TAU);c.fill();c.strokeStyle=OL;c.lineWidth=.7;c.stroke();c.fillStyle='rgba(255,255,255,.65)';c.beginPath();c.ellipse(r*.66,-r*.16,r*.07,r*.18,0,0,TAU);c.fill()}
  c.fillStyle=col;c.fillRect(r*.02,-r*.5,r*.1,r);
  c.strokeStyle='#8d97ad';c.lineWidth=.9;c.beginPath();c.moveTo(-r*.05,-r*.42);c.lineTo(-r*.7,-r*.62);c.stroke();
}
function paintTankHull(c,ang,fr,col,r){
  var off=(fr/4)*r*.5;
  [-1,1].forEach(function(sd){var y=sd*r*.72;
    c.beginPath();c.roundRect(-r*1.38,y-r*.34,r*2.76,r*.68,r*.3);c.fillStyle='#1b1e28';c.fill();c.strokeStyle=OL;c.lineWidth=.9;c.stroke();
    c.strokeStyle='#3d4458';c.lineWidth=1.1;for(var i=-8;i<=8;i++){var tx=((i*r*.5+off)%(r*2.5));if(tx>r*1.2)tx-=r*2.5;if(tx<-r*1.2)continue;c.beginPath();c.moveTo(tx,y-r*.3);c.lineTo(tx,y+r*.3);c.stroke()}
    [-.95,-.45,.05,.55,1.0].forEach(function(wx,wi){ball(c,ang,r*wx,y,r*.2,'#7a8399',.5)});
    ball(c,ang,-r*1.12,y,r*.26,'#5b647a');ball(c,ang,r*1.12,y,r*.27,'#5b647a',.5);
  });
  /* Kettenschürzen in Teamfarbe */
  [-1,1].forEach(function(sd){var y=sd*r*.98;rb(c,ang,-r*1.15,y-r*.1,r*2.3,r*.2,r*.1,shade(col,-.15))});
  /* Wanne */
  poly(c,ang,[[-r*1.25,-r*.82],[r*.85,-r*.82],[r*1.3,-r*.42],[r*1.3,r*.42],[r*.85,r*.82],[-r*1.25,r*.82]],col);
  c.strokeStyle='rgba(255,255,255,.25)';c.lineWidth=.9;c.beginPath();c.moveTo(-r*1.15,-r*.7);c.lineTo(r*.82,-r*.7);c.lineTo(r*1.2,-r*.36);c.stroke();
  c.strokeStyle='rgba(0,0,0,.35)';c.beginPath();c.moveTo(r*.2,-r*.8);c.lineTo(r*.2,r*.8);c.moveTo(-r*.6,-r*.8);c.lineTo(-r*.6,r*.8);c.stroke();
  /* Motorraum */
  c.fillStyle='#14161e';c.fillRect(-r*1.15,-r*.5,r*.5,r);c.strokeStyle='#ff8a3d';c.lineWidth=.9;for(var g=0;g<5;g++){c.beginPath();c.moveTo(-r*1.12,-r*.4+g*r*.2);c.lineTo(-r*.7,-r*.4+g*r*.2);c.stroke()}
  glow(c,-r*1.15,-r*.2,r*.09,'#ff9a50');glow(c,-r*1.15,r*.2,r*.09,'#ff9a50');
  glow(c,r*1.28,-r*.3,r*.1,'#fff2a8');glow(c,r*1.28,r*.3,r*.1,'#fff2a8');
  c.fillStyle='rgba(255,255,255,.8)';c.font='bold '+(r*.5)+'px sans-serif';c.save();c.translate(r*.55,r*.55);c.rotate(0);c.fillRect(0,0,r*.4,r*.1);c.restore();
}
function paintTankTurret(c,ang,col,r){
  /* Rohr */
  rb(c,ang,r*.5,-r*.2,r*1.55,r*.4,r*.1,'#4c556e');c.fillStyle='rgba(255,255,255,.35)';c.fillRect(r*.55,-r*.15,r*1.45,r*.07);
  rb(c,ang,r*.5,-r*.28,r*.4,r*.56,r*.08,'#2e3446');rb(c,ang,r*1.9,-r*.3,r*.34,r*.6,r*.08,'#2a2f40');c.fillStyle='#10131b';c.fillRect(r*2.2,-r*.24,r*.12,r*.48);
  /* Drehkranz und Turm */
  ball(c,ang,0,0,r*.74,'#2b3040',.3);
  poly(c,ang,[[-r*.62,-r*.55],[r*.3,-r*.66],[r*.72,-r*.28],[r*.72,r*.28],[r*.3,r*.66],[-r*.62,r*.55]],shade(col,.05));
  c.strokeStyle='rgba(255,255,255,.3)';c.lineWidth=.9;c.beginPath();c.moveTo(-r*.5,-r*.45);c.lineTo(r*.25,-r*.56);c.lineTo(r*.6,-r*.25);c.stroke();
  ball(c,ang,-r*.15,-r*.1,r*.24,'#3a4258',.6);c.strokeStyle='#8d97ad';c.lineWidth=.9;c.beginPath();c.arc(-r*.15,-r*.1,r*.15,0,TAU);c.stroke();
  rb(c,ang,-r*.55,r*.2,r*.5,r*.28,2,'#4a516a');glow(c,r*.55,0,r*.07,'#ff5a5a');
  c.strokeStyle='#aab4c8';c.lineWidth=.9;c.beginPath();c.moveTo(-r*.5,-r*.4);c.lineTo(-r*1.0,-r*.75);c.stroke();
}
var PAINT={
  worker:{S:48,r:9,f:function(c,a,fr,col,r){paintInf(c,a,fr,col,r,{suit:'#e8a22a',chest:'#f4c04a',pack:'cargo',weapon:'torch',helm:'#ffe08a',visor:'goggles',sh:.37})}},
  trooper:{S:52,r:9,f:function(c,a,fr,col,r){paintInf(c,a,fr,col,r,{suit:'#4b5774',pack:'thruster',weapon:'rifle',helm:'#cfd8ec'})}},
  medic:{S:48,r:9,f:function(c,a,fr,col,r){paintInf(c,a,fr,col,r,{suit:'#dfe6f2',chest:'#f4f8ff',pack:'tank',weapon:'syringe',helm:'#ffffff',cross:1,sh:.37})}},
  rocketeer:{S:60,r:10.5,f:function(c,a,fr,col,r){paintInf(c,a,fr,col,r,{suit:'#6a5348',pack:'ammo',weapon:'launcher',helm:'#e6d4bf',sh:.45})}},
  tank:{S:96,r:15,f:function(c,a,fr,col,r){paintTankHull(c,a,fr,col,r)}}
};
function getSprite(kind,col,ang,fr,turret){
  var key=kind+col+(turret?'T':'H')+ang+'_'+fr;if(SPC[key])return SPC[key];
  var P=PAINT[kind],sc=2,cv=document.createElement('canvas');cv.width=cv.height=P.S*sc;var c=cv.getContext('2d');
  c.scale(sc,sc);c.translate(P.S/2,P.S/2);var a=ang/NDIR*TAU;c.rotate(a);
  if(turret)paintTankTurret(c,a,col,P.r);else P.f(c,a,fr,col,P.r);
  return SPC[key]=cv;
}
function dIdx(a,n){return ((Math.round(a/TAU*n)%n)+n)%n}
function drawUnitSprite(c,e,k){
  var P=PAINT[e.k];if(!P)return false;
  var ix=k.ix,iy=k.iy,mv=moving(e,ix,iy),fr=mv?(((Math.floor((ix+iy)/(e.k==='tank'?5:7)))%4)+4)%4:0;
  var spr=getSprite(e.k,k.col,dIdx(e.f,NDIR),fr,false);
  if(e.k==='worker'&&e.carry>0){glow(c,ix-Math.cos(e.f)*e.r*1.3,iy-Math.sin(e.f)*e.r*1.3,3.2,e.ct?THEME.gas:THEME.mineral)}
  c.drawImage(spr,ix-P.S/2,iy-P.S/2,P.S,P.S);
  if(e.k==='tank'){var tsp=getSprite('tank',k.col,dIdx(e.tf,32)*(NDIR/32)%NDIR>=0?Math.round(dIdx(e.tf,NDIR)):0,0,true),rec=((k.now/1000-(e.atk||-9)/20)<.14)?-3:0;
    /* feinere Turmrichtung: 24 Stufen genügen */
    c.save();c.translate(ix,iy);c.translate(Math.cos(e.tf)*rec,Math.sin(e.tf)*rec);c.drawImage(tsp,-P.S/2,-P.S/2,P.S,P.S);c.restore()}
  return true;
}
/* ---- Gebäude als Sprites ---- */
function block(c,ang,x,y,w,h,ht,col,top){
  c.fillStyle=shade(col,-.55);c.fillRect(x,y+h,w,ht);c.fillStyle='rgba(255,255,255,.12)';c.fillRect(x,y+h,w,1.2);
  c.strokeStyle='rgba(0,0,0,.5)';c.lineWidth=.8;c.strokeRect(x,y+h,w,ht);
  c.fillStyle=shade(col,-.35);c.beginPath();c.moveTo(x+w,y);c.lineTo(x+w+0,y+h);c.lineTo(x+w,y+h+ht);c.lineTo(x+w,y+ht);c.fill();
  rb(c,0,x,y,w,h,3,top||col);c.strokeStyle='rgba(255,255,255,.3)';c.lineWidth=1;c.beginPath();c.moveTo(x+2,y+h-1);c.lineTo(x+2,y+2);c.lineTo(x+w-2,y+2);c.stroke();
}
function rivets(c,x,y,w,h,st){c.fillStyle='rgba(255,255,255,.22)';for(var i=x+4;i<x+w-2;i+=st){c.fillRect(i,y+2,1.4,1.4);c.fillRect(i,y+h-3.5,1.4,1.4)}}
function hazard(c,x,y,w,h){c.save();c.beginPath();c.rect(x,y,w,h);c.clip();c.fillStyle='#e8b422';c.fillRect(x,y,w,h);c.fillStyle='#1c1c22';for(var i=-h;i<w+h;i+=8){c.beginPath();c.moveTo(x+i,y+h);c.lineTo(x+i+4,y+h);c.lineTo(x+i+4+h,y);c.lineTo(x+i+h,y);c.fill()}c.restore()}
function glassRow(c,x,y,w,h,n){for(var i=0;i<n;i++){var wx=x+i*(w/n)+1;var g=c.createLinearGradient(wx,y,wx,y+h);g.addColorStop(0,'#ffe9a8');g.addColorStop(1,'#d89a3a');c.fillStyle=g;c.fillRect(wx,y,Math.max(2,w/n-3),h)}c.strokeStyle='rgba(0,0,0,.45)';c.lineWidth=.7;c.strokeRect(x,y,w,h)}
function slab(c,w,h){var g=c.createLinearGradient(0,0,w,h);g.addColorStop(0,'#555d72');g.addColorStop(1,'#2e3446');c.fillStyle=g;c.beginPath();c.roundRect(2,2,w-4,h-4,8);c.fill();c.strokeStyle='rgba(0,0,0,.6)';c.lineWidth=1.2;c.stroke();c.strokeStyle='rgba(255,255,255,.1)';c.lineWidth=1;for(var i=16;i<w;i+=16){c.beginPath();c.moveTo(i,4);c.lineTo(i,h-4);c.stroke()}for(i=16;i<h;i+=16){c.beginPath();c.moveTo(4,i);c.lineTo(w-4,i);c.stroke()}}
var BP={
 hq:function(c,w,h,col){slab(c,w,h);hazard(c,6,h-14,w*.3,5);hazard(c,w*.64,h-14,w*.3,5);
   block(c,0,w*.1,h*.12,w*.8,h*.62,12,'#667290','#7d8aab');rivets(c,w*.1,h*.12,w*.8,h*.62,8);
   block(c,0,w*.06,h*.2,w*.16,h*.46,8,'#58637f');block(c,0,w*.78,h*.2,w*.16,h*.46,8,'#58637f');
   [0,1].forEach(function(i){var x=w*(i?.8:.08),y=h*.24;c.fillStyle='#1d3f78';c.fillRect(x,y,w*.12,h*.38);c.strokeStyle='rgba(120,190,255,.6)';c.lineWidth=.7;for(var j=1;j<4;j++){c.beginPath();c.moveTo(x+j*w*.03,y);c.lineTo(x+j*w*.03,y+h*.38);c.stroke()}for(j=1;j<5;j++){c.beginPath();c.moveTo(x,y+j*h*.076);c.lineTo(x+w*.12,y+j*h*.076);c.stroke()}});
   block(c,0,w*.3,h*.2,w*.4,h*.34,16,shade(col,-.2),shade(col,-.05));c.fillStyle=col;c.fillRect(w*.3,h*.2+h*.34-4,w*.4,3.5);
   ball(c,0,w*.5,h*.37,w*.09,'#9fd8ff',.8);c.fillStyle='rgba(255,255,255,.6)';c.beginPath();c.ellipse(w*.47,h*.33,w*.025,w*.015,-.6,0,TAU);c.fill();
   glassRow(c,w*.14,h*.12+h*.62+3,w*.72,6,9);c.fillStyle='#10131c';c.beginPath();c.roundRect(w*.42,h*.74+10,w*.16,12,2);c.fill();glow(c,w*.5,h*.74+16,2.2,'#6fe0ff');
   c.strokeStyle='#cfd6e6';c.lineWidth=1.3;c.beginPath();c.moveTo(w*.18,h*.14);c.lineTo(w*.18,h*.02);c.moveTo(w*.86,h*.14);c.lineTo(w*.86,h*.0);c.stroke();glow(c,w*.18,h*.02,1.6,'#ff5a5a')},
 depot:function(c,w,h,col){slab(c,w,h);var cc=['#c9a04a','#9a6a3a','#b8863c','#7a8aa8'];
   [[.1,.12],[.52,.12],[.1,.5],[.52,.5]].forEach(function(p,i){var x=w*p[0],y=h*p[1];block(c,0,x,y,w*.38,h*.32,7,cc[i]);c.strokeStyle='rgba(0,0,0,.4)';c.lineWidth=.8;for(var j=1;j<5;j++){c.beginPath();c.moveTo(x+j*w*.076,y+2);c.lineTo(x+j*w*.076,y+h*.32-2);c.stroke()}c.fillStyle=col;c.fillRect(x+3,y+h*.32-6,w*.38-6,3)});
   c.fillStyle='#fff';c.globalAlpha=.85;c.font='700 13px system-ui';c.textAlign='center';c.fillText('+8',w/2,h*.5+4);c.globalAlpha=1;glow(c,w*.5,h*.1,1.8,'#ffe27a')},
 barracks:function(c,w,h,col){slab(c,w,h);block(c,0,w*.08,h*.1,w*.84,h*.62,12,'#5e6a88','#75829f');rivets(c,w*.08,h*.1,w*.84,h*.62,8);
   for(var i=0;i<6;i++){c.strokeStyle='rgba(0,0,0,.38)';c.lineWidth=1.2;c.beginPath();c.moveTo(w*.1+i*w*.13,h*.12);c.lineTo(w*.1+i*w*.13,h*.7);c.stroke();c.strokeStyle='rgba(255,255,255,.14)';c.beginPath();c.moveTo(w*.1+i*w*.13+1.4,h*.12);c.lineTo(w*.1+i*w*.13+1.4,h*.7);c.stroke()}
   c.fillStyle=col;c.fillRect(w*.08,h*.1+h*.62*.5,w*.84,4);c.fillStyle='rgba(255,255,255,.3)';c.fillRect(w*.08,h*.1+h*.62*.5,w*.84,1);
   c.fillStyle='#0f121b';c.beginPath();c.roundRect(w*.34,h*.72+4,w*.32,h*.2,3);c.fill();for(i=0;i<5;i++){c.fillStyle='rgba(255,255,255,.12)';c.fillRect(w*.34,h*.72+7+i*4.2,w*.32,1.2)}hazard(c,w*.32,h*.72+h*.2+5,w*.36,4);
   block(c,0,w*.74,h*.14,w*.14,h*.22,16,'#6c789a');c.fillStyle='#d9dff0';c.fillRect(w*.8,h*.02,1.5,16);c.fillStyle=col;c.beginPath();c.moveTo(w*.8+1.5,h*.02);c.lineTo(w*.8+12,h*.02+4.5);c.lineTo(w*.8+1.5,h*.02+9);c.fill();glow(c,w*.2,h*.16,1.6,'#ff6a5a')},
 factory:function(c,w,h,col){slab(c,w,h);block(c,0,w*.07,h*.1,w*.86,h*.64,14,'#5a6178','#6e7690');
   for(var i=0;i<3;i++){var x=w*.12+i*w*.27;poly(c,0,[[x,h*.58],[x+w*.24,h*.58],[x+w*.24,h*.22],[x,h*.3]],'#6d7794');c.fillStyle='rgba(140,210,255,.55)';c.beginPath();c.moveTo(x+3,h*.3);c.lineTo(x+w*.24-3,h*.25);c.lineTo(x+w*.24-3,h*.34);c.lineTo(x+3,h*.38);c.fill()}
   c.fillStyle='#1b1f2c';c.beginPath();c.roundRect(w*.22,h*.74+4,w*.56,h*.17,3);c.fill();hazard(c,w*.2,h*.74+h*.17+5,w*.6,4);c.strokeStyle='#ffb43c';c.lineWidth=1.2;c.setLineDash([5,4]);c.strokeRect(w*.22,h*.74+4,w*.56,h*.17);c.setLineDash([]);
   c.fillStyle=col;c.fillRect(w*.07,h*.1+h*.64-5,w*.86,4);
   block(c,0,w*.82,h*.06,w*.08,w*.08,26,'#4a5064');c.fillStyle='#2a2e3c';c.fillRect(w*.8,h*.06-3,w*.12,3);
   c.strokeStyle='#d4aa2c';c.lineWidth=2;c.beginPath();c.moveTo(w*.12,h*.12);c.lineTo(w*.3,h*.04);c.lineTo(w*.4,h*.12);c.stroke()},
 refinery:function(c,w,h,col){slab(c,w,h);
   [[.28,.3],[.72,.3],[.5,.72]].forEach(function(p){var x=w*p[0],y=h*p[1],r=w*.2;c.fillStyle='rgba(0,0,0,.35)';c.beginPath();c.ellipse(x+3,y+r*.9,r,r*.5,0,0,TAU);c.fill();c.fillStyle=shade('#8a95b0',-.5);c.fillRect(x-r,y,r*2,r*.9);ball(c,0,x,y,r,'#c4cde2',.85);c.strokeStyle='rgba(0,0,0,.4)';c.lineWidth=.8;c.beginPath();c.arc(x,y,r*.65,0,TAU);c.stroke();c.fillStyle=col;c.fillRect(x-r*.6,y+r*.9-4,r*1.2,3)});
   c.strokeStyle='#d0d6e6';c.lineWidth=2.2;c.beginPath();c.moveTo(w*.28,h*.3);c.lineTo(w*.5,h*.72);c.moveTo(w*.72,h*.3);c.lineTo(w*.5,h*.72);c.stroke();rb(c,0,w*.42,h*.46,w*.16,h*.12,2,'#e8b422');c.strokeStyle='#ff8a3d';c.lineWidth=1.6;c.beginPath();c.moveTo(w*.9,h*.1);c.lineTo(w*.9,h*.4);c.stroke()},
 turret:function(c,w,h,col){slab(c,w,h);ball(c,0,w/2,h/2,w*.38,'#4f5a78',.5);c.strokeStyle='rgba(255,255,255,.2)';c.lineWidth=1;c.beginPath();c.arc(w/2,h/2,w*.3,0,TAU);c.stroke();hazard(c,w*.2,h*.82,w*.6,4);[0,1,2,3].forEach(function(i){var a=i*1.57+.78;c.fillStyle='#2b3040';c.beginPath();c.arc(w/2+Math.cos(a)*w*.32,h/2+Math.sin(a)*w*.32,2.4,0,TAU);c.fill()})}
};
function getBSprite(kind,col){var key='B'+kind+col;if(SPC[key])return SPC[key];var d=DEFS()[kind],w=d.w*T,h=d.h*T,pad=18,sc=2,cv=document.createElement('canvas');cv.width=(w+pad*2)*sc;cv.height=(h+pad*2+30)*sc;var c=cv.getContext('2d');c.scale(sc,sc);c.translate(pad,pad+14);BP[kind](c,w,h,col);return SPC[key]={cv:cv,pad:pad,top:pad+14}}
function DEFS(){return root.RTS.DEF}
function drawBldSprite(c,e,k,alpha){var sp=getBSprite(e.k,k.col),w=e.bw*T,h=e.bh*T,x=e.x0-sp.pad,y=e.y0-sp.top;c.globalAlpha=alpha==null?1:alpha;c.drawImage(sp.cv,x,y,sp.cv.width/2,sp.cv.height/2);c.globalAlpha=1;
  if(!e.done)return;var now=k.now;
  if(e.k==='hq'){c.save();c.translate(e.x0+w*.5,e.y0+h*.37-6);ball(c,0,0,0,w*.11,'#2c3246',.3);c.rotate(now/900);c.fillStyle='#d6dcf0';c.beginPath();c.ellipse(0,0,w*.1,w*.034,0,0,TAU);c.fill();c.strokeStyle='#fff';c.lineWidth=1.6;c.beginPath();c.moveTo(0,0);c.lineTo(w*.12,0);c.stroke();c.restore();glow(c,e.x0+w*.5,e.y0+h*.37-6,1.8,(now%1200<600)?'#ff5a5a':'#5a1a1a')}
  else if(e.k==='barracks'){var gl=.15+.12*Math.sin(now/600);c.fillStyle='rgba(255,170,60,'+gl+')';c.beginPath();c.roundRect(e.x0+w*.34,e.y0+h*.72+4,w*.32,h*.2,3);c.fill()}
  else if(e.k==='factory'){c.save();c.translate(e.x0+w*.86,e.y0+h*.1);if(Math.random()<.12)P({t:'smoke',x:e.x0+w*.86,y:e.y0+h*.02,vx:6,vy:-16,life:1.6,max:1.6,s:8});c.restore();glow(c,e.x0+w*.5,e.y0+h*.8,3+Math.sin(now/200),'#ffb43c')}
  else if(e.k==='refinery'){var f=1+Math.sin(now/90)*.25;c.save();c.globalCompositeOperation='lighter';c.fillStyle='rgba(255,170,70,.9)';c.shadowColor='#ff9a30';c.shadowBlur=12;c.beginPath();c.ellipse(e.x0+w*.9,e.y0+h*.08,2.6*f,6*f,0,0,TAU);c.fill();c.restore()}
  else if(e.k==='turret'){c.save();c.translate(e.x,e.y);c.rotate(e.tf);var rec=((now/1000-(e.atk||-9)/20)<.12)?-3:0;rb(c,0,2+rec,-4.5,w*.5,9,3,'#8c96b0');c.fillStyle='rgba(255,255,255,.4)';c.fillRect(4+rec,-3.6,w*.4,1.2);rb(c,0,w*.5-2+rec,-5.5,7,11,2,'#2b3144');ball(c,0,0,0,w*.2,shade(k.col,.05),.6);c.fillStyle='rgba(255,255,255,.35)';c.beginPath();c.arc(-3,-4,4,0,TAU);c.fill();c.restore()}
}
/* ---------- Szene ---------- */
function hpBar(c,e,x,y,w){var f=Math.max(0,e.hp/e.maxhp);c.fillStyle='rgba(0,0,0,.65)';c.fillRect(x-w/2-1,y-1,w+2,6);c.fillStyle=f>.6?THEME.hpGood:f>.3?THEME.hpMid:THEME.hpBad;c.fillRect(x-w/2,y,w*f,4)}
function drawEnt(c,G,e,k,sel,alpha){
  var ix=e.px+(e.x-e.px)*alpha,iy=e.py+(e.y-e.py)*alpha;k.ix=ix;k.iy=iy;
  var pl=e.o>=0?G.players[e.o]:null;k.col=pl?pl.col:'#aaaaaa';
  if(e.k==='mineral'){drawMineral(c,e,k);return}
  if(e.k==='geyser'){drawGeyser(c,e,k);return}
  if(e.b){
    var w=e.bw*T,h=e.bh*T;
    c.save();c.shadowColor='rgba(0,0,0,.5)';c.shadowBlur=20;c.shadowOffsetX=10;c.shadowOffsetY=14;c.fillStyle='rgba(20,24,34,1)';c.beginPath();c.roundRect?c.roundRect(e.x0+3,e.y0+3,w-6,h-6,10):c.rect(e.x0+3,e.y0+3,w-6,h-6);c.fill();c.restore();
    c.save();c.translate(e.x,e.y);
    c.restore();c.save();
    if(!e.done){var tot=RTS.DEF[e.k].bt*20,pr=Math.min(1,e.prog/tot);c.save();c.beginPath();c.rect(e.x0-20,e.y1-h*pr-30+30*(1-pr),w+40,h*pr+80);c.clip();drawBldSprite(c,e,k,.92);c.restore();c.translate(e.x,e.y);
      c.strokeStyle='rgba(255,210,90,.85)';c.lineWidth=2;c.setLineDash([6,5]);c.strokeRect(-w/2,-h/2,w,h);c.setLineDash([]);
      c.strokeStyle='rgba(255,210,90,.35)';c.beginPath();for(var s=-h;s<w;s+=14){c.moveTo(-w/2+s,h/2);c.lineTo(-w/2+s+h,-h/2)}c.save();c.beginPath();c.rect(-w/2,-h/2,w,h);c.clip();c.stroke();c.restore()}
    else drawBldSprite(c,e,k,1);
    c.restore();
    if(e.done&&e.queue&&e.queue.length){var q=e.queue[0],pg=1-q.left/q.tot;c.fillStyle='rgba(0,0,0,.6)';c.fillRect(e.x-w/2+6,e.y+h/2-10,w-12,5);c.fillStyle='#6fe0ff';c.fillRect(e.x-w/2+6,e.y+h/2-10,(w-12)*pg,5)}
    if(!e.done){var tot2=RTS.DEF[e.k].bt*20;c.fillStyle='rgba(0,0,0,.6)';c.fillRect(e.x-w/2+4,e.y+h/2+3,w-8,5);c.fillStyle='#ffd23a';c.fillRect(e.x-w/2+4,e.y+h/2+3,(w-8)*Math.min(1,e.prog/tot2),5)}
    if(e.hp<e.maxhp*.5&&e.done&&Math.random()<.2)P({t:'smoke',x:e.x+(Math.random()-.5)*w*.6,y:e.y+(Math.random()-.5)*h*.6,vx:0,vy:-18,life:1.4,max:1.4,s:9});
    if(e.hp<e.maxhp*.3&&e.done&&Math.random()<.1)P({t:'spark',x:e.x+(Math.random()-.5)*w*.6,y:e.y+(Math.random()-.5)*h*.6,vx:(Math.random()-.5)*30,vy:-30,life:.5,max:.5,c:'255,150,60',s:3});
    return;
  }
  shadowEll(c,k.ix,k.iy,e.r*1.05,e.r*.85);if(!drawUnitSprite(c,e,k))DRAW[e.k](c,e,k);
}
function drawSel(c,e,k,own){
  var ix=k.ix,iy=k.iy,col=own===1?THEME.selOwn:own===0?THEME.selEnemy:THEME.selNeutral;
  c.strokeStyle=col;c.lineWidth=2.2;c.shadowColor=col;c.shadowBlur=8;c.beginPath();
  if(e.b||e.k==='mineral'||e.k==='geyser'){c.roundRect?c.roundRect(e.x0-3,e.y0-3,e.x1-e.x0+6,e.y1-e.y0+6,8):c.rect(e.x0-3,e.y0-3,e.x1-e.x0+6,e.y1-e.y0+6)}else c.ellipse(ix,iy+2,e.r+5,(e.r+5)*.78,0,0,TAU);
  c.stroke();c.shadowBlur=0;
}
function frame(c,G,view,alpha,sel,now,dt,me){
  var z=view.z,w=view.w,h=view.h;c.save();c.setTransform(view.dpr*z,0,0,view.dpr*z,-view.cx*view.dpr*z,-view.cy*view.dpr*z);
  c.imageSmoothingEnabled=true;
  var x0=view.cx-60,y0=view.cy-60,x1=view.cx+w/z+60,y1=view.cy+h/z+60;
  c.drawImage(terrain,0,0);
  if(QUAL>=1)drawWater(c,view,now);
  if(QUAL>=2){drawGrass(c,G,view,now);c.save();c.translate(-now*.012,now*.004);c.scale(10,10);c.fillStyle=cloudP;c.fillRect((view.cx+now*.012)/10-4,(view.cy-now*.004)/10-4,w/z/10+8,h/z/10+8);c.restore()}
  LIGHTS.length=0;
  var k={now:now,ix:0,iy:0,col:'#fff'},list=[],i,e;
  var vis=G.vis,expl=G.expl;
  for(i=0;i<G.ents.length;i++){e=G.ents[i];if(e.dead)continue;if(e.x<x0||e.x>x1||e.y<y0||e.y>y1)continue;
    var tile=((e.y/T)|0)*N+((e.x/T)|0);
    if(e.o!==me){
      if(e.b||e.k==='mineral'||e.k==='geyser'){if(!expl[tile])continue}
      else if(!vis[tile])continue}
    list.push(e)}
  /* Boden-Ebene: Ressourcen, Gebäude; dann Einheiten nach y */
  list.sort(function(a,b){var ga=(a.b||a.k==='mineral'||a.k==='geyser')?0:1,gb=(b.b||b.k==='mineral'||b.k==='geyser')?0:1;return ga-gb||a.y-b.y});
  /* Brandspuren zuerst */
  for(i=0;i<list.length;i++){e=list[i];var inS=sel&&sel[e.id];
    drawEnt(c,G,e,k,inS,alpha);
    if(QUAL>=1)addLights(e,now);
    if(inS){drawSel(c,e,k,e.o===me?1:(e.o<0?2:0))}
  }
  /* Bestaetigungs-Blinken (z.B. Arbeiter-Befehl an Raffinerie/Kristall) */
  for(var bk in BLINKS){var be=G.byId[bk],age=now-BLINKS[bk];if(!be||age>1100){delete BLINKS[bk];continue}
    var ph=Math.sin(age/1100*Math.PI*3),al=Math.max(0,1-age/1100)*(.35+.65*Math.abs(ph)),bx0=be.x0!==undefined?be.x0:be.x-be.r,by0=be.y0!==undefined?be.y0:be.y-be.r,bx1=be.x1!==undefined?be.x1:be.x+be.r,by1=be.y1!==undefined?be.y1:be.y+be.r,gr=age/1100*14;
    c.save();c.globalCompositeOperation='lighter';c.fillStyle='rgba(120,230,255,'+(al*.35)+')';c.fillRect(bx0,by0,bx1-bx0,by1-by0);c.restore();
    c.save();c.strokeStyle='rgba(140,240,255,'+al+')';c.lineWidth=3;c.strokeRect(bx0-gr,by0-gr,bx1-bx0+gr*2,by1-by0+gr*2);c.restore()}
  /* Lebensbalken */
  for(i=0;i<list.length;i++){e=list[i];if(e.k==='mineral'||e.k==='geyser')continue;
    var recent=e.hit&&G.tick-e.hit<80;
    if((sel&&sel[e.id])||(e.hp<e.maxhp&&(recent||e.o===me))){var bw=e.b?e.bw*T*.8:Math.max(20,e.r*2.2),ix=e.px+(e.x-e.px)*alpha,iy=e.py+(e.y-e.py)*alpha;hpBar(c,e,ix,e.b?e.y0-9:iy-e.r-9,bw)}
    if(e.o===me&&!e.b&&e.k==='worker'&&e.carry>0){}}
  drawParts(c,dt,now);
  /* Nebel */
  if(fogTick!==G.tick){fogTick=G.tick;var im=fogX.createImageData(N,N),d=im.data;
    for(i=0;i<N*N;i++){var a=expl[i]?(vis[i]?0:118):240;d[i*4]=6;d[i*4+1]=10;d[i*4+2]=20;d[i*4+3]=a}
    fogX.putImageData(im,0,0)}
  c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.drawImage(fogC,0,0,N*T,N*T);
  /* Glühen von Lichtquellen (additiv) */
  if(QUAL>=1){c.globalCompositeOperation='lighter';for(i=0;i<LIGHTS.length;i++){var L=LIGHTS[i];if(L.x<x0-L.r||L.x>x1+L.r||L.y<y0-L.r||L.y>y1+L.r)continue;c.globalAlpha=L.a*.14;var sp=lightSprite(L.c);c.drawImage(sp,L.x-L.r,L.y-L.r,L.r*2,L.r*2)}c.globalAlpha=1;c.globalCompositeOperation='source-over'}
  c.restore();
  if(QUAL>=1)lightPass(c,view);
}

var lmC=null,lmX=null,bA=null,bAx=null,bB=null,bBx=null;
function addLights(e,now){
  if(e.k==='mineral'){LIGHTS.push({x:e.x,y:e.y-6,r:44,c:'110,215,255',a:.35+.2*Math.sin(now/500+e.id)});return}
  if(e.k==='geyser'){LIGHTS.push({x:e.x,y:e.y,r:62,c:'125,255,140',a:.55});return}
  if(!e.b||!e.done)return;
  if(e.k==='refinery')LIGHTS.push({x:e.x,y:e.y+18,r:80,c:'125,255,150',a:.75+.2*Math.sin(now/90)});
  else if(e.k==='turret')LIGHTS.push({x:e.x,y:e.y,r:64,c:'255,230,160',a:.4});
  else LIGHTS.push({x:e.x,y:e.y,r:e.bw*T*.95,c:e.k==='factory'?'255,190,110':'255,225,160',a:.55+.08*Math.sin(now/700+e.id)});
}
function drawWater(c,view,now){
  var x0=Math.floor(view.cx/T)-1,y0=Math.floor(view.cy/T)-1,x1=x0+Math.ceil(view.w/view.z/T)+3,y1=y0+Math.ceil(view.h/view.z/T)+3;
  c.save();c.globalCompositeOperation='lighter';
  for(var i=0;i<waterTiles.length;i+=2){var tx=waterTiles[i],ty=waterTiles[i+1];if(tx<x0||tx>x1||ty<y0||ty>y1)continue;
    c.globalAlpha=.30;var sx=((tx*T+now*.018)%128+128)%128,sy=((ty*T+now*.011)%128+128)%128;c.drawImage(causT,sx,sy,T,T,tx*T,ty*T,T,T);
    c.globalAlpha=.22;var sx2=((tx*T-now*.014+64)%128+128)%128,sy2=((ty*T+now*.016)%128+128)%128;c.drawImage(causT,sx2,sy2,T,T,tx*T,ty*T,T,T);
    var gl=Math.sin(now/600+tx*1.7+ty*2.3);if(gl>.82){c.globalAlpha=(gl-.82)*5;c.fillStyle='#fff';c.fillRect(tx*T+hash(tx,ty,3)*26,ty*T+hash(tx,ty,4)*26,3,2)}}
  c.restore();
}
function drawGrass(c,G,view,now){
  var cs=26,x0=Math.floor(view.cx/cs),y0=Math.floor(view.cy/cs),x1=x0+Math.ceil(view.w/view.z/cs)+1,y1=y0+Math.ceil(view.h/view.z/cs)+1,i,j;
  if(view.z<.7)return;
  c.save();c.lineWidth=1.6;c.lineCap='round';
  for(var pass=0;pass<2;pass++){c.strokeStyle=pass?'rgba(190,240,120,.55)':'rgba(30,90,40,.55)';c.beginPath();
    for(j=y0;j<=y1;j++)for(i=x0;i<=x1;i++){if(hash(i,j,pass+60)>.42)continue;var gx=(i+hash(i,j,61))*cs,gy=(j+hash(i,j,62))*cs,t=G.terr[Math.max(0,Math.min(95,(gy/T)|0))*96+Math.max(0,Math.min(95,(gx/T)|0))];if(t!==0&&t!==3)continue;
      var sw=Math.sin(now/650+gx*.013+gy*.007)*3.2,h2=6+hash(i,j,63)*6;c.moveTo(gx,gy);c.quadraticCurveTo(gx+sw*.4,gy-h2*.6,gx+sw,gy-h2)}
    c.stroke()}
  c.restore();
}
function lightPass(c,view){
  var w=c.canvas.width,h=c.canvas.height,lw=Math.max(2,w>>2),lh=Math.max(2,h>>2);
  if(!lmC){lmC=document.createElement('canvas');lmX=lmC.getContext('2d')}
  if(lmC.width!==lw||lmC.height!==lh){lmC.width=lw;lmC.height=lh}
  lmX.globalCompositeOperation='source-over';lmX.globalAlpha=1;lmX.fillStyle='rgb(188,198,230)';lmX.fillRect(0,0,lw,lh);
  lmX.globalCompositeOperation='lighter';var f=view.z*view.dpr/4;
  for(var i=0;i<LIGHTS.length;i++){var L=LIGHTS[i],sx=(L.x-view.cx)*f,sy=(L.y-view.cy)*f,r=L.r*f;if(sx<-r||sy<-r||sx>lw+r||sy>lh+r)continue;lmX.globalAlpha=Math.min(1,L.a);lmX.drawImage(lightSprite(L.c),sx-r,sy-r,r*2,r*2)}
  c.save();c.setTransform(1,0,0,1,0,0);c.globalCompositeOperation='multiply';c.imageSmoothingEnabled=true;c.drawImage(lmC,0,0,w,h);c.restore();
}
function post(c,now){
  if(QUAL<1)return;var cv=c.canvas,w=cv.width,h=cv.height,i;
  c.save();c.setTransform(1,0,0,1,0,0);c.imageSmoothingEnabled=true;
  if(QUAL>=2){
    var bw=Math.max(4,w>>2),bh=Math.max(4,h>>2);
    if(!bA){bA=document.createElement('canvas');bAx=bA.getContext('2d');bB=document.createElement('canvas');bBx=bB.getContext('2d')}
    if(bA.width!==bw||bA.height!==bh){bA.width=bw;bA.height=bh;bB.width=Math.max(2,bw>>2);bB.height=Math.max(2,bh>>2)}
    bAx.globalCompositeOperation='source-over';bAx.globalAlpha=1;bAx.drawImage(cv,0,0,bw,bh);bAx.globalCompositeOperation='multiply';bAx.drawImage(bA,0,0);bAx.globalCompositeOperation='source-over';
    bBx.drawImage(bA,0,0,bB.width,bB.height);
    c.globalCompositeOperation='lighter';c.globalAlpha=.22;c.drawImage(bA,0,0,w,h);c.globalAlpha=.3;c.drawImage(bB,0,0,w,h);c.globalAlpha=1;
    /* Lichtstrahlen (Sonne links oben) */
    c.globalCompositeOperation='lighter';
    for(i=0;i<6;i++){var ph=Math.sin(now/4000+i*1.7)*.5+.5,x0=(i*.2-.1)*w+Math.sin(now/9000+i)*w*.04,gr=c.createLinearGradient(x0,0,x0+w*.35,h);var a=.035+.04*ph;gr.addColorStop(0,'rgba(255,225,170,'+a+')');gr.addColorStop(1,'rgba(255,225,170,0)');c.fillStyle=gr;c.beginPath();c.moveTo(x0,0);c.lineTo(x0+w*.07,0);c.lineTo(x0+w*.42,h);c.lineTo(x0+w*.3,h);c.closePath();c.fill()}
  }
  /* Farbkorrektur: warme Lichter, kühle Schatten (Filmlook) und Vignette */
  c.globalCompositeOperation='soft-light';var g1=c.createLinearGradient(0,0,w,h);g1.addColorStop(0,'rgba(255,190,110,.2)');g1.addColorStop(.5,'rgba(255,255,255,0)');g1.addColorStop(1,'rgba(60,120,190,.24)');c.fillStyle=g1;c.fillRect(0,0,w,h);
  c.globalCompositeOperation='source-over';var vg=c.createRadialGradient(w/2,h/2,Math.min(w,h)*.35,w/2,h/2,Math.max(w,h)*.78);vg.addColorStop(0,'rgba(0,4,16,0)');vg.addColorStop(1,'rgba(0,4,16,.55)');c.fillStyle=vg;c.fillRect(0,0,w,h);
  c.restore();
}
function minimap(c,G,view,me,size){
  c.clearRect(0,0,size,size);c.imageSmoothingEnabled=false;c.drawImage(mini,0,0,size,size);
  var s=size/(N*T);
  for(var i=0;i<G.ents.length;i++){var e=G.ents[i];if(e.dead)continue;var tile=((e.y/T)|0)*N+((e.x/T)|0);
    if(e.o!==me&&!(e.b?G.expl[tile]:G.vis[tile])&&e.k!=='mineral')continue;
    if(e.k==='mineral'){c.fillStyle='#52d6ff';c.fillRect(e.x*s-1,e.y*s-1,2,2);continue}
    if(e.k==='geyser'){c.fillStyle='#7dff8a';c.fillRect(e.x*s-2,e.y*s-2,4,4);continue}
    c.fillStyle=G.players[e.o].col;if(e.b)c.fillRect(e.x*s-3,e.y*s-3,6,6);else c.fillRect(e.x*s-1,e.y*s-1,2.5,2.5)}
  c.globalAlpha=1;c.drawImage(fogC,0,0,size,size);
  c.strokeStyle='#fff';c.lineWidth=1.5;c.strokeRect(view.cx*s,view.cy*s,view.w/view.z*s,view.h/view.z*s);
}
function ghost(c,G,view,k,tx,ty,ok,col){
  var d=RTS.DEF[k];c.save();c.setTransform(view.dpr*view.z,0,0,view.dpr*view.z,-view.cx*view.dpr*view.z,-view.cy*view.dpr*view.z);
  var w=d.w*T,h=d.h*T;c.fillStyle=ok?'rgba(80,255,140,.28)':'rgba(255,70,70,.32)';c.fillRect(tx*T,ty*T,w,h);c.strokeStyle=ok?'#5dff8a':'#ff5d5d';c.lineWidth=2;c.strokeRect(tx*T,ty*T,w,h);
  c.globalAlpha=.55;c.translate((tx+d.w/2)*T,(ty+d.h/2)*T);var e={x:0,y:0,tf:0,done:true,prog:0,queue:[],hp:1,maxhp:1,k:k},kk={now:performance.now(),col:col||'#5dff8a'};BDRAW[k](c,e,kk,w,h);c.restore();
}
var BLINKS={};
root.GFX={blink:function(id){BLINKS[id]=performance.now()},_spr:function(k,col,d,f,t){return getSprite(k,col,d,f,t)},_bspr:function(k,col){return getBSprite(k,col)},post:post,get quality(){return QUAL},set quality(v){QUAL=v},THEME:THEME,draw:DRAW,bdraw:BDRAW,init:function(G){G_=G;parts=[];buildTerrain(G)},consume:consume,frame:frame,minimap:minimap,ghost:ghost,reset:function(){parts=[]}};
})(window);
