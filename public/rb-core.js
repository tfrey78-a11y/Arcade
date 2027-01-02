/* Ritterschaft – Regelkern (reine Logik, hostautoritativ). Siehe rb-data.js für Karten. */
(function(root){'use strict';
var RB=root.RB||(typeof require!=='undefined'?require('./rb-data.js'):null);
var K=RB.K,CH=RB.CH,EV=RB.EV;
var SP=0,CL=1,HE=2,DI=3;
var MISS={missed:1,dodge:1},GMISS={bible:1,ironplate:1,sombrero:1,tenhat:1},GBANG={buffalo:1,derringer:1,knife:1,punch:1,pepperbox:1};
function rng32(seed){var s=seed>>>0||1;return function(){s^=s<<13;s>>>=0;s^=s>>>17;s^=s<<5;s>>>=0;return s/4294967296}}
function shuf(a,r){for(var i=a.length-1;i>0;i--){var j=Math.floor(r()*(i+1)),t=a[i];a[i]=a[j];a[j]=t}return a}
function chDef(id){for(var i=0;i<CH.length;i++)if(CH[i][0]===id)return CH[i]}
/* ---------- Aufbau ---------- */
function newGame(o,seats,names){
  var n=seats.length,r=rng32(o.seed||(Date.now()&0x7fffffff)),ex=o.ex||{};
  var G={n:n,seat:seats.slice(),names:names.slice(),ex:ex,lvl:o.lvl||'mittel',rng:r,cd:[],deck:[],disc:[],role:[],ch:[],x:[],hand:[],pl:[],life:[],max:[],alive:[],ghost:[],
    turn:0,turnNo:0,bangs:0,st:[],pr:null,ev:[],evid:0,over:false,res:null,dir:1,evc:null,wwc:null,evDeck:[],wwDeck:[],kingTurns:0,cuff:[],second:[],must:-1,played:0,used:{},lastBrown:null,dead:[]};
  var slots=[];for(var s=0;s<4;s++)for(var rk=2;rk<=14;rk++)slots.push([s,rk]);shuf(slots,r);var si=0;
  var fixed={dynamite:[[HE,2]],barrel:[[SP,12],[SP,13]],jail:[[SP,10],[SP,11],[HE,4]]},fi={};
  function mk(k){var sl;if(fixed[k]&&(fi[k]||0)<fixed[k].length)sl=fixed[k][(fi[k]=(fi[k]||0)+1)-1];else{sl=slots[si++%slots.length]}G.cd.push({k:k,s:sl[0],r:sl[1]});return G.cd.length-1}
  var parts=['base'];if(ex.dodge)parts.push('dodge');
  parts.forEach(function(p){for(var k in RB.DECK[p])for(var i=0;i<RB.DECK[p][k];i++)G.deck.push(mk(k))});
  shuf(G.deck,r);
  var roles={4:'KSGG',5:'KSGGR',6:'KSGGGR',7:'KSGGGRR',8:'KSGGGRRS'},rl=(roles[n]||roles[4]).split('');
  if(n===8)rl='KRRGGGSS'.split('');
  /* K=König, R=Ritter, G=Gesetzloser, S=Söldner */
  shuf(rl,r);var ki=rl.indexOf('K');rl.splice(ki,1);rl.unshift('K');
  var ord=G.names.map(function(_,i){return i});
  G.role=rl;
  /* Rollen: König auf zufälligen Platz */
  var kseat=Math.floor(r()*n);var tmp=rl.slice(1);G.role=[];for(var i=0;i<n;i++)G.role.push(i===kseat?'K':tmp.shift());
  var pool=CH.filter(function(c){return c[3]==='base'||c[3]==='special'||(c[3]==='dodge'&&ex.dodge)||(c[3]==='ww'&&ex.ww)}).map(function(c){return c[0]});
  shuf(pool,r);
  for(i=0;i<n;i++){
    var id=pool.pop();G.ch.push(id);G.x.push([]);
    if(id==='oberon'){var a=pool.pop(),b=pool.pop();G.x[i]=[a,b];}
    G.second.push(null);
  }
  if(ex.hn&&G.ex.hnNew)for(i=0;i<n;i++)G.second[i]=pool.pop();
  for(i=0;i<n;i++){
    var d=chDef(G.ch[i]),lf=d[2];var ml=lf+(G.role[i]==='K'?1:0);
    G.max.push(ml);G.life.push(ml);G.alive.push(true);G.ghost.push(false);G.pl.push([]);G.cuff.push(-1);
    var h=[],cnt=G.ch[i]==='galehaut'?5:ml;for(var k=0;k<cnt;k++)h.push(G.deck.pop());G.hand.push(h);
  }
  /* Ereignisstapel */
  var evs=[],title=null;
  if(ex.hn){Object.keys(EV.hn).forEach(function(k){if(k==='newid'&&!G.ex.hnNew)return;if(k==='handcuffs'&&!G.ex.hnNew)return;evs.push(k)})}
  if(ex.fc)Object.keys(EV.fc).forEach(function(k){evs.push(k)});
  if(ex.hn||ex.fc){var tl=[];if(ex.hn)tl.push('hnoon');if(ex.fc)tl.push('fistful');var tt=tl[Math.floor(r()*tl.length)];
    evs=evs.filter(function(k){return k!=='hnoon'&&k!=='fistful'});shuf(evs,r);evs.push(tt);G.evDeck=evs.reverse()}/* oben = Ende des Arrays */
  if(ex.ww){var ws=Object.keys(EV.ww).filter(function(k){return k!=='wws'});shuf(ws,r);ws.push('wws');G.wwDeck=ws.reverse()}
  G.turn=kseat;G.kingSeat=kseat;
  log(G,{t:'start'});
  G.st.push({f:'turn',p:kseat,q:null});
  adv(G);
  return G;
}
function log(G,e){e.id=++G.evid;G.ev.push(e);if(G.ev.length>60)G.ev.shift();return e}
/* ---------- Hilfen ---------- */
function evName(G){return G.evc}
function suitOf(G,u){var e=G.evc;if(e==='blessing')return HE;if(e==='curse')return SP;return G.cd[u].s}
function hasCh(G,p,id){if(G.evc==='hangover')return false;return G.ch[p]===id||G.x[p].indexOf(id)>=0}
function alives(G){var a=[];for(var i=0;i<G.n;i++)if(G.alive[i])a.push(i);return a}
function nAlive(G){return alives(G).length}
function nextSeat(G,p,dir){var i=p;for(var k=0;k<G.n;k++){i=(i+(dir||G.dir)+G.n)%G.n;if(G.alive[i])return i}return p}
function inPlay(G,p,k){for(var i=0;i<G.pl[p].length;i++)if(G.cd[G.pl[p][i].u].k===k)return G.pl[p][i];return null}
function lasso(G){return G.evc==='lasso'}
function eff(G,p,k){ /* Karte mit Wirkung vorhanden? (Lasso, Morgause) */
  if(lasso(G))return null;var c=inPlay(G,p,k);if(!c)return null;
  var t=G.turn;if(t!==p&&G.alive[t]&&hasCh(G,t,'morgause')&&K[k].t==='u')return null;
  return c}
function weaponRange(G,p){if(lasso(G))return 1;for(var i=0;i<G.pl[p].length;i++){var d=K[G.cd[G.pl[p][i].u].k];if(d.t==='w'){if(G.turn!==p&&hasCh(G,G.turn,'morgause'))return 1;return d.r}}return 1}
function dist(G,a,b){
  if(a===b)return 0;var alive=alives(G),ia=alive.indexOf(a),ib=alive.indexOf(b),n=alive.length,d=Math.abs(ia-ib);d=Math.min(d,n-d);
  if(G.evc==='ambush')d=1;
  if(eff(G,b,'mustang'))d++;if(eff(G,b,'hideout'))d++;if(hasCh(G,b,'robin'))d++;
  if(eff(G,a,'scope'))d--;if(eff(G,a,'binocular'))d--;if(hasCh(G,a,'nimue'))d--;
  return Math.max(1,d)}
function drawOne(G){
  if(!G.deck.length){if(G.disc.length<2&&!G.disc.length)return -1;var top=null;G.deck=shuf(G.disc.splice(0),G.rng)}
  return G.deck.length?G.deck.pop():-1}
function give(G,p,n){var got=[];for(var i=0;i<n;i++){var u=drawOne(G);if(u<0)break;G.hand[p].push(u);got.push(u)}if(n)log(G,{t:'draw',p:p,n:got.length});checkHandEmpty(G,p,true);return got}
function checkHandEmpty(G,p,quiet){}
function milady(G,p){if(G.alive[p]&&!G.ghost[p]&&hasCh(G,p,'milady')&&!G.hand[p].length){var u=drawOne(G);if(u>=0){G.hand[p].push(u);log(G,{t:'draw',p:p,n:1})}}}
function discardU(G,u,by){
  if(G.evc==='river'&&by!==undefined&&by>=0&&nAlive(G)>1){var nx=nextSeat(G,by,1);if(nx!==by){G.hand[nx].push(u);return}}
  G.disc.push(u)}
function rmHand(G,p,u){var i=G.hand[p].indexOf(u);if(i<0)return false;G.hand[p].splice(i,1);return true}
function rmPlay(G,p,u){for(var i=0;i<G.pl[p].length;i++)if(G.pl[p][i].u===u){G.pl[p].splice(i,1);return true}return false}
function flip(G,p){ /* "Zieh!"-Probe: Lucky Duke deckt zwei auf */
  var a=drawOne(G);if(a<0)return -1;var b=-1;
  if(hasCh(G,p,'dartagnan')){b=drawOne(G)}
  G.disc.push(a);if(b>=0)G.disc.push(b);return b>=0?[a,b]:[a]}
function probe(G,p,pred){var f=flip(G,p);if(f===-1)return {ok:false,u:-1};var ok=false,u=f[0];f.forEach(function(x){if(pred(suitOf(G,x),G.cd[x].r)){ok=true;u=x}});log(G,{t:'flip',p:p,c:f});return {ok:ok,u:u}}
/* ---------- Schaden und Ausscheiden ---------- */
function hurt(G,tg,n,src){
  if(!G.alive[tg]||G.ghost[tg])return;
  for(var i=0;i<n&&G.life[tg]>0;i++){
    G.life[tg]--;log(G,{t:'hit',p:tg,by:src});
    if(hasCh(G,tg,'parzival')){var u=drawOne(G);if(u>=0)G.hand[tg].push(u)}
    if(hasCh(G,tg,'tristan')&&src>=0&&src!==tg&&G.hand[src].length){var j=Math.floor(G.rng()*G.hand[src].length);G.hand[tg].push(G.hand[src].splice(j,1)[0]);milady(G,src)}
  }
  if(G.life[tg]<=0)G.st.push({f:'dying',p:tg,src:src});
}
function heal(G,p,n){if(!G.alive[p])return;G.life[p]=Math.min(G.max[p],G.life[p]+n);log(G,{t:'heal',p:p,n:n})}
function eliminate(G,p,src){
  if(!G.alive[p])return;
  /* Pellinore */
  if(hasCh(G,p,'pellinore')&&!G.used['pel'+p]){G.used['pel'+p]=1;var pr=probe(G,p,function(s){return s!==SP});if(pr.ok){G.life[p]=1;var u=drawOne(G);if(u>=0)G.hand[p].push(u);log(G,{t:'save',p:p});return}}
  G.alive[p]=false;G.life[p]=0;log(G,{t:'out',p:p,role:G.role[p],by:src});
  var stuff=G.hand[p].splice(0).concat(G.pl[p].splice(0).map(function(x){return x.u}));
  var rich=-1;for(var i=0;i<G.n;i++)if(i!==p&&G.alive[i]&&hasCh(G,i,'richelieu'))rich=i;
  if(rich>=0){stuff.forEach(function(u){G.hand[rich].push(u)})}else stuff.forEach(function(u){G.disc.push(u)});
  /* Belohnung / Strafe */
  if(src>=0&&G.alive[src]&&src!==p){
    if(G.role[p]==='G'){give(G,src,3)}
    else if(G.role[p]==='R'&&G.role[src]==='K'){var all=G.hand[src].splice(0).concat(G.pl[src].splice(0).map(function(x){return x.u}));all.forEach(function(u){G.disc.push(u)})}
  }
  G.dead.push(p);
  for(i=0;i<G.n;i++)if(i!==p&&G.alive[i]){
    if(hasCh(G,i,'lamorak'))heal(G,i,2);
    if(hasCh(G,i,'ector'))give(G,i,2);
  }
  checkWin(G);
}
function checkWin(G){
  if(G.over)return;var al=alives(G),k=G.role.indexOf('K');
  if(G.wwc==='wws'){if(al.length===1){fin(G,[al[0]],'Letzter Überlebender')}return}
  var cnt={K:0,R:0,G:0,S:0};al.forEach(function(i){cnt[G.role[i]]++});
  if(!G.alive[k]){
    if(al.length===1&&G.role[al[0]]==='S')return fin(G,al,'Der Söldner hat alle überlebt');
    var w=[];for(var i=0;i<G.n;i++)if(G.role[i]==='G')w.push(i);return fin(G,w,'Der König ist gefallen');
  }
  if(!cnt.G&&!cnt.S){var w2=[];for(i=0;i<G.n;i++)if(G.role[i]==='K'||G.role[i]==='R')w2.push(i);fin(G,w2,'Alle Feinde der Krone sind besiegt')}
}
function fin(G,w,why){G.over=true;G.res={win:w,why:why};G.pr=null;G.st=[];log(G,{t:'over'})}
/* ---------- Ereignisse ---------- */
function flipEvent(G,which){
  var dk=which==='ww'?G.wwDeck:G.evDeck;if(!dk.length)return;var k=dk.length>1?dk.pop():dk[0];
  if(which==='ww'){G.wwc=k}else G.evc=k;
  log(G,{t:'event',k:k,w:which});
  if(k==='daltons')G.alive.forEach(function(a,i){if(!a)return;var bl=G.pl[i].filter(function(x){return K[G.cd[x.u].k].t==='u'||K[G.cd[x.u].k].t==='w'&&false});if(bl.length){var c=bl[0];rmPlay(G,i,c.u);G.disc.push(c.u)}});
  if(k==='doctor'){var mn=99;alives(G).forEach(function(i){mn=Math.min(mn,G.life[i])});alives(G).forEach(function(i){if(G.life[i]===mn)heal(G,i,1)})}
  if(k==='bone'){for(var i=0;i<G.n;i++)if(!G.alive[i]){G.alive[i]=true;G.life[i]=G.max[i];var h=give(G,i,Math.min(G.max[i],3))}G.dead=[]}
  if(k==='darling'){alives(G).forEach(function(i){var n=G.hand[i].length;G.hand[i].splice(0).forEach(function(u){G.disc.push(u)});give(G,i,n)})}
  if(k==='helena'){var rs=[];alives(G).concat(G.dead).forEach(function(i){});var idx=[];for(i=0;i<G.n;i++)if(G.role[i]!=='K'){idx.push(i)}var rr=idx.map(function(i){return G.role[i]});shuf(rr,G.rng);idx.forEach(function(i,j){G.role[i]=rr[j]})}
  if(k==='goldrush')G.dir=-1;else if(G.evc!=='goldrush')G.dir=1;
  if(k==='roulette')G.st.push({f:'roul',i:0,p:G.turn,cnt:0});
}
/* ---------- Zustandsautomat ---------- */
var STEPS=['dyn','jail','hnoon','fist','bro','cuff','newid','viv','liq','draw','ranch','play','disc','vend','fin'];
function adv(G){
  var guard=0;
  while(!G.over&&!G.pr&&guard++<500){
    var f=G.st[G.st.length-1];if(!f)break;
    var r=FR[f.f](G,f);if(r==='wait')return;
  }
}
var FR={};
FR.turn=function(G,f){
  if(!f.q){ /* Rundenbeginn */
    var p=f.p;G.turn=p;G.turnNo++;G.bangs=0;G.played=0;G.used={};G.lastBrown=null;G.must=-1;G.cuff[p]=-1;
    if(p===G.kingSeat&&G.alive[p]){G.kingTurns++;if(G.kingTurns>=2&&G.evDeck.length)flipEvent(G,'hn')}
    G.ghost[p]=!G.alive[p];
    if(G.ghost[p]){G.life[p]=0}
    f.q=STEPS.slice();f.skipDraw=false;log(G,{t:'turn',p:p});
    if(G.st[G.st.length-1]!==f)return;
  }
  var p2=f.p;
  if(G.over)return 'wait';
  if(!G.alive[p2]&&!G.ghost[p2]){G.st.pop();startNext(G,p2);return}
  while(f.q.length&&!G.pr){
    var s=f.q[0];
    if(s==='play'){ /* Spielphase */
      if(G.ghost[p2]&&false){}
      G.pr={t:'play',who:p2};return 'wait'}
    f.q.shift();
    var top=G.st.length;var w=STEP[s](G,f);
    if(w==='wait')return 'wait';
    if(G.st.length!==top)return;
    if(!G.alive[p2]&&!G.ghost[p2]){G.st.pop();startNext(G,p2);return}
    if(f.jailed){G.st.pop();f.q=[];endTurnOf(G,p2,true);return}
  }
};
function endTurnOf(G,p){startNext(G,p)}
function startNext(G,p){
  if(G.over)return;
  var nx=p,found=false;
  for(var k=0;k<G.n;k++){
    nx=(nx+G.dir+G.n)%G.n;
    if(G.alive[nx]){found=true;break}
    if(G.evc==='ghost'&&!G.alive[nx]){found=true;break}
  }
  if(!found)nx=nextSeat(G,p);
  G.st.push({f:'turn',p:nx,q:null});
}
var STEP={};
STEP.dyn=function(G,f){var p=f.p,c=eff(G,p,'dynamite');if(!c||G.ghost[p])return;
  var pr=probe(G,p,function(s,r){return s===SP&&r>=2&&r<=9});
  if(pr.ok){rmPlay(G,p,c.u);G.disc.push(c.u);log(G,{t:'boom',p:p});hurt(G,p,3,-1)}
  else{rmPlay(G,p,c.u);var nx=nextSeat(G,p);var g=0;while(inPlay(G,nx,'dynamite')&&nx!==p&&g++<9)nx=nextSeat(G,nx);if(nx===p||inPlay(G,nx,'dynamite')){G.pl[p].push(c)}else{G.pl[nx].push({u:c.u,at:G.turnNo});log(G,{t:'pass',p:p,to:nx})}}};
STEP.jail=function(G,f){var p=f.p,c=eff(G,p,'jail');if(!c||G.ghost[p])return;
  var pr=probe(G,p,function(s){return s===HE});rmPlay(G,p,c.u);G.disc.push(c.u);
  if(pr.ok)log(G,{t:'free',p:p});else{log(G,{t:'jailed',p:p});f.jailed=true}};
STEP.hnoon=function(G,f){if(G.evc==='hnoon'&&!G.ghost[f.p])hurt(G,f.p,1,-1)};
STEP.fist=function(G,f){if(G.evc==='fistful'&&!G.ghost[f.p]){var n=G.hand[f.p].length;for(var i=0;i<n;i++)G.st.push({f:'shot',src:-1,tg:f.p,need:1,card:-1})}};
STEP.bro=function(G,f){if(G.evc==='brothers'&&G.life[f.p]>1&&!G.ghost[f.p]){G.pr={t:'bro',who:f.p};return 'wait'}};
STEP.cuff=function(G,f){if(G.evc==='handcuffs'&&!G.ghost[f.p]){G.pr={t:'cuff',who:f.p};return 'wait'}};
STEP.newid=function(G,f){if(G.evc==='newid'&&G.second[f.p]&&!G.ghost[f.p]){G.pr={t:'newid',who:f.p};return 'wait'}};
STEP.viv=function(G,f){var p=f.p;if(G.evc==='hangover')return;if(G.ch[p]!=='viviane'||f.vd)return;var o=[];alives(G).forEach(function(i){if(i!==p&&G.ch[i]!=='viviane'&&o.indexOf(G.ch[i])<0)o.push(G.ch[i])});
  if(!o.length){G.x[p]=[];f.vd=1;return}
  f.vd=1;G.pr={t:'viv',who:p,opts:o};return 'wait'};
STEP.liq=function(G,f){if(G.evc==='liquor'&&!G.ghost[f.p]&&G.life[f.p]<G.max[f.p]){G.pr={t:'liq',who:f.p};return 'wait'}};
STEP.draw=function(G,f){
  var p=f.p;if(f.skipDraw)return;
  if(G.evc==='peyote'&&!G.ghost[p]){G.pr={t:'pey',who:p,n:0};return 'wait'}
  if(hasCh(G,p,'much')){alives(G).forEach(function(i){if(i!==p&&G.hand[i].length>G.hand[p].length){var j=Math.floor(G.rng()*G.hand[i].length);G.hand[p].push(G.hand[i].splice(j,1)[0]);milady(G,i)}})}
  var n=2;
  if(G.ghost[p])n=3;else{
    if(hasCh(G,p,'dagonet'))n=3;
    if(hasCh(G,p,'rochefort'))n=1+(G.max[p]-G.life[p]);
    if(G.evc==='train')n++;if(G.evc==='thirst')n=Math.max(0,n-1);
  }
  var opt=!G.ghost[p]&&(hasCh(G,p,'gawain')||hasCh(G,p,'porthos')||hasCh(G,p,'gareth')||hasCh(G,p,'bors')||hasCh(G,p,'aramis')||G.evc==='mine'||G.evc==='law');
  f.n=n;
  if(hasCh(G,p,'bors')&&n>=2&&!G.ghost[p]){
    var cs=[];for(var i=0;i<n+1;i++){var u=drawOne(G);if(u>=0)cs.push(u)}
    G.st.push({f:'kit',p:p,cs:cs,keep:n});return}
  var first=0;
  if((hasCh(G,p,'gawain')||hasCh(G,p,'porthos')||hasCh(G,p,'gareth'))&&!G.ghost[p]&&n>0){G.pr={t:'dopt',who:p,n:n};return 'wait'}
  doDraw(G,p,n,null)};
function doDraw(G,p,n,mode){
  var got=[];
  if(G.evc==='mine'&&!G.ghost[p]){for(var i=0;i<n;i++){var u=G.disc.length?G.disc.pop():drawOne(G);if(u>=0){G.hand[p].push(u);got.push(u)}}log(G,{t:'draw',p:p,n:got.length});G.mineFlag=true}
  else{
    var first=0;
    if(mode&&mode.k==='hand'&&G.hand[mode.t]&&G.hand[mode.t].length&&mode.t!==p){var j=Math.floor(G.rng()*G.hand[mode.t].length);G.hand[p].push(G.hand[mode.t].splice(j,1)[0]);first=1;milady(G,mode.t);got.push(G.hand[p][G.hand[p].length-1])}
    else if(mode&&mode.k==='disc'&&G.disc.length){G.hand[p].push(G.disc.pop());first=1;got.push(G.hand[p][G.hand[p].length-1])}
    else if(mode&&mode.k==='play'){var tt=mode.t,c=G.pl[tt]&&G.pl[tt].filter(function(x){return x.u===mode.c})[0];if(c){rmPlay(G,tt,c.u);G.hand[p].push(c.u);got.push(c.u);n=n-1;log(G,{t:'draw',p:p,n:1});n=Math.max(0,n-1);}}
    for(var i2=first;i2<n;i2++){var u2=drawOne(G);if(u2>=0){G.hand[p].push(u2);got.push(u2)}}
    log(G,{t:'draw',p:p,n:got.length});
    if(hasCh(G,p,'aramis')&&got.length>=2&&!G.ghost[p]){var c2=got[1];log(G,{t:'show',p:p,c:c2});var ss=suitOf(G,c2);if(ss===HE||ss===DI){var u3=drawOne(G);if(u3>=0)G.hand[p].push(u3)}}
  }
  if(G.evc==='law'&&got.length>=2&&!G.ghost[p])G.must=got[1];
}
STEP.ranch=function(G,f){if(G.evc==='ranch'&&!G.ghost[f.p]&&G.hand[f.p].length){G.pr={t:'ranch',who:f.p};return 'wait'}};
STEP.disc=function(G,f){var p=f.p;
  if(G.ghost[p]){return}
  var lim=hasCh(G,p,'lucan')?10:Math.max(0,G.life[p]);
  if(G.hand[p].length>lim){G.pr={t:'disc',who:p,n:G.hand[p].length-lim};return 'wait'}};
STEP.vend=function(G,f){var p=f.p;if(G.evc==='vendetta'&&!f.vend&&G.alive[p]){var pr=probe(G,p,function(s){return s===HE});if(pr.ok){f.vend=1;log(G,{t:'vendetta',p:p});f.q=STEPS.slice(STEPS.indexOf('dyn'));f.q=f.q.filter(function(x){return x!=='dyn'&&x!=='jail'});G.bangs=0;G.played=0;G.turnNo++}}};
STEP.fin=function(G,f){
  var p=f.p;G.st.pop();G.ghost[p]=false;
  if(G.evc==='ghost'&&!G.alive[p]){}
  startNext(G,p)};
/* ---------- Teilrahmen ---------- */
FR.shot=function(G,f){
  var tg=f.tg;
  if(!G.alive[tg]||G.ghost[tg]){G.st.pop();return}
  if(!f.init){f.init=1;f.bar=0;
    if(f.card>=0&&f.src>=0&&f.src!==tg&&hasCh(G,tg,'siegfried')&&suitOf(G,f.card)===DI){G.st.pop();log(G,{t:'immune',p:tg});return}
    if(f.src>=0&&hasCh(G,f.src,'mordred'))f.need=Math.max(f.need,2);
  }
  /* nichts zum Antworten? direkt Schaden */
  G.pr={t:'shot',who:tg,src:f.src,need:f.need};return 'wait'};
FR.ind=function(G,f){
  if(!G.alive[f.tg]||G.ghost[f.tg]){G.st.pop();return}
  if(f.card>=0&&hasCh(G,f.tg,'siegfried')&&suitOf(G,f.card)===DI&&f.src!==f.tg){G.st.pop();return}
  G.pr={t:'ind',who:f.tg,src:f.src};return 'wait'};
FR.mass=function(G,f){
  if(f.i>=f.list.length){G.st.pop();return}
  var t=f.list[f.i++];if(!G.alive[t])return;
  if(f.kind==='ind')G.st.push({f:'ind',tg:t,src:f.src,card:f.card});
  else G.st.push({f:'shot',src:f.src,tg:t,need:1,card:f.card})};
FR.duel=function(G,f){
  if(!G.alive[f.a]||!G.alive[f.b]){G.st.pop();return}
  G.pr={t:'duel',who:f.cur,other:f.cur===f.a?f.b:f.a};return 'wait'};
FR.brawl=function(G,f){
  while(f.i<f.list.length){var q=f.list[f.i];if(G.alive[q]&&(G.hand[q].length||G.pl[q].length)){G.pr={t:'brawl',who:q};return 'wait'}f.i++}
  G.st.pop()};
FR.store=function(G,f){
  while(f.i<f.order.length&&!G.alive[f.order[f.i]])f.i++;
  if(f.i>=f.order.length||!f.cs.length){f.cs.forEach(function(u){G.disc.push(u)});G.st.pop();return}
  G.pr={t:'store',who:f.order[f.i]};return 'wait'};
FR.dying=function(G,f){
  var p=f.p;
  if(!G.alive[p]){G.st.pop();return}
  if(G.life[p]>0){G.st.pop();return}
  var can=G.hand[p].some(function(u){return G.cd[u].k==='beer'})||(hasCh(G,p,'tuck')&&G.hand[p].length>=2);
  if(nAlive(G)<=2)can=hasCh(G,p,'tuck')&&G.hand[p].length>=2&&false;
  if(!can){G.st.pop();eliminate(G,p,f.src);return}
  G.pr={t:'dying',who:p};return 'wait'};
FR.kit=function(G,f){G.pr={t:'kit',who:f.p,cs:f.cs,keep:f.keep};return 'wait'};
FR.roul=function(G,f){
  var order=alives(G),p0=order.indexOf(f.p);
  if(f.cnt>=order.length){G.st.pop();return}
  var who=order[(p0+f.cnt)%order.length];
  if(f.pend){ }
  f.cur=who;G.pr={t:'roul',who:who};return 'wait'};
/* ---------- Eingaben ---------- */
function missLike(G,p){ /* Karten (uid) in Hand, die als Ausweichen zählen */
  var r=[];if(hasCh(G,p,'galehaut'))return r;
  G.hand[p].forEach(function(u){var k=G.cd[u].k;
    if(MISS[k]||hasCh(G,p,'isolde')||G.evc==='showdown'||(hasCh(G,p,'morgan')&&k==='bang'))r.push(u)});
  if(!lasso(G))G.pl[p].forEach(function(x){if(GMISS[G.cd[x.u].k]&&G.turnNo>x.at)r.push(x.u)});
  return r}
function bangLike(G,p){
  var r=[];G.hand[p].forEach(function(u){var k=G.cd[u].k;if(k==='bang'||G.evc==='showdown'||(hasCh(G,p,'morgan')&&k==='missed'))r.push(u)});
  if(!lasso(G))G.pl[p].forEach(function(x){if(GBANG[G.cd[x.u].k]&&G.turnNo>x.at)r.push(x.u)});return r}
function useCard(G,p,u){ /* Karte aus Hand oder Auslage abwerfen */
  if(!rmHand(G,p,u))rmPlay(G,p,u);discardU(G,u,p);
  if(p!==G.turn&&hasCh(G,p,'enide')){var d=drawOne(G);if(d>=0)G.hand[p].push(d)}
  milady(G,p)}
function bangSuit(G,p,u){return u}
function act(G,p,a){
  if(G.over)return {err:'Spiel vorbei'};
  var pr=G.pr;if(!pr){return {err:'kein Zug'}}
  /* Fähigkeiten gehen immer, auch außer der Reihe */
  if(a.a==='ab'){var er=ability(G,p,a);if(er)return {err:er};if(G.pr&&G.pr.t==='play'&&G.st[G.st.length-1]&&G.st[G.st.length-1].f!=='turn')G.pr=null;else if(G.pr&&G.pr.t==='play'&&G.st.length&&G.st[G.st.length-1].f==='turn'){}adv(G);return {ok:1}}
  if(pr.who!==p)return {err:'nicht dein Zug'};
  var f=G.st[G.st.length-1],t=pr.t,U=a.c;
  switch(t){
   case 'play':
     if(a.a==='end'){if(G.must>=0&&G.hand[p].indexOf(G.must)>=0&&mustPlayable(G,p))return {err:'Die Karte aus dem Gesetz des Landes muss gespielt werden.'};
       if(G.wwc==='susanna'&&G.played<3&&!G.ghost[p]){G.pr=null;hurt(G,p,1,-1);f.q.shift();adv(G);return {ok:1}}
       G.pr=null;f.q.shift();adv(G);return {ok:1}}
     if(a.a==='play'||a.a==='use'){var e=playAction(G,p,a);if(e)return {err:e};if(G.over)return {ok:1};G.pr=null;adv(G);return {ok:1}}
     return {err:'unbekannt'};
   case 'shot':
     if(a.a==='resp'){
       var okc=missLike(G,p);if(okc.indexOf(U)<0)return {err:'Karte nicht erlaubt'};var k=G.cd[U].k;
       useCard(G,p,U);f.need--;log(G,{t:'dodge',p:p,c:U});
       if(k==='dodge'){var d=drawOne(G);if(d>=0)G.hand[p].push(d)}
       G.pr=null;if(f.need<=0)G.st.pop();adv(G);return {ok:1}}
     if(a.a==='barrel'){
       var who=a.i;var bs=barrels(G,p);if(bs<=f.bar)return {err:'kein Bollwerk'};f.bar++;
       var r=probe(G,p,function(s){return s===HE});log(G,{t:'barrel',p:p,ok:r.ok});
       G.pr=null;if(r.ok){f.need--;if(f.need<=0)G.st.pop()}adv(G);return {ok:1}}
     if(a.a==='take'){G.pr=null;G.st.pop();hurt(G,p,1,f.src);adv(G);return {ok:1}}
     return {err:'unbekannt'};
   case 'ind':
     if(a.a==='resp'){if(bangLike(G,p).indexOf(U)<0)return {err:'keine Pfeilkarte'};useCard(G,p,U);G.pr=null;G.st.pop();adv(G);return {ok:1}}
     if(a.a==='take'){G.pr=null;G.st.pop();hurt(G,p,1,f.src);adv(G);return {ok:1}}
     return {err:'unbekannt'};
   case 'duel':
     if(a.a==='resp'){if(bangLike(G,p).indexOf(U)<0)return {err:'keine Pfeilkarte'};useCard(G,p,U);f.cur=f.cur===f.a?f.b:f.a;G.pr=null;adv(G);return {ok:1}}
     if(a.a==='take'){G.pr=null;G.st.pop();hurt(G,p,1,pr.other);adv(G);return {ok:1}}
     return {err:'unbekannt'};
   case 'viv':
     if(a.a==='vivx'){if(pr.opts.indexOf(a.k)<0)return {err:'Figur nicht wählbar'};G.x[p]=[a.k];log(G,{t:'viv',p:p,c:a.k});G.pr=null;adv(G);return {ok:1}}
     return {err:'unbekannt'};
   case 'brawl':
     if(a.a==='brawlx'){var inH=G.hand[p].indexOf(U)>=0,inP=G.pl[p].filter(function(x){return x.u===U}).length>0;if(!inH&&!inP)return {err:'Karte wählen'};
       if(inH)rmHand(G,p,U);else G.pl[p]=G.pl[p].filter(function(x){return x.u!==U});
       discardU(G,U,p);log(G,{t:'disc',p:p,by:f.src});milady(G,p);f.i++;G.pr=null;adv(G);return {ok:1}}
     return {err:'unbekannt'};
   case 'store':
     if(a.a==='pick'){var i=f.cs.indexOf(U);if(i<0)return {err:'nicht im Angebot'};f.cs.splice(i,1);G.hand[p].push(U);f.i++;G.pr=null;adv(G);return {ok:1}}
     return {err:'unbekannt'};
   case 'dying':
     if(a.a==='beer'){if(G.hand[p].indexOf(U)<0||G.cd[U].k!=='beer')return {err:'kein Met'};useCard(G,p,U);heal(G,p,hasCh(G,p,'dinadan')?2:1);G.pr=null;adv(G);return {ok:1}}
     if(a.a==='die'){G.pr=null;G.st.pop();eliminate(G,p,f.src);adv(G);return {ok:1}}
     return {err:'unbekannt'};
   case 'kit':
     if(a.a==='put'){if(f.cs.indexOf(U)<0)return {err:'falsch'};f.cs.splice(f.cs.indexOf(U),1);f.cs.forEach(function(u){G.hand[p].push(u)});G.deck.push(U);G.st.pop();G.pr=null;adv(G);return {ok:1}}
     return {err:'unbekannt'};
   case 'disc':
     if(a.a==='disc'){var us=a.cs||[];if(us.length!==pr.n)return {err:'falsche Anzahl'};for(var q=0;q<us.length;q++)if(G.hand[p].indexOf(us[q])<0)return {err:'falsch'};
       us.forEach(function(u){rmHand(G,p,u)});
       var lj=-1;for(q=0;q<G.n;q++)if(q!==p&&G.alive[q]&&hasCh(G,q,'littlejohn'))lj=q;
       us.forEach(function(u){if(lj>=0)G.hand[lj].push(u);else discardU(G,u,p)});
       milady(G,p);G.pr=null;f.q.shift&&0;adv(G);return {ok:1}}
     return {err:'unbekannt'};
   case 'dopt':
     if(a.a==='dopt'){G.pr=null;var m=a.m||{};
       if(m.k==='hand'&&hasCh(G,p,'gawain')&&G.alive[m.t]&&m.t!==p&&G.hand[m.t].length){}else if(m.k==='disc'&&hasCh(G,p,'porthos')&&G.disc.length){}else if(m.k==='play'&&hasCh(G,p,'gareth')){var okp=G.pl[m.t]&&G.pl[m.t].some(function(x){return x.u===m.c});if(!okp)m=null}else m=null;
       if(m&&m.k==='play'){G.ex2=0}
       doDraw(G,p,pr.n,m);adv(G);return {ok:1}}
     return {err:'unbekannt'};
   case 'pey':
     if(a.a==='guess'){var u=drawOne(G);if(u<0){G.pr=null;adv(G);return {ok:1}}var col=(suitOf(G,u)===HE||suitOf(G,u)===DI)?'r':'b';G.hand[p].push(u);log(G,{t:'guess',p:p,ok:col===a.col});
       if(col===a.col&&pr.n<1+(G.hand[p].length<20?9:0)){pr.n++;}else{G.pr=null;if(col!==a.col&&false){}}
       if(col!==a.col){G.pr=null;G.hand[p].pop();G.disc.push(u)}
       adv(G);return {ok:1}}
     if(a.a==='stop'){G.pr=null;adv(G);return {ok:1}}
     return {err:'unbekannt'};
   case 'ranch':
     if(a.a==='ranch'){var cs=a.cs||[];cs.forEach(function(u){if(rmHand(G,p,u))G.disc.push(u)});give(G,p,cs.length);G.pr=null;adv(G);return {ok:1}}
     return {err:'unbekannt'};
   case 'bro':
     if(a.a==='bro'){G.pr=null;if(a.t>=0&&G.alive[a.t]&&a.t!==p&&G.life[p]>1){G.life[p]--;heal(G,a.t,1);log(G,{t:'bro',p:p,to:a.t})}adv(G);return {ok:1}}
     return {err:'unbekannt'};
   case 'cuff':
     if(a.a==='cuff'){G.cuff[p]=a.s;G.pr=null;adv(G);return {ok:1}}
     return {err:'unbekannt'};
   case 'newid':
     if(a.a==='newid'){G.pr=null;if(a.y){var o=G.ch[p];G.ch[p]=G.second[p];G.second[p]=o;G.life[p]=Math.min(G.max[p],2);log(G,{t:'newid',p:p})}adv(G);return {ok:1}}
     return {err:'unbekannt'};
   case 'liq':
     if(a.a==='liq'){G.pr=null;if(a.y){heal(G,p,1);f.skipDraw=true}adv(G);return {ok:1}}
     return {err:'unbekannt'};
   case 'roul':
     if(a.a==='resp'){if(missLike(G,p).indexOf(U)<0)return {err:'kein Ausweichen'};useCard(G,p,U);G.pr=null;f.cnt++;adv(G);return {ok:1}}
     if(a.a==='take'){G.pr=null;f.cnt=999;G.st.pop();hurt(G,p,2,-1);adv(G);return {ok:1}}
     return {err:'unbekannt'};
  }
  return {err:'unbekannt'};
}
function barrels(G,p){var n=0;if(eff(G,p,'barrel'))n++;if(hasCh(G,p,'merlin'))n++;return n}
function mustPlayable(G,p){return false}
/* ---------- Spielen ---------- */
function canBang(G,p){
  if(G.evc==='sermon')return false;
  if(G.wwc==='wws'&&false)return false;
  var lim=1;if(G.evc==='shootout')lim=2;
  if(hasCh(G,p,'kay')||(eff(G,p,'volcanic')&&true))return true;
  return G.bangs<lim}
function playAction(G,p,a){
  var u=a.c,k=G.cd[u]&&G.cd[u].k,def=K[k],t=a.t,x=a.x,inHand=G.hand[p].indexOf(u)>=0,inPl=G.pl[p].filter(function(c){return c.u===u})[0];
  if(G.cuff[p]>=0&&inHand&&suitOf(G,u)!==G.cuff[p])return 'Handschellen: nur Karten der gewählten Farbe.';
  if(!inHand&&!inPl)return 'Karte nicht da';
  if(a.a==='use'){if(!inPl||def.t!=='g')return 'nicht nutzbar';if(G.turnNo<=inPl.at)return 'erst in der nächsten Runde nutzbar';if(lasso(G))return 'Fangseil: ausliegende Karten ohne Wirkung';if(G.evc==='judge')return 'Richter: ausliegende Karten ruhen'}
  else if(!inHand)return 'nur Handkarten';
  /* Alle-Karten-als-Schuss */
  var asBang=(k==='bang')||(G.evc==='showdown'&&inHand)||(hasCh(G,p,'morgan')&&k==='missed'&&inHand);
  if(G.evc==='showdown'&&inHand&&!(k==='bang'))asBang=true;
  function tgt(){if(t===undefined||t<0||!G.alive[t]||G.ghost[t])return false;return true}
  function cost(){ /* zweite Karte abwerfen */
    if(x===undefined||x===u||G.hand[p].indexOf(x)<0)return false;return true}
  function doneBrown(){G.played++;if(def.t==='b')G.lastBrown={k:k,t:t,x:x}}
  var bangRange=function(tt){return dist(G,p,tt)<=weaponRange(G,p)};
  function shoot(tt,nolimit,cardU){if(!nolimit&&!canBang(G,p))return 'Kein weiterer Pfeilschuss möglich.';if(!nolimit)G.bangs++;G.st.push({f:'shot',src:p,tg:tt,need:1,card:cardU});return null}
  if(a.a==='use'){
    rmPlay(G,p,u);discardU(G,u,p);G.played++;
    switch(k){
     case 'buffalo':if(!tgt())return 'Ziel?';G.st.push({f:'shot',src:p,tg:t,need:1,card:u});break;
     case 'canteen':heal(G,p,1);break;
     case 'cancan':return catb(G,p,t,x,u);
     case 'conestoga':return panic(G,p,t,x,u,true);
     case 'derringer':if(!tgt()||dist(G,p,t)>1)return 'Ziel?';G.st.push({f:'shot',src:p,tg:t,need:1,card:u});give(G,p,1);break;
     case 'howitzer':G.st.push({f:'mass',kind:'shot',src:p,list:order(G,p),i:0,card:u});break;
     case 'knife':case 'punch':if(!tgt()||dist(G,p,t)>1)return 'Ziel?';G.st.push({f:'shot',src:p,tg:t,need:1,card:u});break;
     case 'pepperbox':if(!tgt()||!bangRange(t))return 'Ziel?';G.st.push({f:'shot',src:p,tg:t,need:1,card:u});break;
     case 'pony':give(G,p,3);break;
     default:G.pl[p].push(inPl);G.disc.pop();return 'nur als Antwort nutzbar'}
    return null}
  /* Handkarte ausspielen */
  if(G.evc==='sermon'&&asBang)return 'Bußpredigt: keine Pfeilschüsse.';
  if(asBang&&!(G.evc==='showdown'&&k!=='bang'&&false)){
    if(!tgt())return 'Ziel wählen';if(!bangRange(t))return 'Ziel außer Reichweite';
    /* Scharfschütze: zwei Schüsse */
    if(G.evc==='sniper'&&x!==undefined&&x!==u&&G.hand[p].indexOf(x)>=0&&bangLike(G,p).indexOf(x)>=0){if(!canBang(G,p))return 'Limit';G.bangs++;rmHand(G,p,u);rmHand(G,p,x);G.disc.push(u);G.disc.push(x);G.played++;G.st.push({f:'shot',src:p,tg:t,need:2,card:u});milady(G,p);return null}
    var e=shoot(t,false,u);if(e)return e;rmHand(G,p,u);G.disc.push(u);G.played++;milady(G,p);return null}
  switch(k){
   case 'missed':case 'dodge':return 'nur als Antwort';
   case 'beer':if(G.evc==='reverend')return 'Priester: kein Met.';if(G.life[p]>=G.max[p])return 'volle Leben';if(nAlive(G)<=2)return 'Met wirkt zu zweit nicht';rmHand(G,p,u);discardU(G,u,p);heal(G,p,hasCh(G,p,'dinadan')?2:1);doneBrown();break;
   case 'saloon':rmHand(G,p,u);discardU(G,u,p);alives(G).forEach(function(i){heal(G,i,1)});doneBrown();break;
   case 'panic':{var e2=panic(G,p,t,x,u,false);if(e2)return e2;break}
   case 'catb':{var e3=catb(G,p,t,x,u);if(e3)return e3;break}
   case 'stage':case 'wells':rmHand(G,p,u);discardU(G,u,p);give(G,p,k==='stage'?2:3);doneBrown();if(G.ex.ww)flipEvent(G,'ww');break;
   case 'gatling':rmHand(G,p,u);discardU(G,u,p);G.st.push({f:'mass',kind:'shot',src:p,list:order(G,p),i:0,card:u});doneBrown();break;
   case 'indians':rmHand(G,p,u);discardU(G,u,p);G.st.push({f:'mass',kind:'ind',src:p,list:order(G,p),i:0,card:u});doneBrown();break;
   case 'duel':if(!tgt()||t===p)return 'Ziel wählen';rmHand(G,p,u);discardU(G,u,p);G.st.push({f:'duel',a:p,b:t,cur:t});doneBrown();break;
   case 'store':rmHand(G,p,u);discardU(G,u,p);var cs=[];for(var i=0;i<nAlive(G);i++){var c=drawOne(G);if(c>=0)cs.push(c)}G.st.push({f:'store',cs:cs,order:[p].concat(order(G,p)),i:0});doneBrown();break;
   case 'brawl':if(!cost())return 'Zweite Karte wählen';rmHand(G,p,u);rmHand(G,p,x);discardU(G,u,p);discardU(G,x,p);doneBrown();G.st.push({f:'brawl',list:order(G,p),i:0,src:p});break;
   case 'ragtime':{if(!cost())return 'Zweite Karte wählen';var e4=panic(G,p,t,a.y,u,true,x);if(e4)return e4;break}
   case 'springfield':if(!cost()||!tgt())return 'Karte und Ziel wählen';rmHand(G,p,u);rmHand(G,p,x);discardU(G,u,p);discardU(G,x,p);G.st.push({f:'shot',src:p,tg:t,need:1,card:u});doneBrown();break;
   case 'tequila':if(!cost()||!tgt())return 'Karte und Ziel wählen';rmHand(G,p,u);rmHand(G,p,x);discardU(G,u,p);discardU(G,x,p);heal(G,t,1);doneBrown();break;
   case 'whisky':if(!cost())return 'Zweite Karte wählen';rmHand(G,p,u);rmHand(G,p,x);discardU(G,u,p);discardU(G,x,p);heal(G,p,2);doneBrown();break;
   case 'jail':if(G.evc==='judge')return 'Richter: nichts auslegen';if(!tgt()||t===p||G.role[t]==='K')return 'Ziel wählen (nicht der König)';if(inPlay(G,t,'jail'))return 'hat schon Kerker';rmHand(G,p,u);G.pl[t].push({u:u,at:G.turnNo});doneBrown();G.played++;break;
   default:
     if(def.t==='u'||def.t==='w'||def.t==='g'){
       if(G.evc==='judge')return 'Richter: nichts auslegen';
       if(inPlay(G,p,k))return 'liegt schon aus';
       rmHand(G,p,u);
       if(def.t==='w'){G.pl[p].filter(function(c){return K[G.cd[c.u].k].t==='w'}).forEach(function(c){rmPlay(G,p,c.u);G.disc.push(c.u)})}
       G.pl[p].push({u:u,at:def.t==='g'?G.turnNo:-1});log(G,{t:'equip',p:p,c:u});G.played++;
       if(hasCh(G,p,'scarlet')){alives(G).forEach(function(i){if(i!==p){var ex=inPlay(G,i,k);if(ex){rmPlay(G,i,ex.u);G.disc.push(ex.u)}}})}
       milady(G,p);return null
     }else return 'unbekannt'}
  log(G,{t:'play',p:p,c:u,tg:t});milady(G,p);return null}
function order(G,p){var r=[],i=p;for(var k=0;k<G.n-1;k++){i=(i+G.dir+G.n)%G.n;if(G.alive[i])r.push(i)}return r}
function panic(G,p,t,x,u,any,extra){
  if(t===undefined||t<0||!G.alive[t]||G.ghost[t]||t===p)return 'Ziel wählen';
  if(!any&&dist(G,p,t)>1)return 'Ziel außer Reichweite';
  if(extra!==undefined){ /* Rag Time: Zusatzkarte */ }
  var fromPlay=x!==undefined&&x!==null&&G.pl[t].some(function(c){return c.u===x});
  if(!fromPlay&&!G.hand[t].length)return 'Keine Handkarte';
  if(G.cd[u]&&siegf(G,p,t,u))return steal(G,p,t,null,u,true);
  return steal(G,p,t,fromPlay?x:null,u,false,extra)}
function siegf(G,p,t,u){return hasCh(G,t,'siegfried')&&suitOf(G,u)===DI}
function steal(G,p,t,pu,u,immune,extra){
  var inH=G.hand[p].indexOf(u)>=0;if(inH){rmHand(G,p,u);discardU(G,u,p)}
  if(extra!==undefined&&extra!==null){if(rmHand(G,p,extra))discardU(G,extra,p)}
  if(immune){G.played++;return null}
  var got;if(pu!==null){rmPlay(G,t,pu);got=pu}else{var j=Math.floor(G.rng()*G.hand[t].length);got=G.hand[t].splice(j,1)[0]}
  G.hand[p].push(got);log(G,{t:'steal',p:p,tg:t});milady(G,t);G.played++;if(G.cd[u].k==='panic'||G.cd[u].k==='ragtime')G.lastBrown={k:G.cd[u].k,t:t};return null}
function catb(G,p,t,x,u){
  if(t===undefined||t<0||!G.alive[t]||G.ghost[t]||t===p&&false)return 'Ziel wählen';
  var fromPlay=x!==undefined&&x!==null&&G.pl[t].some(function(c){return c.u===x});
  if(!fromPlay&&!G.hand[t].length)return 'Keine Handkarte';
  var inH=G.hand[p].indexOf(u)>=0;if(inH){rmHand(G,p,u);discardU(G,u,p)}
  if(siegf(G,p,t,u)){G.played++;return null}
  var d;if(fromPlay){rmPlay(G,t,x);d=x}else{var j=Math.floor(G.rng()*G.hand[t].length);d=G.hand[t].splice(j,1)[0]}
  discardU(G,d,t);log(G,{t:'disc',p:t,by:p});milady(G,t);G.played++;if(G.cd[u].k==='catb')G.lastBrown={k:'catb',t:t};return null}
/* ---------- Fähigkeiten ---------- */
function ability(G,p,a){
  if(!G.alive[p]&&!G.ghost[p])return 'ausgeschieden';
  var k=a.k;
  var inTurn=G.pr&&G.pr.t==='play'&&G.pr.who===p;
  if(k==='tuck'){if(!hasCh(G,p,'tuck'))return 'falsche Figur';var cs=a.cs||[];if(cs.length!==2||cs.some(function(u){return G.hand[p].indexOf(u)<0}))return 'zwei Handkarten';
    if(G.life[p]>=G.max[p])return 'volle Leben';cs.forEach(function(u){rmHand(G,p,u);discardU(G,u,p)});heal(G,p,1);
    if(G.pr&&G.pr.t==='dying'&&G.pr.who===p){G.pr=null}milady(G,p);return null}
  if(!inTurn)return 'nur im eigenen Zug';
  if(k==='bedivere'){if(!hasCh(G,p,'bedivere')||G.life[p]<=1)return 'nicht möglich';G.life[p]--;give(G,p,2);return null}
  if(k==='gwaine'){if(!hasCh(G,p,'gwaine'))return 'falsche Figur';var c2=a.cs||[];if(c2.length!==2||c2.some(function(u){return G.hand[p].indexOf(u)<0}))return 'zwei Karten';
    if(a.t===undefined||!G.alive[a.t]||dist(G,p,a.t)>weaponRange(G,p))return 'Ziel?';c2.forEach(function(u){rmHand(G,p,u);G.disc.push(u)});G.st.push({f:'shot',src:p,tg:a.t,need:1,card:-1});milady(G,p);return null}
  if(k==='pal'){if(!hasCh(G,p,'palamedes')||(G.used.pal||0)>=2)return 'nicht möglich';var pc=G.pl[p].filter(function(c){return c.u===a.c&&K[G.cd[c.u].k].t!=='w'&&K[G.cd[c.u].k].t!=='g'})[0];if(!pc)return 'blaue Karte wählen';rmPlay(G,p,pc.u);G.disc.push(pc.u);G.used.pal=(G.used.pal||0)+1;give(G,p,2);return null}
  if(k==='will'){if(!hasCh(G,p,'will')||G.used.will)return 'nicht möglich';if(G.hand[p].indexOf(a.c)<0)return 'Handkarte wählen';G.used.will=1;rmHand(G,p,a.c);G.disc.push(a.c);var cs2=[];for(var i=0;i<nAlive(G);i++){var c=drawOne(G);if(c>=0)cs2.push(c)}G.st.push({f:'store',cs:cs2,order:[p].concat(order(G,p)),i:0});milady(G,p);return null}
  if(k==='gis'){if(!hasCh(G,p,'gisborne')||G.used.gis)return 'nicht möglich';var t=a.t;if(t===undefined||!G.alive[t]||t===p||G.hand[t].length<1||G.hand[p].indexOf(a.c)<0)return 'ungültig';G.used.gis=1;rmHand(G,p,a.c);G.hand[t].push(a.c);for(var j=0;j<2&&G.hand[t].length>1;j++){var ix=Math.floor(G.rng()*(G.hand[t].length-1));G.hand[p].push(G.hand[t].splice(ix,1)[0])}milady(G,t);return null}
  if(k==='lance'){if(!hasCh(G,p,'lancelot')||!G.lastBrown)return 'nichts zu wiederholen';var b=a.c;if(G.hand[p].indexOf(b)<0||G.cd[b].k!=='bang')return 'Pfeilschuss abwerfen';
    var lb=G.lastBrown;rmHand(G,p,b);G.disc.push(b);var fk=lb.k;
    if(fk==='stage'||fk==='wells')give(G,p,fk==='stage'?2:3);else if(fk==='beer')heal(G,p,1);else if(fk==='saloon')alives(G).forEach(function(i){heal(G,i,1)});
    else if(fk==='gatling')G.st.push({f:'mass',kind:'shot',src:p,list:order(G,p),i:0,card:b});else if(fk==='indians')G.st.push({f:'mass',kind:'ind',src:p,list:order(G,p),i:0,card:b});
    else if(fk==='duel'&&lb.t>=0&&G.alive[lb.t])G.st.push({f:'duel',a:p,b:lb.t,cur:lb.t});
    else if((fk==='panic'||fk==='catb'||fk==='ragtime')&&lb.t>=0&&G.alive[lb.t]&&G.hand[lb.t].length){var j2=Math.floor(G.rng()*G.hand[lb.t].length),cc=G.hand[lb.t].splice(j2,1)[0];if(fk==='catb')G.disc.push(cc);else G.hand[p].push(cc)}
    else if(fk==='store'){var c3=[];for(var q=0;q<nAlive(G);q++){var d3=drawOne(G);if(d3>=0)c3.push(d3)}G.st.push({f:'store',cs:c3,order:[p].concat(order(G,p)),i:0})}
    else return 'Effekt nicht wiederholbar';milady(G,p);return null}
  if(k==='rose'){if(G.wwc!=='rose'||G.used.rose)return 'nicht möglich';var t2=a.t;if(t2===undefined||!G.alive[t2]||t2===p||G.hand[p].indexOf(a.c)<0)return 'ungültig';G.used.rose=1;rmHand(G,p,a.c);G.disc.push(a.c);var tmp=G.ch[p];swapSeats(G,p,t2);milady(G,p);return null}
  return 'unbekannt'}
function swapSeats(G,a,b){['role','ch','x','hand','pl','life','max','second','cuff'].forEach(function(f){var t=G[f][a];G[f][a]=G[f][b];G[f][b]=t});
  if(G.kingSeat===a)G.kingSeat=b;else if(G.kingSeat===b)G.kingSeat=a;log(G,{t:'swap',p:a,to:b})}
/* ---------- Ansicht ---------- */
function viewFor(G,seat){
  var open=G.wwc==='sacagaway';
  return {n:G.n,names:G.names,seat:G.seat.slice(),you:seat,turn:G.turn,alive:G.alive.slice(),ghost:G.ghost.slice(),life:G.life.slice(),max:G.max.slice(),
    role:G.role.map(function(r,i){return (i===seat||r==='K'||!G.alive[i]||G.over)?r:null}),ch:G.ch.slice(),x:G.x.slice(),second:G.second.map(function(c,i){return (G.evc==='newid'||i===seat)?c:null}),
    hand:G.hand.map(function(h,i){return i===seat||open||G.over?h.slice():h.length}),
    pl:G.pl.map(function(l){return l.map(function(c){return {u:c.u,at:c.at}})}),
    cd:G.cd,deckN:G.deck.length,top:G.disc.length?G.disc[G.disc.length-1]:-1,evc:G.evc,wwc:G.wwc,dir:G.dir,turnNo:G.turnNo,bangs:G.bangs,cuff:G.cuff[seat],
    pr:G.pr?{t:G.pr.t,who:G.pr.who,src:G.pr.src,need:G.pr.need,n:G.pr.n,other:G.pr.other,cs:G.pr.cs,keep:G.pr.keep}:null,
    st:G.st.length?G.st[G.st.length-1]:null,storeCs:(G.pr&&G.pr.t==='store')?G.st[G.st.length-1].cs:null,
    cand:cands(G,seat),barAvail:(G.pr&&G.pr.t==='shot'&&G.pr.who===seat&&G.st.length)?Math.max(0,barrels(G,seat)-(G.st[G.st.length-1].bar||0)):0,over:G.over,res:G.res,ev:G.ev.slice(-30),must:G.must,used:G.used,kingSeat:G.kingSeat,evLeft:G.evDeck.length};
}
function cands(G,seat){if(!G.pr||G.pr.who!==seat)return [];var t=G.pr.t;if(t==='shot'||t==='roul')return missLike(G,seat);if(t==='ind'||t==='duel')return bangLike(G,seat);if(t==='dying')return G.hand[seat].filter(function(u){return G.cd[u].k==='beer'});return []}
root.RBC={newGame:newGame,act:act,viewFor:viewFor,adv:adv,missLike:missLike,bangLike:bangLike,dist:dist,weaponRange:weaponRange,barrels:barrels,order:order,suitOf:suitOf,hasCh:hasCh,canBang:canBang,rng:rng32,nAlive:nAlive,alives:alives,inPlay:inPlay,flip:flip,chDef:chDef,eff:eff};
if(typeof module!=='undefined')module.exports=root.RBC;
})(typeof window!=='undefined'?window:globalThis);
