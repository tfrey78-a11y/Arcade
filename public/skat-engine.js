/* Skat-Engine: Regeln, Spielablauf, KI. Reines JavaScript ohne Browser-Bezug. */
(function(root){
'use strict';
var SUITS=['♣','♠','♥','♦'],SUITN=['Kreuz','Pik','Herz','Karo'],RANKN=['7','8','9','D','K','10','A','B'];
var PTS=[0,0,0,3,4,10,11,2];
var BASE=[12,11,10,9];
var BIDS=[18,20,22,23,24,27,30,33,35,36,40,44,45,46,48,50,54,55,59,60,63,66,70,72,77,80,81,84,88,90,96,99,100,108,110,117,120,121,126,130,132,135,140,143,144,150,153,154,156,160,162,165,168,170,180,187,192,198,204,216,240,264];
function suit(c){return c>>3}function rank(c){return c&7}function pts(c){return PTS[c&7]}
function name(c){return SUITS[c>>3]+RANKN[c&7]}
var NULLO=[0,1,2,6,3,4,5,7]; /* Rang-Index -> Null-Ordnung: 7,8,9,10,B,D,K,A */
function nullPow(c){var r=c&7;return [0,1,2,5,6,3,7,4][r]}
function isTr(c,g){if(g.t==='N')return false;return (c&7)===7||(g.t==='S'&&(c>>3)===g.s)}
function cls(c,g){return isTr(c,g)?4:(c>>3)}
function pw(c,g){
  if(g.t==='N')return nullPow(c);
  var r=c&7;if(r===7)return 20+(3-(c>>3));
  if(isTr(c,g))return 10+r;return r;
}
function beats(a,b,g){ /* a schlägt b (b liegt schon, a kommt später) */
  var ta=isTr(a,g),tb=isTr(b,g);
  if(ta&&!tb)return true;if(!ta&&tb)return false;
  if(cls(a,g)!==cls(b,g))return false;
  return pw(a,g)>pw(b,g);
}
function trickWin(cards,g){ /* cards: [{s,c}] in Spielreihenfolge */
  var best=0;for(var i=1;i<cards.length;i++)if(beats(cards[i].c,cards[best].c,g))best=i;return best;
}
function legal(hand,trick,g){
  if(!trick.length)return hand.slice();
  var lc=cls(trick[0].c,g),f=hand.filter(function(c){return cls(c,g)===lc});
  return f.length?f:hand.slice();
}
function shuffle(a,rng){rng=rng||Math.random;for(var i=a.length-1;i>0;i--){var j=Math.floor(rng()*(i+1)),t=a[i];a[i]=a[j];a[j]=t}return a}
function deck(){var d=[];for(var i=0;i<32;i++)d.push(i);return d}
function sortHand(h,g){
  g=g||{t:'G'};
  return h.slice().sort(function(a,b){
    var ta=isTr(a,g),tb=isTr(b,g);if(ta!==tb)return ta?-1:1;
    if(ta)return pw(b,g)-pw(a,g);
    if(cls(a,g)!==cls(b,g))return cls(a,g)-cls(b,g);
    return pw(b,g)-pw(a,g);
  });
}
/* ---------- Wertung ---------- */
function spitzen(cards,gm){ /* cards: alle 12 Karten des Alleinspielers; bei Farbspielen zaehlt es durch die Trumpffarbe weiter (A,10,K,D,9,8,7) */
  var seq=[];for(var j=0;j<4;j++)seq.push(7+j*8);
  if(gm&&gm.t==='S'){[6,5,4,3,2,1,0].forEach(function(r){seq.push(gm.s*8+r)})}
  var has=seq.map(function(c){return cards.indexOf(c)>=0}),n=0,mit=has[0];
  while(n<seq.length&&has[n]===mit)n++;
  return {n:n,mit:!!mit};
}
function gameBase(g){return g.t==='G'?24:g.t==='S'?BASE[g.s]:g.t==='N'?(g.hand?(g.ouv?59:35):(g.ouv?46:23)):0}
function gameValue(g,sp,extra){
  if(g.t==='N')return gameBase(g);
  var m=sp+1+(g.hand?1:0)+(g.sn?1:0)+(g.sw?1:0)+(g.ouv?1:0)+((extra&&extra.schn)?1:0)+((extra&&extra.schw)?1:0);
  return gameBase(g)*m;
}
/* ---------- Spielzustand ---------- */
function newGame(opts,seatTypes){
  return {opts:opts,seat:seatTypes,scores:[0,0,0],dealer:2,deals:0,ramschLeft:0,phase:'idle',log:[],ready:[0,0,0],hist:[]};
}
function dealNew(G,rng){
  rng=rng||Math.random;
  G.dealer=(G.dealer+1)%3;G.deals++;
  var d=shuffle(deck(),rng);
  G.hands=[d.slice(0,10),d.slice(10,20),d.slice(20,30)];G.skat=d.slice(30,32);
  G.skat0=G.skat.slice();
  G.vor=(G.dealer+1)%3;
  G.trick=[];G.tricks=0;G.taken=[[],[],[]];G.tw=[0,0,0];G.lastTrick=null;G.played=[];G.void=[{},{},{}];
  G.gm=null;G.decl=-1;G.bidVal=0;G.res=null;G.ready=[0,0,0];G.handGame=0;G.ramsch=0;G.msg='';G.aiCache={};
  G.hist=[];G.skOwn=-1;G.say=[null,null,null];
  if(G.ramschLeft>0){
    G.ramschLeft--;startRamsch(G,'Ramsch');
  }else{
    var M=(G.dealer+2)%3,V=G.vor;
    G.b={stage:1,caller:M,listener:V,idx:-1,turn:'call',actor:M,w1:-1};
    G.phase='bid';G.turn=M;
  }
  for(var i=0;i<3;i++)G.hands[i]=sortHand(G.hands[i],{t:'G'});
}
function startRamsch(G,msg){
  G.ramsch=1;G.gm={t:'R'};G.msg=msg;G.skOwn=-1;
  if(G.opts.rSchieb){G.phase='sch';G.turn=G.vor;G.sN=0}else{G.phase='play';G.turn=G.vor}
}
function curBid(G){return G.b.idx>=0?BIDS[G.b.idx]:0}
function endBidding(G,winner,idx){
  if(idx<0){ /* alle gepasst */
    if(G.opts.rAll){startRamsch(G,'Keiner reizt: Ramsch');G.log.push('Alle haben gepasst – Ramsch.');}
    else{G.phase='score';G.res={passed:true,text:'Alle haben gepasst – neu gegeben.',d:[0,0,0]};G.msg=G.res.text;}
    return;
  }
  G.decl=winner;G.bidVal=BIDS[idx];G.phase='skat';G.turn=winner;
  G.log.push('Spieler '+winner+' spielt (Reizwert '+G.bidVal+').');
}
function stage2(G,w1,idx){
  var H=G.dealer;
  G.b={stage:2,caller:H,listener:w1,idx:idx,turn:'call',actor:H,w1:w1};G.turn=H;
}
function act(G,seat,a){
  var ph=G.phase;
  if(ph==='bid'){
    var b=G.b;if(seat!==b.actor)return {err:'Nicht dran'};
    if(b.turn==='decide'){ /* Vorhand ohne Gebot entscheidet */
      if(a.a==='play'){endBidding(G,seat,0);return {ok:1}}
      if(a.a==='pass'){endBidding(G,-1,-1);return {ok:1}}
      return {err:'?'};
    }
    if(b.turn==='call'){
      if(a.a==='bid'){if(b.idx+1>=BIDS.length)return {err:'max'};b.idx++;b.turn='resp';b.actor=b.listener;G.turn=b.actor;return {ok:1,bid:BIDS[b.idx]}}
      if(a.a==='pass'){
        if(b.stage===1){stage2(G,b.listener,b.idx);return {ok:1}}
        /* Stufe 2: Hörer gewinnt */
        if(b.idx<0){b.turn='decide';b.actor=b.listener;G.turn=b.actor;return {ok:1}}
        endBidding(G,b.listener,b.idx);return {ok:1};
      }
    }else if(b.turn==='resp'){
      if(a.a==='yes'){b.turn='call';b.actor=b.caller;G.turn=b.actor;return {ok:1}}
      if(a.a==='pass'){
        if(b.stage===1){stage2(G,b.caller,b.idx);return {ok:1}}
        endBidding(G,b.caller,b.idx);return {ok:1};
      }
    }
    return {err:'?'};
  }
  if(ph==='sch'){
    if(seat!==G.turn)return {err:'Nicht dran'};
    if(a.a==='schieb'){G.sN++;G.say[seat]='Geschoben';if(G.sN>=3){G.phase='play';G.turn=G.vor;G.msg='Alle haben geschoben'}else G.turn=(seat+1)%3;return {ok:1}}
    if(a.a==='takeR'){G.hands[seat]=sortHand(G.hands[seat].concat(G.skat),{t:'G'});G.skat=[];G.skOwn=seat;G.phase='schd';G.turn=seat;G.say[seat]='Skat genommen';return {ok:1}}
    return {err:'?'};
  }
  if(ph==='schd'){
    if(seat!==G.skOwn||a.a!=='discard')return {err:'?'};
    var cs2=a.cards;if(!cs2||cs2.length!==2||cs2[0]===cs2[1])return {err:'zwei Karten'};
    var h2=G.hands[seat];if(h2.indexOf(cs2[0])<0||h2.indexOf(cs2[1])<0)return {err:'Karte fehlt'};
    G.hands[seat]=h2.filter(function(c){return c!==cs2[0]&&c!==cs2[1]});G.skat=cs2.slice();G.skat0=cs2.slice();G.phase='play';G.turn=G.vor;G.say=[null,null,null];return {ok:1};
  }
  if(ph==='skat'){
    if(seat!==G.decl)return {err:'Nicht dran'};
    if(a.a==='take'){G.hands[seat]=sortHand(G.hands[seat].concat(G.skat),{t:'G'});G.skat=[];G.phase='discard';return {ok:1}}
    if(a.a==='hand'){G.handGame=1;G.phase='announce';return {ok:1}}
    return {err:'?'};
  }
  if(ph==='discard'){
    if(seat!==G.decl||a.a!=='discard')return {err:'?'};
    var cs=a.cards;if(!cs||cs.length!==2||cs[0]===cs[1])return {err:'zwei Karten'};
    var h=G.hands[seat];if(h.indexOf(cs[0])<0||h.indexOf(cs[1])<0)return {err:'Karte fehlt'};
    G.hands[seat]=h.filter(function(c){return c!==cs[0]&&c!==cs[1]});G.skat=[cs[0],cs[1]];G.skat0=G.skat.slice();G.phase='announce';return {ok:1};
  }
  if(ph==='announce'){
    if(seat!==G.decl||a.a!=='declare')return {err:'?'};
    var g=a.gm||{};var gm={t:g.t==='G'?'G':g.t==='N'?'N':'S',s:Math.max(0,Math.min(3,g.s|0)),hand:G.handGame?1:0,sn:0,sw:0,ouv:0};
    if(G.handGame&&gm.t!=='N'){gm.sn=g.sn?1:0;gm.sw=g.sw?1:0;if(gm.sw)gm.sn=1}
    if(G.handGame&&gm.t==='N')gm.ouv=g.ouv?1:0;
    G.declCards=G.hands[seat].concat(G.skat);
    G.gm=gm;G.phase='play';G.turn=G.vor;
    for(var i=0;i<3;i++)G.hands[i]=sortHand(G.hands[i],gm);
    G.log.push('Spiel: '+gameLabel(gm));return {ok:1};
  }
  if(ph==='play'){
    if(seat!==G.turn)return {err:'Nicht dran'};
    var c=a.card,hh=G.hands[seat];if(hh.indexOf(c)<0)return {err:'Karte fehlt'};
    if(legal(hh,G.trick,G.gm).indexOf(c)<0)return {err:'Bedienen!'};
    playCard(G,seat,c);return {ok:1};
  }
  if(ph==='score'){if(a.a==='next'){G.ready[seat]=1;return {ok:1}}}
  return {err:'?'};
}
function playCard(G,seat,c){
  var g=G.gm;
  if(G.trick.length){var lc=cls(G.trick[0].c,g);if(cls(c,g)!==lc)G.void[seat][lc]=1}
  G.hands[seat]=G.hands[seat].filter(function(x){return x!==c});
  G.trick.push({s:seat,c:c});G.played.push(c);
  if(G.trick.length<3){G.turn=(seat+1)%3;return}
  var w=trickWin(G.trick,g),ws=G.trick[w].s;
  G.lastTrick={cards:G.trick.slice(),w:ws};
  G.trick.forEach(function(t){G.taken[ws].push(t.c)});G.tw[ws]++;G.tricks++;G.lastW=ws;
  G.trickDone={cards:G.trick.slice(),w:ws};
  G.trick=[];G.turn=ws;
  if(G.tricks===10)finish(G);
}
function sumPts(cs){var s=0;cs.forEach(function(c){s+=PTS[c&7]});return s}
function gameLabel(g){
  if(g.t==='R')return 'Ramsch';
  if(g.t==='N')return 'Null'+(g.hand?' Hand':'')+(g.ouv?' Ouvert':'');
  var s=(g.t==='G'?'Grand':SUITN[g.s]);if(g.hand)s+=' Hand';if(g.sw)s+=' Schwarz angesagt';else if(g.sn)s+=' Schneider angesagt';return s;
}
function finish(G){
  var g=G.gm,res={d:[0,0,0]};G.phase='score';
  if(g.t==='R'){
    var p=[0,1,2].map(function(i){return sumPts(G.taken[i])});
    var own=G.skOwn>=0?G.skOwn:G.lastW;p[own]+=sumPts(G.skat0);G.taken[own]=G.taken[own].concat(G.skat0);
    var mx=Math.max.apply(null,p),loser=[0,1,2].filter(function(i){return p[i]===mx});
    var dm=[0,1,2].filter(function(i){return G.tw[i]===10});
    res.ramsch=1;res.p=p;
    if(dm.length){res.d[dm[0]]=120;res.text='Durchmarsch! Spieler '+(dm[0]+1)+' nimmt alle Stiche (+120).';res.dm=dm[0]}
    else{
      var jf=[0,1,2].filter(function(i){return G.tw[i]===0}),mult=(jf.length===1&&loser.length===1&&jf[0]!==loser[0])?2:1;
      loser.forEach(function(i){res.d[i]=-p[i]*mult});
      res.loser=loser;res.jungfrau=mult===2?jf[0]:-1;
      res.text='Ramsch: '+loser.map(function(i){return 'Spieler '+(i+1)}).join(' und ')+' verliert mit '+mx+' Augen'+(mult===2?' (doppelt – ein Spieler blieb Jungfrau)':'')+'.';
    }
    G.res=res;G.msg=res.text;G.scores=G.scores.map(function(s,i){return s+res.d[i]});return;
  }
  var d=G.decl,dp=sumPts(G.taken[d])+sumPts(G.skat),op=120-dp;
  var won,schneider=false,schwarz=false,own=G.tw[d],opw=10-own;
  var sp=spitzen(G.declCards,G.gm);
  if(g.t==='N'){
    won=own===0;res.value=gameBase(g);
    if(won&&res.value<G.bidVal){won=false;res.overbid=1}
    if(!won&&res.value<G.bidVal)res.value=gameBase(g)*Math.ceil(G.bidVal/gameBase(g));
    res.text=(won?'Null gewonnen':'Null verloren')+(res.overbid?' – überreizt':'');
  }else{
    var skp=G.skat?sumPts(G.skat):0;
    dp=sumPts(G.taken[d])+skp;op=120-dp;
    won=dp>=61;
    if(dp>=90)schneider=true;if(own===10)schwarz=true;
    var oSchn=dp<=30,oSchw=own===0;
    if(g.sw&&!schwarz)won=false;else if(g.sn&&!schneider)won=false;
    res.sch=schneider||oSchn;res.dp=dp;res.op=op;
    var sch=won?schneider:oSchn,swz=won?schwarz:oSchw;
    var val=gameValue(g,sp.n,{schn:sch,schw:swz});
    /* Handspiel: Schneider/Schwarz zusätzlich schon angesagt */
    res.value=val;res.mit=sp.mit;res.sp=sp.n;
    if(won&&val<G.bidVal){won=false;res.overbid=1}
    res.won=won;
    if(!won){
      var base=gameBase(g),m=Math.ceil(G.bidVal/base),vv=val;
      if(val<G.bidVal)vv=base*m;
      res.value=vv;
    }
    var sw=schneider&&won?' Schneider':oSchn&&!won?'':'';
    res.text=(won?'Gewonnen':'Verloren')+' mit '+dp+' Augen'+(schwarz?' (Schwarz)':schneider?' (Schneider)':oSchw&&!won?' (Gegner schwarz)':oSchn&&!won?' (Schneider)':'')+(res.overbid?' – überreizt':'');
  }
  res.won=won;res.decl=d;res.dp=dp;
  res.d[d]=won?res.value:-2*res.value;
  G.res=res;G.msg=res.text;
  G.scores=G.scores.map(function(s,i){return s+res.d[i]});
  /* Ramsch-Runden */
  if(G.opts.rSplit&&g.t!=='N'&&dp===60&&G.ramschLeft===0&&!res.overbid){G.ramschLeft=3;res.next='Gespaltener Arsch (60:60) – es folgt eine Ramschrunde.'}
  else if(G.opts.rSchn&&g.t!=='N'&&(res.sch)&&G.ramschLeft===0){G.ramschLeft=3;res.next='Schneider – es folgt eine Ramschrunde.'}
}
/* Alleinspieler-Karten für Spitzen merken (10 Hand + Skat) */
function snapshotDecl(G){G.declCards=G.hands[G.decl].concat(G.skat)}
root.SK={SUITS:SUITS,SUITN:SUITN,RANKN:RANKN,PTS:PTS,BIDS:BIDS,suit:suit,rank:rank,pts:pts,name:name,isTr:isTr,cls:cls,pw:pw,beats:beats,trickWin:trickWin,legal:legal,shuffle:shuffle,deck:deck,sortHand:sortHand,spitzen:spitzen,gameBase:gameBase,gameValue:gameValue,newGame:newGame,dealNew:dealNew,act:act,playCard:playCard,sumPts:sumPts,gameLabel:gameLabel,snapshotDecl:snapshotDecl,curBid:curBid};
})(typeof module!=='undefined'?module.exports:(typeof window!=='undefined'?window:this));
if(typeof module!=='undefined'){module.exports=module.exports.SK?module.exports.SK:module.exports}
