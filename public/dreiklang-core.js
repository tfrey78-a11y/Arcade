/* Dreiklang – Regelkern (Mustererkennungsspiel, hostautoritativ). Karten: 4 Merkmale mit je 3 Ausprägungen, 81 Karten. */
(function(root){
'use strict';
function rng(a){return function(){a|=0;a=a+0x6D2B79F5|0;var t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function dig(c,k){return Math.floor(c/Math.pow(3,k))%3}
function isSet(a,b,c){for(var k=0;k<4;k++)if((dig(a,k)+dig(b,k)+dig(c,k))%3!==0)return false;return a!==b&&b!==c&&a!==c}
function findSets(t){var r=[],n=t.length,i,j,k;for(i=0;i<n;i++)if(t[i]>=0)for(j=i+1;j<n;j++)if(t[j]>=0)for(k=j+1;k<n;k++)if(t[k]>=0&&isSet(t[i],t[j],t[k]))r.push([i,j,k]);return r}
var IDLE=30,CLAIM=8,LOCK=5,OKT=1.3,BADT=1.0;
var LV={leicht:[14,30,.22],mittel:[7,16,.07],schwer:[3,8,0]};
function newGame(players,seed){
  var r=rng(seed||(Date.now()&0xfffffff)),deck=[],i;for(i=0;i<81;i++)deck.push(i);
  for(i=80;i>0;i--){var j=Math.floor(r()*(i+1)),t=deck[i];deck[i]=deck[j];deck[j]=t}
  var G={rng:r,deck:deck,table:[],pl:players.map(function(p){return {name:p.name,bot:!!p.bot,lvl:p.lvl||'mittel',score:0,lock:0,bt:0,sets:0,miss:0}}),
    claim:null,sel:[],pend:null,idle:0,t:0,over:false,ev:[],evId:0,ver:0,msg:''};
  for(i=0;i<12;i++)G.table.push(deck.pop());
  ensure(G);G.pl.forEach(function(p){botReset(G,p)});return G;
}
function push(G,e){e.id=++G.evId;G.ev.push(e);if(G.ev.length>20)G.ev.shift();G.ver++}
function botReset(G,p){if(!p.bot)return;var l=LV[p.lvl]||LV.mittel;p.bt=l[0]+G.rng()*(l[1]-l[0])}
/* Sorgt dafür, dass mindestens 12 Karten liegen und ein Set vorhanden ist, solange Karten im Stapel sind */
function ensure(G){
  var guard=0;
  while(G.table.filter(function(c){return c>=0}).length<12&&G.deck.length&&guard++<10)fillHoles(G);
  while(!findSets(G.table).length&&G.deck.length&&guard++<30){dealMore(G,true)}
  if(!findSets(G.table).length&&!G.deck.length)finish(G)
}
function fillHoles(G){for(var i=0;i<G.table.length&&G.deck.length;i++)if(G.table[i]<0)G.table[i]=G.deck.pop();if(G.table.length<12&&G.deck.length)G.table.push(G.deck.pop())}
function dealMore(G,silent){
  if(!G.deck.length)return false;
  var k;for(k=0;k<3&&G.deck.length;k++){var hole=G.table.indexOf(-1);if(hole>=0)G.table[hole]=G.deck.pop();else G.table.push(G.deck.pop())}
  G.idle=0;G.ver++;if(!silent)push(G,{t:'more'});return true;
}
function finish(G){G.over=true;G.claim=null;G.sel=[];push(G,{t:'over'})}
function compact(G){/* nach Entfernen: bei mehr als 12 Karten Lücken schließen */
  var real=G.table.filter(function(c){return c>=0});
  if(real.length>=12||!G.deck.length){G.table=real.length>=12?real:G.table.filter(function(c){return c>=0});}
}
function act(G,p,a){
  if(G.over)return {err:'Spiel beendet'};
  var P=G.pl[p];if(!P)return {err:'Spieler?'};
  if(a.a==='pause'){G.paused=!G.paused;G.ver=(G.ver||0)+1;return {ok:1}}
  if(G.paused)return {err:'Pause – erst fortsetzen'};
  if(a.a==='knock'){
    if(G.pend)return {err:'Einen Moment …'};
    if(G.claim)return {err:'Jemand anderes ist schon dran'};
    if(P.lock>0)return {err:'Gesperrt (Fehlgriff)'};
    G.claim={p:p,left:CLAIM};G.sel=[];push(G,{t:'knock',p:p});return {}
  }
  if(a.a==='pick'){
    if(!G.claim||G.claim.p!==p||G.pend)return {err:'Erst klopfen'};
    var i=+a.i;if(!(i>=0&&i<G.table.length)||G.table[i]<0)return {err:'Karte?'};
    var at=G.sel.indexOf(i);if(at>=0){G.sel.splice(at,1);G.ver++;return {}}
    G.sel.push(i);G.ver++;
    if(G.sel.length===3)resolve(G);
    return {}
  }
  if(a.a==='more'){
    if(G.pend||G.claim)return {err:'Moment …'};
    if(findSets(G.table).length)return {err:'Doch, es gibt noch ein Set!'};
    dealMore(G);ensure(G);return {}
  }
  return {err:'unbekannt'};
}
function resolve(G){
  var p=G.claim.p,P=G.pl[p],c=G.sel.map(function(i){return G.table[i]});
  if(isSet(c[0],c[1],c[2])){P.score++;P.sets++;G.pend={ok:true,cells:G.sel.slice(),t:OKT,p:p};push(G,{t:'set',p:p,cells:G.sel.slice()})}
  else{P.score--;P.miss++;P.lock=LOCK;botReset(G,P);G.pend={ok:false,cells:G.sel.slice(),t:BADT,p:p};push(G,{t:'bad',p:p,cells:G.sel.slice()})}
}
function endPend(G){
  var pd=G.pend;G.pend=null;G.claim=null;G.sel=[];G.ver++;
  if(pd.ok){
    var extra=G.table.filter(function(c){return c>=0}).length>12;
    pd.cells.forEach(function(i){G.table[i]=-1});
    if(!extra&&G.deck.length)fillHoles(G);
    /* Lücken entfernen, damit das Bild kompakt bleibt (nur wenn nicht nachgefüllt wurde) */
    G.table=G.table.filter(function(c,i){return c>=0||i<12});
    if(G.table.length>12)G.table=G.table.filter(function(c){return c>=0});
    G.idle=0;
    G.pl.forEach(function(p){botReset(G,p)});
    ensure(G);
  }
}
function step(G,dt){
  if(G.over||G.paused)return;G.t+=dt;
  G.pl.forEach(function(p){if(p.lock>0&&!G.pend)p.lock=Math.max(0,p.lock-dt)});
  if(G.pend){G.pend.t-=dt;if(G.pend.t<=0)endPend(G);return}
  if(G.claim){
    G.claim.left-=dt;
    var P=G.pl[G.claim.p];
    if(P.bot){botPlay(G,P,dt)}
    if(G.claim&&G.claim.left<=0){var pp=G.claim.p;G.pl[pp].score--;G.pl[pp].miss++;G.pl[pp].lock=LOCK;botReset(G,G.pl[pp]);G.claim=null;G.sel=[];push(G,{t:'late',p:pp})}
    return;
  }
  G.idle+=dt;
  if(G.idle>=IDLE){
    if(G.deck.length){dealMore(G);push(G,{t:'auto'});ensure(G)}
    else{G.idle=0}
    return
  }
  /* Computerspieler */
  var sets=findSets(G.table);
  G.pl.forEach(function(p,i){
    if(!p.bot||G.claim||G.over)return;
    if(p.lock>0)return;
    p.bt-=dt;
    if(p.bt<=0){
      if(sets.length){G.claim={p:i,left:CLAIM+3,bot:{set:sets[Math.floor(G.rng()*sets.length)],n:0,t:1.3}};G.sel=[];push(G,{t:'knock',p:i})}
      else{dealMore(G);ensure(G);botReset(G,p)}
    }
  });
}
function botPlay(G,P,dt){
  var c=G.claim,b=c.bot;if(!b||G.pend)return;
  b.t-=dt;if(b.t>0)return;
  b.t=.9;
  if(b.n<3){
    var idx=b.set[b.n];
    if(b.n===2&&G.rng()<(LV[P.lvl]||LV.mittel)[2]){var alt;do{alt=Math.floor(G.rng()*G.table.length)}while(G.table[alt]<0||b.set.indexOf(alt)>=0);idx=alt}
    b.n++;G.sel.push(idx);G.ver++;
    if(G.sel.length===3)resolve(G);
  }
}
function viewFor(G){
  return {table:G.table,deckN:G.deck.length,pl:G.pl.map(function(p){return {name:p.name,bot:p.bot,score:p.score,lock:Math.round(p.lock*10)/10,sets:p.sets,miss:p.miss}}),
    claim:G.claim?{p:G.claim.p,left:Math.round(G.claim.left*10)/10}:null,sel:G.sel,pend:G.pend?{ok:G.pend.ok,cells:G.pend.cells,p:G.pend.p}:null,
    paused:!!G.paused,idle:Math.round(G.idle*10)/10,over:G.over,ev:G.ev,nSets:findSets(G.table).length>0?1:0,IDLE:IDLE}
}
root.DK={isSet:isSet,findSets:findSets,newGame:newGame,act:act,step:step,viewFor:viewFor,dig:dig};
})(typeof module!=='undefined'?module.exports:window);
if(typeof module!=='undefined'&&module.exports.DK)module.exports=module.exports.DK;
