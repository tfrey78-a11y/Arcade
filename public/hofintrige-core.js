/* Hofintrige – Kern (reine Logik, ohne Oberfläche). 8 Kartenarten, 16 Karten, 2-4 Spieler. */
(function(root){
'use strict';
var NAMES=[null,'Spitzel','Schreiber','Fechtmeister','Schildträger','Herzog','Kanzler','Hofdame','Braut'];
var COUNT=[0,5,2,2,2,2,1,1,1];
var TEXT=[null,
 'Nenne einen Gegenspieler und eine Kartenart (außer Spitzel). Hat er sie auf der Hand, scheidet er aus.',
 'Sieh dir heimlich die Handkarte eines Gegenspielers an.',
 'Vergleiche deine Handkarte mit der eines Gegenspielers. Wer die niedrigere hat, scheidet aus.',
 'Bis zu deinem nächsten Zug kann dich niemand als Ziel wählen.',
 'Ein Spieler (auch du selbst) legt seine Handkarte ab und zieht eine neue. Die Braut abzulegen bedeutet auszuscheiden.',
 'Tausche deine Handkarte mit der eines Gegenspielers.',
 'Hast du auch Herzog oder Kanzler auf der Hand, musst du die Hofdame ablegen.',
 'Wirst du abgelegt, bist du sofort raus. Am Rundenende zählt sie am meisten.'];
function rng32(seed){var s=seed>>>0||1;return function(){s^=s<<13;s>>>=0;s^=s>>>17;s^=s<<5;s>>>=0;return s/4294967296}}
function shuffle(a,r){for(var i=a.length-1;i>0;i--){var j=Math.floor(r()*(i+1)),t=a[i];a[i]=a[j];a[j]=t}return a}
function winTokens(n){return n===2?7:n===3?5:4}
function newGame(o,seats,names){
  var n=seats.length;
  return {n:n,seat:seats.slice(),names:names.slice(),opts:{lvl:o.lvl||'mittel',win:o.win||winTokens(n)},
    tokens:seats.map(function(){return 0}),round:0,phase:'init',turn:0,last:-1,rng:rng32(o.seed||(Date.now()&0x7fffffff)),
    evid:0,ev:[],ready:seats.map(function(){return 0}),over:false,res:null,msg:''};
}
function push(G,e){e.id=++G.evid;G.ev.push(e);if(G.ev.length>40)G.ev.shift();return e}
function startRound(G){
  var deck=[],c,i,v;for(v=1;v<=8;v++)for(c=0;c<COUNT[v];c++)deck.push(v);
  shuffle(deck,G.rng);G.round++;G.removed=deck.pop();G.open=[];
  if(G.n===2)for(i=0;i<3;i++)G.open.push(deck.pop());
  G.deck=deck;G.hands=[];G.disc=[];G.alive=[];G.prot=[];G.kn=[];
  for(i=0;i<G.n;i++){G.hands.push([deck.pop()]);G.disc.push([]);G.alive.push(true);G.prot.push(false);G.kn.push(G.seat.map(function(){return 0}))}
  G.peek=null;G.res=null;G.ready=G.seat.map(function(){return 0});
  G.turn=G.last>=0?G.last:Math.floor(G.rng()*G.n);G.phase='turn';
  push(G,{t:'deal',round:G.round});beginTurn(G);
}
function beginTurn(G){
  var s=G.turn;G.prot[s]=false;G.peek=null;
  G.hands[s].push(G.deck.pop());push(G,{t:'draw',s:s});
  G.msg='';
}
function aliveN(G){var k=0;for(var i=0;i<G.n;i++)if(G.alive[i])k++;return k}
function targets(G,s,c){
  var t=[],i;
  for(i=0;i<G.n;i++)if(i!==s&&G.alive[i])t.push(i);
  if(c===5)t.push(s);
  return t;
}
function mustSeven(h){return h.indexOf(7)>=0&&(h.indexOf(5)>=0||h.indexOf(6)>=0)}
function options(G,s){
  var h=G.hands[s],o=[],seen={};
  h.forEach(function(c){
    if(seen[c])return;seen[c]=1;
    if(mustSeven(h)&&c!==7)return;
    var needT=(c===1||c===2||c===3||c===5||c===6),ts=needT?targets(G,s,c):[];
    o.push({c:c,ts:ts,g:c===1&&ts.length>0,fizzle:needT&&!ts.length});
  });
  return o;
}
function out(G,p,why,by){
  var card=G.hands[p][0];G.alive[p]=false;if(card)G.disc[p].push(card);G.hands[p]=[];
  push(G,{t:'out',s:p,card:card||0,why:why,by:by===undefined?-1:by});
  for(var i=0;i<G.n;i++)G.kn[i][p]=0;
}
function act(G,s,a){
  if(G.phase!=='turn'||s!==G.turn)return {err:'nicht dein Zug'};
  if(a.a!=='play')return {err:'unbekannt'};
  var op=null,c=+a.c;options(G,s).forEach(function(x){if(x.c===c)op=x});
  if(!op)return {err:'Karte nicht erlaubt'};
  var t=a.t===undefined?-1:+a.t,g=+a.g||0;
  if(op.ts.length){if(op.ts.indexOf(t)<0)return {err:'Ziel ungültig'};if(op.g&&(g<2||g>8))return {err:'Raten ungültig'}}
  else{t=-1;g=0}
  var h=G.hands[s];h.splice(h.indexOf(c),1);G.disc[s].push(c);
  var keep=h[0],known=0;
  push(G,{t:'play',s:s,c:c,tg:t,g:g});
  var shielded=(t>=0&&t!==s&&G.prot[t]);
  if(shielded){push(G,{t:'shield',s:s,tg:t,c:c});t=-1}
  /* Wissensstand der Mitspieler: gespielte bekannte Karte? */
  for(var i=0;i<G.n;i++){if(G.kn[i][s]&&G.kn[i][s]===c&&G.kn[i][s]!==keep)G.kn[i][s]=0}
  if(shielded){/* Wirkung verpufft */}
  else if(c===1){
    if(t>=0){if(G.hands[t][0]===g){out(G,t,'guess',s)}else push(G,{t:'miss',s:s,tg:t,g:g})}
    else push(G,{t:'fizzle',s:s})
  }else if(c===2){
    if(t>=0){G.peek={by:s,t:t,c:G.hands[t][0]};G.kn[s][t]=G.hands[t][0];push(G,{t:'peek',s:s,tg:t,c:G.hands[t][0]})}else push(G,{t:'fizzle',s:s})
  }else if(c===3){
    if(t>=0){
      var a1=G.hands[s][0],b1=G.hands[t][0];push(G,{t:'duel',s:s,tg:t,a:a1,b:b1});
      if(a1>b1)out(G,t,'duel',s);else if(b1>a1)out(G,s,'duel',t);
      else{G.kn[s][t]=b1;G.kn[t][s]=a1}
    }else push(G,{t:'fizzle',s:s})
  }else if(c===4){G.prot[s]=true;push(G,{t:'prot',s:s})}
  else if(c===5){
    var d=G.hands[t][0];G.disc[t].push(d);G.hands[t]=[];push(G,{t:'discard',s:s,tg:t,card:d});
    for(var j=0;j<G.n;j++)G.kn[j][t]=0;
    if(d===8){G.alive[t]=false;push(G,{t:'out',s:t,card:0,why:'bride',by:s});for(var q=0;q<G.n;q++)G.kn[q][t]=0}
    else{var nc=G.deck.length?G.deck.pop():G.removed;if(!G.deck.length&&nc===G.removed)G.removed=null;G.hands[t].push(nc);push(G,{t:'refill',tg:t})}
  }else if(c===6){
    if(t>=0){var x=G.hands[s][0],y=G.hands[t][0];G.hands[s][0]=y;G.hands[t][0]=x;G.kn[s][t]=x;G.kn[t][s]=y;push(G,{t:'swap',s:s,tg:t})}else push(G,{t:'fizzle',s:s})
  }else if(c===7){/* Hofdame: kein Effekt */}
  else if(c===8){out(G,s,'bride',-1)}
  return after(G,s);
}
function after(G,s){
  if(aliveN(G)<=1){return endRound(G,'last')}
  if(!G.deck.length){return endRound(G,'deck')}
  var nx=s;do{nx=(nx+1)%G.n}while(!G.alive[nx]);
  G.turn=nx;beginTurn(G);return {ok:1};
}
function endRound(G,why){
  var win=[],i,best=-1,bs=-1;
  G.reveal=G.hands.map(function(h,k){return G.alive[k]?h[0]:0});
  if(why==='last'){for(i=0;i<G.n;i++)if(G.alive[i])win.push(i)}
  else{
    for(i=0;i<G.n;i++)if(G.alive[i]&&G.hands[i][0]>best)best=G.hands[i][0];
    var cand=[];for(i=0;i<G.n;i++)if(G.alive[i]&&G.hands[i][0]===best)cand.push(i);
    cand.forEach(function(p){var sm=G.disc[p].reduce(function(a,b){return a+b},0);if(sm>bs)bs=sm});
    cand.forEach(function(p){var sm=G.disc[p].reduce(function(a,b){return a+b},0);if(sm===bs)win.push(p)});
  }
  win.forEach(function(p){G.tokens[p]++});
  G.last=win[0];G.phase='score';
  G.res={why:why,win:win,reveal:G.reveal.slice(),tokens:G.tokens.slice()};
  push(G,{t:'round',win:win,why:why});
  var fin=[];for(i=0;i<G.n;i++)if(G.tokens[i]>=G.opts.win)fin.push(i);
  if(fin.length){
    var m=-1;fin.forEach(function(p){if(G.tokens[p]>m)m=G.tokens[p]});
    G.champ=fin.filter(function(p){return G.tokens[p]===m});G.over=true;G.phase='over';
  }
  return {ok:1,end:1};
}
/* ---------- KI ---------- */
function unseen(G,s){
  var u=COUNT.slice();
  G.disc.forEach(function(d){d.forEach(function(c){u[c]--})});
  G.open.forEach(function(c){u[c]--});
  G.hands[s].forEach(function(c){u[c]--});
  for(var v=1;v<=8;v++)if(u[v]<0)u[v]=0;
  return u;
}
function aiAct(G,s,lvl){
  var ops=options(G,s),h=G.hands[s],r=G.rng,best=null,bestS=-1e9,u=unseen(G,s),utot=0,v;
  for(v=1;v<=8;v++)utot+=u[v];
  var smart=lvl==='schwer',noise=lvl==='leicht'?9999:lvl==='mittel'?22:6;
  ops.forEach(function(op){
    var keep=null;h.forEach(function(c,i){if(c===op.c&&keep===null&&h.indexOf(c)===i){}});
    var kk=h.slice();kk.splice(kk.indexOf(op.c),1);keep=kk[0];
    var tlist=op.ts.length?op.ts:[-1];
    tlist.forEach(function(t){
      var glist=op.g?[2,3,4,5,6,7,8]:[0];
      glist.forEach(function(g){
        var sc=0,pen=(t>=0&&t!==s&&G.prot[t]),known=t>=0&&smart?G.kn[s][t]:(t>=0?G.kn[s][t]:0);
        if(lvl==='leicht')known=0;
        switch(op.c){
          case 1:
            if(t<0){sc=-5;break}
            if(known){sc=known===1?-50:(g===known?120:-60);break}
            var pr=utot?u[g]/utot:.1;sc=15+pr*(smart?160:60);if(!smart)sc-=Math.abs(g-4)*0;break;
          case 2:sc=t<0?-5:20+(G.round<2?4:0);if(t>=0&&known)sc-=25;break;
          case 3:
            if(t<0){sc=-5;break}
            if(known){sc=known<keep?95:(known>keep?-90:-10);break}
            sc=keep>=6?38:keep>=4?14:keep<=2?-35:-8;break;
          case 4:sc=26+(keep>=6?10:0);break;
          case 5:
            if(t===s){sc=keep===8?-900:keep<=3?12:(keep>=6?-30:-6);break}
            if(known){sc=known===8?130:(known>=6?65:(known>=4?28:5));break}
            sc=32;break;
          case 6:
            if(t<0){sc=-5;break}
            if(known){sc=known>keep?60+(known-keep)*6:-40;break}
            sc=keep<=3?46:(keep>=6?-30:4);break;
          case 7:sc=mustSeven(h)?100:(keep>=6?28:16);break;
          case 8:sc=-1000;break;
        }
        if(!smart&&lvl!=='leicht'){/* mittel: kein Kartenzählen beim Raten */}
        if(pen)sc=-200+sc*.1;
        sc+=keep*3.2;
        sc+=(r()-.5)*noise;
        if(sc>bestS){bestS=sc;best={a:'play',c:op.c,t:t,g:g}}
      });
    });
  });
  return best||{a:'play',c:h[0],t:-1,g:0};
}
root.HI={rng:rng32,NAMES:NAMES,COUNT:COUNT,TEXT:TEXT,winTokens:winTokens,newGame:newGame,startRound:startRound,act:act,options:options,aiAct:aiAct,unseen:unseen,aliveN:aliveN};
if(typeof module!=='undefined')module.exports=root.HI;
})(typeof window!=='undefined'?window:globalThis);
