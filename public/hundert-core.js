/* Hundert – kooperatives Kartenspiel. Karten 2..99, vier Stapel: zwei aufsteigend (Start 1), zwei absteigend (Start 100). */
(function(root){
'use strict';
function shuffle(a){for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),t=a[i];a[i]=a[j];a[j]=t}return a}
function handSize(n){return n===1?8:n===2?7:6}
function newGame(opts,seats,names){
  var n=seats.length,d=[];for(var i=2;i<=99;i++)d.push(i);shuffle(d);
  var G={n:n,seat:seats.slice(),names:names.slice(),opts:opts||{},piles:[1,1,100,100],deck:d,hands:[],turn:Math.floor(Math.random()*n),played:0,phase:'play',tn:0,hints:[0,0,0,0],last:null,won:0,lost:0};
  for(i=0;i<n;i++)G.hands.push(G.deck.splice(0,handSize(n)).sort(function(a,b){return a-b}));
  checkLost(G);return G;
}
function need(G){return G.deck.length>0?2:1}
function canPlay(G,p,c){var t=G.piles[p];return p<2?(c>t||c===t-10):(c<t||c===t+10)}
function moves(G,seat){var m=[];G.hands[seat].forEach(function(c){for(var p=0;p<4;p++)if(canPlay(G,p,c))m.push({card:c,pile:p})});return m}
function left(G){return G.deck.length+G.hands.reduce(function(a,h){return a+h.length},0)}
function checkLost(G){
  if(G.phase!=='play')return;
  if(left(G)===0){G.phase='won';G.won=1;G.tn++;return}
  var s=G.turn;if(G.played<need(G)&&G.hands[s].length&&!moves(G,s).length){G.phase='lost';G.lost=1;G.tn++}
}
function act(G,seat,a){
  if(G.phase!=='play')return {err:'Spiel beendet'};
  if(a.a==='hint'){var p=+a.pile;if(!(p>=0&&p<4))return {err:'?'};G.hints[p]=(+a.v||0)%3;G.tn++;return {ok:1}}
  if(seat!==G.turn)return {err:'Nicht dran'};
  if(a.a==='play'){
    var h=G.hands[seat],ix=h.indexOf(a.card);if(ix<0)return {err:'Karte nicht auf deiner Hand'};
    if(!(a.pile>=0&&a.pile<4)||!canPlay(G,a.pile,a.card))return {err:'Die Karte passt nicht auf diesen Stapel'};
    var back=a.pile<2?a.card===G.piles[a.pile]-10:a.card===G.piles[a.pile]+10;
    h.splice(ix,1);G.piles[a.pile]=a.card;G.played++;G.last={seat:seat,card:a.card,pile:a.pile,back:back};G.tn++;
    checkLost(G);return {ok:1};
  }
  if(a.a==='end'){
    if(G.played<need(G)&&G.hands[seat].length)return {err:'Du musst noch '+(need(G)-G.played)+' Karte(n) spielen'};
    var hs=handSize(G.n),h2=G.hands[seat];while(h2.length<hs&&G.deck.length)h2.push(G.deck.pop());h2.sort(function(x,y){return x-y});
    G.played=0;G.hints=[0,0,0,0];G.last=null;
    for(var k=1;k<=G.n;k++){var s=(seat+k)%G.n;if(G.hands[s].length){G.turn=s;break}}
    G.tn++;checkLost(G);return {ok:1};
  }
  return {err:'?'};
}
/* Computer: wählt eine Aktion; kooperativ, bevorzugt kleine Sprünge und den „-10-Trick" */
function aiAct(G,seat){
  var ms=moves(G,seat),best=null,bc=1e9;
  ms.forEach(function(m){
    var t=G.piles[m.pile],asc=m.pile<2,back=asc?m.card===t-10:m.card===t+10,c=back?-12:Math.abs(m.card-t);
    if(G.hints[m.pile]===2)c+=12;else if(G.hints[m.pile]===1)c-=3;
    /* Karten in der Nähe der Stapelmitte nicht gleich verbrauchen: kleiner Abzug für große Sprünge über Handkarten, die dazwischen passen */
    G.hands[seat].forEach(function(o){if(o!==m.card&&(asc?(o>t&&o<m.card):(o<t&&o>m.card)))c+=4});
    if(c<bc){bc=c;best=m}
  });
  var req=need(G);
  if(best&&(G.played<req||bc<=2))return {a:'play',card:best.card,pile:best.pile};
  return {a:'end'};
}
root.HU={newGame:newGame,act:act,aiAct:aiAct,moves:moves,canPlay:canPlay,need:need,left:left,handSize:handSize};
})(typeof module!=='undefined'?module.exports:(typeof window!=='undefined'?window:this));
if(typeof module!=='undefined'&&module.exports.HU)module.exports=module.exports.HU;
