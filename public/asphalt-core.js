/* Asphalt & Strom – Regelkern (Aufbau-Handelsspiel auf Sechsecken, hostautoritativ). Eigene Namen, freie Regelmechanik. */
(function(root){
'use strict';
var RES=['o','s','st','b','d'],COM=['k1','k2','k3'],ALL=RES.concat(COM),COMOF={o:'k1',st:'k2',d:'k3'};
var RN={o:'Öl',s:'Strom',st:'Stahl',b:'Beton',d:'Daten',k1:'Treibstoff',k2:'Maschinen',k3:'Lizenzen'},RI={o:'🛢️',s:'⚡',st:'🔩',b:'🧱',d:'💾',k1:'⛽',k2:'⚙️',k3:'📜'};
var COST={ship:{st:1,d:1},hw:{st:1,b:1},stn:{st:1,b:1,s:1,d:1},plant:{s:2,o:3},dev:{s:1,d:1,o:1}};
var DEVN={kn:'Inspektion',vp:'Forschung',rb:'Schnellbau',yp:'Patent',mo:'Marktmacht'};
function rng(a){return function(){a|=0;a=a+0x6D2B79F5|0;var t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function shuf(a,r){for(var i=a.length-1;i>0;i--){var j=Math.floor(r()*(i+1)),t=a[i];a[i]=a[j];a[j]=t}return a}
var PIPS={2:1,3:2,4:3,5:4,6:5,8:5,9:4,10:3,11:2,12:1};
/* ---------- Brett ---------- */
function mkBoard(ext,r){
  var rows=ext?[3,4,5,6,5,4,3]:[3,4,5,4,3],W=Math.sqrt(3),hx=[],vt=[],ed=[],vk={},ek={};
  rows.forEach(function(c,i){for(var j=0;j<c;j++)hx.push({x:(j-(c-1)/2)*W,y:(i-(rows.length-1)/2)*1.5,t:null,n:0,v:[]})});
  function vid(x,y){var k=Math.round(x*1000)+','+Math.round(y*1000);if(vk[k]===undefined){vk[k]=vt.length;vt.push({x:x,y:y,h:[],a:[],e:[],port:null})}return vk[k]}
  hx.forEach(function(h,hi){for(var k=0;k<6;k++){var an=(-90+60*k)*Math.PI/180,v=vid(h.x+Math.cos(an),h.y+Math.sin(an));h.v.push(v);if(vt[v].h.indexOf(hi)<0)vt[v].h.push(hi)}});
  hx.forEach(function(h,hi){for(var k=0;k<6;k++){
    var a=h.v[k],b=h.v[(k+1)%6],key=Math.min(a,b)+'-'+Math.max(a,b),ei=ek[key];
    if(ei===undefined){ei=ed.length;ek[key]=ei;ed.push({a:a,b:b,h:[],port:null});vt[a].e.push(ei);vt[b].e.push(ei);if(vt[a].a.indexOf(b)<0)vt[a].a.push(b);if(vt[b].a.indexOf(a)<0)vt[b].a.push(a)}
    ed[ei].h.push(hi)}});
  /* Gelände */
  var cnt=ext?[6,6,6,5,5,2]:[4,4,4,3,3,1],keys=['st','s','d','b','o','w'],pool=[];
  keys.forEach(function(k,i){for(var q=0;q<cnt[i];q++)pool.push(k)});
  var nums=ext?[2,2,3,3,3,4,4,4,5,5,5,6,6,6,8,8,8,9,9,9,10,10,10,11,11,11,12,12]:[2,3,3,4,4,5,5,6,6,8,8,9,9,10,10,11,11,12];
  var adj=hx.map(function(h,i){var o=[];hx.forEach(function(g,j){if(i!==j&&Math.hypot(h.x-g.x,h.y-g.y)<1.8)o.push(j)});return o});
  for(var tries=0;tries<800;tries++){
    shuf(pool,r);var nn=shuf(nums.slice(),r),ni=0,ok=true;
    hx.forEach(function(h,i){h.t=pool[i];h.n=h.t==='w'?0:nn[ni++]});
    for(var i=0;i<hx.length&&ok;i++)if(hx[i].n===6||hx[i].n===8)adj[i].forEach(function(j){if(hx[j].n===6||hx[j].n===8)ok=false});
    if(ok)break;
  }
  /* Häfen */
  var coast=[];ed.forEach(function(e,i){if(e.h.length===1)coast.push(i)});
  coast.sort(function(p,q){var A=ed[p],B=ed[q];return Math.atan2((vt[A.a].y+vt[A.b].y)/2,(vt[A.a].x+vt[A.b].x)/2)-Math.atan2((vt[B.a].y+vt[B.b].y)/2,(vt[B.a].x+vt[B.b].x)/2)});
  var P=ext?11:9,types=shuf(['o','s','st','b','d'].concat(ext?['3','3','3','3','3','3']:['3','3','3','3']),r),ports=[];
  for(var i2=0;i2<P;i2++){var e=coast[Math.floor(i2*coast.length/P)];ed[e].port=types[i2];vt[ed[e].a].port=types[i2];vt[ed[e].b].port=types[i2];ports.push(e)}
  var des=[];hx.forEach(function(h,i){if(h.t==='w')des.push(i)});
  landFlags(hx,vt,ed);vt.forEach(function(v){v.isl=0});
  return {hx:hx,vt:vt,ed:ed,adj:adj,ports:ports,rob:des[0],pir:-1,sea:false};
}

function landFlags(hx,vt,ed){
  vt.forEach(function(v){v.land=v.h.some(function(h){return hx[h].t!=='sea'})});
  ed.forEach(function(e){var l=0,s=e.h.length<2?1:0;e.h.forEach(function(h){if(hx[h].t==='sea')s=1;else l++});e.lnd=l;e.sea=s>0})
}
function islands(hx,adj){
  var id=hx.map(function(){return -1}),n=0,order=[];
  hx.forEach(function(h,i){if(h.t==='sea'||id[i]>=0)return;var st=[i],cnt=0;id[i]=n;while(st.length){var a=st.pop();cnt++;adj[a].forEach(function(b){if(hx[b].t!=='sea'&&id[b]<0){id[b]=n;st.push(b)}})}order.push({id:n,size:cnt});n++});
  return id;
}
function mkSeaBoard(np,r){
  var ext=np>4,rows=ext?[6,7,8,9,8,7,6]:[5,6,7,8,7,6,5],W=Math.sqrt(3),hx=[],vt=[],ed=[],vk={},ek={};
  rows.forEach(function(c,i){for(var j=0;j<c;j++)hx.push({x:(j-(c-1)/2)*W,y:(i-(rows.length-1)/2)*1.5,t:'sea',n:0,v:[]})});
  function vid(x,y){var k=Math.round(x*1000)+','+Math.round(y*1000);if(vk[k]===undefined){vk[k]=vt.length;vt.push({x:x,y:y,h:[],a:[],e:[],port:null})}return vk[k]}
  hx.forEach(function(h,hi){for(var k=0;k<6;k++){var an=(-90+60*k)*Math.PI/180,v=vid(h.x+Math.cos(an),h.y+Math.sin(an));h.v.push(v);if(vt[v].h.indexOf(hi)<0)vt[v].h.push(hi)}});
  hx.forEach(function(h,hi){for(var k=0;k<6;k++){
    var a=h.v[k],b=h.v[(k+1)%6],key=Math.min(a,b)+'-'+Math.max(a,b),ei=ek[key];
    if(ei===undefined){ei=ed.length;ek[key]=ei;ed.push({a:a,b:b,h:[],port:null});vt[a].e.push(ei);vt[b].e.push(ei);if(vt[a].a.indexOf(b)<0)vt[a].a.push(b);if(vt[b].a.indexOf(a)<0)vt[b].a.push(a)}
    ed[ei].h.push(hi)}});
  var adj=hx.map(function(h,i){var o=[];hx.forEach(function(g,j){if(i!==j&&Math.hypot(h.x-g.x,h.y-g.y)<1.8)o.push(j)});return o});
  var H=hx.length,ring=hx.map(function(h,i){return adj[i].length<6});
  var land=[],owner=hx.map(function(){return -1});
  /* Hauptinsel */
  var mainSize=ext?18:13,cand=[];hx.forEach(function(h,i){if(!ring[i]&&Math.hypot(h.x,h.y)<2.6)cand.push(i)});
  var s0=cand[Math.floor(r()*cand.length)];owner[s0]=0;land.push(s0);
  while(land.length<mainSize){
    var fr=[];land.forEach(function(a){adj[a].forEach(function(b){if(owner[b]<0&&!ring[b]&&fr.indexOf(b)<0)fr.push(b)})});
    if(!fr.length)break;var pick=fr[Math.floor(r()*fr.length)];owner[pick]=0;land.push(pick)}
  /* Nebeninseln */
  var nIs=ext?6:5,isl=1,tries=0;
  function touches(i,id){return adj[i].some(function(b){return owner[b]>=0&&owner[b]!==id})}
  while(isl<=nIs&&tries++<400){
    var seeds=[];hx.forEach(function(h,i){if(owner[i]<0&&adj[i].length>=4&&!adj[i].some(function(b){return owner[b]>=0}))seeds.push(i)});
    if(!seeds.length)break;var sd=seeds[Math.floor(r()*seeds.length)],sz=2+Math.floor(r()*3),mine=[sd];owner[sd]=isl;
    for(var g=0;g<30&&mine.length<sz;g++){
      var fr2=[];mine.forEach(function(a){adj[a].forEach(function(b){if(owner[b]<0&&!touches(b,isl)&&fr2.indexOf(b)<0&&!(isl>0&&adj[b].length<4))fr2.push(b)})});
      if(!fr2.length)break;var pk=fr2[Math.floor(r()*fr2.length)];owner[pk]=isl;mine.push(pk)}
    isl++;
  }
  /* Gelände */
  var landIdx=[];hx.forEach(function(h,i){if(owner[i]>=0)landIdx.push(i)});
  var keys=['st','s','d','b','o'],pool=[];while(pool.length<landIdx.length+5)shuf(keys.slice(),r).forEach(function(k){pool.push(k)});shuf(pool,r);
  landIdx.forEach(function(i,q){hx[i].t=pool[q]});
  var mainL=landIdx.filter(function(i){return owner[i]===0});hx[mainL[Math.floor(r()*mainL.length)]].t='w';
  /* Gold auf Nebeninseln */
  var gold=0;for(var id=1;id<isl&&gold<(ext?3:2);id++){var il=landIdx.filter(function(i){return owner[i]===id});if(il.length>=2){hx[il[Math.floor(r()*il.length)]].t='g';gold++}}
  if(!gold){var sm=landIdx.filter(function(i){return owner[i]>0});if(sm.length)hx[sm[Math.floor(r()*sm.length)]].t='g'}
  var numPool=[2,3,3,4,4,5,5,6,6,8,8,9,9,10,10,11,11,12],nums=[];var need=landIdx.filter(function(i){return hx[i].t!=='w'}).length;
  while(nums.length<need)shuf(numPool.slice(),r).forEach(function(n){nums.push(n)});
  for(var tr=0;tr<800;tr++){
    shuf(nums,r);var ni=0,ok=true;landIdx.forEach(function(i){hx[i].n=hx[i].t==='w'?0:nums[ni++]});
    for(var q2=0;q2<landIdx.length&&ok;q2++){var i2=landIdx[q2];if(hx[i2].n===6||hx[i2].n===8)adj[i2].forEach(function(j){if(hx[j].n===6||hx[j].n===8)ok=false})}
    if(ok)break}
  landFlags(hx,vt,ed);
  vt.forEach(function(v){v.isl=-1;v.h.forEach(function(h){if(owner[h]>=0)v.isl=owner[h]})});
  /* Häfen an Küstenkanten */
  var coast=[];ed.forEach(function(e,i){if(e.lnd>0&&e.sea)coast.push(i)});shuf(coast,r);
  var P=ext?11:9,types=shuf(['o','s','st','b','d'].concat(ext?['3','3','3','3','3','3']:['3','3','3','3']),r),ports=[],used={};
  coast.forEach(function(ei){if(ports.length>=P)return;var E=ed[ei];if(used[E.a]||used[E.b])return;
    /* Nachbar-Eckpunkte ebenfalls frei halten */
    var bad=false;vt[E.a].a.concat(vt[E.b].a).forEach(function(w){if(vt[w].port)bad=true});if(bad)return;
    E.port=types[ports.length];vt[E.a].port=E.port;vt[E.b].port=E.port;used[E.a]=used[E.b]=1;ports.push(ei)});
  var des=-1;hx.forEach(function(h,i){if(h.t==='w')des=i});
  var seas=[];hx.forEach(function(h,i){if(h.t==='sea'&&ring[i]===false)seas.push(i)});
  return {hx:hx,vt:vt,ed:ed,adj:adj,ports:ports,rob:des,pir:seas[Math.floor(r()*seas.length)],sea:true};
}
/* ---------- Spielstart ---------- */
function newGame(seats,names,seed,sea,ck){
  var np=seats.length,r=rng(seed||(Date.now()&0xfffffff)),ext=np>4,B=sea?mkSeaBoard(np,r):mkBoard(ext,r),i;
  var deck=[];for(i=0;i<14;i++)deck.push('kn');for(i=0;i<5;i++)deck.push('vp');['rb','rb','yp','yp','mo','mo'].forEach(function(x){deck.push(x)});shuf(deck,r);
  var G={n:np,ext:ext,seats:seats,names:names,rng:r,hx:B.hx,vt:B.vt,ed:B.ed,adj:B.adj,ports:B.ports,rob:B.rob,
    road:B.ed.map(function(){return -1}),kind:B.ed.map(function(){return 0}),shipAt:B.ed.map(function(){return 0}),sea:!!B.sea,pir:B.pir,target:B.sea?(ck?14:12):(ck?13:10),ck:!!ck,kv:B.vt.map(function(){return null}),threat:0,metro:[-1,-1,-1],metV:[-1,-1,-1],metQ:null,goldQ:[],moved:false,bld:B.vt.map(function(){return null}),bank:{o:19,s:19,st:19,b:19,d:19,k1:12,k2:12,k3:12},
    pl:[],deck:deck,cur:0,ph:'setup',turnNo:0,dice:[0,0],setup:{i:0,need:'stn',last:-1},order:[],offer:null,disc:{},lr:-1,la:-1,lrLen:0,
    devPlayed:false,rbLeft:0,retPh:'main',steal:null,sbp:null,ev:[],evId:0,over:false,winner:-1,log:[]};
  for(i=0;i<np;i++)G.pl.push({def:0,trk:[0,0,0],res:{o:0,s:0,st:0,b:0,d:0,k1:0,k2:0,k3:0},dev:[],kn:0,hw:15,stn:5,plant:4,road:0,ships:B.sea?15:0,bonus:0,isl:{}});
  for(i=0;i<np;i++)G.order.push(i);for(i=np-1;i>=0;i--)G.order.push(i);
  G.cur=G.order[0];
  return G;
}
function push(G,e){e.id=++G.evId;G.ev.push(e);if(G.ev.length>40)G.ev.shift()}
function nres(G,p){var t=0;ALL.forEach(function(k){t+=G.pl[p].res[k]});return t}
function has(G,p,c){for(var k in c)if((G.pl[p].res[k]||0)<c[k])return false;return true}
function pay(G,p,c){for(var k in c){G.pl[p].res[k]-=c[k];G.bank[k]+=c[k]}}
function gain(G,p,k,n){G.pl[p].res[k]+=n;G.bank[k]-=n}
/* ---------- Bauplätze ---------- */
function vOcc(G,v){return G.bld[v]}
function canStn(G,p,v,setup){
  if(G.bld[v]||(G.kv&&G.kv[v]))return false;var vt=G.vt[v];if(!vt.land)return false;if(G.sea&&G.ph==='setup'&&vt.isl!==0)return false;
  for(var i=0;i<vt.a.length;i++)if(G.bld[vt.a[i]])return false;
  if(setup)return true;
  for(var j=0;j<vt.e.length;j++)if(G.road[vt.e[j]]===p)return true;
  return false;
}
function canHw(G,p,e,setup){
  if(G.road[e]>=0)return false;var E=G.ed[e];if(E.lnd<1)return false;
  if(setup)return E.a===G.setup.last||E.b===G.setup.last;
  return linked(G,p,E.a,e)||linked(G,p,E.b,e);
}
function linked(G,p,v,e){
  var b=G.bld[v];if(b&&b[0]===p)return true;if(b)return false;
  var vt=G.vt[v];for(var i=0;i<vt.e.length;i++)if(vt.e[i]!==e&&G.road[vt.e[i]]===p&&!G.kind[vt.e[i]])return true;return false;
}
function shipLinked(G,p,v,e){
  var b=G.bld[v];if(b&&b[0]===p)return true;if(b)return false;
  var vt=G.vt[v];for(var i=0;i<vt.e.length;i++)if(vt.e[i]!==e&&G.road[vt.e[i]]===p&&G.kind[vt.e[i]]===1)return true;return false;
}
function canShip(G,p,e){
  if(!G.sea||G.road[e]>=0)return false;var E=G.ed[e];if(!E.sea)return false;
  if(G.pir>=0&&E.h.indexOf(G.pir)>=0)return false;
  return shipLinked(G,p,E.a,e)||shipLinked(G,p,E.b,e);
}
function legalShip(G,p){var o=[];for(var e=0;e<G.ed.length;e++)if(canShip(G,p,e))o.push(e);return o}
/* Fähren: offen = ein Ende ohne weitere eigene Fähre und ohne eigenes Gebäude */
function shipOpen(G,p,e){
  var E=G.ed[e];
  function endFree(v){var b=G.bld[v];if(b&&b[0]===p)return false;var vt=G.vt[v];for(var i=0;i<vt.e.length;i++)if(vt.e[i]!==e&&G.road[vt.e[i]]===p&&G.kind[vt.e[i]]===1)return false;return true}
  return endFree(E.a)||endFree(E.b);
}
function movableShips(G,p){var o=[];if(G.moved)return o;for(var e=0;e<G.ed.length;e++)if(G.road[e]===p&&G.kind[e]===1&&G.shipAt[e]<G.turnNo&&shipOpen(G,p,e)&&!(G.pir>=0&&G.ed[e].h.indexOf(G.pir)>=0))o.push(e);return o}
function shipTargets(G,p,from){var old=G.road[from];G.road[from]=-1;var o=legalShip(G,p).filter(function(e){return e!==from});G.road[from]=old;return o}
function legalStn(G,p,setup){var o=[];for(var v=0;v<G.vt.length;v++)if(canStn(G,p,v,setup))o.push(v);return o}
function legalHw(G,p,setup){var o=[];for(var e=0;e<G.ed.length;e++)if(canHw(G,p,e,setup))o.push(e);return o}
function legalPlant(G,p){var o=[];for(var v=0;v<G.vt.length;v++)if(G.bld[v]&&G.bld[v][0]===p&&G.bld[v][1]===0)o.push(v);return o}
/* ---------- Wertungen ---------- */
function roadLen(G,p){
  var best=0;
  function dfs(v,used,len,lk){
    if(len>best)best=len;
    var b=G.bld[v];if(b&&b[0]!==p&&len>0)return;
    G.vt[v].e.forEach(function(e){if(G.road[e]!==p||used[e])return;
      var k=G.kind[e];if(len>0&&k!==lk&&!(b&&b[0]===p))return;
      used[e]=1;var E=G.ed[e];dfs(E.a===v?E.b:E.a,used,len+1,k);used[e]=0});
  }
  for(var e=0;e<G.ed.length;e++)if(G.road[e]===p){var E=G.ed[e];dfs(E.a,{},0,-1);dfs(E.b,{},0,-1)}
  return best;
}
function updAwards(G){
  var L=[],i,mx=0;for(i=0;i<G.n;i++){L.push(roadLen(G,i));G.pl[i].road=L[i];if(L[i]>mx)mx=L[i]}
  var old=G.lr;
  if(mx>=5){
    var top=[];L.forEach(function(l,i){if(l===mx)top.push(i)});
    if(G.lr>=0&&L[G.lr]===mx){}
    else if(top.length===1)G.lr=top[0];
    else G.lr=-1;
  }else G.lr=-1;
  if(G.lr!==old&&G.lr>=0)push(G,{t:'lr',p:G.lr});
  var oa=G.la,mk=0;for(i=0;i<G.n;i++)if(G.pl[i].kn>mk)mk=G.pl[i].kn;
  if(mk>=3&&!(G.la>=0&&G.pl[G.la].kn===mk)){for(i=0;i<G.n;i++)if(G.pl[i].kn===mk&&G.la!==i){G.la=i;break}}
  if(G.la!==oa&&G.la>=0)push(G,{t:'la',p:G.la});
}
function vpPub(G,p){
  var v=0;for(var i=0;i<G.vt.length;i++){var b=G.bld[i];if(b&&b[0]===p)v+=b[1]===1?2:1}
  if(G.lr===p)v+=2;if(G.la===p)v+=2;if(G.ck)for(var mm=0;mm<3;mm++)if(G.metro[mm]===p)v+=2;return v+G.pl[p].bonus+(G.pl[p].def||0);
}
function vpAll(G,p){return vpPub(G,p)+G.pl[p].dev.filter(function(d){return d.t==='vp'}).length}
function checkWin(G){
  if(G.over||G.ph==='setup')return;
  if(vpAll(G,G.cur)>=G.target){G.over=true;G.winner=G.cur;push(G,{t:'win',p:G.cur})}
}
/* ---------- Häfen / Bank ---------- */
function rate(G,p,k){
  var r=4;for(var v=0;v<G.vt.length;v++){var b=G.bld[v];if(b&&b[0]===p){var pt=G.vt[v].port;if(pt==='3')r=Math.min(r,3);else if(pt===k)r=2}}
  return r;
}
/* ---------- Würfeln / Ertrag ---------- */
function produce(G,sum){
  var gains={},need={};
  G.hx.forEach(function(h,hi){
    if(h.n!==sum||G.rob===hi||h.t==='w')return;
    h.v.forEach(function(v){var b=G.bld[v];if(!b)return;var cm=G.ck&&b[1]===1&&COMOF[h.t],amt=b[1]===1?(cm?1:2):1;need[b[0]]=need[b[0]]||{};need[b[0]][h.t]=(need[b[0]][h.t]||0)+amt;if(cm)need[b[0]][cm]=(need[b[0]][cm]||0)+1})});
  var gq={};
  G.hx.forEach(function(h,hi){
    if(h.n!==sum||G.rob===hi||h.t!=='g')return;
    h.v.forEach(function(v){var b=G.bld[v];if(!b)return;gq[b[0]]=(gq[b[0]]||0)+(b[1]===1?2:1)})});
  G.goldQ=[];for(var gp in gq)G.goldQ.push({p:+gp,n:gq[gp]});
  ALL.forEach(function(k){
    var who=[],tot=0;for(var p in need)if(need[p][k]){who.push(+p);tot+=need[p][k]}
    if(!who.length)return;
    if(tot<=G.bank[k]||who.length===1){who.forEach(function(p){var n=Math.min(need[p][k],G.bank[k]);if(n>0){gain(G,p,k,n);gains[p]=gains[p]||{};gains[p][k]=n}})}
  });
  return gains;
}
var KC={kbuild:{st:1,o:1},kup:{st:1,o:1},kact:{d:1}};
function legalKnight(G,p){var o=[];for(var v=0;v<G.vt.length;v++){if(G.bld[v]||G.kv[v])continue;if(G.sea&&!G.vt[v].land)continue;
  if(G.vt[v].e.some(function(e){return G.road[e]===p&&G.kind[e]!==1}))o.push(v)}return o}
function kcount(G,p,l){var n=0;G.kv.forEach(function(k){if(k&&k[0]===p&&k[1]===l)n++});return n}
function vpips(G,v){var s=0;G.vt[v].h.forEach(function(h){s+=PIPS[G.hx[h].n]||0});return s}
function threatStep(G,ev){
  if(!G.ck||ev<0||ev>2)return;
  G.threat++;push(G,{t:'thr',n:G.threat});
  if(G.threat<7)return;
  var str=0,act=G.pl.map(function(){return 0}),def=0;
  G.bld.forEach(function(b){if(b&&b[1]===1)str++});
  G.kv.forEach(function(k){if(k&&k[2]){act[k[0]]+=k[1];def+=k[1]}});
  if(def>=str){
    var mx=Math.max.apply(null,act),w=[];act.forEach(function(x,i){if(x===mx&&mx>0)w.push(i)});
    if(w.length===1)G.pl[w[0]].def++;
    push(G,{t:'defw',str:str,def:def,w:w.length===1?w[0]:-1});
  }else{
    var cand=[];G.pl.forEach(function(P,i){var has=false;G.bld.forEach(function(b,v){if(b&&b[0]===i&&b[1]===1&&G.metV.indexOf(v)<0)has=true});if(has)cand.push(i)});
    var mn=Math.min.apply(null,cand.map(function(i){return act[i]})),lost=[];
    cand.forEach(function(i){if(act[i]!==mn)return;
      var bv=-1,bp=1e9;G.bld.forEach(function(b,v){if(b&&b[0]===i&&b[1]===1&&G.metV.indexOf(v)<0){var s=vpips(G,v);if(s<bp){bp=s;bv=v}}});
      if(bv>=0&&G.pl[i].stn>0){G.bld[bv]=[i,0];G.pl[i].plant++;G.pl[i].stn--;lost.push({p:i,v:bv})}});
    push(G,{t:'lose',str:str,def:def,lost:lost});
  }
  G.kv.forEach(function(k){if(k)k[2]=0});G.threat=0;
}
function doRoll(G,p){
  var a=1+Math.floor(G.rng()*6),b=1+Math.floor(G.rng()*6),s=a+b;G.dice=[a,b];
  var ev6=G.ck?Math.floor(G.rng()*6):-1,e={t:'roll',p:p,d:[a,b],hx:[],gain:{},ev:ev6};
  if(s===7){
    push(G,e);G.disc={};for(var i=0;i<G.n;i++){var n=nres(G,i);if(n>7)G.disc[i]=Math.floor(n/2)}
    G.retPh='main';G.ph=Object.keys(G.disc).length?'discard':'robber';threatStep(G,ev6);return;
  }
  e.gain=produce(G,s);G.hx.forEach(function(h,hi){if(h.n===s)e.hx.push(hi)});push(G,e);G.ph=G.goldQ.length?'gold':'main';threatStep(G,ev6);
}
/* ---------- Aktionen ---------- */
function nextVictims(G,h,p){
  var o=[];G.hx[h].v.forEach(function(v){var b=G.bld[v];if(b&&b[0]!==p&&nres(G,b[0])>0&&o.indexOf(b[0])<0)o.push(b[0])});return o;
}
function shipVictims(G,h,p){var o=[];G.ed.forEach(function(E,e){if(E.h.indexOf(h)>=0&&G.road[e]>=0&&G.kind[e]===1){var q=G.road[e];if(q!==p&&nres(G,q)>0&&o.indexOf(q)<0)o.push(q)}});return o}
function stealFrom(G,p,q){
  var bag=[];ALL.forEach(function(k){for(var i=0;i<G.pl[q].res[k];i++)bag.push(k)});
  if(!bag.length)return;var k=bag[Math.floor(G.rng()*bag.length)];G.pl[q].res[k]--;G.pl[p].res[k]++;push(G,{t:'steal',p:p,q:q,k:k});
}
function afterRobber(G){G.ph=G.retPh||'main';G.steal=null}
function canBuildNow(G,p){return (G.ph==='main'&&p===G.cur)||(G.ph==='sbp'&&G.sbp&&p===G.sbp.list[G.sbp.i])}
function act(G,p,a){
  if(G.over)return {err:'Spiel beendet'};
  var P=G.pl[p],ph=G.ph,k;
  var err=function(t){return {err:t}};
  if(a.a==='chat')return {};
  /* Aufbau */
  if(ph==='setup'){
    if(p!==G.cur)return err('Nicht dein Zug');
    var S=G.setup;
    if(S.need==='stn'&&a.a==='stn'){
      if(!canStn(G,p,a.v,true))return err('Hier nicht möglich');
      G.bld[a.v]=[p,0];P.stn--;S.last=a.v;S.need='hw';P.isl[G.vt[a.v].isl]=1;
      if(S.i>=G.n){var gs={};G.vt[a.v].h.forEach(function(h){var t=G.hx[h].t;if(t!=='w'&&G.bank[t]>0){gain(G,p,t,1);gs[t]=(gs[t]||0)+1}});push(G,{t:'setupgain',p:p,gain:gs})}
      push(G,{t:'stn',p:p,v:a.v});return {ok:1}
    }
    if(S.need==='hw'&&a.a==='hw'){
      if(!canHw(G,p,a.e,true))return err('Hier nicht möglich');
      G.road[a.e]=p;P.hw--;push(G,{t:'hw',p:p,e:a.e});
      S.i++;S.need='stn';S.last=-1;
      if(S.i>=G.order.length){G.ph='roll';G.cur=0;G.turnNo=1;push(G,{t:'turn',p:0})}else G.cur=G.order[S.i];
      updAwards(G);return {ok:1}
    }
    return err('Jetzt: '+(S.need==='stn'?'Station':'Highway')+' setzen');
  }
  /* Antworten auf Angebote (jederzeit im Hauptzug) */
  if(a.a==='respond'){
    if(!G.offer||p===G.offer.from)return err('Kein Angebot');
    if(G.offer.resp[p]!==undefined&&G.offer.resp[p]!==null&&false)return err('Schon geantwortet');
    G.offer.resp[p]=!!a.ok;return {ok:1}
  }
  if(ph==='discard'){
    if(a.a!=='discard')return err('Erst Karten abwerfen');
    var need=G.disc[p];if(!need)return err('Du musst nichts abwerfen');
    var tot=0,c=a.res||{};for(k in c){if(ALL.indexOf(k)<0||c[k]<0||c[k]>P.res[k])return err('Ungültig');tot+=c[k]}
    if(tot!==need)return err('Genau '+need+' Karten abwerfen');
    for(k in c){P.res[k]-=c[k];G.bank[k]+=c[k]}
    delete G.disc[p];push(G,{t:'disc',p:p,n:need});
    if(!Object.keys(G.disc).length)G.ph='robber';
    return {ok:1}
  }
  if(ph==='gold'){
    if(a.a!=='gold')return err('Goldader: Rohstoff wählen');
    var gi=-1;G.goldQ.forEach(function(g,i){if(g.p===p)gi=i});if(gi<0)return err('Du bekommst kein Gold');
    var gn=G.goldQ[gi].n,rs=a.r||[],bk2={};
    var avail=0;RES.forEach(function(k){avail+=G.bank[k]});gn=Math.min(gn,avail);
    if(rs.length!==gn||rs.some(function(x){return RES.indexOf(x)<0}))return err('Wähle '+gn+' Rohstoff(e)');
    rs.forEach(function(x){bk2[x]=(bk2[x]||0)+1});for(k in bk2)if(G.bank[k]<bk2[k])return err('Bank hat nicht genug '+RN[k]);
    rs.forEach(function(x){gain(G,p,x,1)});push(G,{t:'gold',p:p,r:rs});G.goldQ.splice(gi,1);
    if(!G.goldQ.length)G.ph='main';return {ok:1}
  }
  if(ph==='metro'){
    if(a.a!=='metro'||p!==G.metQ.p)return err('Wähle ein Kraftwerk für die Großstation');
    var mb=G.bld[a.v];if(!mb||mb[0]!==p||mb[1]!==1||G.metV.indexOf(a.v)>=0)return err('Dort nicht möglich');
    var mt=G.metQ.t;G.metro[mt]=p;G.metV[mt]=a.v;push(G,{t:'metro',p:p,k:mt});G.ph='main';G.metQ=null;checkWin(G);return {ok:1}
  }
  if(ph==='robber'){
    if(p!==G.cur||a.a!=='rob')return err('Stromausfall verlegen');
    if(!(a.h>=0&&a.h<G.hx.length)||a.h===G.rob||a.h===G.pir)return err('Anderes Feld wählen');
    var isSea=G.hx[a.h].t==='sea';if(isSea&&!G.sea)return err('Kein Meer');
    if(isSea)G.pir=a.h;else G.rob=a.h;push(G,{t:isSea?'pir':'rob',p:p,h:a.h});
    var vic=isSea?shipVictims(G,a.h,p):nextVictims(G,a.h,p);
    if(!vic.length)afterRobber(G);
    else if(vic.length===1){stealFrom(G,p,vic[0]);afterRobber(G)}
    else{G.steal=vic;G.ph='steal'}
    return {ok:1}
  }
  if(ph==='steal'){
    if(p!==G.cur||a.a!=='steal'||G.steal.indexOf(a.q)<0)return err('Opfer wählen');
    stealFrom(G,p,a.q);afterRobber(G);return {ok:1}
  }
  if(ph==='roll'){
    if(p!==G.cur)return err('Nicht dein Zug');
    if(a.a==='roll'){doRoll(G,p);return {ok:1}}
    if(a.a==='dev'&&a.t==='kn')return playDev(G,p,a);
    return err('Erst würfeln')
  }
  if(ph==='rb'){
    if(p!==G.cur)return err('Nicht dein Zug');
    if(a.a==='hw'){
      if(P.hw<=0||!canHw(G,p,a.e,false))return err('Hier nicht möglich');
      G.road[a.e]=p;P.hw--;G.rbLeft--;push(G,{t:'hw',p:p,e:a.e});updAwards(G);
      if(G.rbLeft<=0||P.hw<=0||!legalHw(G,p,false).length)G.ph='main';
      checkWin(G);return {ok:1}
    }
    if(a.a==='rbdone'){G.ph='main';return {ok:1}}
    return err('Highway setzen')
  }
  if(ph==='yp'){
    if(p!==G.cur||a.a!=='yp')return err('Zwei Rohstoffe wählen');
    var r=a.r||[];if(r.length!==2||r.some(function(x){return RES.indexOf(x)<0}))return err('Zwei Rohstoffe');
    var bk={};r.forEach(function(x){bk[x]=(bk[x]||0)+1});for(k in bk)if(G.bank[k]<bk[k])return err('Bank hat nicht genug '+RN[k]);
    r.forEach(function(x){gain(G,p,x,1)});push(G,{t:'yp',p:p,r:r});G.ph='main';return {ok:1}
  }
  if(ph==='mo'){
    if(p!==G.cur||a.a!=='mo'||RES.indexOf(a.r)<0)return err('Rohstoff wählen');
    var tot2=0;for(var q=0;q<G.n;q++)if(q!==p){var n=G.pl[q].res[a.r];G.pl[q].res[a.r]=0;P.res[a.r]+=n;tot2+=n}
    push(G,{t:'mo',p:p,r:a.r,n:tot2});G.ph='main';return {ok:1}
  }
  if(ph==='sbp'){
    var cp=G.sbp.list[G.sbp.i];
    if(p!==cp)return err('Sonderbauphase: '+G.names[cp]+' ist dran');
    if(a.a==='sdone'){G.sbp.i++;if(G.sbp.i>=G.sbp.list.length)nextTurn(G);return {ok:1}}
    return build(G,p,a);
  }
  /* Hauptphase */
  if(ph==='main'){
    if(a.a==='offer'||a.a==='cancel'||a.a==='accept'||a.a==='bank'||a.a==='dev'||a.a==='end'||a.a==='hw'||a.a==='stn'||a.a==='plant'||a.a==='buydev'||a.a==='ship'||a.a==='mship'||a.a==='upg'||a.a==='kbuild'||a.a==='kup'||a.a==='kact'){
      if(p!==G.cur)return err('Nicht dein Zug');
    }
    if(a.a==='offer'){
      var gv=a.give||{},wn=a.want||{},g1=0,w1=0;
      for(k in gv){if(ALL.indexOf(k)<0||gv[k]<0)return err('Ungültig');g1+=gv[k]}for(k in wn){if(ALL.indexOf(k)<0||wn[k]<0)return err('Ungültig');w1+=wn[k]}
      if(!g1||!w1)return err('Gib und verlange mindestens eine Karte');
      for(k in gv)if(gv[k]&&wn[k])return err('Nicht denselben Rohstoff tauschen');
      if(!has(G,p,gv))return err('Du hast nicht genug');
      G.offer={from:p,give:gv,want:wn,resp:{}};push(G,{t:'offer',p:p});return {ok:1}
    }
    if(a.a==='cancel'){G.offer=null;return {ok:1}}
    if(a.a==='accept'){
      var o=G.offer;if(!o||o.resp[a.with]!==true)return err('Niemand hat zugestimmt');
      var q2=a.with;if(!has(G,p,o.give)||!has(G,q2,o.want)){G.offer=null;return err('Tausch nicht mehr möglich')}
      for(k in o.give){P.res[k]-=o.give[k];G.pl[q2].res[k]+=o.give[k]}for(k in o.want){G.pl[q2].res[k]-=o.want[k];P.res[k]+=o.want[k]}
      push(G,{t:'trade',p:p,q:q2,give:o.give,want:o.want});G.offer=null;return {ok:1}
    }
    if(a.a==='bank'){
      if(ALL.indexOf(a.give)<0||ALL.indexOf(a.get)<0||a.give===a.get)return err('Ungültig');
      var rt=rate(G,p,a.give);if(P.res[a.give]<rt)return err('Du brauchst '+rt+' '+RN[a.give]);if(G.bank[a.get]<1)return err('Bank hat keinen '+RN[a.get]);
      P.res[a.give]-=rt;G.bank[a.give]+=rt;gain(G,p,a.get,1);push(G,{t:'bank',p:p,give:a.give,rt:rt,get:a.get});return {ok:1}
    }
    if(a.a==='upg'){
      if(!G.ck)return err('Nur im Netzausbau');var t=a.t;if(t!==0&&t!==1&&t!==2)return err('Ungültig');
      var L=P.trk[t];if(L>=5)return err('Schon auf der höchsten Stufe');
      var hasPl=false;for(var vv=0;vv<G.vt.length;vv++){var bb=G.bld[vv];if(bb&&bb[0]===p&&bb[1]===1)hasPl=true}
      if(!hasPl)return err('Du brauchst ein Kraftwerk');
      var ck=COM[t],cost=L+1;if(P.res[ck]<cost)return err('Du brauchst '+cost+' '+RN[ck]);
      P.res[ck]-=cost;G.bank[ck]+=cost;P.trk[t]=L+1;push(G,{t:'upg',p:p,k:t,l:L+1});
      if(L+1>=4){var ow=G.metro[t];if(ow<0||(ow!==p&&P.trk[t]>G.pl[ow].trk[t])){G.ph='metro';G.metQ={p:p,t:t}}}
      return {ok:1}
    }
    if(a.a==='kbuild'||a.a==='kup'||a.a==='kact'){
      if(!G.ck)return err('Nur im Netzausbau');var kc=KC[a.a],kn=G.kv[a.v];
      if(!has(G,p,kc))return err('Dir fehlen Rohstoffe');
      if(a.a==='kbuild'){if(legalKnight(G,p).indexOf(a.v)<0)return err('Dort nicht möglich');if(kcount(G,p,1)>=2)return err('Höchstens 2 einfache Wachen');G.kv[a.v]=[p,1,0]}
      else{if(!kn||kn[0]!==p)return err('Keine eigene Wache');
        if(a.a==='kup'){var nl=kn[1]+1;if(nl>3)return err('Schon die höchste Stufe');if(kcount(G,p,nl)>=2)return err('Höchstens 2 Wachen dieser Stufe');if(nl===3&&P.trk[1]<3)return err('Stufe 3 braucht Technik 3');kcount(G,p,kn[1]);kn[1]=nl}
        else{if(kn[2])return err('Schon aktiv');kn[2]=1}}
      pay(G,p,kc);push(G,{t:a.a,p:p,v:a.v});return {ok:1}
    }
    if(a.a==='dev')return playDev(G,p,a);
    if(a.a==='end'){
      if(G.offer)G.offer=null;
      if(G.ext){var l=[];for(var i=1;i<G.n;i++)l.push((p+i)%G.n);G.sbp={list:l,i:0};G.ph='sbp';push(G,{t:'sbp'})}
      else nextTurn(G);
      return {ok:1}
    }
    return build(G,p,a);
  }
  return err('Jetzt nicht möglich');
}
function build(G,p,a){
  var P=G.pl[p];
  if(a.a==='hw'){
    if(P.hw<=0)return {err:'Keine Highways mehr'};if(!has(G,p,COST.hw))return {err:'Rohstoffe fehlen'};if(!canHw(G,p,a.e,false))return {err:'Hier nicht möglich'};
    pay(G,p,COST.hw);G.road[a.e]=p;P.hw--;push(G,{t:'hw',p:p,e:a.e});updAwards(G);checkWin(G);return {ok:1}
  }
  if(a.a==='ship'){
    if(!G.sea)return {err:'Keine Fähren in diesem Spiel'};if(P.ships<=0)return {err:'Keine Fähren mehr'};if(!has(G,p,COST.ship))return {err:'Rohstoffe fehlen'};if(!canShip(G,p,a.e))return {err:'Hier nicht möglich'};
    pay(G,p,COST.ship);G.road[a.e]=p;G.kind[a.e]=1;G.shipAt[a.e]=G.turnNo;P.ships--;push(G,{t:'ship',p:p,e:a.e});updAwards(G);checkWin(G);return {ok:1}
  }
  if(a.a==='mship'){
    if(G.moved)return {err:'Nur eine Fähre pro Zug versetzen'};if(movableShips(G,p).indexOf(a.from)<0)return {err:'Diese Fähre kann nicht versetzt werden'};
    if(shipTargets(G,p,a.from).indexOf(a.to)<0)return {err:'Dorthin nicht möglich'};
    G.road[a.from]=-1;G.road[a.to]=p;G.kind[a.to]=1;G.shipAt[a.to]=G.turnNo;G.moved=true;push(G,{t:'mship',p:p,e:a.to});updAwards(G);return {ok:1}
  }
  if(a.a==='stn'){
    if(P.stn<=0)return {err:'Keine Stationen mehr'};if(!has(G,p,COST.stn))return {err:'Rohstoffe fehlen'};if(!canStn(G,p,a.v,false))return {err:'Hier nicht möglich'};
    pay(G,p,COST.stn);G.bld[a.v]=[p,0];P.stn--;push(G,{t:'stn',p:p,v:a.v});
    var isl=G.vt[a.v].isl;if(G.sea&&!P.isl[isl]){P.isl[isl]=1;P.bonus+=2;push(G,{t:'isl',p:p})}
    updAwards(G);checkWin(G);return {ok:1}
  }
  if(a.a==='plant'){
    var b=G.bld[a.v];if(!b||b[0]!==p||b[1]!==0)return {err:'Nur auf eigener Station'};if(P.plant<=0)return {err:'Keine Kraftwerke mehr'};if(!has(G,p,COST.plant))return {err:'Rohstoffe fehlen'};
    pay(G,p,COST.plant);G.bld[a.v]=[p,1];P.plant--;P.stn++;push(G,{t:'plant',p:p,v:a.v});checkWin(G);return {ok:1}
  }
  if(a.a==='buydev'){
    if(!G.deck.length)return {err:'Keine Karten mehr'};if(!has(G,p,COST.dev))return {err:'Rohstoffe fehlen'};
    pay(G,p,COST.dev);var d=G.deck.pop();P.dev.push({t:d,at:G.turnNo});push(G,{t:'buydev',p:p});checkWin(G);return {ok:1,card:d}
  }
  return {err:'Unbekannt'};
}
function playDev(G,p,a){
  var P=G.pl[p];if(G.devPlayed)return {err:'Nur eine Karte pro Zug'};
  var i=-1;P.dev.forEach(function(d,j){if(i<0&&d.t===a.t&&d.at<G.turnNo)i=j});
  if(i<0||a.t==='vp')return {err:'Karte nicht spielbar'};
  P.dev.splice(i,1);G.devPlayed=true;push(G,{t:'dev',p:p,c:a.t});
  if(a.t==='kn'){P.kn++;G.retPh=G.ph;G.ph='robber';updAwards(G)}
  else if(a.t==='rb'){G.rbLeft=2;if(P.hw>0&&legalHw(G,p,false).length)G.ph='rb'}
  else if(a.t==='yp')G.ph='yp';
  else if(a.t==='mo')G.ph='mo';
  return {ok:1}
}
function nextTurn(G){
  G.sbp=null;G.offer=null;G.devPlayed=false;G.moved=false;G.cur=(G.cur+1)%G.n;G.turnNo++;G.ph='roll';push(G,{t:'turn',p:G.cur});
}
/* Wer muss gerade etwas tun? (für Computerspieler) */
function todo(G){
  if(G.over)return [];
  if(G.ph==='discard')return Object.keys(G.disc).map(Number);
  if(G.ph==='gold')return G.goldQ.map(function(g){return g.p});
  if(G.ph==='sbp')return [G.sbp.list[G.sbp.i]];
  if(G.ph==='metro')return [G.metQ.p];
  var o=[];
  if(G.offer&&G.ph==='main')G.seats.forEach(function(s,i){if(i!==G.offer.from&&G.offer.resp[i]===undefined)o.push(i)});
  if(o.length)return o;
  return [G.cur];
}
/* ---------- Ansicht ---------- */
function boardOf(G){return {hx:G.hx.map(function(h){return {x:h.x,y:h.y,t:h.t,n:h.n,v:h.v}}),vt:G.vt.map(function(v){return {x:v.x,y:v.y,h:v.h,a:v.a,e:v.e,port:v.port,land:v.land,isl:v.isl}}),ed:G.ed.map(function(e){return {a:e.a,b:e.b,h:e.h,port:e.port,lnd:e.lnd,sea:e.sea}}),ports:G.ports,ext:G.ext,sea:G.sea}}
function viewFor(G,p){
  return {n:G.n,cur:G.cur,ph:G.ph,turnNo:G.turnNo,dice:G.dice,rob:G.rob,road:G.road,bld:G.bld,setup:G.setup,
    names:G.names,seats:G.seats,bank:G.bank,deckN:G.deck.length,kind:G.kind,shipAt:G.shipAt,sea:G.sea,pir:G.pir,target:G.target,goldQ:G.goldQ,moved:G.moved,ck:G.ck,metQ:G.metQ,metro:G.metro,metV:G.metV,kv:G.kv,threat:G.threat,lr:G.lr,la:G.la,offer:G.offer,disc:G.disc,steal:G.steal,rbLeft:G.rbLeft,devPlayed:G.devPlayed,
    sbp:G.sbp?{cp:G.sbp.list[G.sbp.i]}:null,over:G.over,winner:G.winner,ev:G.ev,you:p,
    pl:G.pl.map(function(P,i){var o={rc:nres(G,i),dc:P.dev.length,kn:P.kn,ships:P.ships,bonus:P.bonus,hw:P.hw,stn:P.stn,plant:P.plant,road:P.road,trk:P.trk,def:P.def,vp:G.over?vpAll(G,i):vpPub(G,i)};
      if(i===p||G.over){o.res=P.res;o.dev=P.dev}return o})};
}
root.AS={legalKnight:legalKnight,kcount:kcount,KC:KC,COM:COM,ALL:ALL,RES:RES,RN:RN,RI:RI,COST:COST,DEVN:DEVN,PIPS:PIPS,newGame:newGame,act:act,todo:todo,viewFor:viewFor,boardOf:boardOf,legalStn:legalStn,legalHw:legalHw,legalShip:legalShip,canShip:canShip,movableShips:movableShips,shipTargets:shipTargets,legalPlant:legalPlant,canStn:canStn,canHw:canHw,
  nres:nres,has:has,rate:rate,vpAll:vpAll,vpPub:vpPub,roadLen:roadLen,nextVictims:nextVictims};
})(typeof module!=='undefined'?module.exports:window);
if(typeof module!=='undefined'&&module.exports.AS)module.exports=module.exports.AS;
