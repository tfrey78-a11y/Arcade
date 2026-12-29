/* Superskat Extreme: Regeln + KI. Farben 0 Rot(Trumpf) 1 Gelb 2 Grün 3 Blau 4 Violett. Karte = Farbe*15+(Wert-1) */
(function(root){
'use strict';
var CN=['Rot','Gelb','Grün','Blau','Violett'],CS=['♥','☀','☘','❄','✦'];
function col(c){return (c/15)|0}function val(c){return c%15+1}
function shuffle(a){for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),t=a[i];a[i]=a[j];a[j]=t}return a}
function maxV(n){return n===3?9:n===4?12:15}
function newSeals(){return {c:[0,0,0,0,0],W:0,B:0}}
function newGame(opts,seats,names){
  var n=seats.length;
  return {n:n,seat:seats.slice(),names:names.slice(),opts:opts,r:0,dealer:n-1,scores:seats.map(function(){return 0}),phase:'idle',over:0,mv:maxV(n),history:[],log:[]};
}
function startRound(G){
  var n=G.n,d=[],i,c;G.r++;G.dealer=(G.dealer+1)%n;
  for(c=0;c<5;c++)for(i=1;i<=G.mv;i++)d.push(c*15+i-1);
  shuffle(d);G.hands=[];for(i=0;i<n;i++)G.hands.push(d.splice(0,15).sort(function(a,b){return a-b}));
  G.center={c:[5,3,3,3,3],W:4,B:6};G.seals=[];for(i=0;i<n;i++)G.seals.push(newSeals());
  G.sab=-1;G.blackGiven=0;G.trick=[];G.trickDone=null;G.tricks=0;G.played=[];G.ready=G.seals.map(function(){return 0});G.res=null;G.pend=null;G.info='';
  G.pIdx=0;G.phase='predict';G.turn=(G.dealer+1)%n;G.preds=G.seals.map(function(){return null});G.lead=G.turn;
}
function actorOf(G){return G.turn}
function plan(G,seat,counts){ /* Prüft Entnahme; gibt {take:[Mitte],steal:[[victim,color,anz]]} */
  var take=[0,0,0,0,0],steal=[],i,tot=0;
  for(i=0;i<5;i++){var k=counts[i]|0;if(k<0||k>15)return null;tot+=k;
    var fromC=Math.min(k,G.center.c[i]);take[i]=fromC;var sh=k-fromC;
    while(sh>0){
      var best=-1,bc=0;
      for(var j=1;j<G.n;j++){var p=(seat+j)%G.n;var h=G.seals[p].c[i]-steal.filter(function(s){return s[0]===p&&s[1]===i}).reduce(function(a,s){return a+s[2]},0);if(h>bc){bc=h;best=p}}
      if(best<0)return null;steal.push([best,i,1]);sh--;
    }
  }
  /* weiße Joker für Opfer: nur soweit vorhanden */
  return {take:take,steal:steal,tot:tot};
}
function act(G,seat,a){
  if(G.phase==='predict'){
    if(seat!==G.turn)return {err:'Nicht dran'};
    if(a.a==='sab'){
      if(!G.opts.sab||G.sab>=0)return {err:'Schwarzmagier nicht verfügbar'};
      G.sab=seat;G.preds[seat]='sab';
    }else if(a.a==='take'){
      var p=plan(G,seat,a.c||[0,0,0,0,0]);if(!p)return {err:'Geht nicht'};
      var i;
      for(i=0;i<5;i++){G.center.c[i]-=p.take[i];G.seals[seat].c[i]+=p.take[i]}
      p.steal.forEach(function(s){G.seals[s[0]].c[s[1]]-=s[2];G.seals[seat].c[s[1]]+=s[2];if(G.center.W>0){G.center.W--;G.seals[s[0]].W++}});
      G.preds[seat]=a.c.map(function(x){return x|0});
    }else return {err:'?'};
    G.pIdx++;
    if(G.pIdx===G.n){G.phase='play';G.turn=(G.dealer+1)%G.n;G.lead=G.turn}else G.turn=(seat+1)%G.n;
    return {ok:1};
  }
  if(G.phase==='play'){
    if(seat!==G.turn||a.a!=='play')return {err:'Nicht dran'};
    var h=G.hands[seat];if(h.indexOf(a.card)<0)return {err:'Karte fehlt'};
    if(legal(h,G.trick).indexOf(a.card)<0)return {err:'Bedienen!'};
    playCard(G,seat,a.card,false);return {ok:1};
  }
  if(G.phase==='pay'){
    if(seat!==G.pend.w||a.a!=='pay'||G.pend.opts.indexOf(a.o)<0)return {err:'?'};
    doPay(G,G.pend.w,a.o);afterTrick(G);return {ok:1};
  }
  if(G.phase==='score'&&a.a==='next'){G.ready[seat]=1;return {ok:1}}
  return {err:'?'};
}
function legal(hand,trick){
  if(!trick.length)return hand.slice();
  var l=col(trick[0].c),f=hand.filter(function(c){return col(c)===l});return f.length?f:hand.slice();
}
function winnerIdx(trick){
  var best=-1,i,l=col(trick[0].c);
  for(i=0;i<trick.length;i++){var c=trick[i].c;if(col(c)===0&&(best<0||val(c)>val(trick[best].c)))best=i}
  if(best>=0)return best;
  for(i=0;i<trick.length;i++){var c2=trick[i].c;if(col(c2)===l&&(best<0||val(c2)>val(trick[best].c)))best=i}
  return best;
}
function payOpts(G,w,trick){
  var l=col(trick[0].c),wc=trick[winnerIdx(trick)].c,need=[];
  if(l===0)need=[0];else if(col(wc)===0)need=[0,l];else need=[l];
  var o=need.filter(function(c){return G.seals[w].c[c]>0});
  if(G.seals[w].W>0)o.push('W');
  return o;
}
function playCard(G,seat,c,auto){
  G.hands[seat]=G.hands[seat].filter(function(x){return x!==c});G.trick.push({s:seat,c:c});G.played.push(c);
  if(G.trick.length<G.n){G.turn=(seat+1)%G.n;return}
  var wi=winnerIdx(G.trick),w=G.trick[wi].s;G.tricks++;
  G.trickDone={cards:G.trick.slice(),w:w};G.lastW=w;
  if(w===G.sab){G.pend=null;G.trick=[];afterTrick(G,true);return}
  var o=payOpts(G,w,G.trick);G.trick=[];
  if(o.length===0){if(G.center.B>0){G.center.B--;G.seals[w].B++;G.blackGiven++;G.trickDone.black=1}afterTrick(G,true);return}
  if(o.length===1||auto){doPay(G,w,o.length===1?o[0]:payBest(G,w,o));afterTrick(G,true);return}
  G.pend={w:w,opts:o};G.phase='pay';G.turn=w;
}
function doPay(G,w,o){
  if(o==='W'){G.seals[w].W--;G.center.W++}else{G.seals[w].c[o]--;G.center.c[o]++}
  G.pend=null;
}
function payBest(G,w,o){if(o.indexOf('W')>=0)return 'W';var b=o[0];o.forEach(function(x){if(G.seals[w].c[x]>G.seals[w].c[b])b=x});return b}
function afterTrick(G,quiet){
  var w=G.lastW;G.phase='play';G.turn=w;
  if(G.tricks===15)finish(G);
}
function penalty(s){var t=0;for(var i=0;i<5;i++)t+=2*s.c[i];return t+3*s.B+4*s.W}
function finish(G){
  if(!G.scores){G.phase='score';return}
  var d=G.seals.map(function(s,i){return i===G.sab?Math.max(0,4-G.blackGiven):penalty(s)});
  G.res={d:d,sab:G.sab,seals:G.seals.map(function(s){return {c:s.c.slice(),W:s.W,B:s.B}}),blackGiven:G.blackGiven};
  G.scores=G.scores.map(function(s,i){return s+d[i]});G.history.push({r:G.r,d:d,sab:G.sab});
  G.phase='score';if(G.r>=G.n)G.over=1;
}
/* ================= KI ================= */
function unseenFor(G,seat){
  var seen={};G.hands[seat].forEach(function(c){seen[c]=1});G.played.forEach(function(c){seen[c]=1});G.trick.forEach(function(t){seen[t.c]=1});
  var u=[];for(var c=0;c<5;c++)for(var v=1;v<=G.mv;v++){var id=c*15+v-1;if(!seen[id])u.push(id)}return u;
}
function estimate(G,hand){ /* erwartete Stiche je Farbe */
  var mv=G.mv,e=[0,0,0,0,0],cnt=[0,0,0,0,0];
  hand.forEach(function(c){cnt[col(c)]++});
  hand.forEach(function(c){
    var k=col(c),x=val(c)/mv,p;
    if(k===0)p=Math.pow(x,2.4)*0.95;
    else p=Math.pow(x,7)*0.75;
    e[k]+=p;
  });
  /* kurze Nebenfarben + Trumpf: Stechen */
  var tr=cnt[0];
  for(var k2=1;k2<5;k2++)if(cnt[k2]<=2&&tr>0)e[0]+=0.12*Math.min(tr,3-cnt[k2]);
  return e;
}
var TUNE={m:1,t:1.5};
function predictAI(G,seat,lvl){
  var e=estimate(G,G.hands[seat]),tot=e.reduce(function(a,b){return a+b},0);
  if(G.opts.sab&&G.sab<0&&lvl!=='leicht'){
    var thr=TUNE.t+(lvl==='schwer'?0.3:0);
    if(tot<thr&&G.opts.aiSab!==false)return {a:'sab'};
  }
  var cs=[0,0,0,0,0],i;
  for(i=0;i<5;i++){var x=e[i]*TUNE.m*(lvl==='leicht'?(0.6+Math.random()*0.9):1.0);cs[i]=Math.max(0,Math.round(x))}
  /* nur nehmen, was machbar ist */
  var p=plan(G,seat,cs);
  while(!p){var mx=cs.indexOf(Math.max.apply(null,cs));if(cs[mx]<=0){cs=[0,0,0,0,0];break}cs[mx]--;p=plan(G,seat,cs)}
  return {a:'take',c:cs};
}
function needColors(G,p){ /* Farben, für die p noch Chips hat; W = Joker */
  var s=G.seals[p],n=s.c.map(function(x){return x>0});return {c:n,W:s.W>0};
}
function wantsTrick(G,p,led,hasRed){ /* will p diesen Stich (angespielt led, evtl. mit Rot gewonnen)? */
  var s=G.seals[p];if(s.W>0)return true;
  if(led===0)return s.c[0]>0;
  return s.c[led]>0||(hasRed&&s.c[0]>0);
}
function choose(G,seat,hand,trick,lvl,L,sim){
  var n=G.n,mv=G.mv;
  if(L.length===1)return L[0];
  var low=function(a,b){return rating(a)-rating(b)};
  function rating(c){return (col(c)===0?100:0)+val(c)}
  var sab=(seat===G.sab);
  if(!trick.length){
    if(sab){ /* ausspielen: möglichst niedrig, aber Gegner nicht beschenken */
      var sorted=L.slice().sort(low);return sorted[0];
    }
    /* Anspielen: gewünschte Farbe hoch, sonst niedrigste Karte in Farbe ohne Bedarf */
    var best=null,bs=-1e9;
    L.forEach(function(c){
      var k=col(c),x=val(c)/mv,sc;
      var need=G.seals[seat].c[k]>0||(k!==0&&false);
      var pwin=k===0?Math.pow(x,1.8):Math.pow(x,5)*0.8;
      var want=wantsTrick(G,seat,k,false);
      sc=want?pwin*10-(k===0&&G.seals[seat].c[0]===0?3:0):-pwin*10-0.1*x;
      if(k===0&&!want)sc-=2;
      if(sc>bs){bs=sc;best=c}
    });
    return best;
  }
  var led=col(trick[0].c),wi=winnerIdx(trick),wc=trick[wi].c,last=trick.length===n-1;
  function beats(c){var cw=col(wc),cc=col(c);if(cc===cw)return val(c)>val(wc);return cc===0&&cw!==0}
  var wins=L.filter(beats).sort(low),loses=L.filter(function(c){return !beats(c)}).sort(low);
  if(sab){
    var cur=trick[wi].s,benefits=wantsTrick(G,cur,led,col(wc)===0||true);
    if(benefits&&wins.length){return wins[0]}
    if(loses.length)return loses[loses.length-1];
    return wins[0];
  }
  var hasRedWin=false;
  var want=wantsTrick(G,seat,led,true);
  /* würde dieser Spieler mit einer Gewinnerkarte auch passend zahlen können? */
  if(want&&wins.length){
    var cw=wins[0],lead=led;
    var ok=wantsTrick(G,seat,led,col(cw)===0);
    if(ok)return (last||true)?wins[0]:wins[0];
  }
  /* will nicht gewinnen: höchste Karte abwerfen, die nicht gewinnt (Nebenfarben bevorzugt), sonst niedrigste */
  if(loses.length){
    var nonTrump=loses.filter(function(c){return col(c)!==0});
    var pool=nonTrump.length?nonTrump:loses;
    return pool[pool.length-1];
  }
  return wins[0];
}
function payAI(G,seat,o){return payBest(G,seat,o)}
function cloneState(G,seat,hs){
  var g={n:G.n,mv:G.mv,seat:G.seat,sab:G.sab,blackGiven:G.blackGiven,center:{c:G.center.c.slice(),W:G.center.W,B:G.center.B},
    seals:G.seals.map(function(s){return {c:s.c.slice(),W:s.W,B:s.B}}),hands:hs,trick:G.trick.map(function(t){return {s:t.s,c:t.c}}),
    played:G.played.slice(),tricks:G.tricks,turn:G.turn,phase:'play',opts:G.opts,pend:null,lead:G.lead};
  return g;
}
function simulate(g){
  var guard=0;
  while(g.phase!=='score'&&guard++<400){
    var p=g.turn,h=g.hands[p],L=legal(h,g.trick),c=choose(g,p,h,g.trick,'mittel',L,true);
    playCard(g,p,c,true);
    if(g.phase==='pay'){doPay(g,g.pend.w,payBest(g,g.pend.w,g.pend.opts));afterTrick(g,true)}
  }
}
function aiAct(G,seat,lvl){
  if(G.phase==='predict')return predictAI(G,seat,lvl);
  if(G.phase==='pay')return {a:'pay',o:payAI(G,seat,G.pend.opts)};
  if(G.phase==='play'){
    var h=G.hands[seat],L=legal(h,G.trick);
    if(L.length===1)return {a:'play',card:L[0]};
    if(lvl==='leicht'&&Math.random()<0.45)return {a:'play',card:L[Math.floor(Math.random()*L.length)]};
    if(lvl!=='schwer'||h.length>14)return {a:'play',card:choose(G,seat,h,G.trick,lvl,L,false)};
    var S=h.length>9?8:h.length>5?14:24,sc={},u=unseenFor(G,seat);L.forEach(function(c){sc[c]=0});
    for(var s=0;s<S;s++){
      var pool=shuffle(u.slice()),hs=[];
      for(var p=0;p<G.n;p++)hs.push(p===seat?h.slice():pool.splice(0,G.hands[p].length));
      L.forEach(function(c){
        var g=cloneState(G,seat,hs.map(function(x){return x.slice()}));
        /* Karte spielen */
        playCard(g,seat,c,true);
        if(g.phase==='pay'){doPay(g,g.pend.w,payBest(g,g.pend.w,g.pend.opts));afterTrick(g,true)}
        simulate(g);
        var pen=seat===g.sab?Math.max(0,4-g.blackGiven):penalty(g.seals[seat]);
        sc[c]+=pen;
      });
    }
    var bc=L[0];L.forEach(function(c){if(sc[c]<sc[bc])bc=c});
    return {a:'play',card:bc};
  }
  return {a:'next'};
}
root.EX={TUNE:TUNE,CN:CN,CS:CS,col:col,val:val,legal:legal,newGame:newGame,startRound:startRound,act:act,aiAct:aiAct,plan:plan,penalty:penalty,winnerIdx:winnerIdx,maxV:maxV};
})(typeof module!=='undefined'?module.exports:(typeof window!=='undefined'?window:this));
if(typeof module!=='undefined'&&module.exports.EX)module.exports=module.exports.EX;
