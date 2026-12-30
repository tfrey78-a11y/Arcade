/* Superskat: Regeln + KI. Karten: 0..51 Farbkarten (Farbe*13+Rang, Rang 0=2 .. 12=Ass), 52..55 Zauberer, 56..59 Narren */
(function(root){
'use strict';
var SUITS=['♣','♠','♥','♦'],SUITN=['Kreuz','Pik','Herz','Karo'],RN=['2','3','4','5','6','7','8','9','10','B','D','K','A'];
function isZ(c){return c>=52&&c<56}function isN(c){return c>=56}function suit(c){return c<52?(c/13|0):-1}function rank(c){return c<52?c%13:-1}
function shuffle(a,rng){rng=rng||Math.random;for(var i=a.length-1;i>0;i--){var j=Math.floor(rng()*(i+1)),t=a[i];a[i]=a[j];a[j]=t}return a}
function deck(){var d=[];for(var i=0;i<60;i++)d.push(i);return d}
function cname(c){return isZ(c)?'Zauberer':isN(c)?'Narr':SUITS[suit(c)]+RN[rank(c)]}
/* Farbe, die bedient werden muss: -1 frei, -2 Zauberer ausgespielt (frei) */
function ledSuit(trick){for(var i=0;i<trick.length;i++){var c=trick[i].c;if(isN(c))continue;if(isZ(c))return -2;return suit(c)}return -1}
function legal(hand,trick){
  var l=ledSuit(trick);if(l<0)return hand.slice();
  var has=hand.some(function(c){return suit(c)===l});if(!has)return hand.slice();
  return hand.filter(function(c){return isZ(c)||isN(c)||suit(c)===l});
}
function trickWin(trick,trump){ /* Index im Stich */
  var i;for(i=0;i<trick.length;i++)if(isZ(trick[i].c))return i;
  var best=-1;
  if(trump>=0)for(i=0;i<trick.length;i++){var c=trick[i].c;if(suit(c)===trump&&(best<0||rank(c)>rank(trick[best].c)))best=i}
  if(best>=0)return best;
  var l=ledSuit(trick);
  if(l>=0)for(i=0;i<trick.length;i++){var c2=trick[i].c;if(suit(c2)===l&&(best<0||rank(c2)>rank(trick[best].c)))best=i}
  return best<0?0:best;
}
function pts(bid,won){return bid===won?20+10*won:-10*Math.abs(bid-won)}
function newGame(opts,seats,names){
  var n=seats.length;
  return {n:n,seat:seats.slice(),names:names.slice(),opts:opts,R:opts.short?Math.max(3,Math.floor(60/n/2)):60/n,r:0,dealer:n-1,scores:seats.map(function(){return 0}),phase:'idle',over:0,history:[]};
}
function startRound(G,rng){
  var n=G.n;G.r++;G.dealer=(G.dealer+1)%n;
  var d=shuffle(deck(),rng);G.hands=[];
  for(var i=0;i<n;i++)G.hands.push(d.splice(0,G.r).sort(cmp));
  G.trumpCard=-1;G.trump=-1;
  if(d.length>0){var tc=d[0];G.trumpCard=tc;if(isZ(tc))G.trump=G.opts.zNone?-1:-3;else if(isN(tc))G.trump=-1;else G.trump=suit(tc)}
  G.bids=[];for(i=0;i<n;i++)G.bids.push(-1);G.won=G.bids.map(function(){return 0});
  G.trick=[];G.trickDone=null;G.tricks=0;G.played=[];G.res=null;G.ready=G.bids.map(function(){return 0});
  G.bidder=(G.dealer+1)%n;G.bidN=0;
  G.phase=G.trump===-3?'trump':'bid';G.turn=G.phase==='trump'?G.dealer:G.bidder;
}
function cmp(a,b){return a-b}
function bidAllowed(G,seat,v){
  if(v<0||v>G.r)return false;
  if(G.opts.noEqual&&G.bidN===G.n-1){var s=0;G.bids.forEach(function(b){if(b>=0)s+=b});if(s+v===G.r)return false}
  return true;
}
function act(G,seat,a){
  if(G.phase==='trump'){if(seat!==G.dealer||a.a!=='trump')return {err:'?'};var s=a.s|0;if(s<0||s>3)return {err:'?'};G.trump=s;G.phase='bid';G.turn=G.bidder;return {ok:1}}
  if(G.phase==='bid'){
    if(seat!==G.turn||a.a!=='bid')return {err:'Nicht dran'};
    var v=a.v|0;if(!bidAllowed(G,seat,v))return {err:'Ansage nicht erlaubt'};
    G.bids[seat]=v;G.bidN++;
    if(G.bidN===G.n){G.phase='play';G.turn=G.bidder}else G.turn=(seat+1)%G.n;
    return {ok:1};
  }
  if(G.phase==='play'){
    if(seat!==G.turn||a.a!=='play')return {err:'Nicht dran'};
    var h=G.hands[seat];if(h.indexOf(a.card)<0)return {err:'Karte fehlt'};
    if(legal(h,G.trick).indexOf(a.card)<0)return {err:'Bedienen!'};
    G.hands[seat]=h.filter(function(c){return c!==a.card});G.trick.push({s:seat,c:a.card});G.played.push(a.card);
    if(G.trick.length<G.n){G.turn=(seat+1)%G.n;return {ok:1}}
    var w=trickWin(G.trick,G.trump),ws=G.trick[w].s;
    G.won[ws]++;G.tricks++;G.trickDone={cards:G.trick.slice(),w:ws};G.trick=[];G.turn=ws;
    if(G.tricks===G.r)finish(G);
    return {ok:1};
  }
  if(G.phase==='score'&&a.a==='next'){G.ready[seat]=1;return {ok:1}}
  return {err:'?'};
}
function finish(G){
  var d=G.bids.map(function(b,i){return pts(b,G.won[i])});
  G.res={d:d,bids:G.bids.slice(),won:G.won.slice()};
  G.scores=G.scores.map(function(s,i){return s+d[i]});
  G.history.push({r:G.r,d:d,bids:G.bids.slice(),won:G.won.slice()});
  G.phase='score';if(G.r>=G.R)G.over=1;
}
/* ================= KI ================= */
function power(c,trump,led){
  if(isZ(c))return 1000;if(isN(c))return -1;
  if(suit(c)===trump)return 100+rank(c);
  if(suit(c)===led)return 50+rank(c);
  return rank(c)*0.01; /* wirft ab */
}
function curBest(trick,trump){ /* höchste Macht im Stich */
  if(!trick.length)return -2;var led=ledSuit(trick),m=-2;
  trick.forEach(function(t){var p=power(t.c,trump,led<0?-5:led);if(isN(t.c))p=-1;if(p>m)m=p});return m;
}
function wouldWin(c,trick,trump){
  if(isN(c))return trick.length===0&&false;
  var t=trick.concat([{s:-1,c:c}]);return trick.length===0?true:trickWin(t,trump)===trick.length;
}
function est(hand,trump,n,r){ /* erwartete Stiche, Heuristik */
  var e=0;
  hand.forEach(function(c){
    if(isZ(c)){e+=1;return}if(isN(c))return;
    var k=(rank(c)+1)/13,pn=Math.pow(k,n*0.55+0.3*r/ (r+2));
    if(suit(c)===trump)e+=Math.pow(k,1.3)*0.9*Math.min(1,0.45+r/6);
    else if(rank(c)===12)e+=0.78/(1+(n-3)*0.12);
    else if(rank(c)===11)e+=0.35/(1+(n-3)*0.25);
    else e+=pn*0.12;
  });
  return e;
}
/* Spielregel der Simulation/mittel: need = noch gewünschte Stiche */
function policy(hand,trick,trump,need,left){
  var L=legal(hand,trick);if(L.length===1)return L[0];
  var led=ledSuit(trick),i;
  function pw(c){return power(c,trump,led<0?-5:led)}
  var low=function(a,b){return pw(a)-pw(b)};
  if(need>0){
    if(!trick.length){ /* ausspielen */
      var Z=L.filter(isZ);if(Z.length&&need>=left*0.5)return Z[0];
      var s=L.filter(function(c){return !isN(c)&&!isZ(c)}).sort(function(a,b){return (pw2(b)-pw2(a))});
      function pw2(c){return (suit(c)===trump?100:0)+rank(c)}
      if(s.length)return s[0];return Z.length?Z[0]:L[0];
    }
    var cur=curBest(trick,trump);
    var wins=L.filter(function(c){return !isN(c)&&power(c,trump,led<0?-5:led)>cur}).sort(low);
    var nz=wins.filter(function(c){return !isZ(c)});
    if(nz.length)return nz[0];
    if(wins.length)return wins[0];
    return L.slice().sort(low)[0];
  }
  /* keine Stiche mehr gewünscht */
  var sorted=L.slice().sort(low);
  if(!trick.length){var N=L.filter(isN);if(N.length)return N[0];return sorted[0]}
  var cur2=curBest(trick,trump);
  var safe=L.filter(function(c){return isN(c)||power(c,trump,led<0?-5:led)<cur2});
  if(safe.length){var ns=safe.filter(function(c){return !isN(c)}).sort(function(a,b){return pw(b)-pw(a)});if(ns.length)return ns[0];return safe[0]}
  return sorted[0];
}
function simRound(st,rng){ /* st: n,hands,trick,turn,trump,bids,won,r */
  var n=st.n;
  while(true){
    var h=st.hands[st.turn];if(!h.length&&!st.trick.length)break;
    var need=st.bids[st.turn]-st.won[st.turn],c=policy(h,st.trick,st.trump,need,h.length);
    st.hands[st.turn]=h.filter(function(x){return x!==c});st.trick.push({s:st.turn,c:c});
    if(st.trick.length<n){st.turn=(st.turn+1)%n;continue}
    var w=trickWin(st.trick,st.trump),ws=st.trick[w].s;st.won[ws]++;st.trick=[];st.turn=ws;
    if(!st.hands[ws].length)break;
  }
}
function unseen(own,played,trumpCard,trick){
  var seen={};own.forEach(function(c){seen[c]=1});played.forEach(function(c){seen[c]=1});if(trumpCard>=0)seen[trumpCard]=1;trick.forEach(function(t){seen[t.c]=1});
  var u=[];for(var i=0;i<60;i++)if(!seen[i])u.push(i);return u;
}
function fixBid(G,seat,v){
  v=Math.max(0,Math.min(G.r,Math.round(v)));
  if(bidAllowed(G,seat,v))return v;
  return bidAllowed(G,seat,v+1)?v+1:v-1;
}
function aiAct(G,seat,lvl){
  if(G.phase==='trump'){
    var cnt=[0,0,0,0];G.hands[seat].forEach(function(c){if(suit(c)>=0)cnt[suit(c)]+=1+rank(c)/13});
    return {a:'trump',s:cnt.indexOf(Math.max.apply(null,cnt))};
  }
  if(G.phase==='bid'){
    var h=G.hands[seat],t=G.trump,e=est(h,t,G.n,G.r);
    if(lvl==='leicht')e+=(Math.random()*2.2-1.1);
    else if(lvl==='schwer'&&G.r>1){
      var S=G.r<=4?60:G.r<=10?36:22,sum=0,u=unseen(h,[],G.trumpCard,[]);
      for(var k=0;k<S;k++){
        var pool=shuffle(u.slice()),hands=[];
        for(var p=0;p<G.n;p++)hands.push(p===seat?h.slice():pool.splice(0,G.r));
        var bids=hands.map(function(hh,p){return p===seat?Math.round(est(hh,t,G.n,G.r)):Math.max(0,Math.min(G.r,Math.round(est(hh,t,G.n,G.r))))});
        var st={n:G.n,hands:hands,trick:[],turn:G.bidder,trump:t,bids:bids,won:bids.map(function(){return 0}),r:G.r};
        simRound(st);sum+=st.won[seat];
      }
      e=0.5*(sum/S)+0.5*e;
    }
    return {a:'bid',v:fixBid(G,seat,e)};
  }
  if(G.phase==='play'){
    var hand=G.hands[seat],L=legal(hand,G.trick);
    if(L.length===1)return {a:'play',card:L[0]};
    var need=G.bids[seat]-G.won[seat];
    if(lvl==='leicht'&&Math.random()<0.4)return {a:'play',card:L[Math.floor(Math.random()*L.length)]};
    if(lvl!=='schwer'||G.r<2)return {a:'play',card:policy(hand,G.trick,G.trump,need,hand.length)};
    /* PIMC */
    var left=hand.length,S2=left>10?10:left>6?16:28,sc={};L.forEach(function(c){sc[c]=0});
    var u2=unseen(hand,G.played,G.trumpCard,G.trick);
    for(var s=0;s<S2;s++){
      var pool2=shuffle(u2.slice()),hs=[];
      for(var p2=0;p2<G.n;p2++){
        if(p2===seat)hs.push(hand.slice());
        else{var played=G.trick.some(function(t){return t.s===p2})?1:0;hs.push(pool2.splice(0,G.hands[p2].length))}
      }
      L.forEach(function(c){
        var st2={n:G.n,hands:hs.map(function(x){return x.slice()}),trick:G.trick.map(function(t){return {s:t.s,c:t.c}}),turn:seat,trump:G.trump,bids:G.bids,won:G.won.slice(),r:G.r};
        st2.hands[seat]=st2.hands[seat].filter(function(x){return x!==c});st2.trick.push({s:seat,c:c});
        if(st2.trick.length<G.n){st2.turn=(seat+1)%G.n}
        else{var w=trickWin(st2.trick,G.trump),ws=st2.trick[w].s;st2.won[ws]++;st2.trick=[];st2.turn=ws}
        if(st2.hands[st2.turn].length||st2.trick.length)simRound(st2);
        sc[c]+=pts(G.bids[seat],st2.won[seat]);
      });
    }
    var bc=L[0];L.forEach(function(c){if(sc[c]>sc[bc])bc=c});
    return {a:'play',card:bc};
  }
  return {a:'next'};
}
root.SS={SUITS:SUITS,SUITN:SUITN,RN:RN,isZ:isZ,isN:isN,suit:suit,rank:rank,cname:cname,legal:legal,trickWin:trickWin,pts:pts,newGame:newGame,startRound:startRound,act:act,bidAllowed:bidAllowed,aiAct:aiAct,ledSuit:ledSuit,shuffle:shuffle};
})(typeof module!=='undefined'?module.exports:(typeof window!=='undefined'?window:this));
if(typeof module!=='undefined'&&module.exports.SS)module.exports=module.exports.SS;
