/* Skat-KI: drei Stärken (leicht, mittel, schwer) */
(function(root){
'use strict';
var SK=root.SK||(typeof require!=='undefined'?require('./skat-engine.js'):null);
var PTS=SK.PTS,isTr=SK.isTr,cls=SK.cls,pw=SK.pw,legal=SK.legal,beats=SK.beats,trickWin=SK.trickWin,sumPts=SK.sumPts;
function key(c,g){return (isTr(c,g)?1000:0)+PTS[c&7]*20+pw(c,g)} /* klein = wertlos */
function minBy(a,f){var b=a[0],bv=f(b);for(var i=1;i<a.length;i++){var v=f(a[i]);if(v<bv){bv=v;b=a[i]}}return b}
function maxBy(a,f){return minBy(a,function(x){return -f(x)})}
function rn(n){return Math.floor(Math.random()*n)}
/* ---------- Heuristik für einen Zug (nur eigene Hand + Stich + gespielte Karten) ---------- */
function heur(S,seat){
  var g=S.gm,h=S.hands[seat],leg=legal(h,S.trick,g);
  if(leg.length===1)return leg[0];
  var isD=seat===S.decl,t=S.trick;
  if(g.t==='R'){
    if(!t.length)return minBy(leg,function(c){return PTS[c&7]*10+pw(c,g)+((c&7)===7?60:0)});
    var wi=trickWin(t,g),bc=t[wi].c;
    var non=leg.filter(function(c){return !beats(c,bc,g)});
    if(non.length)return maxBy(non,function(c){return PTS[c&7]*30+pw(c,g)*(t.length===2?0:-1)});
    return minBy(leg,function(c){return PTS[c&7]*10+pw(c,g)});
  }
  if(g.t==='N'){
    if(!t.length)return minBy(leg,function(c){return pw(c,g)});
    var wn=trickWin(t,g),bn=t[wn].c;
    var nw=leg.filter(function(c){return !beats(c,bn,g)});
    if(isD){if(nw.length)return maxBy(nw,function(c){return pw(c,g)});return minBy(leg,function(c){return pw(c,g)})}
    if(nw.length&&t[wn].s===S.decl)return maxBy(nw,function(c){return pw(c,g)});
    return minBy(leg,function(c){return pw(c,g)});
  }
  if(!t.length){
    var tr=h.filter(function(c){return isTr(c,g)}),side=h.filter(function(c){return !isTr(c,g)});
    if(isD){
      if(tr.length>=3&&S.oppTr!==0)return maxBy(tr,function(c){return pw(c,g)});
      var aces=side.filter(function(c){return (c&7)===6});
      if(aces.length)return aces[0];
      if(side.length)return minBy(side,function(c){return key(c,g)});
      return maxBy(tr,function(c){return pw(c,g)});
    }
    var ac=side.filter(function(c){return (c&7)===6});
    if(ac.length)return ac[0];
    var tens=side.filter(function(c){return (c&7)===5&&S.played.indexOf((c&~7)|6)>=0});
    if(tens.length)return tens[0];
    if(side.length){
      var cnt={};side.forEach(function(c){cnt[c>>3]=(cnt[c>>3]||0)+1});
      var ls=side.filter(function(c){return cnt[c>>3]>=2});if(!ls.length)ls=side;
      return minBy(ls,function(c){return key(c,g)});
    }
    return minBy(tr,function(c){return pw(c,g)});
  }
  var w=trickWin(t,g),bestC=t[w].c,ws=t[w].s,tp=sumPts(t.map(function(x){return x.c})),last=t.length===2;
  var wins=leg.filter(function(c){return beats(c,bestC,g)});
  var partnerWin=!isD&&ws!==S.decl;
  function smear(){return maxBy(leg,function(c){return PTS[c&7]*30-(isTr(c,g)?200:0)-((c&7)===7?100:0)-pw(c,g)})}
  if(partnerWin){
    if(last)return smear();
    if(isTr(bestC,g)||(bestC&7)===6)return smear();
    if(wins.length&&tp>=10)return minBy(wins,function(c){return key(c,g)});
    return minBy(leg,function(c){return key(c,g)});
  }
  if(wins.length){
    if(last){
      var cw=minBy(wins,function(c){return key(c,g)});
      if(!isD&&isTr(cw,g)&&tp<4)return minBy(leg,function(c){return key(c,g)});
      return cw;
    }
    var ace=wins.filter(function(c){return (c&7)===6&&!isTr(c,g)});
    if(ace.length)return ace[0];
    if(tp>=4||isD)return minBy(wins,function(c){return key(c,g)});
    var cw2=minBy(wins,function(c){return key(c,g)});
    if(isTr(cw2,g))return minBy(leg,function(c){return key(c,g)});
    return cw2;
  }
  return minBy(leg,function(c){return key(c,g)});
}
/* ---------- Ausspielen bis zum Ende ---------- */
function clone(S){
  return {gm:S.gm,decl:S.decl,hands:S.hands.map(function(h){return h.slice()}),trick:S.trick.slice(),turn:S.turn,played:S.played.slice(),
    pts:S.pts.slice(),tw:S.tw.slice(),skatPts:S.skatPts,left:S.left,oppTr:S.oppTr,lastW:S.lastW};
}
function step(S,c){
  var g=S.gm,seat=S.turn;
  var h=S.hands[seat],i=h.indexOf(c);h.splice(i,1);
  S.trick.push({s:seat,c:c});S.played.push(c);
  if(S.trick.length<3){S.turn=(seat+1)%3;return}
  var w=trickWin(S.trick,g),ws=S.trick[w].s;
  S.pts[ws]+=sumPts(S.trick.map(function(x){return x.c}));S.tw[ws]++;S.lastW=ws;
  S.trick=[];S.turn=ws;S.left--;
}
function playOut(S){
  while(S.left>0){
    var c=heur(S,S.turn);step(S,c);
  }
  return S;
}
/* Nutzen aus Sicht von seat (höher = besser) */
function utility(S,seat){
  var g=S.gm;
  if(g.t==='R'){
    var p=S.pts.slice();p[S.lastW]+=S.skatPts;
    var dm=S.tw.indexOf(10);
    if(dm>=0)return dm===seat?120:-120;
    return -p[seat];
  }
  var d=S.decl,u;
  if(g.t==='N'){u=S.tw[d]===0?1:0}
  else{var dp=S.pts[d]+S.skatPts;u=(dp>=61?1:0)+dp/300}
  return seat===d?u:-u;
}
/* ---------- Mögliche Verteilung der unbekannten Karten ziehen ---------- */
function sampleHands(V){
  /* V: {seat,hand,trick,played,void,counts,gm,decl,skatKnown} */
  var seen={};V.hand.forEach(function(c){seen[c]=1});V.played.forEach(function(c){seen[c]=1});V.trick.forEach(function(t){seen[t.c]=1});
  if(V.skatKnown)V.skatKnown.forEach(function(c){seen[c]=1});
  var unk=[];for(var c=0;c<32;c++)if(!seen[c])unk.push(c);
  var seats=[0,1,2].filter(function(s){return s!==V.seat});
  for(var attempt=0;attempt<30;attempt++){
    SK.shuffle(unk);
    var pos=0,hands=[],ok=true,tmp=unk.slice();
    hands[V.seat]=V.hand.slice();
    /* Karten mit Fehlfarben-Beschränkung zuerst */
    for(var si=0;si<seats.length&&ok;si++){
      var s=seats[si],need=V.counts[s],mine=[];
      for(var i=0;i<tmp.length&&mine.length<need;i++){
        var cc=tmp[i];if(V.void[s]&&V.void[s][cls(cc,V.gm)])continue;
        mine.push(cc);
      }
      if(mine.length<need){ok=false;break}
      hands[s]=mine;tmp=tmp.filter(function(x){return mine.indexOf(x)<0});
    }
    if(ok)return {hands:hands,rest:tmp};
  }
  /* Ohne Beschränkung */
  SK.shuffle(unk);var hh=[],p=0;hh[V.seat]=V.hand.slice();
  seats.forEach(function(s){hh[s]=unk.slice(p,p+V.counts[s]);p+=V.counts[s]});
  return {hands:hh,rest:unk.slice(p)};
}
function mkS(V,sm){
  var skatPts=0;
  if(V.skatKnown)skatPts=sumPts(V.skatKnown);else skatPts=sumPts(sm.rest);
  var S={gm:V.gm,decl:V.decl,hands:sm.hands,trick:V.trick.slice(),turn:V.seat,played:V.played.slice(),pts:V.pts.slice(),tw:V.tw.slice(),skatPts:skatPts,left:V.left,oppTr:undefined,lastW:V.lastW};
  return S;
}
/* ---------- Spielzug wählen ---------- */
function viewOf(G,seat){
  var counts=[0,1,2].map(function(s){return G.hands[s].length});
  var left=Math.max.apply(null,counts)+(G.trick.length?0:0);
  var pts=[0,1,2].map(function(s){return sumPts(G.taken[s])});
  var skatKnown=null;
  if(G.gm.t!=='R'&&seat===G.decl)skatKnown=G.skat.slice();
  /* left = noch zu spielende Stiche inkl. des laufenden */
  var lf=10-G.tricks;
  return {seat:seat,hand:G.hands[seat].slice(),trick:G.trick.slice(),played:G.played.filter(function(c){return !G.trick.some(function(t){return t.c===c})}),void:G.void,counts:counts,gm:G.gm,decl:G.decl,skatKnown:skatKnown,pts:pts,tw:G.tw.slice(),left:lf,lastW:G.lastW==null?0:G.lastW};
}
function playCard(G,seat,level){
  var g=G.gm,h=G.hands[seat],leg=legal(h,G.trick,g);
  if(leg.length===1)return leg[0];
  var V=viewOf(G,seat);
  /* counts: Karten die bei Spielern noch zu verteilen sind (laufender Stich: schon gelegt abziehen) */
  var S0={gm:g,decl:G.decl,hands:[],trick:G.trick.slice(),turn:seat,played:V.played,pts:V.pts,tw:V.tw,skatPts:0,left:V.left,lastW:V.lastW};
  if(level==='leicht'){
    if(Math.random()<.45)return leg[rn(leg.length)];
    S0.hands[seat]=h;return heur(S0,seat);
  }
  if(level==='mittel'){S0.hands[seat]=h;return heur(S0,seat)}
  /* schwer: Determinisierung */
  var N=G.trick.length===0&&h.length>=9?18:28,sums=new Array(leg.length).fill(0);
  for(var n=0;n<N;n++){
    var sm=sampleHands(V);
    for(var k=0;k<leg.length;k++){
      var S=mkS(V,sm);S.hands=sm.hands.map(function(x){return x.slice()});
      step(S,leg[k]);playOut(S);sums[k]+=utility(S,seat);
    }
  }
  var bi=0;for(var j=1;j<leg.length;j++)if(sums[j]>sums[bi])bi=j;
  return leg[bi];
}
/* ---------- Reizen und Spielwahl ---------- */
function candidates(h){
  var out=[{t:'G'},{t:'N'}];
  for(var s=0;s<4;s++)out.push({t:'S',s:s});
  return out;
}
function winProb(h10,gm,n,skat){
  var rest=[];var seen={};h10.forEach(function(c){seen[c]=1});for(var c=0;c<32;c++)if(!seen[c])rest.push(c);
  var wins=0;
  for(var i=0;i<n;i++){
    SK.shuffle(rest);
    var S={gm:gm,decl:0,hands:[h10.slice(),rest.slice(0,10),rest.slice(10,20)],trick:[],turn:1+(i%3===0?-1:0),played:[],pts:[0,0,0],tw:[0,0,0],skatPts:sumPts(rest.slice(20,22)),left:10,lastW:0};
    S.turn=[0,1,2][i%3];
    playOut(S);
    if(gm.t==='N')wins+=S.tw[0]===0?1:0;else wins+=(S.pts[0]+S.skatPts>=61)?1:0;
  }
  return wins/n;
}
function quickVal(h,gm){var sp=SK.spitzen(h.filter(function(c){return (c&7)===7}));return SK.gameValue(gm,sp.n,null)}
function quickScore(h,gm){
  var j=h.filter(function(c){return (c&7)===7}),jn=j.length,sc=0;
  var jw=[0,0,0,0];j.forEach(function(c){jw[c>>3]=1});
  if(gm.t==='N'){
    var hi=h.filter(function(c){return pw(c,gm)>=4}).length;return 4-hi*1.2+(h.filter(function(c){return pw(c,gm)<=2}).length)*.4;
  }
  var tr=h.filter(function(c){return isTr(c,gm)});
  var side=h.filter(function(c){return !isTr(c,gm)});
  sc=tr.length*1.3+jw[0]*1.5+jw[1]*1.1+jw[2]*.8+jw[3]*.7;
  sc+=side.filter(function(c){return (c&7)===6}).length*1.1;
  sc+=tr.filter(function(c){return (c&7)===6}).length*.6;
  if(gm.t==='G')sc-=tr.length*.5;
  return sc;
}
function trumpsFor(h,gm){return h.filter(function(c){return isTr(c,gm)}).length}
/* Wie hoch reizt die KI maximal? Ergebnis wird je Ausgabe zwischengespeichert */
function bidLimit(G,seat,level){
  var ck=G.aiCache[seat]||(G.aiCache[seat]={});
  if(ck.limit!=null)return ck.limit;
  var h=G.hands[seat],best=0,cands=candidates(h),thr,n;
  if(level==='leicht'){
    var jn=h.filter(function(c){return (c&7)===7}).length;
    best=jn>=3?30+rn(20):jn===2?(Math.random()<.6?20+rn(8):0):(Math.random()<.2?18:0);
    return ck.limit=best;
  }
  n=level==='schwer'?44:16;thr=level==='schwer'?.46:.47;
  cands.forEach(function(gm){
    var tn=trumpsFor(h,gm);
    if(gm.t==='S'&&tn<3)return;if(gm.t==='G'&&h.filter(function(c){return (c&7)===7}).length<2)return;
    if(gm.t==='N'&&quickScore(h,gm)<2.4)return;
    var thr2=gm.t==='N'?.7:thr;
    var p=winProb(h,gm,n)+(gm.t==='N'?0:.08);
    if(p>=thr2){var v=gm.t==='N'?SK.gameBase(gm):quickVal(h,gm);if(gm.t!=='N'){v=Math.max(v,SK.gameBase(gm)*(2+(p>.8?1:0)))}best=Math.max(best,v)}
  });
  return ck.limit=best;
}
function chooseDiscard(h12,gm){
  var cand=h12.slice();
  var sorted=cand.sort(function(a,b){return key(a,gm)-key(b,gm)});
  /* leere Farbe schaffen: einzelne Nicht-Trumpf-Karte mit wenig Wert bevorzugen */
  var side=h12.filter(function(c){return !isTr(c,gm)});
  var cnt={};side.forEach(function(c){cnt[c>>3]=(cnt[c>>3]||0)+1});
  function dk(c){
    if(isTr(c,gm))return 5000+pw(c,gm);
    var v=PTS[c&7]*(c&7)===6?0:0;
    var k=key(c,gm);
    if((c&7)===6)k+=800; /* Asse behalten */
    if((c&7)===5&&!side.some(function(x){return x>>3===c>>3&&(x&7)===6}))k-=120; /* blanke Zehn weg */
    if(cnt[c>>3]===1)k-=60; if(cnt[c>>3]===2)k-=15;
    return k;
  }
  if(gm.t==='N'){
    var s2=h12.slice().sort(function(a,b){return pw(b,gm)-pw(a,gm)});return [s2[0],s2[1]];
  }
  var s3=h12.slice().sort(function(a,b){return dk(a)-dk(b)});
  /* aus den 2 niedrigsten die mit den meisten Augen */
  var pick=s3.slice(0,4).sort(function(a,b){return PTS[b&7]-PTS[a&7]});
  return [pick[0],pick[1]];
}
function evalGames(h12,bidVal,level,hand){
  var out=[];
  candidates(h12).forEach(function(gm){
    var tn=trumpsFor(h12,gm);
    var res;
    var sp=SK.spitzen(h12.filter(function(c){return (c&7)===7}));
    var disc=null,hh=h12;
    if(!hand){disc=chooseDiscard(h12,gm);hh=h12.filter(function(c){return disc.indexOf(c)<0})}
    var cg={t:gm.t,s:gm.s,hand:hand?1:0};
    var val=gm.t==='N'?SK.gameBase(cg):SK.gameValue(cg,sp.n,null);
    var p;
    if(level==='leicht')p=Math.max(0,Math.min(1,quickScore(h12,gm)/(gm.t==='N'?4:12)));
    else p=winProb(hh,cg,level==='schwer'?34:14);
    var base=SK.gameBase(cg),ev;
    if(val<bidVal){ev=-2*base*Math.ceil(bidVal/base)*(1)}
    else ev=p*val-(1-p)*2*val;
    out.push({gm:cg,disc:disc,p:p,ev:ev,val:val});
  });
  return out;
}
function chooseGame(G,seat,level,hand){
  var ck=G.aiCache[seat]||(G.aiCache[seat]={});
  var h=hand?G.hands[seat].concat(G.skat):G.hands[seat];
  var h12=hand?G.hands[seat].concat(G.skat):G.hands[seat];
  var list=evalGames(hand?G.hands[seat]:h12,G.bidVal,level,hand);
  list.sort(function(a,b){return b.ev-a.ev});
  var best=list[0];
  if(level==='leicht'&&Math.random()<.25&&list.length>1)best=list[1+rn(Math.min(2,list.length-1))];
  return best;
}
/* ---------- Haupteinstieg: Aktion für einen KI-Sitz ---------- */
function act(G,seat,level){
  var ph=G.phase,ck=G.aiCache[seat]||(G.aiCache[seat]={});
  if(ph==='sch'){
    var hh=G.hands[seat],big=hh.filter(function(c){var r=c&7;return r===5||r===6}).length;
    return (big>=2&&level!=='leicht'||(level==='leicht'&&Math.random()<.4))?{a:'takeR'}:{a:'schieb'};
  }
  if(ph==='schd'){
    var h3=G.hands[seat].slice().sort(function(x,y){var px=(x&7)===7?-1:SK.pts(x),py=(y&7)===7?-1:SK.pts(y);return py-px});
    return {a:'discard',cards:[h3[0],h3[1]]};
  }
  if(ph==='bid'){
    var b=G.b,lim=bidLimit(G,seat,level);
    if(b.turn==='decide')return {a:lim>=18?'play':'pass'};
    if(b.turn==='call'){var nx=BIDSV(b.idx+1);return nx&&nx<=lim?{a:'bid'}:{a:'pass'}}
    return SK.curBid(G)<=lim?{a:'yes'}:{a:'pass'};
  }
  if(ph==='skat'){
    var h=G.hands[seat];
    if(level!=='leicht'){
      /* Handspiel nur bei sehr starker Hand */
      var gmH=null,pBest=0;
      candidates(h).forEach(function(gm){if(gm.t==='N')return;if(trumpsFor(h,gm)<6)return;var p=winProb(h,{t:gm.t,s:gm.s,hand:1},level==='schwer'?40:20);if(p>pBest){pBest=p;gmH=gm}});
      if(pBest>=.97){ck.hand=1;return {a:'hand'}}
    }
    ck.hand=0;return {a:'take'};
  }
  if(ph==='discard'){
    var ch=chooseGame(G,seat,level,false);ck.gm=ch.gm;return {a:'discard',cards:ch.disc};
  }
  if(ph==='announce'){
    if(ck.hand){var c2=chooseGame(G,seat,level,true);ck.gm=c2.gm}
    var gm=ck.gm||{t:'G'};
    return {a:'declare',gm:{t:gm.t,s:gm.s||0}};
  }
  if(ph==='play')return {a:'play',card:playCard(G,seat,level)};
  if(ph==='score')return {a:'next'};
  return null;
}
function BIDSV(i){return SK.BIDS[i]}
root.SKAI={act:act,heur:heur,playOut:playOut,winProb:winProb,bidLimit:bidLimit};
})(typeof module!=='undefined'?(function(){var SKx=require('./skat-engine.js');global.SK=SKx;return global})():window);
if(typeof module!=='undefined'){module.exports=global.SKAI}
