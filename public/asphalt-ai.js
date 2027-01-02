/* Asphalt & Strom – Computergegner */
(function(root){
var AS=root.AS||(typeof module!=='undefined'&&module.exports);if(!AS)return;
var RES=AS.RES,COST=AS.COST,PIPS=AS.PIPS;
function vval(G,v,p,second){
  var vt=G.vt[v],s=0,seen={};
  vt.h.forEach(function(h){var H=G.hx[h];if(H.t==='w')return;s+=PIPS[H.n]||0;seen[H.t]=(seen[H.t]||0)+1});
  var kinds=Object.keys(seen).length;s+=kinds*1.3;
  if(second){var have={};G.vt.forEach(function(w,i){var b=G.bld[i];if(b&&b[0]===p)w.h.forEach(function(h){have[G.hx[h].t]=1})});for(var k in seen)if(!have[k])s+=2}
  if(vt.port){s+=vt.port==='3'?1.2:(seen[vt.port]?3:1)}
  /* Kante des Bretts etwas abwerten, wenn wenig Ertrag */
  return s;
}
function bestStn(G,p,setup,second){
  var best=-1,bv=-1e9;AS.legalStn(G,p,setup).forEach(function(v){var s=vval(G,v,p,second)+G.rng()*.6;if(s>bv){bv=s;best=v}});return best;
}
function farVal(G,p,e,from){
  var E=G.ed[e],v=E.a===from?E.b:E.a,s=0;
  var b=G.bld[v];if(b)return -5;
  if(AS.canStn(G,p,v,true))s=vval(G,v,p,false);
  G.vt[v].a.forEach(function(w){if(w!==from&&AS.canStn(G,p,w,true))s=Math.max(s,vval(G,w,p,false)*.8)});
  return s;
}
function bestHw(G,p){
  /* Ziel: das beste noch erreichbare Stationsfeld in 1–2 Schritten */
  var best=-1,bv=-1e9;
  AS.legalHw(G,p,false).forEach(function(e){
    var E=G.ed[e],sc=0;[E.a,E.b].forEach(function(v){
      if(G.bld[v]&&G.bld[v][0]!==p)return;
      if(AS.canStn(G,p,v,true)&&!G.bld[v])sc=Math.max(sc,vval(G,v,p,false)+2);
      G.vt[v].a.forEach(function(w){if(AS.canStn(G,p,w,true))sc=Math.max(sc,vval(G,w,p,false))})});
    sc+=G.rng()*.5;if(sc>bv){bv=sc;best=e}});
  return best;
}
function shipScore(G,p,e){
  var E=G.ed[e],sc=0,P=G.pl[p];
  [E.a,E.b].forEach(function(v){
    if(G.bld[v])return;
    if(AS.canStn(G,p,v,true)){var s=vval(G,v,p,false)+(P.isl[G.vt[v].isl]?0:4);sc=Math.max(sc,s+2)}
    G.vt[v].a.forEach(function(w){if(AS.canStn(G,p,w,true)){var s2=vval(G,w,p,false)+(P.isl[G.vt[w].isl]?0:4);sc=Math.max(sc,s2*.7)}})});
  return sc;
}
function bestShip(G,p){
  var best=-1,bv=0;AS.legalShip(G,p).forEach(function(e){var s=shipScore(G,p,e)+G.rng()*.4;if(s>bv){bv=s;best=e}});
  return bv>=5?best:-1;
}
function wantShip(G,p){
  var P=G.pl[p];if(!G.sea||P.ships<=0)return false;
  var ls=AS.legalStn(G,p,false);if(ls.length&&P.stn>0)return false;
  return bestShip(G,p)>=0;
}
function bestMove(G,p){
  var best=null,bv=3.5;
  AS.movableShips(G,p).forEach(function(from){
    var cur=shipScore(G,p,from);if(cur>=4)return;
    var old=G.road[from];G.road[from]=-1;
    AS.shipTargets(G,p,from).forEach(function(to){
      var sc=shipScore(G,p,to)+G.rng()*.3;if(sc-cur>bv){bv=sc-cur;best={a:'mship',from:from,to:to}}});
    G.road[from]=old});
  return best;
}
function knightAct(G,p){
  var P=G.pl[p],thr=G.threat,mine=[];
  G.kv.forEach(function(k,v){if(k&&k[0]===p)mine.push(v)});
  var plants=0;G.bld.forEach(function(b){if(b&&b[1]===1)plants++});
  /* Aktivieren, wenn die Bedrohung naht */
  if(thr>=4&&P.res.d>=1){for(var i=0;i<mine.length;i++)if(!G.kv[mine[i]][2])return {a:'kact',v:mine[i]}}
  var tot=0;mine.forEach(function(v){tot+=G.kv[v][1]});
  var want=Math.ceil(plants*2/G.n)+1+(thr>=3?1:0);
  var ex=P.res.st>=1&&P.res.o>=1;
  if(ex&&tot<want+1){
    var up=null;mine.forEach(function(v){var k=G.kv[v],nl=k[1]+1;if(nl<=3&&AS.kcount(G,p,nl)<2&&(nl<3||P.trk[1]>=3))up=up||v});
    if(up!==null&&(tot>=2||G.rng()<.3))return {a:'kup',v:up};
    if(AS.kcount(G,p,1)<2){var L=AS.legalKnight(G,p);if(L.length){var bv=-1,bs=-1;L.forEach(function(v){var s=vval(G,v,p,false)+G.rng();if(s>bs){bs=s;bv=v}});return {a:'kbuild',v:bv}}}
  }
  return null;
}
function bestMetro(G,p){
  var best=-1,bv=-1;G.bld.forEach(function(b,v){if(!b||b[0]!==p||b[1]!==1||G.metV.indexOf(v)>=0)return;
    var s=vval(G,v,p,false)+G.rng()*.3;if(s>bv){bv=s;best=v}});return best;
}
function bestUpg(G,p){
  var P=G.pl[p],hp=false;G.bld.forEach(function(b){if(b&&b[0]===p&&b[1]===1)hp=true});if(!hp)return null;
  var best=-1,bv=-1;
  for(var t=0;t<3;t++){var L=P.trk[t];if(L>=5||P.res[AS.COM[t]]<L+1)continue;
    if(L>=3){var ow=G.metro[t];if(ow>=0&&ow!==p&&G.pl[ow].trk[t]>=L+1)continue}
    var s=L+1+G.rng()*.5+(L>=3?2:0);if(s>bv){bv=s;best=t}}
  /* Karten nicht für Ausbau verschwenden, wenn ein Bau fehlt */
  return best>=0?{a:'upg',t:best}:null;
}
function target(G,p){
  var P=G.pl[p];
  if(P.plant>0&&AS.legalPlant(G,p).length)return 'plant';
  if(P.stn>0&&AS.legalStn(G,p,false).length)return 'stn';
  if(wantShip(G,p))return 'ship';
  if(P.hw>0&&AS.legalHw(G,p,false).length)return 'hw';
  return 'dev';
}
function missing(G,p,c){var m={},n=0;for(var k in c){var d=c[k]-G.pl[p].res[k];if(d>0){m[k]=d;n+=d}}return {m:m,n:n}}
function planBuild(G,p){
  var P=G.pl[p],best;
  if(P.plant>0&&AS.has(G,p,COST.plant)){var pl=AS.legalPlant(G,p);if(pl.length){best=pl[0];var bv=-1;pl.forEach(function(v){var s=vval(G,v,p,false);if(s>bv){bv=s;best=v}});return {a:'plant',v:best}}}
  if(P.stn>0&&AS.has(G,p,COST.stn)){var v=bestStn(G,p,false,false);if(v>=0)return {a:'stn',v:v}}
  var noStn=!AS.legalStn(G,p,false).length;
  if(P.hw>0&&noStn&&AS.has(G,p,COST.hw)&&P.stn>0){var e=bestHw(G,p);if(e>=0)return {a:'hw',e:e}}
  if(wantShip(G,p)&&AS.has(G,p,COST.ship)){var se=bestShip(G,p);if(se>=0)return {a:'ship',e:se}}
  if(G.deck.length&&AS.has(G,p,COST.dev)&&(AS.nres(G,p)>=5||!P.hw||noStn&&!P.hw))return {a:'buydev'};
  return null;
}
function need(G,p){
  var t=target(G,p),c=t==='plant'?COST.plant:t==='stn'?COST.stn:t==='ship'?COST.ship:t==='hw'?COST.hw:COST.dev;
  return {t:t,c:c,m:missing(G,p,c).m};
}
function robTarget(G,p){
  var best=-1,bv=-1e9,hard=G.aiLvl&&G.aiLvl[p]===2;
  if(G.aiLvl&&G.aiLvl[p]===0&&G.rng()<.5){var lh=[];G.hx.forEach(function(h,i){if(h.t!=='sea'&&i!==G.rob)lh.push(i)});return lh[Math.floor(G.rng()*lh.length)]}
  G.hx.forEach(function(h,hi){
    if(hi===G.rob||h.t==='sea'||hi===G.pir)return;var s=0;
    h.v.forEach(function(v){var b=G.bld[v];if(!b)return;var w=(PIPS[h.n]||0)*(b[1]===1?2:1);if(b[0]===p)s-=w*2.2;else s+=w*(1+AS.vpPub(G,b[0])/(hard?3:8))});
    if(h.t==='w')s-=3;s+=G.rng()*.5;if(s>bv){bv=s;best=hi}});
  if(G.sea){G.hx.forEach(function(h,hi){
    if(h.t!=='sea'||hi===G.pir)return;var s=0;
    G.ed.forEach(function(E,e){if(E.h.indexOf(hi)<0||G.road[e]<0||G.kind[e]!==1)return;var q=G.road[e];
      if(q===p)s-=4;else s+=2.5+AS.vpPub(G,q)/3+(AS.nres(G,q)>0?1:0)});
    s+=G.rng()*.4;if(s>bv+1.5){bv=s;best=hi}})}
  return best;
}
function aiAct(G,p){
  var P=G.pl[p],ph=G.ph,k;
  if(ph==='setup'){
    var S=G.setup;
    if(S.need==='stn')return {a:'stn',v:bestStn(G,p,true,S.i>=G.n)};
    var bE=-1,bv=-1e9;AS.legalHw(G,p,true).forEach(function(e){var s=farVal(G,p,e,S.last)+G.rng()*.4;if(s>bv){bv=s;bE=e}});
    return {a:'hw',e:bE};
  }
  if(ph==='discard'&&G.disc[p]){
    var n=G.disc[p],res={},have={};AS.ALL.forEach(function(k){have[k]=P.res[k];res[k]=0});
    var nd=need(G,p);
    for(var i=0;i<n;i++){
      var bk=null,bs=-1e9;AS.ALL.forEach(function(k){if(have[k]<=0)return;var keep=(nd.c[k]||0)+(G.ck&&k.charAt(0)==='k'?.7:0),s=have[k]-keep*1.5+G.rng()*.2;if(s>bs){bs=s;bk=k}});
      have[bk]--;res[bk]++;
    }
    return {a:'discard',res:res};
  }
  if(ph==='gold'){var gn=0;G.goldQ.forEach(function(g){if(g.p===p)gn=g.n});var av=0;RES.forEach(function(k){av+=G.bank[k]});gn=Math.min(gn,av);
    var nd5=need(G,p),pk=[],mm2=nd5.m,tmp={};RES.forEach(function(k){tmp[k]=0});
    for(var q=0;q<gn;q++){var bk3=null,bs3=-1e9;RES.forEach(function(k){if(G.bank[k]-tmp[k]<=0)return;var s=Math.max(0,(mm2[k]||0)-tmp[k])*3+(k==='o'||k==='s'?.6:0)+G.rng();if(s>bs3){bs3=s;bk3=k}});tmp[bk3]++;pk.push(bk3)}
    return {a:'gold',r:pk}}
  if(ph==='metro'){return {a:'metro',v:bestMetro(G,p)}}
  if(ph==='robber')return {a:'rob',h:robTarget(G,p)};
  if(ph==='steal'){var bq=G.steal[0],bvp=-1;G.steal.forEach(function(q){var v=AS.vpPub(G,q)+G.rng()*.3;if(v>bvp){bvp=v;bq=q}});return {a:'steal',q:bq}}
  if(ph==='roll'){
    /* Inspektion vor dem Würfeln, wenn der Stromausfall auf eigenem starken Feld liegt */
    if(hasDev(G,p,'kn')&&!G.devPlayed&&blockedMe(G,p))return {a:'dev',t:'kn'};
    return {a:'roll'};
  }
  if(ph==='rb'){var e=bestHw(G,p);return e>=0?{a:'hw',e:e}:{a:'rbdone'}}
  if(ph==='yp'){var nd2=need(G,p),pick=[],cn={};RES.forEach(function(k){cn[k]=0});
    function can(k){return G.bank[k]-cn[k]>0}
    RES.forEach(function(k){for(var i=0;i<(nd2.m[k]||0)&&pick.length<2;i++)if(can(k)){pick.push(k);cn[k]++}});
    var guard=0;while(pick.length<2&&guard++<50){var kk=RES[Math.floor(G.rng()*5)];if(can(kk)){pick.push(kk);cn[kk]++}}
    return {a:'yp',r:pick}}
  if(ph==='mo'){var nd3=need(G,p),bk2=null,bb=-1;RES.forEach(function(k){var s=(nd3.m[k]||0)*3+G.rng();if(s>bb){bb=s;bk2=k}});return {a:'mo',r:bk2}}
  if(ph==='sbp'){var bb2=planBuild(G,p);return bb2||{a:'sdone'}}
  if(ph==='main'){
    if(G.offer&&G.offer.from!==p&&G.offer.resp[p]===undefined)return respond(G,p);
    G.botN=(G.botTurn===G.turnNo?G.botN:0);G.botTurn=G.turnNo;G.botN++;
    if(G.botN>30)return {a:'end'};
    if(hasDev(G,p,'kn')&&!G.devPlayed&&(blockedMe(G,p)||P.kn>=2&&G.la!==p&&G.rng()<.5))return {a:'dev',t:'kn'};
    if(G.aiLvl&&G.aiLvl[p]===0&&G.botN===1&&G.rng()<.35)return {a:'end'};
    var b=planBuild(G,p);if(b)return b;
    if(G.ck){var kk=knightAct(G,p);if(kk)return kk;var up=bestUpg(G,p);if(up)return up}
    if(G.sea&&!G.moved){var mv=bestMove(G,p);if(mv)return mv}
    if(!G.devPlayed){
      if(hasDev(G,p,'rb')&&P.hw>=2&&AS.legalHw(G,p,false).length>=2)return {a:'dev',t:'rb'};
      var nm=need(G,p);
      if(hasDev(G,p,'yp')&&Object.keys(nm.m).length)return {a:'dev',t:'yp'};
      if(hasDev(G,p,'mo')&&AS.nres(G,p)<=3&&G.pl.some(function(o,i){return i!==p&&o.rc>=6}))return {a:'dev',t:'mo'};
      if(hasDev(G,p,'kn')&&G.pl.some(function(o,i){return i!==p&&AS.vpPub(G,i)>=7}))return {a:'dev',t:'kn'};
    }
    /* Bankhandel */
    var nd4=need(G,p),want=Object.keys(nd4.m)[0];
    if(want&&G.bank[want]>0){
      var give=null,gs=-1;RES.forEach(function(k){if(k===want)return;var spare=P.res[k]-(nd4.c[k]||0),rt=AS.rate(G,p,k);if(spare>=rt&&spare>gs){gs=spare;give=k}});
      if(give)return {a:'bank',give:give,get:want};
    }
    if(G.aiLvl&&G.aiLvl[p]===2&&AS.nres(G,p)>7){
      var gv2=null,gs2=-1,ww=null;RES.forEach(function(k){var sp=P.res[k]-(nd4.c[k]||0);if(AS.rate(G,p,k)<=sp&&sp>gs2){gs2=sp;gv2=k}});
      RES.forEach(function(k){if(k!==gv2&&G.bank[k]>0&&(ww===null||P.res[k]<P.res[ww]))ww=k});
      if(gv2&&ww)return {a:'bank',give:gv2,get:ww}}
    return {a:'end'};
  }
  return {a:'end'};
}
function hasDev(G,p,t){return G.pl[p].dev.some(function(d){return d.t===t&&d.at<G.turnNo})}
function blockedMe(G,p){
  var s=0;G.hx[G.rob].v.forEach(function(v){var b=G.bld[v];if(b&&b[0]===p)s+=(PIPS[G.hx[G.rob].n]||0)*(b[1]===1?2:1)});return s>=4;
}
function respond(G,p){
  var o=G.offer,P=G.pl[p];
  if(AS.vpPub(G,o.from)>=8)return {a:'respond',ok:false};
  if(!AS.has(G,p,o.want))return {a:'respond',ok:false};
  var nd=need(G,p),gets=false,loses=false,k;
  for(k in o.give)if(o.give[k]>0&&nd.m[k])gets=true;
  for(k in o.want)if(o.want[k]>0&&(P.res[k]-o.want[k])<(nd.c[k]||0))loses=true;
  var ng=0,nw=0;for(k in o.give)ng+=o.give[k];for(k in o.want)nw+=o.want[k];
  return {a:'respond',ok:gets&&!loses&&ng>=nw-0&&G.rng()<.9};
}
AS.aiAct=aiAct;
})(typeof window!=='undefined'?window:(typeof global!=='undefined'?global:this));
