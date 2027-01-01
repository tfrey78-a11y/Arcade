/* Minigolf: Bahnen, Physik und Computergegner. Welt 960 x 600. */
(function(root){
'use strict';
var R=8,HR=13,W=1500,H=900,MAXV=1250,VCAP=1700,SINKV=520;
var ZF={grass:[32,.11],sand:[250,1.0],ice:[7,.03],mud:[420,2.2]};
function rc(x0,y0,x1,y1){return [[x0,y0],[x1,y0],[x1,y1],[x0,y1]]}
var C=[
{n:'Anstoß',par:2,rect:[100,300,1300,600],walls:[[650,300,690,430],[900,470,940,600]],start:[170,450],hole:[1230,450]},
{n:'Zwei Ecken',par:4,rect:[100,150,1300,750],walls:[[400,150,440,560],[860,340,900,750]],start:[170,250],hole:[1230,620]},
{n:'Sandbank',par:3,rect:[100,250,1300,650],zones:[{k:'sand',c:[500,450,110]},{k:'sand',c:[900,450,90]},{k:'sand',c:[1210,450,62]}],walls:[[700,250,730,380],[700,520,730,650]],start:[170,450],hole:[1210,450]},
{n:'Teichlandschaft',par:4,rect:[100,150,1300,750],zones:[{k:'water',r:[350,150,520,380]},{k:'water',r:[350,520,520,750]},{k:'water',r:[760,150,930,300]},{k:'water',r:[760,450,930,750]},{k:'water',r:[1100,300,1200,600]}],start:[170,450],hole:[1250,450]},
{n:'Bumper-Allee',par:4,rect:[100,150,1300,750],walls:[[600,150,630,380],[600,520,630,750],[1000,150,1030,300],[1000,600,1030,750]],bump:[[300,300,26],[300,600,26],[420,450,28],[780,250,26],[780,650,26],[820,450,30],[1130,350,26],[1130,550,26]],start:[170,450],hole:[1240,450]},
{n:'Windmühle',par:4,rect:[100,200,1300,700],walls:[[560,200,600,330],[560,570,600,700],[800,200,840,330],[800,570,840,700]],bars:[{c:[700,450],len:115,w:1.2,th:7}],bump:[[1100,450,30]],start:[170,450],hole:[1240,450]},
{n:'Eispalast',par:5,rect:[100,150,1300,750],zones:[{k:'ice',r:[100,150,1300,750]}],walls:[[400,350,440,750],[800,150,840,550],[1100,350,1140,750]],start:[170,650],hole:[1240,250]},
{n:'Pendel-Tore',par:5,rect:[100,200,1300,700],walls:[[380,200,410,340],[380,560,410,700],[700,200,730,340],[700,560,730,700],[1020,200,1050,340],[1020,560,1050,700]],sl:[{a:[368,450],b:[428,450],mv:[0,70],per:3.4,ph:0,th:8},{a:[688,450],b:[748,450],mv:[0,70],per:3.4,ph:2.1,th:8},{a:[1008,450],b:[1068,450],mv:[0,70],per:3.4,ph:4.2,th:8}],zones:[{k:'sand',c:[1180,450,55]}],start:[170,450],hole:[1240,450]},
{n:'Beamer-Land',par:5,rect:[100,150,1300,750],walls:[[660,150,700,750],[1000,350,1040,750]],zones:[{k:'water',r:[250,250,500,330]},{k:'water',r:[250,570,500,650]},{k:'sand',c:[1170,560,70]}],tp:[{a:[420,450],b:[860,250]}],bump:[[1120,250,28]],start:[170,450],hole:[1250,620]},
{n:'Turbo-Schlucht',par:5,rect:[100,150,1300,750],zones:[{k:'water',r:[500,150,700,330]},{k:'water',r:[500,570,700,750]},{k:'boost',r:[250,380,470,520],d:[1,0]},{k:'water',r:[900,150,1050,420]},{k:'water',r:[900,540,1050,750]},{k:'boost',r:[720,400,880,500],d:[1,0]}],bump:[[1180,300,32],[1180,600,32]],start:[170,450],hole:[1250,450]},
{n:'Serpentine',par:6,rect:[100,120,1300,780],walls:[[100,260,1100,290],[300,420,1300,450],[100,580,1100,610]],bump:[[600,355,22],[900,515,22],[500,190,20],[800,190,20],[500,690,20]],sl:[{a:[600,620],b:[600,680],mv:[160,0],per:5,ph:0,th:8}],start:[170,190],hole:[170,700]},
{n:'Labyrinth',par:7,rect:[100,100,1400,800],walls:[[100,300,1050,330],[350,520,1400,550],[700,330,730,450]],zones:[{k:'sand',c:[500,425,70]},{k:'water',r:[900,360,1000,500]}],start:[1330,690],hole:[170,200]},
{n:'Doppelmühle',par:6,rect:[100,200,1400,700],walls:[[380,200,410,320],[380,580,410,700],[540,200,570,320],[540,580,570,700],[800,200,830,320],[800,580,830,700],[960,200,990,320],[960,580,990,700]],bars:[{c:[475,450],len:125,w:1.4,th:7},{c:[895,450],len:125,w:-1.7,th:7}],bump:[[1150,350,28],[1150,550,28]],start:[150,450],hole:[1330,450]},
{n:'Eis und Wasser',par:6,rect:[100,150,1400,750],zones:[{k:'ice',r:[100,150,1400,750]},{k:'water',r:[350,150,450,330]},{k:'water',r:[350,570,450,750]},{k:'water',r:[700,330,820,570]},{k:'water',r:[1000,150,1100,330]},{k:'water',r:[1000,570,1100,750]}],walls:[[1200,150,1230,330],[1200,570,1230,750]],start:[170,450],hole:[1330,450]},
{n:'Flipper-Express',par:6,rect:[100,100,1400,800],bump:[[300,300,26],[300,600,26],[450,450,30],[600,200,24],[600,700,24],[750,330,26],[750,570,26],[900,450,30],[1050,250,26],[1050,650,26],[1200,450,28]],sl:[{a:[680,150],b:[680,260],mv:[90,0],per:4,ph:0,th:8},{a:[680,640],b:[680,750],mv:[-90,0],per:4,ph:0,th:8}],walls:[[1300,100,1330,330],[1300,570,1330,800]],start:[170,450],hole:[1350,450]},
{n:'Beam-Kammer',par:7,rect:[100,100,1400,800],walls:[[400,100,430,550],[900,350,930,800],[1150,500,1330,512],[1150,700,1330,712],[1150,500,1162,712],[1318,500,1330,712]],zones:[{k:'water',r:[470,520,860,600]},{k:'sand',c:[650,330,80]}],bars:[{c:[650,430],len:100,w:1.1,th:7}],tp:[{a:[650,160],b:[1200,610]}],bump:[[1050,250,28]],start:[170,450],hole:[1260,610]},
{n:'Die große Schlange',par:9,rect:[60,80,1440,820],walls:[[60,180,1280,208],[220,300,1440,328],[60,420,1280,448],[220,540,1440,568],[60,660,1280,688]],sl:[{a:[500,215],b:[500,255],mv:[110,0],per:5,ph:0,th:8},{a:[900,490],b:[900,530],mv:[-110,0],per:5,ph:1,th:8},{a:[700,335],b:[700,375],mv:[120,0],per:4.6,ph:2,th:8}],start:[110,130],hole:[1380,760]},
{n:'Der Gipfel',par:8,rect:[60,100,1440,800],walls:[[1160,100,1190,360],[1160,540,1190,800]],zones:[{k:'water',r:[600,100,720,380]},{k:'water',r:[600,520,720,800]},{k:'boost',r:[520,420,600,480],d:[1,0]},{k:'sand',r:[720,380,900,520]},{k:'ice',r:[900,100,1160,800]},{k:'sand',c:[1350,450,70]}],bars:[{c:[330,450],len:130,w:1.6,th:8}],bump:[[1030,280,28],[1030,620,28]],start:[120,450],hole:[1350,450]}
,{n:'Schlüsselloch',par:6,rect:[60,100,1440,800],walls:[[700,100,730,380],[700,520,730,800],[330,330,360,570]],doors:[{r:[700,380,730,520],sw:[560,190],c:'#e53935'}],bars:[{c:[540,660],len:95,w:1.4,th:7}],zones:[{k:'sand',c:[470,420,60]},{k:'water',r:[860,100,1000,330]},{k:'water',r:[860,570,1000,800]}],sl:[{a:[1150,340],b:[1150,560],mv:[110,0],per:4,ph:0,th:8}],bump:[[1250,230,26],[1250,670,26]],start:[150,450],hole:[1360,450]},
{n:'Doppeltür',par:8,rect:[60,80,1440,820],walls:[[500,80,530,390],[500,510,530,820],[980,80,1010,390],[980,510,1010,820]],doors:[{r:[500,390,530,510],sw:[300,170],c:'#e53935'},{r:[980,390,1010,510],sw:[760,740],c:'#1e88e5'}],zones:[{k:'ice',r:[530,80,980,820]},{k:'water',r:[1230,390,1290,510]}],bump:[[200,300,26],[200,640,26],[750,300,28],[750,520,28]],sl:[{a:[650,610],b:[650,690],mv:[110,0],per:4.5,ph:0,th:8}],bars:[{c:[1150,230],len:85,w:1.3,th:7},{c:[1150,670],len:85,w:-1.3,th:7}],start:[140,450],hole:[1370,450]},
{n:'Eisfestung',par:8,rect:[60,60,1440,840],walls:[[300,60,330,600],[600,300,630,840],[900,60,930,600],[1200,300,1230,840]],zones:[{k:'ice',r:[60,60,1440,840]},{k:'water',r:[390,660,540,780]},{k:'water',r:[690,90,840,200]},{k:'boost',r:[1260,420,1380,480],d:[0,1]}],sl:[{a:[960,430],b:[1170,430],mv:[0,150],per:6,ph:0,th:8}],bump:[[150,450,28],[1320,300,26],[1320,600,26]],start:[130,150],hole:[1350,760]},
{n:'Mühlenkomplex',par:9,rect:[60,150,1440,750],walls:[[300,150,330,330],[300,570,330,750],[600,150,630,330],[600,570,630,750],[900,150,930,330],[900,570,930,750],[1200,150,1230,360],[1200,540,1230,750]],doors:[{r:[1200,360,1230,540],sw:[1030,215],c:'#43a047'}],bars:[{c:[315,450],len:125,w:1.2,th:7},{c:[615,450],len:125,w:-1.4,th:7},{c:[915,450],len:125,w:1.6,th:7}],sl:[{a:[1060,330],b:[1060,570],mv:[90,0],per:5,ph:1,th:8}],zones:[{k:'sand',c:[1330,300,60]}],bump:[[1330,600,28]],start:[150,450],hole:[1350,450]},
{n:'Portal-Labyrinth',par:8,rect:[60,80,1440,820],walls:[[480,80,510,820],[960,80,990,820]],zones:[{k:'water',r:[270,330,430,420]},{k:'water',r:[270,100,430,170]},{k:'sand',c:[600,650,70]},{k:'water',r:[780,330,940,420]},{k:'water',r:[780,100,940,170]},{k:'sand',c:[1100,650,70]}],tp:[{a:[350,250],b:[620,650]},{a:[860,250],b:[1120,650]}],bars:[{c:[740,450],len:95,w:1.5,th:7}],sl:[{a:[1200,130],b:[1200,330],mv:[110,0],per:4,ph:0,th:8}],bump:[[250,650,28],[1300,500,28]],start:[150,450],hole:[1370,190]},
{n:'Flipperhalle',par:7,rect:[60,60,1440,840],walls:[[1100,350,1300,362],[1100,538,1300,550],[1288,350,1300,550]],doors:[{r:[1100,362,1112,538],sw:[250,150],c:'#fb8c00'}],bump:[[300,300,26],[300,600,26],[450,450,30],[600,200,24],[600,700,24],[750,330,26],[750,570,26],[900,450,30],[1000,200,24],[1000,700,24],[1150,250,26],[1150,650,26],[420,130,22],[420,770,22]],sl:[{a:[690,100],b:[690,260],mv:[130,0],per:5,ph:0,th:8},{a:[900,640],b:[900,800],mv:[-130,0],per:5,ph:2,th:8}],start:[130,450],hole:[1230,450]},
{n:'Wasserwelt',par:9,rect:[60,100,1440,800],zones:[{k:'water',r:[250,100,380,520]},{k:'water',r:[600,380,730,800]},{k:'water',r:[950,100,1080,520]},{k:'water',r:[1200,380,1330,800]},{k:'sand',c:[500,200,60]}],bars:[{c:[315,700],len:42,w:1.5,th:7},{c:[665,200],len:42,w:-1.5,th:7},{c:[1015,700],len:42,w:1.6,th:7}],sl:[{a:[1200,200],b:[1330,200],mv:[0,60],per:4,ph:0,th:8}],bump:[[180,450,28]],start:[120,200],hole:[1390,720]},
{n:'Der Meister',par:10,rect:[60,60,1440,840],walls:[[60,290,1200,320],[300,580,1440,610]],doors:[{r:[60,580,300,610],sw:[1370,450],c:'#8e24aa'}],zones:[{k:'sand',c:[500,175,70]},{k:'ice',r:[300,320,1440,580]},{k:'water',r:[500,650,640,730]},{k:'water',r:[1000,720,1140,840]}],bars:[{c:[820,175],len:80,w:1.5,th:7},{c:[1080,725],len:85,w:-1.6,th:7}],sl:[{a:[700,335],b:[700,460],mv:[160,0],per:5,ph:0,th:8},{a:[1100,440],b:[1100,565],mv:[-130,0],per:4.5,ph:1,th:8}],tp:[{a:[420,725],b:[860,725]}],bump:[[1000,175,26],[400,450,26]],start:[130,170],hole:[1380,725]},
{n:'Rampe',par:3,rect:[100,250,1300,650],zones:[{k:'water',r:[560,250,800,650]},{k:'ramp',r:[330,410,410,490],d:[1,0]}],fly:[{a:[370,450],b:[1000,450]}],bump:[[1120,330,24],[1120,570,24]],start:[170,450],hole:[1210,450]},
{n:'Förderband',par:4,rect:[100,200,1300,700],zones:[{k:'belt',r:[480,200,680,700],d:[0,1]},{k:'water',r:[480,640,680,700]},{k:'belt',r:[860,200,1060,700],d:[0,-1]},{k:'water',r:[860,200,1060,260]}],bump:[[330,450,26]],start:[170,450],hole:[1230,450]},
{n:'Hangabtrieb',par:4,rect:[100,150,1300,750],zones:[{k:'slope',r:[500,150,900,750],d:[0,1]},{k:'water',r:[500,690,900,750]}],bump:[[1100,450,28],[330,300,26]],start:[170,620],hole:[1230,230]},
{n:'Sprungschanze',par:5,rect:[100,150,1300,750],walls:[[640,150,720,750]],zones:[{k:'ramp',r:[330,410,410,490],d:[1,0]},{k:'water',r:[820,150,900,750]}],fly:[{a:[370,450],b:[1050,450]}],bump:[[1100,250,26],[1100,650,26]],start:[170,450],hole:[1220,450]},
{n:'Magnetfeld',par:5,rect:[100,150,1300,750],wells:[{c:[500,450],r:230,g:-1100},{c:[850,250],r:200,g:900},{c:[850,650],r:200,g:900},{c:[1100,450],r:180,g:-900}],bump:[[700,450,26]],start:[170,450],hole:[1230,450]},
{n:'Kanonensee',par:4,rect:[100,250,1300,650],walls:[[300,380,420,392],[300,508,420,520]],zones:[{k:'water',r:[520,250,1000,650]}],tp:[{a:[380,450],b:[1040,450],v:[400,0]}],bump:[[1160,330,24],[1160,570,24]],start:[170,450],hole:[1240,450]},
{n:'Gebläse',par:5,rect:[100,150,1300,750],zones:[{k:'wind',r:[500,150,700,750],d:[0,1],per:4,ph:0},{k:'water',r:[500,700,700,750]},{k:'wind',r:[900,150,1100,750],d:[0,-1],per:4,ph:2},{k:'water',r:[900,150,1100,200]}],bump:[[800,450,30]],start:[170,450],hole:[1230,450]},
{n:'Schlammloch',par:5,rect:[100,150,1300,750],zones:[{k:'mud',r:[350,150,550,750]},{k:'mud',r:[750,150,950,750]}],bars:[{c:[650,450],len:110,w:1.3,th:7}],bump:[[1100,300,26],[1100,600,26]],start:[170,450],hole:[1230,450]},
{n:'Zeittore',par:6,rect:[60,150,1440,750],walls:[[300,150,330,330],[300,570,330,750],[600,150,630,330],[600,570,630,750],[900,150,930,330],[900,570,930,750],[1200,150,1230,330],[1200,570,1230,750]],gates:[{r:[300,330,330,570],per:5,duty:.5,ph:0},{r:[600,330,630,570],per:5,duty:.5,ph:1.7},{r:[900,330,930,570],per:5,duty:.5,ph:3.4},{r:[1200,330,1230,570],per:5,duty:.5,ph:.8}],start:[150,450],hole:[1350,450]},
{n:'Karussell',par:7,rect:[100,100,1300,800],bars:[{c:[700,450],len:260,w:.9,th:9},{c:[380,450],len:110,w:-1.8,th:7},{c:[1020,450],len:110,w:1.8,th:7}],bump:[[700,170,24],[700,730,24]],start:[170,450],hole:[1230,450]},
{n:'Antigravitation',par:6,rect:[100,100,1300,800],wells:[{c:[400,300],r:160,g:-1000},{c:[400,600],r:160,g:-1000},{c:[700,450],r:210,g:-1200},{c:[1000,300],r:160,g:-1000},{c:[1000,600],r:160,g:-1000},{c:[1230,450],r:140,g:450}],start:[170,450],hole:[1230,450]},
{n:'Wintersturm',par:7,rect:[60,100,1440,800],zones:[{k:'ice',r:[60,100,1440,800]},{k:'wind',r:[400,100,600,800],d:[0,1],per:3,ph:0},{k:'water',r:[400,720,600,800]},{k:'wind',r:[900,100,1100,800],d:[0,-1],per:3,ph:1.5},{k:'water',r:[900,100,1100,180]}],bump:[[750,450,30],[1250,300,26],[1250,600,26]],start:[130,450],hole:[1370,450]},
{n:'Das große Finale',par:12,rect:[60,60,1440,840],walls:[[60,290,1200,320],[300,580,1440,610],[600,320,630,400],[600,500,630,580]],doors:[{r:[60,580,300,610],sw:[1340,200],c:'#fdd835'}],gates:[{r:[600,400,630,500],per:4,duty:.5,ph:0}],zones:[{k:'water',r:[480,60,700,290]},{k:'ramp',r:[330,135,400,215],d:[1,0]},{k:'belt',r:[850,60,1000,290],d:[0,1]},{k:'wind',r:[900,320,1100,580],d:[0,1],per:4,ph:0},{k:'mud',r:[400,610,600,840]},{k:'water',r:[900,610,1000,720]}],fly:[{a:[365,175],b:[900,175]}],wells:[{c:[350,450],r:150,g:-800}],bars:[{c:[1100,725],len:85,w:-1.6,th:7}],sl:[{a:[760,610],b:[760,740],mv:[90,0],per:4.5,ph:0,th:8}],bump:[[1100,175,26],[1300,725,26]],start:[130,175],hole:[1380,725]},
{n:'L-Kurve',par:4,rect:[60,100,1440,800],voids:[[560,100,1440,430]],bump:[[300,600,26]],zones:[{k:'sand',c:[300,300,70]},{k:'water',r:[800,600,940,800]}],bars:[{c:[1150,615],len:100,w:1.3,th:7}],start:[150,200],hole:[1360,615]},
{n:'Zickzack-Pfad',par:5,rect:[60,100,1440,800],voids:[[60,290,1100,350],[400,550,1440,610]],bump:[[700,190,24],[250,450,24],[1100,450,24]],zones:[{k:'sand',c:[800,700,60]},{k:'water',r:[600,380,700,520]}],start:[130,190],hole:[1370,710]},
{n:'Rundkurs',par:5,rect:[60,100,1440,800],voids:[[400,300,1100,600]],bump:[[750,200,26],[750,700,26]],zones:[{k:'ice',r:[60,300,400,600]},{k:'sand',c:[1270,450,70]}],bars:[{c:[250,200],len:95,w:1.4,th:7}],start:[150,200],hole:[1300,700]},
{n:'Kreuzweg',par:6,rect:[60,100,1440,800],voids:[[60,100,500,330],[1000,100,1440,330],[60,570,500,800],[1000,570,1440,800]],bars:[{c:[750,450],len:120,w:1.5,th:7}],bump:[[620,230,24],[880,230,24],[620,680,24],[880,680,24]],zones:[{k:'water',r:[150,360,260,540]},{k:'sand',c:[1250,450,60]}],start:[130,450],hole:[750,170]},
{n:'Die Treppe',par:6,rect:[60,100,1440,800],voids:[[60,100,1000,300],[60,300,600,500]],zones:[{k:'water',r:[700,600,830,800]},{k:'ice',r:[1000,100,1440,300]},{k:'boost',r:[650,360,780,440],d:[1,0]}],bump:[[1150,400,26],[400,650,26]],bars:[{c:[1250,200],len:80,w:1.3,th:7}],start:[130,720],hole:[1380,180]}
];
(function(){
  var ord=['Anstoß','Zwei Ecken','Sandbank','Rampe','Förderband','Windmühle','Teichlandschaft','Hangabtrieb','Bumper-Allee','Sprungschanze','Eispalast','Magnetfeld','Kanonensee','Pendel-Tore','Gebläse','Beamer-Land','Schlüsselloch','Schlammloch','Turbo-Schlucht','Serpentine','Zeittore','Antigravitation','Karussell','Labyrinth','Doppelmühle','Eis und Wasser','Wintersturm','Doppeltür','Flipper-Express','Portal-Labyrinth','Eisfestung','Beam-Kammer','Wasserwelt','Mühlenkomplex','Flipperhalle','Die große Schlange','Der Gipfel','Der Meister','Das große Finale'];
  var by={};C.forEach(function(c){by[c.n]=c});var o=[];ord.forEach(function(n){if(by[n]){o.push(by[n]);delete by[n]}});for(var k in by)o.push(by[k]);
  C.length=0;o.forEach(function(c){C.push(c)});
})();
function wallsOf(c){return c._w||(c._w=(c.walls||[]).concat(c.voids||[]))}
function segsOf(c){
  if(c._s)return c._s;var s=[];
  function poly(p){for(var i=0;i<p.length;i++){var a=p[i],b=p[(i+1)%p.length];s.push([a[0],a[1],b[0],b[1]])}}
  poly(rc.apply(0,c.rect));wallsOf(c).forEach(function(w){poly(rc.apply(0,w))});(c.polys||[]).forEach(poly);
  c._s=s;return s;
}
function segDist(px,py,s){
  var dx=s[2]-s[0],dy=s[3]-s[1],l=dx*dx+dy*dy,t=l?((px-s[0])*dx+(py-s[1])*dy)/l:0;t=t<0?0:t>1?1:t;
  var qx=s[0]+dx*t,qy=s[1]+dy*t;return [Math.hypot(px-qx,py-qy),qx,qy];
}
function doorSegs(d){if(d._s)return d._s;var r=d.r,p=rc(r[0],r[1],r[2],r[3]),o=[];for(var i=0;i<4;i++){var a=p[i],b=p[(i+1)%4];o.push([a[0],a[1],b[0],b[1]])}d._s=o;return o}
function unstick(b,w){
  if(b.x<=w[0]||b.x>=w[2]||b.y<=w[1]||b.y>=w[3])return;
  var dl=b.x-w[0],dr=w[2]-b.x,dt=b.y-w[1],db=w[3]-b.y,m=Math.min(dl,dr,dt,db);
  if(m===dl){b.x=w[0]-R;if(b.vx>0)b.vx*=-.8}else if(m===dr){b.x=w[2]+R;if(b.vx<0)b.vx*=-.8}else if(m===dt){b.y=w[1]-R;if(b.vy>0)b.vy*=-.8}else{b.y=w[3]+R;if(b.vy<0)b.vy*=-.8}
}
function inZone(z,x,y){if(z.r)return x>=z.r[0]&&x<=z.r[2]&&y>=z.r[1]&&y<=z.r[3];return Math.hypot(x-z.c[0],y-z.c[1])<=z.c[2]}
function zoneAt(c,x,y){var z=c.zones;if(!z)return null;var r=null,pr={ice:1,sand:2,mud:2,slope:2,wind:3,belt:3,boost:3,ramp:4};for(var i=0;i<z.length;i++)if(inZone(z[i],x,y)){if(z[i].k==='water')return z[i];if(!r||pr[z[i].k]>pr[r.k])r=z[i]}return r}
function windOn(z,t){var p=z.per||4;return (((t+(z.ph||0))%p)+p)%p/p<.5}
function gateClosed(g,t){var p=g.per||5;return ((((t+(g.ph||0))%p)+p)%p)/p<(g.duty||.5)}
function fricZone(c,x,y,z){
  if(z&&(z.k==='belt'||z.k==='slope'||z.k==='wind'||z.k==='ramp')&&c.zones)for(var i=0;i<c.zones.length;i++)if(c.zones[i].k==='ice'&&inZone(c.zones[i],x,y))return c.zones[i];
  return z;
}
function moverSegs(c,t){
  var o=[],i;
  (c.bars||[]).forEach(function(b){var an=(b.ph||0)+b.w*t,ca=Math.cos(an),sa=Math.sin(an);o.push({a:[b.c[0]-ca*b.len,b.c[1]-sa*b.len],b:[b.c[0]+ca*b.len,b.c[1]+sa*b.len],th:b.th,rot:b})});
  (c.sl||[]).forEach(function(s){var ph=2*Math.PI/s.per*t+(s.ph||0),o1=Math.sin(ph),vv=Math.cos(ph)*2*Math.PI/s.per;
    o.push({a:[s.a[0]+s.mv[0]*o1,s.a[1]+s.mv[1]*o1],b:[s.b[0]+s.mv[0]*o1,s.b[1]+s.mv[1]*o1],th:s.th,v:[s.mv[0]*vv,s.mv[1]*vv]})});
  return o;
}
/* Ein Ball, ein Zeitschritt. b: {x,y,vx,vy,st,...}. Liefert nichts, setzt b.ev. */
function ballStep(c,t,b,dt){
  var sp=Math.hypot(b.vx,b.vy),z,i,s,d;
  if(b.rcd>0)b.rcd-=dt;
  if(b.air>0){
    b.air-=dt;b.x+=b.vx*dt;b.y+=b.vy*dt;
    var rr=c.rect;
    if(b.x<rr[0]+R){b.x=rr[0]+R;b.vx=Math.abs(b.vx)*.8}if(b.x>rr[2]-R){b.x=rr[2]-R;b.vx=-Math.abs(b.vx)*.8}
    if(b.y<rr[1]+R){b.y=rr[1]+R;b.vy=Math.abs(b.vy)*.8}if(b.y>rr[3]-R){b.y=rr[3]-R;b.vy=-Math.abs(b.vy)*.8}
    if(b.air<=0){b.air=0;b.rcd=.6;b.ev|=256}
    return;
  }
  z=zoneAt(c,b.x,b.y);
  if(z&&z.k==='water'){b.st=3;b.wt=t;b.vx=b.vy=0;b.str++;b.ev|=8;return}
  if(z&&z.k==='ramp'&&b.st===1&&sp>240&&!(b.rcd>0)){b.air=.9;b.ev|=512;return}
  /* Kraefte: Foerderband, Gefaelle, Wind, Magnete */
  var ax=0,ay=0;
  if(z){
    if(z.k==='belt'||z.k==='slope'){var fa=z.a||(z.k==='belt'?520:260);ax+=z.d[0]*fa;ay+=z.d[1]*fa}
    else if(z.k==='wind'&&windOn(z,t)){var wa=z.a||700;ax+=z.d[0]*wa;ay+=z.d[1]*wa}
  }
  if(c.wells)for(i=0;i<c.wells.length;i++){var wl=c.wells[i],wx=wl.c[0]-b.x,wy=wl.c[1]-b.y,wd=Math.hypot(wx,wy);if(wd<wl.r&&wd>5){var wf=wl.g*(1-wd/wl.r);ax+=wx/wd*wf;ay+=wy/wd*wf}}
  if(ax||ay){if(b.st===0&&Math.hypot(ax,ay)>45)b.st=1;if(b.st===1){b.vx+=ax*dt;b.vy+=ay*dt}}
  if(b.st===1){
    var fz=fricZone(c,b.x,b.y,z),zf=fz&&ZF[fz.k]?ZF[fz.k]:ZF.grass;
    if(z&&z.k==='boost'){b.vx+=z.d[0]*1100*dt;b.vy+=z.d[1]*1100*dt}
    sp=Math.hypot(b.vx,b.vy);
    if(sp>0){var dec=(zf[0]+zf[1]*sp)*dt;if(dec>=sp){b.vx=b.vy=0;sp=0}else{var f=(sp-dec)/sp;b.vx*=f;b.vy*=f;sp-=dec}}
    if(sp>VCAP){b.vx*=VCAP/sp;b.vy*=VCAP/sp;sp=VCAP}
    b.x+=b.vx*dt;b.y+=b.vy*dt;
  }
  /* Sicherheitsnetz: Ball steckt in einer Wand oder ausserhalb der Bahn -> herausholen */
  var rs=c.rect;
  if(b.x<rs[0]+R){b.x=rs[0]+R;if(b.vx<0)b.vx*=-.8}if(b.x>rs[2]-R){b.x=rs[2]-R;if(b.vx>0)b.vx*=-.8}
  if(b.y<rs[1]+R){b.y=rs[1]+R;if(b.vy<0)b.vy*=-.8}if(b.y>rs[3]-R){b.y=rs[3]-R;if(b.vy>0)b.vy*=-.8}
  var wl=wallsOf(c);
  if(wl)for(i=0;i<wl.length;i++)unstick(b,wl[i]);
  if(c.doors)for(i=0;i<c.doors.length;i++)if(!c.dopen[i])unstick(b,c.doors[i].r);
  var segs=segsOf(c);
  for(i=0;i<segs.length;i++){
    d=segDist(b.x,b.y,segs[i]);
    if(d[0]<R){
      var nx,ny;if(d[0]<1e-6){continue}nx=(b.x-d[1])/d[0];ny=(b.y-d[2])/d[0];
      b.x=d[1]+nx*R;b.y=d[2]+ny*R;
      var vn=b.vx*nx+b.vy*ny;if(vn<0){b.vx-=1.7*vn*nx;b.vy-=1.7*vn*ny;if(-vn>60)b.ev|=1}
    }
  }
  var dr=c.doors;
  if(dr)for(i=0;i<dr.length;i++){
    var sw=dr[i].sw;
    if(!c.dopen[i]&&Math.hypot(b.x-sw[0],b.y-sw[1])<R+16){c.dopen[i]=true;b.ev|=128}
    if(!c.dopen[i]){
      var ds=doorSegs(dr[i]);
      for(var q=0;q<ds.length;q++){
        d=segDist(b.x,b.y,ds[q]);
        if(d[0]<R&&d[0]>1e-6){var ex=(b.x-d[1])/d[0],ey=(b.y-d[2])/d[0];b.x=d[1]+ex*R;b.y=d[2]+ey*R;var ev=b.vx*ex+b.vy*ey;if(ev<0){b.vx-=1.78*ev*ex;b.vy-=1.78*ev*ey;if(-ev>60)b.ev|=1}}
      }
    }
  }
  var gt=c.gates;
  if(gt)for(i=0;i<gt.length;i++)if(gateClosed(gt[i],t)){
    unstick(b,gt[i].r);
    var gs=doorSegs(gt[i]);
    for(var q2=0;q2<gs.length;q2++){
      d=segDist(b.x,b.y,gs[q2]);
      if(d[0]<R&&d[0]>1e-6){var gx=(b.x-d[1])/d[0],gy=(b.y-d[2])/d[0];b.x=d[1]+gx*R;b.y=d[2]+gy*R;var gv=b.vx*gx+b.vy*gy;if(gv<0){b.vx-=1.78*gv*gx;b.vy-=1.78*gv*gy;if(-gv>60)b.ev|=1}}
    }
  }
  var ms=moverSegs(c,t);
  for(i=0;i<ms.length;i++){
    var m=ms[i];d=segDist(b.x,b.y,[m.a[0],m.a[1],m.b[0],m.b[1]]);
    if(d[0]<R+m.th){
      var mx,my;if(d[0]<1e-6){mx=0;my=-1}else{mx=(b.x-d[1])/d[0];my=(b.y-d[2])/d[0]}
      b.x=d[1]+mx*(R+m.th);b.y=d[2]+my*(R+m.th);
      var sx=0,sy=0;if(m.rot){sx=-m.rot.w*(d[2]-m.rot.c[1]);sy=m.rot.w*(d[1]-m.rot.c[0])}else if(m.v){sx=m.v[0];sy=m.v[1]}
      var rv=(b.vx-sx)*mx+(b.vy-sy)*my;
      if(rv<0){b.vx-=1.8*rv*mx;b.vy-=1.8*rv*my;b.ev|=1}
      if(b.st===0){b.st=1}
    }
  }
  var bp=c.bump||[];
  for(i=0;i<bp.length;i++){
    var u=bp[i],dx=b.x-u[0],dy=b.y-u[1],dd=Math.hypot(dx,dy);
    if(dd<R+u[2]&&dd>1e-6){
      var ux=dx/dd,uy=dy/dd;b.x=u[0]+ux*(R+u[2]);b.y=u[1]+uy*(R+u[2]);
      var v2=b.vx*ux+b.vy*uy;if(v2<0){b.vx-=2*v2*ux;b.vy-=2*v2*uy}
      var s2=Math.hypot(b.vx,b.vy),ns=Math.max(s2*1.12,260);b.vx=b.vx/(s2||1)*ns;b.vy=b.vy/(s2||1)*ns;b.st=1;b.ev|=2;
    }
  }
  var tp=c.tp||[];
  if(b.tcd>0)b.tcd-=dt;
  else for(i=0;i<tp.length;i++){if(Math.hypot(b.x-tp[i].a[0],b.y-tp[i].a[1])<14){b.x=tp[i].b[0];b.y=tp[i].b[1];b.tcd=.7;b.ev|=16;if(tp[i].v){b.vx=tp[i].v[0];b.vy=tp[i].v[1];b.st=1}break}}
  sp=Math.hypot(b.vx,b.vy);
  var hd=Math.hypot(b.x-c.hole[0],b.y-c.hole[1]);
  if(hd<HR&&sp<SINKV){b.st=2;b.done=1;b.sc=Math.max(1,b.str);b.x=c.hole[0];b.y=c.hole[1];b.vx=b.vy=0;b.ev|=4;return}
  if(b.st===1&&sp<9&&!(z&&z.k==='boost')&&!(ax||ay)){b.vx=b.vy=0;b.st=0}
}
function newHole(idx,n,collide){return newHoleC(C[idx],n,collide)}
function newHoleC(base,n,collide){
  var idx=C.indexOf(base);segsOf(base);var c=Object.create(base);c.dopen=(base.doors||[]).map(function(){return false});var balls=[];
  for(var i=0;i<n;i++){
    var col=i%2,row=Math.floor(i/2)-(Math.ceil(n/2)-1)/2;
    balls.push({x:c.start[0]-col*19,y:c.start[1]+row*19,vx:0,vy:0,st:0,str:0,done:0,sc:0,lx:0,ly:0,ev:0,tcd:0,wt:0,air:0,rcd:0});
    balls[i].lx=balls[i].x;balls[i].ly=balls[i].y;
  }
  return {idx:idx,c:c,t:0,balls:balls,collide:collide!==false,first:-1};
}
function step(S,dt){
  var c=S.c,B=S.balls,i,j;S.t+=dt;
  for(i=0;i<B.length;i++){
    var b=B[i];
    if(b.st===2||b.st===4)continue;
    if(b.st===3){if(S.t-b.wt>1.1){b.x=b.lx;b.y=b.ly;b.vx=b.vy=0;b.st=0;}continue}
    b.ev=0;ballStep(c,S.t,b,dt);
  }
  if(S.collide){
    for(i=0;i<B.length;i++){var p=B[i];if(p.st>1||p.str===0)continue;
      for(j=i+1;j<B.length;j++){var q=B[j];if(q.st>1||q.str===0)continue;
        if(p.air>0||q.air>0)continue;var dx=q.x-p.x,dy=q.y-p.y,d=Math.hypot(dx,dy);
        if(d<2*R&&d>1e-6){
          var nx=dx/d,ny=dy/d,ov=(2*R-d)/2;p.x-=nx*ov;p.y-=ny*ov;q.x+=nx*ov;q.y+=ny*ov;
          var rv=(q.vx-p.vx)*nx+(q.vy-p.vy)*ny;
          if(rv<0){var jm=-(1+.92)*rv/2;p.vx-=jm*nx;p.vy-=jm*ny;q.vx+=jm*nx;q.vy+=jm*ny;if(Math.hypot(p.vx,p.vy)>9)p.st=1;if(Math.hypot(q.vx,q.vy)>9)q.st=1;p.ev|=32;q.ev|=32}
        }
      }
    }
  }
  var all=true;for(i=0;i<B.length;i++)if(!B[i].done)all=false;
  S.allDone=all;
  if(S.first<0)for(i=0;i<B.length;i++)if(B[i].done){S.first=S.t;break}
}
function shoot(S,i,ang,pow){
  var b=S.balls[i];if(!b||b.st!==0||b.done)return false;
  pow=Math.max(.04,Math.min(1,pow));
  b.lx=b.x;b.ly=b.y;b.str++;b.vx=Math.cos(ang)*pow*MAXV;b.vy=Math.sin(ang)*pow*MAXV;b.st=1;b.ev|=64;return true;
}

/* ---- Eigene Bahnen: Pruefen und Einbinden ---- */
function num(x,lo,hi,def){x=+x;return isFinite(x)?Math.max(lo,Math.min(hi,x)):def}
function r4(r){if(!Array.isArray(r)||r.length<4)return null;var a=[num(r[0],0,W,0),num(r[1],0,H,0),num(r[2],0,W,0),num(r[3],0,H,0)],t;
  if(a[0]>a[2]){t=a[0];a[0]=a[2];a[2]=t}if(a[1]>a[3]){t=a[1];a[1]=a[3];a[3]=t}
  if(a[2]-a[0]<6||a[3]-a[1]<6)return null;return a.map(Math.round)}
function p2(p){return Array.isArray(p)&&p.length>=2?[Math.round(num(p[0],0,W,0)),Math.round(num(p[1],0,H,0))]:null}
function dir(d){var x=d&&+d[0],y=d&&+d[1];if(!isFinite(x)||!isFinite(y)||(!x&&!y))return [1,0];var l=Math.hypot(x,y);return [Math.round(x/l*100)/100,Math.round(y/l*100)/100]}
function lst(a,f,max){var o=[];if(Array.isArray(a))for(var i=0;i<a.length&&o.length<(max||60);i++){var v=f(a[i]);if(v)o.push(v)}return o}
function sanitize(d){
  if(!d||typeof d!=='object')return null;
  var o={n:String(d.n||'Eigene Bahn').replace(/[<>&"]/g,'').slice(0,30),par:Math.round(num(d.par,1,30,4)),custom:1,id:String(d.id||'').replace(/[^\w-]/g,'').slice(0,40)};
  var r=r4(d.rect);if(!r||r[0]<20||r[1]<20||r[2]>W-20||r[3]>H-20||r[2]-r[0]<300||r[3]-r[1]<200)return null;o.rect=r;
  o.start=p2(d.start);o.hole=p2(d.hole);if(!o.start||!o.hole)return null;
  o.walls=lst(d.walls,r4);o.voids=lst(d.voids,r4);
  var KD={belt:1,slope:1,wind:1,ramp:1,boost:1},KZ={water:1,sand:1,ice:1,mud:1,belt:1,slope:1,wind:1,ramp:1,boost:1};
  o.zones=lst(d.zones,function(z){if(!z||!KZ[z.k])return null;var rr=r4(z.r);if(!rr)return null;var q={k:z.k,r:rr};if(KD[z.k])q.d=dir(z.d);if(z.k==='wind'){q.per=num(z.per,1,12,4);q.ph=num(z.ph,0,12,0)}if(z.a!==undefined&&(z.k==='belt'||z.k==='slope'||z.k==='wind'))q.a=num(z.a,50,1500,500);return q});
  o.bump=lst(d.bump,function(u){var p=p2(u);return p?[p[0],p[1],Math.round(num(u[2],10,70,26))]:null});
  o.bars=lst(d.bars,function(b){var c=p2(b&&b.c);return c?{c:c,len:num(b.len,30,320,110),w:num(b.w,-3,3,1.4),th:num(b.th,4,12,7),ph:num(b.ph,0,7,0)}:null},20);
  o.sl=lst(d.sl,function(b){var a=p2(b&&b.a),c=p2(b&&b.b);if(!a||!c)return null;var mv=Array.isArray(b.mv)?[num(b.mv[0],-500,500,0),num(b.mv[1],-500,500,0)]:[0,0];return {a:a,b:c,mv:mv,per:num(b.per,1,12,4.5),ph:num(b.ph,0,7,0),th:num(b.th,4,12,8)}},20);
  o.tp=lst(d.tp,function(t){var a=p2(t&&t.a),c=p2(t&&t.b);if(!a||!c)return null;var q={a:a,b:c};if(Array.isArray(t.v))q.v=[num(t.v[0],-1500,1500,0),num(t.v[1],-1500,1500,0)];return q},6);
  o.wells=lst(d.wells,function(w){var c=p2(w&&w.c);return c?{c:c,r:num(w.r,60,420,190),g:num(w.g,-2000,2000,900)}:null},12);
  o.doors=lst(d.doors,function(g){var rr=r4(g&&g.r),sw=p2(g&&g.sw);if(!rr||!sw)return null;return {r:rr,sw:sw,c:/^#[0-9a-f]{6}$/i.test(g.c)?g.c:'#e53935'}},6);
  o.gates=lst(d.gates,function(g){var rr=r4(g&&g.r);return rr?{r:rr,per:num(g.per,1,15,5),duty:num(g.duty,.1,.9,.5),ph:num(g.ph,0,15,0)}:null},12);
  o.fly=[];o.zones.forEach(function(z){if(z.k==='ramp'){var cx0=(z.r[0]+z.r[2])/2,cy0=(z.r[1]+z.r[3])/2;o.fly.push({a:[Math.round(cx0),Math.round(cy0)],b:[Math.round(Math.max(o.rect[0]+30,Math.min(o.rect[2]-30,cx0+z.d[0]*650))),Math.round(Math.max(o.rect[1]+30,Math.min(o.rect[3]-30,cy0+z.d[1]*650)))]})}});
  ['walls','voids','zones','bump','bars','sl','tp','wells','doors','gates','fly'].forEach(function(k){if(!o[k].length)delete o[k]});
  return o;
}
function addCustom(d){var o=sanitize(d);if(!o)return -1;if(!o.id)o.id='c'+Date.now().toString(36);for(var i=0;i<C.length;i++)if(C[i].custom&&C[i].id===o.id){C[i]=o;return i}C.push(o);return C.length-1}
function removeCustom(id){for(var i=C.length-1;i>=0;i--)if(C[i].custom&&C[i].id===id)C.splice(i,1)}
function slim(c){return JSON.parse(JSON.stringify(c,function(k,v){return k&&k.charAt(0)==='_'?undefined:v}))}
/* ---- Entfernungsfeld und KI ---- */
var GS=10;
function field(c){return fieldFor(c,'h',c.hole[0],c.hole[1])}
function fieldFor(c,key,tx,ty){
  c._ff=c._ff||{};if(c._ff[key])return c._ff[key];
  var nx=Math.ceil(W/GS)+1,ny=Math.ceil(H/GS)+1,d=new Float32Array(nx*ny).fill(9999),segs=segsOf(c),free=new Uint8Array(nx*ny),ix,iy,k;
  for(iy=0;iy<ny;iy++)for(ix=0;ix<nx;ix++){
    var x=ix*GS,y=iy*GS,ok=x>c.rect[0]+R&&x<c.rect[2]-R&&y>c.rect[1]+R&&y<c.rect[3]-R;
    if(ok)for(k=0;k<segs.length;k++)if(segDist(x,y,segs[k])[0]<R+1){ok=false;break}
    if(ok){var z=zoneAt(c,x,y);if(z&&z.k==='water')ok=false}
    if(ok&&c.bump)for(k=0;k<c.bump.length;k++)if(Math.hypot(x-c.bump[k][0],y-c.bump[k][1])<c.bump[k][2]+R)ok=false;
    free[iy*nx+ix]=ok?1:0;
  }
  var q=[],hi=Math.round(tx/GS),hj=Math.round(ty/GS);
  d[hj*nx+hi]=0;q.push(hj*nx+hi);
  var LK=(c.tp||[]).concat(c.fly||[]);
  var padA=[];LK.forEach(function(t){var a=[];for(iy=0;iy<ny;iy++)for(ix=0;ix<nx;ix++)if(Math.hypot(ix*GS-t.a[0],iy*GS-t.a[1])<16&&free[iy*nx+ix])a.push(iy*nx+ix);padA.push(a)});
  for(var h=0;h<q.length;h++){
    var cur=q[h],cx=cur%nx,cy=(cur/nx)|0,dv=d[cur];
    for(var oy=-1;oy<=1;oy++)for(var ox=-1;ox<=1;ox++){
      if(!ox&&!oy)continue;var X=cx+ox,Y=cy+oy;if(X<0||Y<0||X>=nx||Y>=ny)continue;var id=Y*nx+X;
      if(!free[id]||d[id]<=dv+1)continue;
      if(ox&&oy&&(!free[cy*nx+X]||!free[Y*nx+cx]))continue;
      d[id]=dv+1;q.push(id);
    }
    LK.forEach(function(t,ti){if(Math.hypot(cx*GS-t.b[0],cy*GS-t.b[1])<16)padA[ti].forEach(function(a){if(d[a]>dv+1){d[a]=dv+1;q.push(a)}})});
  }
  c._ff[key]={d:d,nx:nx,ny:ny};return c._ff[key];
}
function fieldAt(c,x,y,f0){var f=f0||field(c),ix=Math.round(x/GS),iy=Math.round(y/GS);if(ix<0||iy<0||ix>=f.nx||iy>=f.ny)return 9999;return f.d[iy*f.nx+ix]}
function simShot(c,t0,x,y,ang,pow){
  var b={x:x,y:y,vx:Math.cos(ang)*pow*MAXV,vy:Math.sin(ang)*pow*MAXV,st:1,str:1,done:0,ev:0,tcd:0,wt:0,sc:0,air:0,rcd:0},t=t0,n=0,dt=1/120;
  var sv=c.dopen?c.dopen.slice():null;
  while(n++<1800){t+=dt;b.ev=0;ballStep(c,t,b,dt);if(b.st!==1&&!(b.air>0))break}
  if(sv){b.opened=c.dopen.some(function(v,i){return v&&!sv[i]});for(var i=0;i<sv.length;i++)c.dopen[i]=sv[i]}
  return b;
}
var LV={leicht:{n:14,ang:.1,pw:.14},mittel:{n:55,ang:.035,pw:.06},schwer:{n:130,ang:.01,pw:.02}};
function aiShot(S,i,lvl){
  var b=S.balls[i],c=S.c,cf=LV[lvl]||LV.mittel,best=null,bs=1e9,cands=[],k,L;
  var cl=-1;if(c.doors)for(k=0;k<c.doors.length;k++)if(!c.dopen[k]){cl=k;break}
  var tg=cl>=0?c.doors[cl].sw:c.hole,f=cl>=0?fieldFor(c,'s'+cl,tg[0],tg[1]):field(c);
  /* Kandidatenrichtungen: Abstieg im Feld, direkt zum Loch, zufällig */
  var ix=Math.round(b.x/GS),iy=Math.round(b.y/GS),px=ix,py=iy;
  var look=[3,5,8,12,18,26,38,55,80,110],path=[];
  for(k=0;k<140;k++){
    var bv=f.d[py*f.nx+px],nx2=px,ny2=py;
    for(var oy=-1;oy<=1;oy++)for(var ox=-1;ox<=1;ox++){var X=px+ox,Y=py+oy;if(X<0||Y<0||X>=f.nx||Y>=f.ny)continue;if(f.d[Y*f.nx+X]<bv){bv=f.d[Y*f.nx+X];nx2=X;ny2=Y}}
    if(nx2===px&&ny2===py)break;px=nx2;py=ny2;path.push([px*GS,py*GS]);
  }
  look.forEach(function(l){var p=path[Math.min(l,path.length)-1];if(p)cands.push(Math.atan2(p[1]-b.y,p[0]-b.x))});
  cands.push(Math.atan2(tg[1]-b.y,tg[0]-b.x));
  (c.zones||[]).forEach(function(z){if(z.k==='ramp'){var zr=z.r;cands.push(Math.atan2((zr[1]+zr[3])/2-b.y,(zr[0]+zr[2])/2-b.x))}});
  (c.tp||[]).forEach(function(t){cands.push(Math.atan2(t.a[1]-b.y,t.a[0]-b.x))});
  for(k=0;k<cf.n;k++){
    var a;if(k%2===0&&cands.length)a=cands[k%cands.length]+(Math.random()-.5)*.25;else a=Math.random()*6.2832;
    var pw=[.3,.45,.6,.75,.9,1][Math.floor(Math.random()*6)];
    var r=simShot(c,S.t,b.x,b.y,a,pw),sc;
    if(r.st===2)sc=-5000;else if(r.opened)sc=-3000+fieldAt(c,r.x,r.y,f);else if(r.st===3)sc=1500;else sc=fieldAt(c,r.x,r.y,f);
    if(sc<bs){bs=sc;best={a:a,p:pw}}
  }
  if(!best)return {ang:0,pow:.5};
  return {ang:best.a+(Math.random()-.5)*2*cf.ang,pow:Math.max(.05,Math.min(1,best.p*(1+(Math.random()-.5)*2*cf.pw)))};
}
root.MG={C:C,R:R,HR:HR,W:W,H:H,MAXV:MAXV,newHole:newHole,newHoleC:newHoleC,sanitize:sanitize,addCustom:addCustom,removeCustom:removeCustom,slim:slim,step:step,shoot:shoot,aiShot:aiShot,segsOf:segsOf,wallsOf:wallsOf,moverSegs:moverSegs,windOn:windOn,gateClosed:gateClosed,zoneAt:zoneAt,fieldAt:fieldAt,ballStep:ballStep,segDist:segDist};
})(typeof module!=='undefined'?module.exports:(typeof window!=='undefined'?window:this));
if(typeof module!=='undefined'&&module.exports.MG)module.exports=module.exports.MG;
