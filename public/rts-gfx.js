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
function buildTerrain(G){
  var cv=document.createElement('canvas');cv.width=cv.height=N*T;var c=cv.getContext('2d'),x,y,i;
  var terr=G.terr;function at(x,y){return (x<0||y<0||x>=N||y>=N)?1:terr[y*N+x]}
  /* Gras */
  for(y=0;y<N;y++)for(x=0;x<N;x++){
    var gcol=THEME.grass[(hash(x,y,1)*THEME.grass.length)|0],v=hash(x,y,2)*7-3.5;
    c.fillStyle=rgb([gcol[0]+v,gcol[1]+v,gcol[2]+v]);c.fillRect(x*T,y*T,T+1,T+1);
  }
  /* weiche Farbflecken */
  for(i=0;i<1400;i++){var bx=hash(i,1,3)*N*T,by=hash(i,2,3)*N*T,br=40+hash(i,3,3)*90,gg=c.createRadialGradient(bx,by,0,bx,by,br),lt=hash(i,4,3)<.5;
    gg.addColorStop(0,lt?'rgba(190,240,120,.10)':'rgba(10,50,30,.10)');gg.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=gg;c.fillRect(bx-br,by-br,br*2,br*2)}
  /* Grashalme */
  c.lineWidth=1.2;
  for(i=0;i<26000;i++){var gx=hash(i,5,4)*N*T,gy=hash(i,6,4)*N*T,l=hash(i,7,4);c.strokeStyle=l<.5?'rgba(40,110,50,.35)':'rgba(190,240,130,.30)';c.beginPath();c.moveTo(gx,gy);c.lineTo(gx+(hash(i,8,4)-.5)*4,gy-3-hash(i,9,4)*4);c.stroke()}
  /* Erde */
  for(y=0;y<N;y++)for(x=0;x<N;x++)if(terr[y*N+x]===3){
    for(i=0;i<5;i++){var ex=(x+hash(x,y,10+i))*T,ey=(y+hash(x,y,20+i))*T,er=14+hash(x,y,30+i)*16,eg=c.createRadialGradient(ex,ey,2,ex,ey,er);
      eg.addColorStop(0,rgb(mix(THEME.dirt,[40,30,20],.1)).replace('rgb','rgba').replace(')',',.75)'));eg.addColorStop(1,'rgba(150,118,76,0)');c.fillStyle=eg;c.beginPath();c.arc(ex,ey,er,0,TAU);c.fill()}
  }
  /* Wasser */
  for(y=0;y<N;y++)for(x=0;x<N;x++)if(terr[y*N+x]===4){
    var wg=c.createLinearGradient(0,y*T,0,y*T+T);wg.addColorStop(0,rgb(mix(THEME.water,THEME.waterDeep,hash(x,y,5)*.5)));wg.addColorStop(1,rgb(THEME.waterDeep));
    c.fillStyle=wg;c.fillRect(x*T,y*T,T+1,T+1);
    c.fillStyle='rgba(255,255,255,.07)';for(i=0;i<3;i++)c.fillRect(x*T+hash(x,y,40+i)*24,y*T+hash(x,y,50+i)*28,6+hash(x,y,60+i)*10,2);
  }
  for(y=0;y<N;y++)for(x=0;x<N;x++)if(terr[y*N+x]===4){
    c.strokeStyle='rgba(230,250,255,.55)';c.lineWidth=3;
    if(at(x,y-1)!==4){c.beginPath();c.moveTo(x*T,y*T+1);c.lineTo(x*T+T,y*T+1);c.stroke()}
    if(at(x,y+1)!==4){c.beginPath();c.moveTo(x*T,y*T+T-1);c.lineTo(x*T+T,y*T+T-1);c.stroke()}
    if(at(x-1,y)!==4){c.beginPath();c.moveTo(x*T+1,y*T);c.lineTo(x*T+1,y*T+T);c.stroke()}
    if(at(x+1,y)!==4){c.beginPath();c.moveTo(x*T+T-1,y*T);c.lineTo(x*T+T-1,y*T+T);c.stroke()}
  }
  /* Schatten der Felsen auf dem Boden */
  c.fillStyle='rgba(0,0,0,.22)';
  for(y=0;y<N;y++)for(x=0;x<N;x++)if(terr[y*N+x]===1||terr[y*N+x]===2){c.beginPath();c.ellipse(x*T+T/2+6,y*T+T/2+9,T*.62,T*.5,0,0,TAU);c.fill()}
  /* Felsen */
  for(y=0;y<N;y++)for(x=0;x<N;x++)if(terr[y*N+x]===1){
    var n=3+((hash(x,y,70)*3)|0);
    c.fillStyle=rgb(THEME.rockB);c.fillRect(x*T,y*T,T,T);
    for(i=0;i<n;i++){var rx=(x+hash(x,y,71+i)*.8+.1)*T,ry=(y+hash(x,y,81+i)*.8+.1)*T,rr=T*(.34+hash(x,y,91+i)*.3);
      var rg=c.createRadialGradient(rx-rr*.35,ry-rr*.4,1,rx,ry,rr);rg.addColorStop(0,rgb(THEME.rockTop));rg.addColorStop(.55,rgb(THEME.rockA));rg.addColorStop(1,rgb(THEME.rockB));
      c.fillStyle=rg;c.beginPath();for(var a=0;a<7;a++){var an=a/7*TAU,rad=rr*(.82+hash(x,y,100+i*7+a)*.3);c.lineTo(rx+Math.cos(an)*rad,ry+Math.sin(an)*rad)}c.closePath();c.fill();
      c.strokeStyle='rgba(20,22,34,.5)';c.lineWidth=1.5;c.stroke()}
  }
  /* Bäume */
  for(y=0;y<N;y++)for(x=0;x<N;x++)if(terr[y*N+x]===2){
    c.fillStyle='rgba(8,40,24,.9)';c.fillRect(x*T+3,y*T+3,T-6,T-6);
    for(i=0;i<4;i++){var tx=(x+.2+hash(x,y,110+i)*.6)*T,ty=(y+.2+hash(x,y,120+i)*.6)*T,tr=T*(.34+hash(x,y,130+i)*.18);
      var tg=c.createRadialGradient(tx-tr*.3,ty-tr*.4,1,tx,ty,tr);tg.addColorStop(0,rgb(THEME.treeB));tg.addColorStop(1,rgb(THEME.treeA));
      c.fillStyle=tg;c.beginPath();c.arc(tx,ty,tr,0,TAU);c.fill();c.strokeStyle='rgba(5,30,15,.55)';c.lineWidth=1.2;c.stroke();
      c.fillStyle='rgba(200,255,160,.22)';c.beginPath();c.arc(tx-tr*.3,ty-tr*.35,tr*.35,0,TAU);c.fill()}
  }
  terrain=cv;
  /* Minikarte */
  mini=document.createElement('canvas');mini.width=mini.height=N;var m=mini.getContext('2d');
  for(y=0;y<N;y++)for(x=0;x<N;x++){var t=terr[y*N+x];m.fillStyle=t===1?'#585a6c':t===2?'#245c3a':t===4?'#2a78bd':t===3?'#8a7048':'#5c9a46';m.fillRect(x,y,1,1)}
  fogC=document.createElement('canvas');fogC.width=fogC.height=N;fogX=fogC.getContext('2d');fogTick=-9;
}
/* ---------- Zeichenfunktionen je Art ---------- */
function shadowEll(c,x,y,rx,ry){c.fillStyle=THEME.shadow;c.beginPath();c.ellipse(x+3,y+5,rx,ry,0,0,TAU);c.fill()}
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
      for(j=0;j<(big?18:5);j++)P({t:'smoke',x:e.x+(Math.random()-.5)*(big?rad*1.2:10),y:e.y+(Math.random()-.5)*(big?rad*1.2:10),vx:(Math.random()-.5)*20,vy:-20-Math.random()*25,life:1.2+Math.random()*1.4,max:2.6,s:big?22:10});
      if(!big&&e.k!=='mineral')P({t:'scorch',x:e.x,y:e.y,life:6,max:6,s:e.r+2});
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
    case 'flash':{c.globalCompositeOperation='lighter';var g=c.createRadialGradient(p.x,p.y,0,p.x,p.y,p.s);g.addColorStop(0,'rgba('+p.c+','+f+')');g.addColorStop(1,'rgba('+p.c+',0)');c.fillStyle=g;c.beginPath();c.arc(p.x,p.y,p.s,0,TAU);c.fill();c.globalCompositeOperation='source-over';break}
    case 'tracer':c.globalCompositeOperation='lighter';c.strokeStyle='rgba('+p.c+','+f+')';c.lineWidth=2;c.beginPath();var q=1-f;c.moveTo(p.x+(p.tx-p.x)*Math.max(0,q-.35),p.y+(p.ty-p.y)*Math.max(0,q-.35));c.lineTo(p.x+(p.tx-p.x)*q,p.y+(p.ty-p.y)*q);c.stroke();c.globalCompositeOperation='source-over';break;
    case 'shell':case 'rocket':{var qq=1-f,sx=p.x+(p.tx-p.x)*qq,sy=p.y+(p.ty-p.y)*qq;if(p.t==='rocket'&&Math.random()<.9)P({t:'smoke',x:sx,y:sy,vx:0,vy:0,life:.5,max:.5,s:5});
      c.globalCompositeOperation='lighter';var g2=c.createRadialGradient(sx,sy,0,sx,sy,p.t==='shell'?9:7);g2.addColorStop(0,'rgba(255,240,180,1)');g2.addColorStop(1,'rgba(255,120,30,0)');c.fillStyle=g2;c.beginPath();c.arc(sx,sy,p.t==='shell'?9:7,0,TAU);c.fill();c.globalCompositeOperation='source-over';break}
    case 'plus':p.y+=p.vy*dt;c.fillStyle='rgba(120,255,160,'+f+')';c.fillRect(p.x-1.5,p.y-5,3,10);c.fillRect(p.x-5,p.y-1.5,10,3);break;
    case 'pop':c.fillStyle='rgba('+p.c+','+f+')';c.beginPath();c.arc(p.x,p.y-(1-f)*12,3,0,TAU);c.fill();break;
    case 'scorch':c.fillStyle='rgba(0,0,0,'+(.3*Math.min(1,f*3))+')';c.beginPath();c.ellipse(p.x,p.y,p.s,p.s*.7,0,0,TAU);c.fill();break;
    }
  }
  parts=keep;if(parts.length>1400)parts.splice(0,parts.length-1000);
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
    c.fillStyle='rgba(0,0,0,.30)';c.beginPath();c.roundRect?c.roundRect(e.x0+6,e.y0+9,w,h,10):c.rect(e.x0+6,e.y0+9,w,h);c.fill();
    c.save();c.translate(e.x,e.y);
    if(!e.done){var tot=RTS.DEF[e.k].bt*20,pr=Math.min(1,e.prog/tot);c.save();c.beginPath();c.rect(-w/2-4,h/2-h*pr,w+8,h*pr+4);c.clip();c.globalAlpha=.9;BDRAW[e.k](c,e,k,w,h);c.restore();
      c.strokeStyle='rgba(255,210,90,.85)';c.lineWidth=2;c.setLineDash([6,5]);c.strokeRect(-w/2,-h/2,w,h);c.setLineDash([]);
      c.strokeStyle='rgba(255,210,90,.35)';c.beginPath();for(var s=-h;s<w;s+=14){c.moveTo(-w/2+s,h/2);c.lineTo(-w/2+s+h,-h/2)}c.save();c.beginPath();c.rect(-w/2,-h/2,w,h);c.clip();c.stroke();c.restore()}
    else BDRAW[e.k](c,e,k,w,h);
    c.restore();
    if(e.done&&e.queue&&e.queue.length){var q=e.queue[0],pg=1-q.left/q.tot;c.fillStyle='rgba(0,0,0,.6)';c.fillRect(e.x-w/2+6,e.y+h/2-10,w-12,5);c.fillStyle='#6fe0ff';c.fillRect(e.x-w/2+6,e.y+h/2-10,(w-12)*pg,5)}
    if(!e.done){var tot2=RTS.DEF[e.k].bt*20;c.fillStyle='rgba(0,0,0,.6)';c.fillRect(e.x-w/2+4,e.y+h/2+3,w-8,5);c.fillStyle='#ffd23a';c.fillRect(e.x-w/2+4,e.y+h/2+3,(w-8)*Math.min(1,e.prog/tot2),5)}
    if(e.hp<e.maxhp*.5&&e.done&&Math.random()<.2)P({t:'smoke',x:e.x+(Math.random()-.5)*w*.6,y:e.y+(Math.random()-.5)*h*.6,vx:0,vy:-18,life:1.4,max:1.4,s:9});
    if(e.hp<e.maxhp*.3&&e.done&&Math.random()<.1)P({t:'spark',x:e.x+(Math.random()-.5)*w*.6,y:e.y+(Math.random()-.5)*h*.6,vx:(Math.random()-.5)*30,vy:-30,life:.5,max:.5,c:'255,150,60',s:3});
    return;
  }
  DRAW[e.k](c,e,k);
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
    if(inS){drawSel(c,e,k,e.o===me?1:(e.o<0?2:0))}
  }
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
root.GFX={THEME:THEME,draw:DRAW,bdraw:BDRAW,init:function(G){G_=G;parts=[];buildTerrain(G)},consume:consume,frame:frame,minimap:minimap,ghost:ghost,reset:function(){parts=[]}};
})(window);
