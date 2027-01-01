/* Krümeljagd: Labyrinth-Jagd für 1 bis 4 Spieler. Eigene Regeln und Figuren, Labyrinthe werden aus einem Startwert erzeugt. */
(function(root){
'use strict';
var COLS=27,ROWS=29,DX=[1,0,-1,0],DY=[0,1,0,-1];
function rng(a){return function(){a|=0;a=a+0x6D2B79F5|0;var t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function inHouse(cx,cy){return cx>=5&&cx<=7&&cy>=6&&cy<=7}
/* ---------- Labyrinth ---------- */
function genMaze(seed){
  var rnd=rng(seed*7919+13),CW=13,CH=14,cx,cy,i;
  var hE=[],vE=[];for(cx=0;cx<CW;cx++){hE.push([]);vE.push([]);for(cy=0;cy<CH;cy++){hE[cx].push(0);vE[cx].push(0)}}
  function setH(c,y,v){hE[c][y]=v;hE[11-c][y]=v}
  function setV(c,y,v){vE[c][y]=v;vE[12-c][y]=v}
  function okc(c,y){return c>=0&&c<CW&&y>=0&&y<CH&&!inHouse(c,y)}
  var seen={},stack=[[0,0]];seen['0,0']=1;
  while(stack.length){
    var cur=stack[stack.length-1],opts=[];
    [[1,0],[-1,0],[0,1],[0,-1]].forEach(function(d){var nx=cur[0]+d[0],ny=cur[1]+d[1];if(nx<0||nx>6||!okc(nx,ny)||seen[nx+','+ny])return;opts.push([nx,ny,d])});
    if(!opts.length){stack.pop();continue}
    var o=opts[Math.floor(rnd()*opts.length)];seen[o[0]+','+o[1]]=1;
    if(o[2][0]===1)setH(cur[0],cur[1],1);else if(o[2][0]===-1)setH(o[0],o[1],1);else if(o[2][1]===1)setV(cur[0],cur[1],1);else setV(o[0],o[1],1);
    stack.push([o[0],o[1]]);
  }
  function link(c,y,d){ /* d 0 rechts 1 unten 2 links 3 oben */
    if(d===0)return c<CW-1&&hE[c][y];if(d===2)return c>0&&hE[c-1][y];if(d===1)return y<CH-1&&vE[c][y];return y>0&&vE[c][y-1]}
  function open(c,y,d){
    if(d===0){hE[c][y]=1;hE[11-c][y]=1}
    else if(d===2){hE[c-1][y]=1;hE[11-(c-1)][y]=1}
    else if(d===1){vE[c][y]=1;vE[12-c][y]=1}
    else{vE[c][y-1]=1;vE[12-c][y-1]=1}
  }
  function deg(c,y){var n=0;for(var d=0;d<4;d++)if(link(c,y,d))n++;return n}
  function nb(c,y,d){return [c+DX[d],y+DY[d]]}
  for(var pass=0;pass<6;pass++){
    var changed=false;
    for(cx=0;cx<CW;cx++)for(cy=0;cy<CH;cy++){
      if(inHouse(cx,cy))continue;
      if(deg(cx,cy)<=1){
        var cand=[];for(var d=0;d<4;d++){var q=nb(cx,cy,d);if(okc(q[0],q[1])&&!link(cx,cy,d))cand.push(d)}
        if(cand.length){open(cx,cy,cand[Math.floor(rnd()*cand.length)]);changed=true}
      }
    }
    if(!changed)break;
  }
  for(i=0;i<22;i++){var c2=Math.floor(rnd()*7),y2=Math.floor(rnd()*CH),d2=Math.floor(rnd()*4),q2=nb(c2,y2,d2);if(okc(c2,y2)&&okc(q2[0],q2[1])&&!link(c2,y2,d2))open(c2,y2,d2)}
  var w=new Uint8Array(COLS*ROWS).fill(1);
  function put(x,y,v){w[y*COLS+x]=v}
  for(cx=0;cx<CW;cx++)for(cy=0;cy<CH;cy++){
    if(inHouse(cx,cy))continue;put(2*cx+1,2*cy+1,0);
    if(cx<CW-1&&!inHouse(cx+1,cy)&&hE[cx][cy])put(2*cx+2,2*cy+1,0);
    if(cy<CH-1&&!inHouse(cx,cy+1)&&vE[cx][cy])put(2*cx+1,2*cy+2,0);
  }
  for(var hy=13;hy<=15;hy++)for(var hx=11;hx<=15;hx++)put(hx,hy,0);
  put(13,12,4);put(13,11,0);
  var tcy=[3,4,9,10][Math.floor(rnd()*4)],tun=2*tcy+1;put(0,tun,0);put(COLS-1,tun,0);
  var dots=new Uint8Array(COLS*ROWS);
  var spawns=[[13,23],[11,23],[15,23],[13,25]];
  for(var y=0;y<ROWS;y++)for(var x=1;x<COLS-1;x++)if(w[y*COLS+x]===0&&!(x>=11&&x<=15&&y>=13&&y<=15))dots[y*COLS+x]=1;
  spawns.forEach(function(s){dots[s[1]*COLS+s[0]]=0});dots[11*COLS+13]=0;
  var power=[[1,5],[25,5],[1,21],[25,21]];power.forEach(function(p){dots[p[1]*COLS+p[0]]=2});
  var n=0;for(i=0;i<dots.length;i++)if(dots[i])n++;
  var m={cols:COLS,rows:ROWS,w:w,dots:dots,tun:tun,spawns:spawns,power:power,total:n,seed:seed};
  m.f1=bfs(m,13,11);m.f2=bfs(m,13,14);return m;
}
function pass(m,x,y,door){
  if(x<0||x>=COLS)return y===m.tun;if(y<0||y>=ROWS)return false;var t=m.w[y*COLS+x];return t===0||(t===4&&door);
}
function bfs(m,sx,sy){
  var d=new Int16Array(COLS*ROWS).fill(-1),q=[sy*COLS+sx];d[q[0]]=0;
  for(var h=0;h<q.length;h++){var cur=q[h],x=cur%COLS,y=(cur/COLS)|0;for(var k=0;k<4;k++){var nx=x+DX[k],ny=y+DY[k];if(nx<0||nx>=COLS||ny<0||ny>=ROWS)continue;if(!pass(m,nx,ny,true))continue;var id=ny*COLS+nx;if(d[id]<0){d[id]=d[cur]+1;q.push(id)}}}
  return d;
}
/* ---------- Bewegung ---------- */
function advance(m,e,dist,choose){
  var g=0;
  while(dist>1e-9&&g++<8){
    var rx=Math.round(e.x),ry=Math.round(e.y),atC=Math.abs(e.x-rx)<1e-7&&Math.abs(e.y-ry)<1e-7;
    if(atC){e.x=rx;e.y=ry;choose(e,rx,ry);if(e.dir<0)return}
    else if(e.dir<0)return;
    var dx=DX[e.dir],dy=DY[e.dir],nxt,cur,dd,mv;
    if(dx){cur=e.x;nxt=atC?cur+dx:(dx>0?Math.ceil(cur-1e-9):Math.floor(cur+1e-9));dd=Math.abs(nxt-cur);mv=Math.min(dist,dd);e.x+=dx*mv;dist-=mv;if(mv>=dd-1e-12)e.x=nxt}
    else{cur=e.y;nxt=atC?cur+dy:(dy>0?Math.ceil(cur-1e-9):Math.floor(cur+1e-9));dd=Math.abs(nxt-cur);mv=Math.min(dist,dd);e.y+=dy*mv;dist-=mv;if(mv>=dd-1e-12)e.y=nxt}
    if(e.x<-.5)e.x+=COLS;else if(e.x>COLS-.5)e.x-=COLS;
  }
}
/* ---------- Spiel ---------- */
var DIFF={leicht:{b:3,sp:.9,fr:9,tl:1.0},normal:{b:4,sp:1,fr:7,tl:1.0},schwer:{b:5,sp:1.08,fr:5,tl:.8}};
var FRUITS=['🍒','🍓','🍊','🍎','🍇','🍉','🍍','🔔'],FPTS=[100,200,300,500,700,1000,2000,5000];
function newGame(np,diff,names,startLvl,saved){
  var G={n:np,diff:diff||'normal',names:names||[],lvl:0,players:[],bees:[],ev:[],ate:[],state:'ready',stT:0,t:0,over:false,fruit:null};
  for(var i=0;i<np;i++)G.players.push({x:13,y:23,dir:-1,want:-1,lives:3,score:0,st:'alive',inv:0,deadT:0,nl:10000,eats:0});
  if(saved&&saved[0]){var s0=saved[0];G.players[0].score=s0.score||0;G.players[0].lives=Math.max(1,s0.lives||3);G.players[0].nl=s0.nl||10000}
  startLevel(G,Math.max(1,startLvl||1));return G;
}
function startLevel(G,lvl){
  var D=DIFF[G.diff]||DIFF.normal;
  G.lvl=lvl;G.m=genMaze(1000+lvl*37+(G.seedBase||0));G.dots=Uint8Array.from(G.m.dots);G.left=G.m.total;G.eaten=0;G.fruitN=0;G.fruit=null;
  G.state='ready';G.stT=2.4;G.fright=0;G.chain=0;G.phase=0;G.phaseT=0;G.mode='scatter';G.ate=[];G.full=1;
  G.players.forEach(function(p,i){var s=G.m.spawns[i];p.x=s[0];p.y=s[1];p.dir=-1;p.want=-1;p.inv=0;if(p.st==='dead')p.st=p.lives>0?'alive':'out';if(p.lives<=0)p.st='out'});
  var nb=Math.min(5,D.b-(lvl===1?1:0)+(G.n>2?1:0)),slots=[[13,14],[12,14],[14,14],[13,15],[12,15]];
  G.bees=[];for(var k=0;k<nb;k++)G.bees.push({x:slots[k][0],y:slots[k][1],dir:-1,mode:'house',kind:k%4,rel:1.2+k*3.2/(1+.1*lvl),rev:0});
  G.ev.push([8,0,0,0]);
}
function speeds(G){
  var D=DIFF[G.diff]||DIFF.normal,l=Math.min(G.lvl,10);
  return {p:7.6,b:(5.4+.18*l)*D.sp,f:3.6,e:13,fr:Math.max(1.5,D.fr*D.tl-.6*(l-1))};
}
function setDir(G,i,d){var p=G.players[i];if(p&&p.st==='alive'&&d>=0&&d<4)p.want=d}
function nearestPlayer(G,x,y){var best=null,bd=1e9;G.players.forEach(function(p){if(p.st!=='alive')return;var d=(p.x-x)*(p.x-x)+(p.y-y)*(p.y-y);if(d<bd){bd=d;best=p}});return best}
function scatterTarget(k){return [[24,0],[2,0],[24,28],[2,28]][k%4]}
function beeChoose(G,b,x,y){
  var m=G.m,sp=speeds(G);
  if(b.mode==='house'){b.dir=-1;return}
  if(b.mode==='eyes'||b.mode==='leaving'){
    var f=b.mode==='eyes'?m.f2:m.f1,here=f[y*COLS+x];
    if(here===0){
      if(b.mode==='eyes'){b.mode='house';b.rel=G.t+1.4;b.dir=-1;return}
      b.mode=G.fright>0?'fright':G.mode;b.rev=0;
    }else{
      var bd=-1,bv=here;for(var k=0;k<4;k++){var nx=x+DX[k],ny=y+DY[k];if(nx<0||nx>=COLS||ny<0||ny>=ROWS)continue;var v=f[ny*COLS+nx];if(v>=0&&v<bv){bv=v;bd=k}}
      b.dir=bd;return;
    }
  }
  var opts=[],opp=b.dir<0?-1:(b.dir+2)%4,k2;
  for(k2=0;k2<4;k2++){if(k2===opp)continue;if(pass(m,x+DX[k2],y+DY[k2],false))opts.push(k2)}
  if(b.rev&&opp>=0&&pass(m,x+DX[opp],y+DY[opp],false)){b.rev=0;b.dir=opp;return}
  b.rev=0;
  if(!opts.length){if(opp>=0&&pass(m,x+DX[opp],y+DY[opp],false))opts.push(opp);else{b.dir=-1;return}}
  if(b.mode==='fright'){b.dir=opts[Math.floor(Math.random()*opts.length)];return}
  var tx,ty,pl=nearestPlayer(G,x,y);
  if(G.mode==='scatter'||!pl){var s=scatterTarget(b.kind);tx=s[0];ty=s[1]}
  else{
    tx=pl.x;ty=pl.y;
    if(b.kind===1&&pl.dir>=0){tx+=4*DX[pl.dir];ty+=4*DY[pl.dir]}
    else if(b.kind===2&&Math.random()<.45){b.dir=opts[Math.floor(Math.random()*opts.length)];return}
    else if(b.kind===3&&Math.hypot(pl.x-x,pl.y-y)<7){var s2=scatterTarget(3);tx=s2[0];ty=s2[1]}
  }
  var best=opts[0],bv=1e9;
  [3,2,1,0].forEach(function(d){if(opts.indexOf(d)<0)return;var nx=x+DX[d],ny=y+DY[d],v=(nx-tx)*(nx-tx)+(ny-ty)*(ny-ty);if(v<bv-1e-9){bv=v;best=d}});
  b.dir=best;
}
function playerChoose(G,p,x,y){
  var m=G.m;
  if(p.want>=0&&pass(m,x+DX[p.want],y+DY[p.want],false))p.dir=p.want;
  else if(p.dir>=0&&pass(m,x+DX[p.dir],y+DY[p.dir],false)){}
  else p.dir=-1;
}
function eatAt(G,pi,p){
  var tx=Math.round(p.x),ty=Math.round(p.y);if(tx<0||tx>=COLS)return;
  if(Math.abs(p.x-tx)>.4||Math.abs(p.y-ty)>.4)return;
  var id=ty*COLS+tx,v=G.dots[id];if(!v)return;
  G.dots[id]=0;G.left--;G.eaten++;G.ate.push(id);
  if(v===1){p.score+=10;G.ev.push([1,tx,ty,pi])}
  else{p.score+=50;G.ev.push([2,tx,ty,pi]);var sp=speeds(G);G.fright=sp.fr;G.chain=0;G.bees.forEach(function(b){if(b.mode==='scatter'||b.mode==='chase'||b.mode==='fright'){b.mode='fright';b.rev=1}})}
  if(p.score>=p.nl){p.nl+=10000;p.lives++;G.ev.push([7,tx,ty,pi])}
  /* Früchte */
  var th=[.33,.66];if(G.fruitN<2&&G.eaten>=Math.floor(G.m.total*th[G.fruitN])&&!G.fruit){G.fruitN++;spawnFruit(G)}
}
function spawnFruit(G){var m=G.m;G.fruit={x:0,y:m.tun,dir:0,t:0,kind:Math.min(G.lvl-1,7)};}
function fruitChoose(G,f,x,y){
  var m=G.m,opp=(f.dir+2)%4,opts=[];for(var k=0;k<4;k++){if(k===opp)continue;if(pass(m,x+DX[k],y+DY[k],false))opts.push(k)}
  if(!opts.length)opts.push(opp);f.dir=opts[Math.floor(Math.random()*opts.length)];
}
function step(G,dt){
  G.t+=dt;var sp=speeds(G),m=G.m;
  if(G.state==='over'||G.paused)return;
  if(G.state==='ready'){G.stT-=dt;if(G.stT<=0)G.state='play';return}
  if(G.state==='clear'){G.stT-=dt;if(G.stT<=0)startLevel(G,G.lvl+1);return}
  /* Betriebsart wechseln */
  var sched=[[8,'scatter'],[18,'chase'],[7,'scatter'],[22,'chase'],[5,'scatter'],[1e9,'chase']];
  if(G.fright<=0){
    G.phaseT+=dt;if(G.phaseT>=sched[G.phase][0]){G.phaseT=0;G.phase=Math.min(G.phase+1,sched.length-1);G.mode=sched[G.phase][1];G.bees.forEach(function(b){if(b.mode==='scatter'||b.mode==='chase'){b.mode=G.mode;b.rev=1}})}
  }else{
    G.fright-=dt;
    if(G.fright<=0){G.fright=0;G.chain=0;G.bees.forEach(function(b){if(b.mode==='fright')b.mode=G.mode})}
  }
  /* Spieler */
  G.players.forEach(function(p,i){
    if(p.st==='dead'){p.deadT+=dt;if(p.deadT>1.9){if(p.lives>0){var s=m.spawns[i];p.x=s[0];p.y=s[1];p.dir=-1;p.want=-1;p.st='alive';p.inv=2.6}else p.st='out'}return}
    if(p.st!=='alive')return;
    if(p.inv>0)p.inv-=dt;
    var atC=Math.abs(p.x-Math.round(p.x))<1e-7&&Math.abs(p.y-Math.round(p.y))<1e-7;
    if(!atC&&p.dir>=0&&p.want===(p.dir+2)%4)p.dir=p.want;
    advance(m,p,sp.p*dt,function(e,x,y){playerChoose(G,e,x,y)});
    eatAt(G,i,p);
  });
  /* Käfer */
  G.bees.forEach(function(b){
    if(b.mode==='house'){if(G.t>=b.rel){b.mode='leaving'}else return}
    var v=b.mode==='fright'?sp.f:b.mode==='eyes'?sp.e:b.mode==='leaving'?4.5:sp.b;
    var atC=Math.abs(b.x-Math.round(b.x))<1e-7&&Math.abs(b.y-Math.round(b.y))<1e-7;
    if(b.rev&&!atC&&b.dir>=0&&b.mode!=='eyes'&&b.mode!=='leaving'){b.dir=(b.dir+2)%4;b.rev=0}
    advance(m,b,v*dt,function(e,x,y){beeChoose(G,e,x,y)});
  });
  /* Frucht */
  if(G.fruit){var f=G.fruit;f.t+=dt;var ox=f.x;advance(m,f,4.2*dt,function(e,x,y){fruitChoose(G,e,x,y)});if(f.t>16||Math.abs(f.x-ox)>10)G.fruit=null}
  /* Zusammenstöße */
  G.players.forEach(function(p,i){
    if(p.st!=='alive')return;
    if(G.fruit&&Math.abs(p.x-G.fruit.x)<.6&&Math.abs(p.y-G.fruit.y)<.6){var pts=FPTS[G.fruit.kind];p.score+=pts;G.ev.push([5,Math.round(G.fruit.x),Math.round(G.fruit.y),i,pts]);G.fruit=null}
    G.bees.forEach(function(b){
      if(p.st!=='alive')return;var dx=Math.abs(b.x-p.x),dy=Math.abs(b.y-p.y);if(dx>13||dx*dx+dy*dy>.55)return;
      var scared=b.mode==='fright'||(b.mode==='leaving'&&G.fright>0);
      if(scared){b.mode='eyes';var pts2=200*Math.pow(2,Math.min(G.chain,3));G.chain++;p.score+=pts2;G.ev.push([3,Math.round(b.x),Math.round(b.y),i,pts2]);p.eats=(p.eats||0)+1;if(p.eats%3===0){p.lives++;G.ev.push([7,Math.round(b.x),Math.round(b.y),i])}}
      else if((b.mode==='scatter'||b.mode==='chase'||b.mode==='leaving')&&p.inv<=0){p.st='dead';p.deadT=0;p.lives--;p.dir=-1;G.ev.push([4,Math.round(p.x),Math.round(p.y),i])}
    });
  });
  if(G.left<=0){G.state='clear';G.stT=2.6;G.ev.push([6,0,0,0]);G.fruit=null;G.fright=0}
  else if(G.players.every(function(p){return p.st==='out'||(p.st==='dead'&&p.lives<=0)})){G.state='over';G.over=true}
}
function bmode(G,b){return b.mode==='leaving'&&G.fright>0?'fright':b.mode}
root.KR={bmode:bmode,COLS:COLS,ROWS:ROWS,DX:DX,DY:DY,genMaze:genMaze,pass:pass,newGame:newGame,step:step,setDir:setDir,startLevel:startLevel,speeds:speeds,FRUITS:FRUITS,advance:advance,DIFF:DIFF};
})(typeof module!=='undefined'?module.exports:(typeof window!=='undefined'?window:this));
if(typeof module!=='undefined'&&module.exports.KR)module.exports=module.exports.KR;
