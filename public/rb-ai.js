/* Ritterschaft – Computergegner */
(function(root){'use strict';
var C=root.RBC,RB=root.RB,K=RB.K;
var VAL={beer:9,missed:8,dodge:8,bang:7,panic:6,catb:5,stage:6,wells:7,gatling:5,indians:5,duel:5,store:4,saloon:4,jail:6,dynamite:3,barrel:7,mustang:6,scope:5,volcanic:5,schofield:5,remington:5,carbine:5,winchester:5};
function cv(G,u){var k=G.cd[u].k;return VAL[k]||(K[k].t==='g'?5:4)}
function foe(G,p,q){ /* Wie sehr will p den Spieler q treffen? 0..1 */
  var rp=G.role[p],rq=G.role[q],known=(G.role[q]==='K')||!G.alive[q];
  if(G.wwc==='wws')return 1;
  var h=(G.hate&&G.hate[p]&&G.hate[p][q])||0;
  if(rp==='K'||rp==='R'){if(rq==='K')return 0;if(G.role[q]==='R'&&false)return 0;return .25+Math.min(.7,h*.4)}
  if(rp==='G'){if(rq==='K')return 1;return .12+Math.min(.5,h*.2)}
  /* Söldner: stärkere Mitte schwächen, am Ende König schützen */
  var al=C.nAlive(G);if(al<=2)return 1;if(rq==='K')return G.life[q]<=2?.15:.5;return .45}
function lowCards(G,p,n,keep){var h=G.hand[p].slice().sort(function(a,b){return cv(G,a)-cv(G,b)});return h.filter(function(u){return keep.indexOf(u)<0}).slice(0,n)}
function aiAct(G,p){
  var pr=G.pr,t=pr.t,i,u;
  if(!G.hate)G.hate=[];
  switch(t){
   case 'shot':{var ml=C.missLike(G,p);var bar=C.barrels(G,p),f=G.st[G.st.length-1];
     if(f.bar<bar)return {a:'barrel'};
     if(ml.length){ml.sort(function(a,b){var ka=G.cd[a].k,kb=G.cd[b].k;return (ka==='dodge'?0:1)-(kb==='dodge'?0:1)||cv(G,a)-cv(G,b)});return {a:'resp',c:ml[0]}}
     return {a:'take'}}
   case 'ind':case 'duel':case 'roul':{var bl=t==='roul'?C.missLike(G,p):C.bangLike(G,p);
     if(t==='duel'&&pr.other>=0&&G.role[p]==='R'&&G.role[pr.other]==='K')return bl.length?{a:'resp',c:bl[0]}:{a:'take'};
     if(bl.length){bl.sort(function(a,b){return cv(G,a)-cv(G,b)});return {a:'resp',c:bl[0]}}return {a:'take'}}
   case 'store':{var cs=G.st[G.st.length-1].cs.slice().sort(function(a,b){return cv(G,b)-cv(G,a)});return {a:'pick',c:cs[0]}}
   case 'dying':{var bu=G.hand[p].filter(function(u){return G.cd[u].k==='beer'});if(bu.length)return {a:'beer',c:bu[0]};
     if(C.hasCh(G,p,'tuck')&&G.hand[p].length>=2)return {a:'ab',k:'tuck',cs:G.hand[p].slice(0,2)};return {a:'die'}}
   case 'kit':{var c=pr.cs.slice().sort(function(a,b){return cv(G,a)-cv(G,b)});return {a:'put',c:c[0]}}
   case 'viv':return {a:'vivx',k:pr.opts[Math.floor(G.rng()*pr.opts.length)]}
   case 'brawl':{var hs=G.hand[p].slice().sort(function(x,y){return cv(G,x)-cv(G,y)});if(hs.length)return {a:'brawlx',c:hs[0]};return {a:'brawlx',c:G.pl[p][0].u}}
   case 'disc':{var lc=lowCards(G,p,pr.n,[]);return {a:'disc',cs:lc}}
   case 'dopt':{if(C.hasCh(G,p,'porthos')&&G.disc.length&&cv(G,G.disc[G.disc.length-1])>=6)return {a:'dopt',m:{k:'disc'}};
     if(C.hasCh(G,p,'gawain')){var best=-1,bn=0;C.alives(G).forEach(function(q){if(q!==p&&typeof G.hand[q].length==='number'&&G.hand[q].length>bn&&foe(G,p,q)>=.3){bn=G.hand[q].length;best=q}});if(best>=0)return {a:'dopt',m:{k:'hand',t:best}}}
     return {a:'dopt',m:null}}
   case 'pey':return pr.n>=1?{a:'stop'}:{a:'guess',col:G.rng()<.5?'r':'b'};
   case 'ranch':{var w=lowCards(G,p,Math.min(2,G.hand[p].length),[]).filter(function(u){return cv(G,u)<=4});return {a:'ranch',cs:w}}
   case 'bro':return {a:'bro',t:-1};
   case 'cuff':{var cnt=[0,0,0,0];G.hand[p].forEach(function(u){cnt[C.suitOf(G,u)]++});var bs=0;for(i=1;i<4;i++)if(cnt[i]>cnt[bs])bs=i;return {a:'cuff',s:bs}}
   case 'newid':return {a:'newid',y:false};
   case 'liq':return {a:'liq',y:G.life[p]<=G.max[p]-1};
   case 'play':return playAI(G,p);
  }
  return {a:'end'};
}
function targets(G,p,pred){var r=[];C.alives(G).forEach(function(q){if(q!==p&&!G.ghost[q]&&pred(q))r.push(q)});return r}
function bestFoe(G,p,cands){var b=-1,bs=-1;cands.forEach(function(q){var s=foe(G,p,q)+(G.life[q]<=1?.2:0)+G.rng()*.15;if(s>bs){bs=s;b=q}});return {q:b,s:bs}}
function playAI(G,p){
  var h=G.hand[p],i,u,k,cand;
  var tries=G.aiTry=(G.aiTry||0)+1;if(G.lastTurnNo!==G.turnNo||G.lastP!==p){G.aiTry=1;G.lastTurnNo=G.turnNo;G.lastP=p}
  if(G.aiTry>40)return {a:'end'};
  var ok=function(q){return true};
  function own(kd){return h.filter(function(u){return G.cd[u].k===kd})}
  /* Fähigkeiten */
  if(C.hasCh(G,p,'bedivere')&&G.life[p]>=3&&h.length<=2)return {a:'ab',k:'bedivere'};
  /* Heilen */
  if(G.life[p]<G.max[p]&&C.nAlive(G)>2&&G.evc!=='reverend'){var b=own('beer');if(b.length&&G.life[p]<=G.max[p]-1&&(G.life[p]<=2||G.hand[p].length>3))return {a:'play',c:b[0]}}
  var sa=own('saloon');if(sa.length&&G.life[p]<G.max[p])return {a:'play',c:sa[0]};
  var wh=own('whisky');if(wh.length&&G.life[p]<=G.max[p]-2&&h.length>=2)return {a:'play',c:wh[0],x:h.filter(function(x){return x!==wh[0]})[0]};
  /* Karten ziehen */
  var dr=own('wells').concat(own('stage'));if(dr.length)return {a:'play',c:dr[0]};
  var pn=own('pony');
  /* Ausrüstung */
  for(i=0;i<h.length;i++){u=h[i];k=G.cd[u].k;var d=K[k];
    if(d.t==='u'&&k!=='jail'&&!C.inPlay(G,p,k)&&G.evc!=='judge'){if(k==='dynamite'&&(G.role[p]==='K'||C.nAlive(G)<4))continue;if(k==='dynamite'){return {a:'play',c:u}}return {a:'play',c:u}}
    if(d.t==='g'&&!C.inPlay(G,p,k)&&G.evc!=='judge'&&!(k==='bible'&&false))return {a:'play',c:u};
    if(d.t==='w'&&G.evc!=='judge'){var cur=C.weaponRange(G,p),has=false;G.pl[p].forEach(function(c){if(K[G.cd[c.u].k].t==='w')has=true});if(!C.inPlay(G,p,k)&&(!has&&d.r>1||d.r>cur||(k==='volcanic'&&cur<=1)))return {a:'play',c:u}}}
  /* Kerker */
  var jl=own('jail');if(jl.length&&G.evc!=='judge'){var jt=targets(G,p,function(q){return G.role[q]!=='K'&&!C.inPlay(G,q,'jail')&&foe(G,p,q)>=.4});var jb=bestFoe(G,p,jt);if(jb.q>=0&&jb.s>=.5)return {a:'play',c:jl[0],t:jb.q}}
  /* Klauen / Entwaffnen */
  var pa=own('panic').concat(own('conestoga')&&[]);
  var pc=own('panic');
  for(i=0;i<pc.length;i++){var ts=targets(G,p,function(q){return C.dist(G,p,q)<=1&&(G.hand[q].length>0||G.pl[q].length>0)});var bf=bestFoe(G,p,ts);if(bf.q>=0&&bf.s>=.2){var pk=G.pl[bf.q].filter(function(c){return K[G.cd[c.u].k].t!=='u'||G.cd[c.u].k==='jail'===false}).map(function(c){return c.u})[0];return {a:'play',c:pc[i],t:bf.q,x:G.pl[bf.q].length&&(G.rng()<.6||!G.hand[bf.q].length)?G.pl[bf.q][0].u:undefined}}}
  var cc=own('catb');
  for(i=0;i<cc.length;i++){var ts2=targets(G,p,function(q){return G.hand[q].length>0||G.pl[q].length>0});var b2=bestFoe(G,p,ts2);if(b2.q>=0&&b2.s>=.2)return {a:'play',c:cc[0],t:b2.q,x:G.pl[b2.q].length&&(G.rng()<.6||!G.hand[b2.q].length)?G.pl[b2.q][0].u:undefined}}
  /* Angriff */
  var can=C.canBang(G,p)&&G.evc!=='sermon';
  if(can||G.evc==='showdown'){
    var bl=h.filter(function(u){var kk=G.cd[u].k;return kk==='bang'||(C.hasCh(G,p,'morgan')&&kk==='missed')});
    if(G.evc==='showdown'){bl=h.filter(function(u){return cv(G,u)<=5||G.cd[u].k==='bang'})}
    if(bl.length){var rng=C.weaponRange(G,p);var cts=targets(G,p,function(q){return C.dist(G,p,q)<=rng});var bb=bestFoe(G,p,cts);if(bb.q>=0&&bb.s>=.3)return {a:'play',c:bl[0],t:bb.q}}}
  /* Grüne Karten einsetzen */
  for(i=0;i<G.pl[p].length;i++){var gc=G.pl[p][i],gk=G.cd[gc.u].k;if(G.turnNo<=gc.at||C.eff===undefined)continue;if(G.evc==='lasso'||G.evc==='judge')break;
    if(gk==='canteen'&&G.life[p]<G.max[p])return {a:'use',c:gc.u};if(gk==='pony')return {a:'use',c:gc.u};
    if(gk==='derringer'||gk==='knife'||gk==='punch'){var t3=targets(G,p,function(q){return C.dist(G,p,q)<=1});var b3=bestFoe(G,p,t3);if(b3.q>=0&&b3.s>=.3)return {a:'use',c:gc.u,t:b3.q}}
    if(gk==='pepperbox'||gk==='buffalo'){var r4=gk==='buffalo'?99:C.weaponRange(G,p);var t4=targets(G,p,function(q){return C.dist(G,p,q)<=r4});var b4=bestFoe(G,p,t4);if(b4.q>=0&&b4.s>=.3)return {a:'use',c:gc.u,t:b4.q}}}
  /* Flächenkarten */
  var gt=own('gatling').concat(own('indians'));
  for(i=0;i<gt.length;i++){var ord=C.order(G,p),fs=0;ord.forEach(function(q){fs+=foe(G,p,q)-.3});if(fs>=.6)return {a:'play',c:gt[i]}}
  var du=own('duel');if(du.length&&own('bang').length+own('missed').length>=1){var t5=targets(G,p,function(q){return true});var b5=bestFoe(G,p,t5);if(b5.q>=0&&b5.s>=.6)return {a:'play',c:du[0],t:b5.q}}
  var st=own('store');if(st.length)return {a:'play',c:st[0]};
  var tq=own('tequila');
  /* Sonderkarten mit Zusatzkarte */
  var junk=function(ex){return lowCards(G,p,1,ex)[0]};
  var sp=own('springfield');if(sp.length&&h.length>=2){var t6=targets(G,p,function(q){return true});var b6=bestFoe(G,p,t6);if(b6.q>=0&&b6.s>=.5){var jx=junk([sp[0]]);if(jx!==undefined)return {a:'play',c:sp[0],t:b6.q,x:jx}}}
  var rt=own('ragtime');if(rt.length&&h.length>=2){var t7=targets(G,p,function(q){return G.hand[q].length>0||G.pl[q].length>0});var b7=bestFoe(G,p,t7);if(b7.q>=0&&b7.s>=.2){var j7=junk([rt[0]]);if(j7!==undefined)return {a:'play',c:rt[0],t:b7.q,x:j7,y:G.pl[b7.q].length?G.pl[b7.q][0].u:undefined}}}
  var bw=own('brawl');if(bw.length&&h.length>=3){var j8=junk([bw[0]]);if(j8!==undefined&&cv(G,j8)<=4)return {a:'play',c:bw[0],x:j8}}
  if(tq.length&&h.length>=2&&G.life[p]<G.max[p]){var j9=junk([tq[0]]);if(j9!==undefined)return {a:'play',c:tq[0],t:p,x:j9}}
  return {a:'end'};
}
root.RBC.aiAct=aiAct;root.RBC.cv=cv;
})(typeof window!=='undefined'?window:globalThis);
