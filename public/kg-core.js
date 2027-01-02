/* Küstenglut – Kern: Strecken, Fahrphysik, Verkehr, Zeit. Läuft im Browser und in Node (Tests). */
(function(root){
'use strict';
var SEG=4, ROADW=7, LANES=[-4.6,0,4.6], VMAX=78;
function mulberry(a){return function(){a|=0;a=a+0x6D2B79F5|0;var t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

/* Umgebungen / Etappen */
var STAGES={
  coast:{id:'coast',name:'Küstenglut',sub:'Sonnenuntergang an der Steilküste',len:1150,seed:11,wet:0,grip:1,fog:.0042,traffic:26,cpEvery:1500,cpBonus:22,time:78,env:'coast',next:['rain','night']},
  rain:{id:'rain',name:'Regenwald',sub:'Nasse Straße, Gischt, wenig Sicht',len:1000,seed:23,wet:1,grip:.68,fog:.0105,traffic:22,cpEvery:1500,cpBonus:22,time:0,env:'rain',next:[]},
  night:{id:'night',name:'Nachtlichter',sub:'Stadtautobahn bei Nacht',len:1000,seed:37,wet:.35,grip:.9,fog:.0055,traffic:34,cpEvery:1500,cpBonus:22,time:0,env:'night',next:[]}
};

function buildTrack(def){
  var rnd=mulberry(def.seed*7919+3),n=def.len,curv=new Float32Array(n+400);
  var i=0,dir=rnd()<.5?1:-1;
  while(i<n+400){
    var kind=rnd(),len=12+Math.floor(rnd()*26);
    if(i<30||kind<.3){len=10+Math.floor(rnd()*22);i+=len;continue}
    var amp=(.004+rnd()*.0125)*dir*(def.env==='night'?.8:1);
    if(rnd()<.18)amp*=1.5;
    for(var j=0;j<len&&i+j<curv.length;j++){var u=(j+.5)/len;curv[i+j]=amp*Math.sin(Math.PI*u)*(u<.5?Math.min(1,u*3):Math.min(1,(1-u)*3))*(1.05)}
    i+=len;dir=-dir*(rnd()<.7?1:-1);
  }
  var pts=[],x=0,z=0,hd=0;
  var ph=[rnd()*6.3,rnd()*6.3,rnd()*6.3],hA=def.env==='coast'?[9,5,2]:def.env==='night'?[3,2,1]:[7,4,2];
  function elev(k){return hA[0]*Math.sin(k/58+ph[0])+hA[1]*Math.sin(k/23+ph[1])+hA[2]*Math.sin(k/9+ph[2])}
  var e0=elev(0);
  for(i=0;i<n+400;i++){
    pts.push({x:x,y:elev(i)-e0,z:z,hd:hd,k:curv[i]/SEG});
    hd+=curv[i];x+=Math.sin(hd)*SEG;z+=Math.cos(hd)*SEG;
  }
  return {def:def,n:n,pts:pts,seed:def.seed};
}
function roadAt(T,s){
  var f=s/SEG;if(f<0)f=0;var i=Math.floor(f),u=f-i,N=T.pts.length-2;if(i>N){i=N;u=1}
  var a=T.pts[i],b=T.pts[i+1];
  return {x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u,z:a.z+(b.z-a.z)*u,hd:a.hd+(b.hd-a.hd)*u,k:a.k+(b.k-a.k)*u,slope:(b.y-a.y)/SEG};
}

var CARCOL=['#e2b100','#2aa6ff','#e8e8ea','#1f2a44','#7dd67a','#ff7a3d','#b04ad9','#cfd3da','#101114'];
function newStage(G,id){
  var def=STAGES[id],T=buildTrack(def),rnd=mulberry(def.seed*31+G.seedRun);
  G.stage=id;G.T=T;G.def=def;G.s=0;G.x=0;G.vx=0;G.v=Math.min(G.v||0,20);G.crash=0;G.spin=0;G.cp=0;G.stageTime=0;G.rnd=rnd;
  G.traffic=[];G.done=false;G.fork=null;
  var total=T.n*SEG,nT=def.traffic;
  for(var i=0;i<nT;i++){
    var lane=Math.floor(rnd()*3),truck=rnd()<.16;
    G.traffic.push({id:i,s:200+rnd()*(total-300),x:LANES[lane],lx:LANES[lane],v:(truck?24:28)+rnd()*20,v0:0,len:truck?9:4.4,truck:truck,col:CARCOL[Math.floor(rnd()*CARCOL.length)],hit:0,brake:0});
    G.traffic[i].v0=G.traffic[i].v;
  }
  G.traffic.sort(function(a,b){return a.s-b.s});
  if(G.stageIdx===0)G.time=def.time;
  G.events.push({t:'stage',id:id});
}
function newRun(seed){
  var G={seedRun:seed|0,stageIdx:0,time:0,score:0,events:[],over:false,won:false,v:0,dist:0,passed:0,crashes:0,elapsed:0,path:['coast'],best:0};
  newStage(G,'coast');return G;
}
function nextStage(G,choice){
  var def=G.def,nx=def.next;
  if(!nx.length){G.over=true;G.won=true;G.score+=Math.round(G.time*300);G.events.push({t:'win'});return}
  var id=nx[choice>0?1:0];G.stageIdx++;G.path.push(id);newStage(G,id);
  G.time+=40;G.events.push({t:'time',add:40});
}

function step(G,dt,inp){
  if(G.over)return;
  inp=inp||{thr:0,brk:0,steer:0};
  var T=G.T,def=G.def,total=T.n*SEG;
  G.events.length=0;
  G.elapsed+=dt;G.stageTime+=dt;
  /* Zeit */
  G.time-=dt;
  if(G.time<=0){G.time=0;G.over=true;G.won=false;G.events.push({t:'timeout'});return}
  var road=roadAt(T,G.s),grip=def.grip*(G.crash>0?.5:1);
  /* Fahrer */
  var thr=G.crash>0?0:inp.thr,brk=G.crash>0?.3:inp.brk,st=G.crash>0?0:inp.steer;
  var off=Math.abs(G.x)>ROADW+.4,vcap=off?26:VMAX;
  var acc=thr*(30*(1-Math.pow(G.v/VMAX,1.7)))-brk*(42*(def.wet>.5?.78:1))-.0022*G.v*G.v*.16-.5;
  if(off)acc-=(G.v>vcap?24:4);
  if(G.v>vcap&&off)acc-=10;
  G.v=Math.max(0,G.v+acc*dt);
  /* Querdynamik: Kurvenkraft schiebt nach außen */
  var cf=.56,grav=road.slope*9.8*.0;
  var lat=st*19*grip*Math.min(1,G.v/11)+road.k*G.v*G.v*cf;
  var damp=(3.2*grip+.4);
  G.vx+=lat*dt;G.vx-=G.vx*damp*dt*Math.min(1,.4+G.v/30);
  G.x+=G.vx*dt;
  G.slide=Math.abs(G.vx)>(def.wet>.5?5.8:8.5)||(brk>.6&&G.v>30&&def.wet>.5);
  G.v=Math.max(0,G.v-Math.abs(G.vx)*Math.abs(G.vx)*.012*dt);
  G.s+=G.v*dt;G.dist+=G.v*dt;
  G.kmh=G.v*3.6;G.yaw=Math.atan2(G.vx,Math.max(8,G.v))+st*.05;
  /* Leitplanke */
  var rail=ROADW+5.2,gs=G.fork&&G.s>G.fork.s0?99:rail;
  if(Math.abs(G.x)>gs&&G.crash<=0){
    G.x=Math.sign(G.x)*(gs-.3);G.vx=-G.vx*.35;G.v*=.55;G.crash=.5;G.events.push({t:'rail',side:Math.sign(G.x)});G.crashes++;
  }
  /* Absturz/Spin */
  if(G.crash>0){G.crash-=dt;G.spin+=dt*9*(G.spinDir||1);if(G.crash<=0){G.spin=0}}
  /* Verkehr */
  var tr=G.traffic;
  for(var i=0;i<tr.length;i++){
    var c=tr[i],ahead=null,gap=1e9;
    for(var j=0;j<tr.length;j++){if(j===i)continue;var o=tr[j];if(Math.abs(o.x-c.x)<3&&o.s>c.s&&o.s-c.s<gap){gap=o.s-c.s;ahead=o}}
    if(G.s>c.s&&G.s-c.s<60&&Math.abs(G.x-c.x)<3&&0){}
    var want=c.v0,brk2=0;
    if(ahead&&gap<c.len+22+c.v*.7){
      want=Math.min(c.v0,ahead.v-2);brk2=1;
      if(!c.lcd||c.lcd<=0){
        var want2=c.lx>0?-1:1,lanes=[-4.6,0,4.6],ci=c.lx<-1?0:c.lx>1?2:1,cand=[];
        if(ci>0)cand.push(ci-1);if(ci<2)cand.push(ci+1);
        for(var q=0;q<cand.length;q++){
          var nl=lanes[cand[q]],clear=true;
          for(var w=0;w<tr.length;w++){var o2=tr[w];if(w!==i&&Math.abs(o2.x-nl)<3&&Math.abs(o2.s-c.s)<(o2.v>c.v?40:26)){clear=false;break}}
          if(clear&&Math.abs(G.x-nl)<3&&Math.abs(G.s-c.s)<28)clear=false;
          if(clear){c.lx=nl;c.lcd=6;break}
        }
      }
    }
    c.lcd=(c.lcd||0)-dt;
    c.brake=brk2;
    c.v+=Math.max(-9*dt,Math.min(4*dt,want-c.v));
    c.s+=c.v*dt;
    c.x+=Math.max(-2.6*dt,Math.min(2.6*dt,c.lx-c.x));
    if(c.s>total+50)c.s=120;
    if(c.hit>0)c.hit-=dt;
    /* Zusammenstoß */
    if(G.crash<=0&&c.hit<=0){
      var ds=G.s-c.s,dx=G.x-c.x;
      if(Math.abs(ds)<c.len/2+2.3&&Math.abs(dx)<2.25){
        var rel=G.v-c.v;
        if(rel>4||Math.abs(dx)>1.2){
          G.crash=1.6;G.spinDir=dx>=0?1:-1;G.vx=(dx>=0?1:-1)*(5+Math.min(8,rel*.3));G.crashes++;
          G.events.push({t:'crash',x:c.x,s:c.s,v:G.v,id:c.id,truck:c.truck});c.hit=2;
          G.v=Math.max(c.v*.6,G.v*.32);c.v+=Math.max(0,rel*.25);
          if(ds>0)G.s=c.s+c.len/2+2.4;else G.s=c.s-c.len/2-2.4;
        }else{G.v=Math.min(G.v,c.v);G.s=c.s+(ds>0?1:-1)*(c.len/2+2.35)}
      }
    }
    /* Überholt */
    if(!c.passed&&G.s>c.s+c.len){c.passed=true;G.passed++;G.score+=Math.round(60+G.v*2)}
  }
  /* Checkpoints */
  var cpN=Math.floor(G.s/def.cpEvery);
  if(cpN>G.cp&&G.s<total-120){G.cp=cpN;G.time+=def.cpBonus;G.score+=2500;G.events.push({t:'cp',n:cpN,add:def.cpBonus})}
  G.score+=G.v*dt*.22;
  /* Weiche / Ziel */
  if(def.next.length&&!G.fork&&G.s>total-360)G.fork={s0:total-360,s1:total-40};
  if(G.s>=total){
    if(def.next.length){var ch=G.x>0?1:0;G.events.push({t:'fork',choice:ch});nextStage(G,ch)}
    else nextStage(G,0);
  }
}

/* Autopilot für Tests */
function autopilot(G,skill){
  var T=G.T,best=0,bx=0,look=G.v*1.1+30,k=roadAt(T,G.s+look/2).k;
  var target=0,lanes=LANES;
  var bestScore=-1e9;
  for(var i=0;i<3;i++){
    var sc=0,lx=lanes[i];
    G.traffic.forEach(function(c){var d=c.s-G.s;if(d>-8&&d<look&&Math.abs(c.x-lx)<3.2){sc-=(look-d)*(c.v<G.v?1.5:.3)}});
    sc-=Math.abs(lx-G.x)*1.2;
    if(sc>bestScore){bestScore=sc;target=lx}
  }
  if(G.fork)target=(G.s%2<1?-1:1)*0+(G.def.next.length?(G.seedRun%2?4.6:-4.6):0);
  var st=Math.max(-1,Math.min(1,(target-G.x)*.35-G.vx*.22-roadAt(T,G.s+10).k*G.v*G.v*.56/19));
  var kk=Math.abs(roadAt(T,G.s+G.v*1.6).k),vsafe=Math.sqrt(10.5/(Math.max(kk,1e-4)*.56))*(G.def.grip)*(skill||1);
  var near=false;G.traffic.forEach(function(c){var d=c.s-G.s;if(d>0&&d<G.v*1.2+8&&Math.abs(c.x-G.x)<3.4&&c.v<G.v-3)near=true});
  return {thr:(G.v<vsafe&&!near)?1:0,brk:(G.v>vsafe*1.08||near&&G.v>c0(G))?1:0,steer:st};
}
function c0(G){return 20}

function jump(G,id){G.stageIdx=id==='coast'?0:1;G.path=id==='coast'?['coast']:['coast',id];newStage(G,id);G.time=70;G.events.length=0;G.events.push({t:'stage',id:id})}
root.KG={jump:jump,SEG:SEG,ROADW:ROADW,LANES:LANES,VMAX:VMAX,STAGES:STAGES,buildTrack:buildTrack,roadAt:roadAt,newRun:newRun,step:step,autopilot:autopilot,mulberry:mulberry};
if(typeof module!=='undefined')module.exports=root.KG;
})(typeof window!=='undefined'?window:global);
