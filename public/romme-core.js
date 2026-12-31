/* Rommé: Regeln, Prüfung und KI. Karten 0..51 erstes Blatt, 52..103 zweites Blatt, 104..109 Joker.
   Farbe = (id%52)/13: 0 Kreuz 1 Pik 2 Herz 3 Karo. Rang = id%13: 0 Ass, 1..8 = 2..9, 9 = 10, 10 Bube, 11 Dame, 12 König. */
(function(root){
'use strict';
var SUITS=['♣','♠','♥','♦'],RN=['A','2','3','4','5','6','7','8','9','10','B','D','K'];
function isJ(c){return c>=104}
function suit(c){return ((c%52)/13)|0}
function rank(c){return c%13}
function pv(r){return r===0?11:r>=9?10:r+1}
function cardPts(c){return isJ(c)?20:pv(rank(c))}
function pp(r,hi){return r===0?(hi?13:0):r}
function shuffle(a){for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),t=a[i];a[i]=a[j];a[j]=t}return a}
function cname(c){return isJ(c)?'Joker':SUITS[suit(c)]+RN[rank(c)]}
/* Prüft eine Kombination: liefert {t:'R'|'S',order,pts} oder null */
function arrange(cards,maxJ){
  var n=cards.length;if(n<3||n>14)return null;
  var js=cards.filter(isJ),rs=cards.filter(function(c){return !isJ(c)});
  if(js.length>maxJ||rs.length<2)return null;
  var r0=rank(rs[0]),i;
  if(rs.every(function(c){return rank(c)===r0})){
    if(n>4)return null;
    var ss=rs.map(suit);for(i=0;i<ss.length;i++)if(ss.indexOf(ss[i])!==i)return null;
    return {t:'S',order:rs.slice().sort(function(a,b){return suit(a)-suit(b)}).concat(js),pts:n*pv(r0)};
  }
  var s0=suit(rs[0]);if(!rs.every(function(c){return suit(c)===s0}))return null;
  for(var h=0;h<2;h++){
    var hi=h===1,pos=rs.map(function(c){return pp(rank(c),hi)}).sort(function(a,b){return a-b}),ok=true;
    for(i=1;i<pos.length;i++)if(pos[i]===pos[i-1])ok=false;
    if(!ok)continue;
    var lo=pos[0],top=pos[pos.length-1];if(top-lo+1>n)continue;
    var smin=Math.max(0,top-n+1),smax=Math.min(lo,14-n);if(smin>smax)continue;
    var s=smax,byPos={};rs.forEach(function(c){byPos[pp(rank(c),hi)]=c});
    var order=[],ji=0,pts=0;
    for(var p=s;p<s+n;p++){var c=byPos[p];if(c===undefined)c=js[ji++];order.push(c);pts+=pv(p%13)}
    return {t:'R',order:order,pts:pts};
  }
  /* Umlaufende Folge (D K A 2 3): Reihenfolge ist ein Kreis über 13 Ränge */
  if(n<=13){
    var rk=rs.map(rank),dup=false;
    for(i=0;i<rk.length;i++)if(rk.indexOf(rk[i])!==i)dup=true;
    if(!dup){
      var bestS=-1,bestP=-1;
      for(var st=0;st<13;st++){
        var okc=true,pc=0;
        for(i=0;i<rk.length;i++)if(((rk[i]-st+13)%13)>=n){okc=false;break}
        if(!okc)continue;
        for(var q=0;q<n;q++)pc+=pv((st+q)%13);
        if(pc>bestP){bestP=pc;bestS=st}
      }
      if(bestS>=0){
        var byR={};rs.forEach(function(c){byR[rank(c)]=c});
        var ord=[],jj=0;
        for(var z=0;z<n;z++){var cc=byR[(bestS+z)%13];if(cc===undefined)cc=js[jj++];ord.push(cc)}
        return {t:'R',order:ord,pts:bestP};
      }
    }
  }
  return null;
}
function newGame(opts,seats,names){
  return {n:seats.length,seat:seats.slice(),names:names.slice(),opts:opts,r:0,dealer:seats.length-1,scores:seats.map(function(){return 0}),phase:'idle',over:0,history:[],tn:0};
}
function startRound(G){
  var n=G.n;G.r++;G.dealer=(G.dealer+1)%n;
  var d=[];for(var i=0;i<110;i++)d.push(i);shuffle(d);
  G.hands=[];for(i=0;i<n;i++)G.hands.push(d.splice(0,13));
  G.disc=[d.pop()];G.pile=d;G.table=[];G.opened=G.hands.map(function(){return false});
  G.turn=(G.dealer+1)%n;G.phase='draw';G.drawnDisc=-1;G.discBy=-1;G.knock=null;G.res=null;G.ready=G.hands.map(function(){return 0});G.msg='';G.err=null;G.tn++;G.hist2=0;
}
function maxJ(G){return G.opts.umlegen?2:1}
function refill(G){
  if(G.pile.length)return true;
  if(G.disc.length<=1)return false;
  var top=G.disc.pop();G.pile=shuffle(G.disc);G.disc=[top];return true;
}
function canKnock(G,seat){
  return !!(G.opts.klopf&&G.phase==='play'&&G.drawnDisc===-1&&G.discBy>=0&&seat!==G.turn&&seat!==G.discBy&&G.disc.length>1&&G.hands[seat].length>0);
}
function act(G,seat,a){
  G.err=null;G.knock=null;
  if(a&&a.a==='knock'){
    if(!canKnock(G,seat))return {err:'Klopfen geht jetzt nicht'};
    var kc=G.disc.pop();G.hands[seat].push(kc);var gotPen=0;
    for(var q=0;q<2;q++){if(refill(G)){G.hands[seat].push(G.pile.pop());gotPen++}}
    G.discBy=-1;G.knock={by:seat,card:kc,pen:gotPen};G.tn++;return {ok:1,knock:1};
  }
  if(G.phase==='draw'){
    if(seat!==G.turn||a.a!=='draw')return {err:'Nicht dran'};
    var c;
    if(a.src==='disc'){if(!G.disc.length)return {err:'Ablagestapel leer'};c=G.disc.pop();G.drawnDisc=c;G.msg=''}
    else{if(!refill(G)){endNoCards(G);return {ok:1}}c=G.pile.pop();G.drawnDisc=-1}
    G.hands[seat].push(c);G.drawn=c;G.phase='play';G.tn++;return {ok:1};
  }
  if(G.phase==='play'){
    if(seat!==G.turn||a.a!=='turn')return {err:'Nicht dran'};
    var r=validate(G,seat,a.melds||[],a.discard);
    if(r.err){G.err=r.err;return r}
    apply(G,seat,r);return {ok:1};
  }
  if(G.phase==='score'&&a.a==='next'){G.ready[seat]=1;return {ok:1}}
  return {err:'?'};
}
function setEq(a,b){if(a.length!==b.length)return false;var x=a.slice().sort(function(p,q){return p-q}),y=b.slice().sort(function(p,q){return p-q});for(var i=0;i<x.length;i++)if(x[i]!==y[i])return false;return true}
function validate(G,seat,melds,disc){
  var mj=maxJ(G),hand=G.hands[seat],before=G.table,inAfter={},i,j;
  var seen={};
  for(i=0;i<melds.length;i++)for(j=0;j<melds[i].length;j++){var c=melds[i][j];if(typeof c!=='number'||c<0||c>109||seen[c])return {err:'Ungültige Karten'};seen[c]=1}
  var inBefore={};before.forEach(function(m){m.forEach(function(c){inBefore[c]=1})});
  for(var k in inBefore)if(!seen[k])return {err:'Karten dürfen nicht vom Tisch genommen werden'};
  var added=[];for(var k2 in seen)if(!inBefore[k2])added.push(+k2);
  for(i=0;i<added.length;i++)if(hand.indexOf(added[i])<0)return {err:'Karte nicht auf deiner Hand'};
  var arr=[];
  for(i=0;i<melds.length;i++){var a=arrange(melds[i],mj);if(!a)return {err:'Eine Kombination auf dem Tisch ist ungültig'};arr.push(a)}
  var changed=!(melds.length===before.length&&before.every(function(m){return melds.some(function(n){return setEq(m,n)})}));
  if(changed&&added.length===0)return {err:'Du musst mindestens eine Handkarte ausspielen'};
  var wasOpen=G.opened[seat],opensNow=false,openPts=0;
  if(!wasOpen){
    if(added.length){
      for(i=0;i<before.length;i++)if(!melds.some(function(n){return setEq(before[i],n)}))return {err:'Vor dem Auslegen darfst du nichts auf dem Tisch verändern'};
      var newIdx=[];melds.forEach(function(m,ix){if(!before.some(function(b){return setEq(b,m)}))newIdx.push(ix)});
      for(i=0;i<newIdx.length;i++)for(j=0;j<melds[newIdx[i]].length;j++)if(added.indexOf(melds[newIdx[i]][j])<0)return {err:'Fehler'};
      newIdx.forEach(function(ix){openPts+=arr[ix].pts});
      if(G.opts.open40&&openPts<30)return {err:'Zum Auslegen brauchst du mindestens 30 Punkte (jetzt: '+openPts+')'};
      opensNow=true;
    }
  }else if(!G.opts.umlegen&&changed){
    /* Anlegen: jede alte Kombination behält ihre echten Karten */
    var used={},ok=true;
    var match=function(ix){
      if(ix===before.length)return true;
      var real=before[ix].filter(function(c){return !isJ(c)});
      for(var q=0;q<melds.length;q++){
        if(used[q])continue;
        if(real.every(function(c){return melds[q].indexOf(c)>=0})){used[q]=1;if(match(ix+1))return true;used[q]=0}
      }
      return false;
    };
    if(!match(0))return {err:'Beim Anlegen dürfen Karten nicht aus bestehenden Kombinationen genommen werden (außer Joker-Tausch)'};
  }
  var rest=hand.filter(function(c){return added.indexOf(c)<0}),d=null;
  if(rest.length){
    if(typeof disc!=='number'||rest.indexOf(disc)<0)return {err:'Wähle eine Karte zum Ablegen'};
    if(isJ(disc))return {err:'Einen Joker darf man nicht ablegen'};
    d=disc;rest=rest.filter(function(c){return c!==disc});
  }
  return {melds:arr.map(function(a){return a.order}),added:added,rest:rest,disc:d,opens:opensNow,wasOpen:wasOpen};
}
function apply(G,seat,r){
  G.table=r.melds;G.hands[seat]=r.rest;
  if(r.disc!==null){G.disc.push(r.disc);G.discBy=seat}
  if(r.opens)G.opened[seat]=true;
  G.drawnDisc=-1;G.tn++;
  G.msg=r.added.length?(r.opens&&!r.wasOpen?'kommt raus':'legt '+r.added.length+(r.added.length===1?' Karte':' Karten')):'';
  G.lastBy=seat;G.lastAdded=r.added.length;
  if(r.rest.length===0){finish(G,seat,!r.wasOpen&&r.opens);return}
  G.phase='draw';G.turn=(seat+1)%G.n;
}
function handPts(h){var t=0;h.forEach(function(c){t+=cardPts(c)});return t}
function endNoCards(G){
  var best=0,bv=1e9;G.hands.forEach(function(h,i){var p=handPts(h);if(p<bv){bv=p;best=i}});
  finish(G,best,false,true);
}
function finish(G,w,handRomme,noCards){
  var d=G.hands.map(function(h,i){return i===w?0:handPts(h)});
  if(handRomme)d=d.map(function(x){return x*2});
  G.res={winner:w,d:d,handRomme:!!handRomme,noCards:!!noCards,left:G.hands.map(function(h){return h.slice()})};
  G.scores=G.scores.map(function(s,i){return s+d[i]});G.history.push({r:G.r,w:w,d:d});
  G.phase='score';if(G.r>=G.opts.rounds)G.over=1;G.tn++;
}
/* ================= KI ================= */
function candidates(hand,mj){
  var R=hand.filter(function(c){return !isJ(c)}),out=[],i,j,k;
  var idx={};R.forEach(function(c,ix){idx[c]=ix});
  function mask(cs){var m=0;cs.forEach(function(c){if(!isJ(c))m|=1<<idx[c]});return m}
  function add(cs,jk){var a=arrange(cs.concat(jk?[104]:[]),mj);if(a)out.push({cards:cs,jk:jk,mask:mask(cs),pts:a.pts})}
  /* Sätze */
  var byRank={};R.forEach(function(c){(byRank[rank(c)]=byRank[rank(c)]||[]).push(c)});
  Object.keys(byRank).forEach(function(r){
    var g=byRank[r],n=g.length,sub=[];
    for(var m=1;m<(1<<n);m++){var cs=[],ss=[],ok=true;for(var b=0;b<n;b++)if(m&(1<<b)){var c=g[b];if(ss.indexOf(suit(c))>=0){ok=false;break}ss.push(suit(c));cs.push(c)}if(!ok)continue;if(cs.length>=3&&cs.length<=4)add(cs,0);if(cs.length>=2&&cs.length<=3&&mj>=1)add(cs,1)}
  });
  /* Folgen (auch umlaufend, z.B. D K A 2 3) */
  for(var s=0;s<4;s++){
    var cs=R.filter(function(c){return suit(c)===s});
    var byPos={};cs.forEach(function(c){var p=rank(c);(byPos[p]=byPos[p]||[]).push(c)});
    for(var st=0;st<13;st++){
      for(var L=3;L<=13;L++){
        var miss=0,fi=-1,la=-1;
        for(var q=0;q<L;q++){if(!byPos[(st+q)%13])miss++;else{if(fi<0)fi=q;la=q}}
        if(miss>1||(miss===1&&mj<1))continue;
        if(miss===1&&(fi!==0||la!==L-1))continue; /* Joker nur in der Lücke */
        (function rec(q,acc){
          if(out.length>4000)return;
          if(q===L){add(acc.slice(),miss);return}
          var arr=byPos[(st+q)%13];
          if(!arr){rec(q+1,acc);return}
          arr.forEach(function(c){acc.push(c);rec(q+1,acc);acc.pop()});
        })(0,[]);
      }
    }
  }
  /* Duplikate entfernen */
  var seen={},uniq=[];out.forEach(function(c){var key=c.cards.slice().sort(function(a,b){return a-b}).join(',')+'|'+c.jk;if(!seen[key]){seen[key]=1;uniq.push(c)}});
  return {R:R,cands:uniq};
}
/* beste Aufteilung der Hand in neue Kombinationen */
function bestPlan(hand,mj,mustUse){
  var jokers=hand.filter(isJ),cd=candidates(hand,mj),R=cd.R,n=R.length;
  var byLow={};cd.cands.forEach(function(c){var lo=0;while(!(c.mask&(1<<lo)))lo++;(byLow[lo]=byLow[lo]||[]).push(c)});
  var memo={};
  function f(mask,jl,i){
    while(i<n&&(mask&(1<<i)))i++;
    if(i>=n)return {v:0,ch:null};
    var key=mask+'|'+jl+'|'+i;if(memo[key])return memo[key];
    var best=null,r=f(mask|(1<<i),jl,i+1);best={v:r.v,ch:null,nx:[mask|(1<<i),jl,i+1],skip:1};
    (byLow[i]||[]).forEach(function(c){
      if((c.mask&mask)!==0)return;if(c.jk&&jl>=jokers.length)return;
      var r2=f(mask|c.mask,jl+c.jk,i+1),v=r2.v+c.pts+5*(c.cards.length+c.jk);
      if(v>best.v)best={v:v,ch:c,nx:[mask|c.mask,jl+c.jk,i+1]};
    });
    memo[key]=best;return best;
  }
  var res=f(0,0,0),plan=[],m=0,jl=0,i=0,steps=0;
  while(steps++<60){
    while(i<n&&(m&(1<<i)))i++;if(i>=n)break;
    var e=memo[m+'|'+jl+'|'+i];if(!e)break;
    if(e.skip){m=e.nx[0];jl=e.nx[1];i=e.nx[2];continue}
    var cs=e.ch.cards.slice();if(e.ch.jk){cs.push(jokers[jl])}
    plan.push(cs);m=e.nx[0];jl=e.nx[1];i=e.nx[2];
  }
  return plan;
}
function planPts(plan,mj){var t=0;plan.forEach(function(m){var a=arrange(m,mj);t+=a?a.pts:0});return t}
function planTurn(G,seat,hand,lvl){
  var mj=maxJ(G),opened=G.opened[seat],table=G.table.map(function(m){return m.slice()}),h=hand.slice(),newMelds=[];
  var plan=bestPlan(h,mj),pts=planPts(plan,mj);
  var mustDisc=G.drawnDisc;
  if(!opened&&G.opts.open40&&pts<30)plan=[];
  if(!opened&&!G.opts.open40&&lvl==='leicht'&&pts<15)plan=[];
  if(lvl==='leicht'&&plan.length>1)plan=[plan[0]];
  if(!opened&&G.opts.open40&&planPts(plan,mj)<30)plan=[];
  plan.forEach(function(m){m.forEach(function(c){h.splice(h.indexOf(c),1)});newMelds.push(m)});
  var openNow=!opened&&plan.length>0;
  /* Anlegen (und im Umlege-Modus: Tisch umbauen) */
  function attach(){
    var again=true,guard=0;
    while(again&&guard++<40){
      again=false;
      for(var i=0;i<h.length&&!again;i++){
        var c=h[i];if(isJ(c)&&lvl==='leicht')continue;
        var all=(opened?table:[]).concat(newMelds);
        for(var j=0;j<all.length;j++){
          var a=arrange(all[j].concat([c]),mj);
          if(a){all[j].length=0;Array.prototype.push.apply(all[j],a.order);h.splice(i,1);again=true;break}
        }
      }
    }
  }
  function rearrange(){
    var all=(opened?table:[]).concat(newMelds),jk=h.filter(isJ),mi,k;
    /* Joker auf dem Tisch durch passende Handkarte ersetzen */
    for(mi=0;mi<all.length;mi++)for(k=0;k<all[mi].length;k++){
      var x=all[mi][k];if(!isJ(x))continue;
      for(var q=0;q<h.length;q++){
        var c=h[q];if(isJ(c))continue;
        var t=all[mi].slice();t[k]=c;var a=arrange(t,mj);
        if(a){
          /* Joker muss danach woanders sinnvoll ankommen */
          var dest=-1;for(var d=0;d<all.length;d++){if(d===mi)continue;if(arrange(all[d].concat([x]),mj)){dest=d;break}}
          if(dest<0)continue;
          var a2=arrange(all[dest].concat([x]),mj);
          all[mi].length=0;Array.prototype.push.apply(all[mi],a.order);h.splice(q,1);
          all[dest].length=0;Array.prototype.push.apply(all[dest],a2.order);return true;
        }
      }
    }
    /* Karte aus einer Kombination herausnehmen und mit Handkarten zu etwas Neuem verbinden */
    for(mi=0;mi<all.length;mi++)for(k=0;k<all[mi].length;k++){
      var x2=all[mi][k];if(isJ(x2))continue;
      var rem=all[mi].filter(function(c){return c!==x2}),ra=rem.length>=3?arrange(rem,mj):null;if(!ra)continue;
      var cd=candidates(h.concat([x2]),mj),best=null;
      cd.cands.forEach(function(cn){
        if(cn.cards.indexOf(x2)<0||cn.cards.length+cn.jk<3)return;
        if(cn.cards.length-1<(cn.jk?1:2))return; /* mindestens 2 Karten aus der Hand (Joker zählt) */
        if(cn.jk&&!jk.length)return;
        var v=cn.pts+5*(cn.cards.length+cn.jk);if(!best||v>best.v)best={v:v,c:cn};
      });
      if(!best)continue;
      var cs=best.c.cards.slice();if(best.c.jk)cs.push(jk[0]);
      var a3=arrange(cs,mj);if(!a3)continue;
      all[mi].length=0;Array.prototype.push.apply(all[mi],ra.order);
      cs.forEach(function(c){var ix=h.indexOf(c);if(ix>=0)h.splice(ix,1)});
      newMelds.push(a3.order);return true;
    }
    return false;
  }
  if(opened||openNow){
    attach();
    if(opened&&G.opts.umlegen&&lvl!=='leicht'){var g2=0;while(g2++<6&&h.length&&rearrange())attach()}
  }
  /* Karte vom Ablagestapel muss verwendet werden */
  var all2=(opened?table:[]).concat(newMelds),melds=(opened?table:[]).concat(newMelds);
  var used=all2.some(function(m){return m.indexOf(mustDisc)>=0});
  if(mustDisc>=0&&!used)return null;
  /* Ablegen */
  var disc=null;
  if(h.length){
    var cands=h.filter(function(c){return !isJ(c)});
    if(!cands.length)return null;
    disc=chooseDiscard(G,seat,cands,h,lvl);
  }
  return {a:'turn',melds:(opened?[]:G.table.map(function(m){return m})).concat(opened?table.concat(newMelds):newMelds),discard:disc};
}
function chooseDiscard(G,seat,cands,h,lvl){
  var best=cands[0],bs=1e9,mj=maxJ(G);
  var ext=function(c){ /* Karte passt an einen Tisch-Satz/Folge → Gegner könnten sie nutzen */
    return G.table.some(function(m){return arrange(m.concat([c]),mj)})};
  cands.forEach(function(c){
    var s=0,r=rank(c),su=suit(c);
    h.forEach(function(o){
      if(o===c||isJ(o))return;
      if(rank(o)===r&&suit(o)!==su)s+=3;
      if(suit(o)===su){var d=Math.abs(pp(rank(o),false)-pp(r,false));if(r===0||rank(o)===0){d=Math.min(d,Math.abs(pp(rank(o),true)-pp(r,true)))}if(d===1)s+=3;else if(d===2)s+=1.5;else if(d===0)s+=0.5}
    });
    s-=cardPts(c)*0.06;
    if(lvl==='schwer'&&ext(c))s+=2.5;
    if(lvl==='leicht')s+=Math.random()*4;
    if(s<bs){bs=s;best=c}
  });
  return best;
}
function aiAct(G,seat,lvl){
  if(G.phase==='draw'){
    var top=G.disc[G.disc.length-1];
    if(top!==undefined&&lvl!=='leicht'){
      var mj=maxJ(G),h=G.hands[seat].concat([top]);
      var saveDD=G.drawnDisc;G.drawnDisc=top;var pl=planTurn(G,seat,h,lvl);G.drawnDisc=saveDD;
      if(pl&&pl.melds.some(function(m){return m.indexOf(top)>=0})&&(G.opened[seat]||true)){
        /* lohnt sich nur, wenn die Karte wirklich verwendet wird */
        var added=0;pl.melds.forEach(function(m){m.forEach(function(c){if(G.hands[seat].indexOf(c)>=0||c===top)added++})});
        if(added>0)return {a:'draw',src:'disc'};
      }
    }
    return {a:'draw',src:'pile'};
  }
  if(G.phase==='play'){
    var t=planTurn(G,seat,G.hands[seat],lvl);
    if(!t){ /* nur ablegen (ohne Ablagekarte-Pflicht kann das nicht passieren; Notausgang) */
      var hh=G.hands[seat].filter(function(c){return !isJ(c)});
      return {a:'turn',melds:G.table.map(function(m){return m}),discard:chooseDiscard(G,seat,hh.length?hh:G.hands[seat],G.hands[seat],lvl)};
    }
    return t;
  }
  return {a:'next'};
}
root.RM={SUITS:SUITS,RN:RN,isJ:isJ,suit:suit,rank:rank,cardPts:cardPts,cname:cname,arrange:arrange,newGame:newGame,startRound:startRound,act:act,canKnock:canKnock,aiAct:aiAct,handPts:handPts,validate:validate,maxJ:maxJ};
})(typeof module!=='undefined'?module.exports:(typeof window!=='undefined'?window:this));
if(typeof module!=='undefined'&&module.exports.RM)module.exports=module.exports.RM;
