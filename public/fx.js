/* Gemeinsame Effekte für die Kartenspiele: Töne (WebAudio, ohne Dateien), Avatare, Kartenoptik, Animationen. */
window.FX=(function(){
  var ctx=null,muted=false;try{muted=localStorage.getItem('sh_mute')==='1'}catch(e){}
  function ac(){if(!ctx){try{ctx=new (window.AudioContext||window.webkitAudioContext)()}catch(e){}}if(ctx&&ctx.state==='suspended')try{ctx.resume()}catch(e){}return ctx}
  function tone(f,d,type,vol,when,slide){var c=ac();if(!c)return;var t=c.currentTime+(when||0),o=c.createOscillator(),g=c.createGain();o.type=type||'sine';o.frequency.setValueAtTime(f,t);if(slide)o.frequency.exponentialRampToValueAtTime(slide,t+d);g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(vol||.15,t+.008);g.gain.exponentialRampToValueAtTime(0.0001,t+d);o.connect(g);g.connect(c.destination);o.start(t);o.stop(t+d+.02)}
  function noise(d,vol,freq,when,q){var c=ac();if(!c)return;var t=c.currentTime+(when||0),n=Math.max(1,Math.floor(c.sampleRate*d)),b=c.createBuffer(1,n,c.sampleRate),a=b.getChannelData(0);for(var i=0;i<n;i++)a[i]=(Math.random()*2-1)*(1-i/n);var s=c.createBufferSource();s.buffer=b;var f=c.createBiquadFilter();f.type='bandpass';f.frequency.value=freq||2500;f.Q.value=q||.8;var g=c.createGain();g.gain.value=vol||.2;s.connect(f);f.connect(g);g.connect(c.destination);s.start(t)}
  var S={
    shuffle:function(){for(var i=0;i<16;i++)noise(.05,.16,1800+Math.random()*2500,i*.045,.6)},
    deal:function(){noise(.07,.22,3200,0,.7)},
    card:function(){noise(.06,.3,2200,0,.7);tone(150,.09,'sine',.18,0,70)},
    take:function(){noise(.09,.22,1500,0,.6);tone(520,.1,'triangle',.08,.02,760)},
    win:function(){tone(660,.14,'triangle',.14,0);tone(880,.2,'triangle',.14,.1)},
    sweep:function(){noise(.18,.15,1200,0,.5)},
    ping:function(){tone(990,.09,'sine',.09,0)},
    bid:function(){tone(420,.08,'square',.05,0);tone(560,.1,'square',.05,.07)},
    err:function(){tone(180,.15,'sawtooth',.1,0,120)},
    good:function(){[523,659,784,1047].forEach(function(f,i){tone(f,.22,'triangle',.14,i*.11)})},
    bad:function(){[392,330,262].forEach(function(f,i){tone(f,.26,'triangle',.13,i*.15)})}
  };
  function play(n){if(muted)return;var c=ac();if(!c)return;try{S[n]&&S[n]()}catch(e){}}

  var NS='http://www.w3.org/2000/svg';
  function hash(s){var h=0;for(var i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))|0;return Math.abs(h)}
  /* ---------- Symbole (Farben) ---------- */
  var SUITPATH=[
    '<circle cx="50" cy="29" r="23"/><circle cx="26" cy="62" r="23"/><circle cx="74" cy="62" r="23"/><path d="M45 56 C45 78 41 90 30 97 L70 97 C59 90 55 78 55 56Z"/>',
    '<path d="M50 3 C50 3 6 37 6 62 C6 77 18 86 31 86 C39 86 45 82 48 76 C47 87 43 93 34 97 L66 97 C57 93 53 87 52 76 C55 82 61 86 69 86 C82 86 94 77 94 62 C94 37 50 3 50 3Z"/>',
    '<path d="M50 93 C18 68 4 48 4 30 C4 15 15 5 28 5 C38 5 46 11 50 20 C54 11 62 5 72 5 C85 5 96 15 96 30 C96 48 82 68 50 93Z"/>',
    '<path d="M50 3 C60 22 78 38 92 50 C78 62 60 78 50 97 C40 78 22 62 8 50 C22 38 40 22 50 3Z"/>'];
  /* ---------- Bildkarten ---------- */
  var FACE={
    K:'<path d="M20 46 L16 28 Q30 21 44 28 L40 46Z" fill="ROBE"/><path d="M16 28 Q30 21 44 28" fill="none" stroke="#e8b923" stroke-width="2"/><circle cx="30" cy="17" r="8" fill="#f4cfa8" stroke="#8a5a30" stroke-width=".6"/><path d="M22 19 Q30 34 38 19 Q30 24 22 19Z" fill="#d9d4cc" stroke="#8a8780" stroke-width=".5"/><path d="M20 11 L21 2 L26 7 L30 0 L34 7 L39 2 L40 11Z" fill="#f2c230" stroke="#a67c00" stroke-width=".6"/><circle cx="27.3" cy="16" r=".9" fill="#222"/><circle cx="32.7" cy="16" r=".9" fill="#222"/>',
    D:'<path d="M18 46 L16 29 Q30 22 44 29 L42 46Z" fill="ROBE"/><path d="M16 29 Q30 22 44 29" fill="none" stroke="#e8b923" stroke-width="2"/><path d="M20 20 Q19 4 30 4 Q41 4 40 20 Q38 28 36 30 L24 30 Q22 28 20 20Z" fill="#7a4a1d"/><circle cx="30" cy="17" r="7.5" fill="#f6d4b0" stroke="#8a5a30" stroke-width=".6"/><path d="M23 10 Q30 6 37 10" fill="#7a4a1d"/><path d="M24 7 L26 2 L30 5 L34 2 L36 7Z" fill="#f2c230" stroke="#a67c00" stroke-width=".5"/><circle cx="27.4" cy="17" r=".9" fill="#222"/><circle cx="32.6" cy="17" r=".9" fill="#222"/><path d="M28 21 Q30 22.5 32 21" stroke="#c0392b" stroke-width=".8" fill="none"/>',
    B:'<path d="M20 46 L17 29 Q30 22 43 29 L40 46Z" fill="ROBE"/><path d="M17 29 Q30 22 43 29" fill="none" stroke="#e8b923" stroke-width="2"/><path d="M21 17 Q20 26 23 28 L37 28 Q40 26 39 17Z" fill="#6b4a2a"/><circle cx="30" cy="17" r="7.8" fill="#f4cfa8" stroke="#8a5a30" stroke-width=".6"/><path d="M21 14 Q30 -4 40 13 Q30 9 21 14Z" fill="ROBE" stroke="#0004" stroke-width=".5"/><path d="M38 8 Q50 -2 52 10 Q46 4 40 10Z" fill="#f2c230" stroke="#a67c00" stroke-width=".4"/><circle cx="27.3" cy="17" r=".9" fill="#222"/><circle cx="32.7" cy="17" r=".9" fill="#222"/><path d="M28 21 Q30 22 32 21" stroke="#8a3a2a" stroke-width=".8" fill="none"/>'
  };
  /* ---------- Figuren-Avatare ---------- */
  var AO={
    bear:{c1:'#c98a56',c2:'#7d4b25',ear:'round',inn:'#f0bf96',mz:'#ecd3ae',nose:'#2b1a12'},
    rabbit:{c1:'#ffffff',c2:'#c7c7d8',ear:'tall',inn:'#ffb6c8',mz:'#ffffff',nose:'#ff8fa8',tooth:1},
    owl:{c1:'#b4895a',c2:'#5e4326',ear:'tuft',eye:'owl',beak:'#f2b134',mz:'#ead9b2'},
    chicken:{c1:'#ffffff',c2:'#d9d9d9',ear:'comb',beak:'#f2a024',mz:'#ffffff'},
    fox:{c1:'#f8933a',c2:'#b54e17',ear:'point',inn:'#3a2a24',mz:'#fff7ee',nose:'#1d1d1d'},
    cat:{c1:'#a4acbd',c2:'#5d6577',ear:'point',inn:'#ffb3c1',mz:'#eef1f7',nose:'#ff8fa8',whisk:1},
    frog:{c1:'#7fe05f',c2:'#2f8f3a',ear:'frog',mz:'#d4f7ba',frog:1},
    sheep:{c1:'#6f6862',c2:'#38332f',ear:'sheep',mz:'#8c847d',nose:'#1c1c1c',wool:'#fff6e4'},
    lion:{c1:'#f7bc55',c2:'#d68a22',ear:'round',inn:'#f0bf96',mz:'#fbe3b0',nose:'#4a2a18',mane:'#a5551f'},
    panda:{c1:'#ffffff',c2:'#d4d4d4',ear:'round',earc:'#222',inn:'#444',mz:'#ffffff',nose:'#111',patch:1},
    pig:{c1:'#ffb8c8',c2:'#e5819a',ear:'flop',inn:'#ff8fa8',mz:'#ff9fb6',nose:'#b64a68',pig:1},
    koala:{c1:'#bcc1cc',c2:'#7b8190',ear:'big',inn:'#f4ecf1',mz:'#a9aebb',nose:'#222',bignose:1}
  };
  var AK=Object.keys(AO),NM={Karl:'bear',Heidi:'rabbit',Otto:'owl',Erna:'chicken',Fritz:'fox',Lotte:'cat',Willi:'frog',Gerda:'sheep'};
  function avBody(k,o){
    var u='',d='';
    var gid='fxg_'+k;
    d+='<radialGradient id="'+gid+'" cx="35%" cy="28%" r="85%"><stop offset="0" stop-color="'+o.c1+'"/><stop offset="1" stop-color="'+o.c2+'"/></radialGradient>';
    var F='url(#'+gid+')',ST=o.c2;
    if(o.mane)u+='<circle cx="50" cy="54" r="46" fill="'+o.mane+'"/><circle cx="50" cy="54" r="40" fill="#c46a26" opacity=".6"/>';
    if(o.wool){[[22,30],[40,18],[60,18],[78,30],[16,50],[84,50]].forEach(function(p){u+='<circle cx="'+p[0]+'" cy="'+p[1]+'" r="15" fill="'+o.wool+'" stroke="#d9cdb4" stroke-width="1.2"/>'})}
    var ec=o.earc||o.c2;
    if(o.ear==='round')u+='<circle cx="22" cy="27" r="14" fill="'+ec+'"/><circle cx="22" cy="27" r="8" fill="'+o.inn+'"/><circle cx="78" cy="27" r="14" fill="'+ec+'"/><circle cx="78" cy="27" r="8" fill="'+o.inn+'"/>';
    if(o.ear==='big')u+='<circle cx="16" cy="33" r="20" fill="'+ec+'"/><circle cx="16" cy="33" r="12" fill="'+o.inn+'"/><circle cx="84" cy="33" r="20" fill="'+ec+'"/><circle cx="84" cy="33" r="12" fill="'+o.inn+'"/>';
    if(o.ear==='tall')u+='<ellipse cx="34" cy="16" rx="10" ry="25" fill="'+ec+'"/><ellipse cx="34" cy="18" rx="5.5" ry="19" fill="'+o.inn+'"/><ellipse cx="66" cy="16" rx="10" ry="25" fill="'+ec+'"/><ellipse cx="66" cy="18" rx="5.5" ry="19" fill="'+o.inn+'"/>';
    if(o.ear==='point')u+='<path d="M13 46 L20 6 L45 25Z" fill="'+ec+'"/><path d="M21 38 L24 16 L38 26Z" fill="'+o.inn+'"/><path d="M87 46 L80 6 L55 25Z" fill="'+ec+'"/><path d="M79 38 L76 16 L62 26Z" fill="'+o.inn+'"/>';
    if(o.ear==='tuft')u+='<path d="M14 40 L22 6 L44 24Z" fill="'+ec+'"/><path d="M86 40 L78 6 L56 24Z" fill="'+ec+'"/>';
    if(o.ear==='flop')u+='<path d="M16 34 Q4 28 10 52 Q22 52 30 36Z" fill="'+ec+'"/><path d="M84 34 Q96 28 90 52 Q78 52 70 36Z" fill="'+ec+'"/>';
    if(o.ear==='sheep')u+='<ellipse cx="12" cy="52" rx="13" ry="8" transform="rotate(-20 12 52)" fill="'+o.c1+'" stroke="'+ST+'"/><ellipse cx="88" cy="52" rx="13" ry="8" transform="rotate(20 88 52)" fill="'+o.c1+'" stroke="'+ST+'"/>';
    if(o.ear==='comb')u+='<circle cx="38" cy="22" r="9" fill="#e8322d"/><circle cx="50" cy="16" r="10" fill="#e8322d"/><circle cx="62" cy="22" r="9" fill="#e8322d"/>';
    if(o.ear==='frog')u+='<circle cx="30" cy="30" r="15" fill="'+F+'" stroke="'+ST+'" stroke-width="1.5"/><circle cx="70" cy="30" r="15" fill="'+F+'" stroke="'+ST+'" stroke-width="1.5"/>';
    u+='<ellipse cx="50" cy="58" rx="35" ry="33" fill="'+F+'" stroke="'+ST+'" stroke-width="1.6"/>';
    if(o.patch)u+='<ellipse cx="34" cy="52" rx="11" ry="14" transform="rotate(20 34 52)" fill="#222"/><ellipse cx="66" cy="52" rx="11" ry="14" transform="rotate(-20 66 52)" fill="#222"/>';
    if(o.eye==='owl')u+='<circle cx="35" cy="50" r="17" fill="#f6e7c4" stroke="#6b4a2a" stroke-width="1.5"/><circle cx="65" cy="50" r="17" fill="#f6e7c4" stroke="#6b4a2a" stroke-width="1.5"/>';
    u+='<ellipse cx="50" cy="71" rx="'+(o.pig?17:o.bignose?10:18)+'" ry="'+(o.pig?12:o.bignose?9:12)+'" fill="'+o.mz+'"/>';
    var ey=o.frog?36:52,ex=o.frog?31:36,er=o.eye==='owl'?11:10;
    var eyes=[ex,100-ex];
    eyes.forEach(function(x){
      u+='<circle cx="'+x+'" cy="'+ey+'" r="'+er+'" fill="#fff" stroke="#00000030" stroke-width="1"/>';
      u+='<circle cx="'+x+'" cy="'+(ey+1)+'" r="'+(er*.62)+'" fill="#20202c"/><circle cx="'+x+'" cy="'+(ey+1)+'" r="'+(er*.36)+'" fill="#000"/>';
      u+='<circle cx="'+(x-er*.26)+'" cy="'+(ey-er*.18)+'" r="'+(er*.24)+'" fill="#fff"/><circle cx="'+(x+er*.22)+'" cy="'+(ey+er*.3)+'" r="'+(er*.11)+'" fill="#fff" opacity=".8"/>';
    });
    if(o.beak)u+='<path d="M42 62 L58 62 L50 76Z" fill="'+o.beak+'" stroke="#a66a10" stroke-width="1"/>';
    else if(o.pig)u+='<ellipse cx="43" cy="71" rx="2.8" ry="4" fill="'+o.nose+'"/><ellipse cx="57" cy="71" rx="2.8" ry="4" fill="'+o.nose+'"/>';
    else{
      u+='<ellipse cx="50" cy="'+(o.bignose?62:64)+'" rx="'+(o.bignose?9:6.5)+'" ry="'+(o.bignose?6.5:4.6)+'" fill="'+(o.nose||'#222')+'"/><ellipse cx="'+(o.bignose?47:48)+'" cy="'+(o.bignose?60:62.4)+'" rx="2.2" ry="1.2" fill="#fff" opacity=".6"/>';
      u+='<path d="M50 68 L50 72 M43 75 Q50 81 57 75" stroke="#3a2a22" stroke-width="1.8" fill="none" stroke-linecap="round"/>';
      if(o.tooth)u+='<rect x="47" y="75" width="6" height="7" rx="1.5" fill="#fff" stroke="#999" stroke-width=".6"/>';
    }
    if(o.whisk)u+='<path d="M10 66 L30 69 M10 74 L30 72 M90 66 L70 69 M90 74 L70 72" stroke="#fff" stroke-width="1.3" opacity=".9"/>';
    u+='<circle cx="22" cy="68" r="6" fill="#ff7a9a" opacity=".32"/><circle cx="78" cy="68" r="6" fill="#ff7a9a" opacity=".32"/>';
    u+='<ellipse cx="36" cy="36" rx="16" ry="8" transform="rotate(-28 36 36)" fill="#fff" opacity=".3"/>';
    return {defs:d,body:u};
  }
  function suitHtml(si,cls){return '<svg class="si '+(cls||'')+'" viewBox="0 0 100 100"><use href="#fxs'+si+'"/></svg>'}
  var PIP={1:[[50,50]],2:[[50,18],[50,82]],3:[[50,18],[50,50],[50,82]],4:[[30,18],[70,18],[30,82],[70,82]],5:[[30,18],[70,18],[50,50],[30,82],[70,82]],6:[[30,18],[70,18],[30,50],[70,50],[30,82],[70,82]],7:[[30,18],[70,18],[50,34],[30,50],[70,50],[30,82],[70,82]],8:[[30,18],[70,18],[50,34],[30,50],[70,50],[50,66],[30,82],[70,82]],9:[[30,16],[70,16],[30,38],[70,38],[50,50],[30,62],[70,62],[30,84],[70,84]],10:[[30,16],[70,16],[50,27],[30,38],[70,38],[30,62],[70,62],[50,73],[30,84],[70,84]]};
  /* si: Farbe 0 Kreuz 1 Pik 2 Herz 3 Karo; rk: Rangtext; pips: Anzahl (0 = Bild/Ass); face: 'B','D','K','A' */
  function cardInner(si,rk,pips,face){
    var h='<i class="ix"><b>'+rk+'</b>'+suitHtml(si)+'</i><i class="ix ix2"><b>'+rk+'</b>'+suitHtml(si)+'</i><div class="cf">';
    if(pips&&PIP[pips])PIP[pips].forEach(function(p){h+='<s style="left:'+p[0]+'%;top:'+p[1]+'%'+(p[1]>50?';transform:translate(-50%,-50%) rotate(180deg)':'')+'">'+suitHtml(si)+'</s>'});
    else if(face==='A')h+='<s class="ace" style="left:50%;top:50%">'+suitHtml(si)+'</s>';
    else h+='<svg class="fcs" viewBox="0 0 60 90"><use href="#fxf'+face+si+'"/></svg>';
    return h+'</div>';
  }
  function buildDefs(){
    var svg=document.createElementNS(NS,'svg');svg.setAttribute('width','0');svg.setAttribute('height','0');svg.style.cssText='position:absolute;width:0;height:0';
    var h='';
    SUITPATH.forEach(function(p,i){h+='<symbol id="fxs'+i+'" viewBox="0 0 100 100"><g fill="currentColor">'+p+'</g></symbol>'});
    ['K','D','B'].forEach(function(k){for(var si=0;si<4;si++){
      var red=si>=2,robe=red?'#c4161c':'#1f3f86',half=FACE[k].replace(/ROBE/g,robe);
      h+='<symbol id="fxf'+k+si+'" viewBox="0 0 60 90"><rect x="1.5" y="1.5" width="57" height="87" rx="4" fill="'+(red?'#fff1e0':'#eef2ff')+'" stroke="'+robe+'" stroke-width="1.2"/><g>'+half+'<g transform="translate(40 24) scale(.12)" color="'+robe+'"><use href="#fxs'+si+'" x="0" y="0" width="100" height="100"/></g></g><g transform="rotate(180 30 45)">'+half+'</g><path d="M2 45 L58 45" stroke="'+robe+'" stroke-width=".6" opacity=".5"/></symbol>';
    }});
    AK.forEach(function(k){var r=avBody(k,AO[k]);h+='<symbol id="fxa_'+k+'" viewBox="0 0 100 100"><defs>'+r.defs+'</defs>'+r.body+'</symbol>'});
    svg.innerHTML=h;document.body.appendChild(svg);
  }
  function avatar(name,size){
    var base=String(name).replace(/ \(PC\)$/,''),k=NM[base]||AK[hash(base)%AK.length],hue=hash(base)*47%360;
    size=size||44;
    return '<span class="fxav" style="width:'+size+'px;height:'+size+'px;background:radial-gradient(circle at 35% 30%,hsl('+hue+',65%,78%),hsl('+hue+',55%,45%))"><svg viewBox="0 0 100 100" width="'+size+'" height="'+size+'"><use href="#fxa_'+k+'"/></svg></span>';
  }
  if(document.body)buildDefs();else document.addEventListener('DOMContentLoaded',buildDefs);
  function setMute(m){muted=m;try{localStorage.setItem('sh_mute',m?'1':'0')}catch(e){}}
  function muteBtn(){
    var b=document.createElement('button');b.className='fxmute';b.title='Ton an/aus';
    function u(){b.textContent=muted?'🔇':'🔊'}u();
    b.onclick=function(){setMute(!muted);u();if(!muted){ac();play('ping')}};
    document.body.appendChild(b);return b;
  }
  var css='.fxav{display:inline-flex;align-items:center;justify-content:center;border-radius:50%;border:3px solid rgba(255,255,255,.85);box-shadow:0 3px 8px rgba(0,0,0,.55),inset 0 -4px 8px rgba(0,0,0,.25);flex:none;line-height:1;overflow:hidden}.fxav svg{display:block;margin-top:2px}'+
  '.fxmute{position:fixed;left:104px;top:6px;z-index:21;background:rgba(0,0,0,.45);border:1px solid #fff4;color:#fff;border-radius:8px;padding:2px 8px;font-size:16px;cursor:pointer}'+
  '.pc{position:relative;width:var(--cw,64px);height:calc(var(--cw,64px)*1.45);background:linear-gradient(160deg,#fff,#f1efe7);border-radius:calc(var(--cw,64px)*.1);border:1px solid #8d8d84;box-shadow:0 2px 7px rgba(0,0,0,.5);flex:none;color:#15151a;font-family:Georgia,"Times New Roman",serif;user-select:none;overflow:hidden}'+
  '.pc.red{color:#d11a22}'+
  '.pc .si{display:block;width:100%;height:100%;fill:currentColor}'+
  '.pc .ix{position:absolute;left:4%;top:3%;display:flex;flex-direction:column;align-items:center;line-height:1;font-style:normal;width:26%}'+
  '.pc .ix b{font-size:calc(var(--cw,64px)*.3);font-weight:700;letter-spacing:-.04em}.pc .ix .si{width:calc(var(--cw,64px)*.2);height:calc(var(--cw,64px)*.2);margin-top:1px}'+
  '.pc .ix2{left:auto;top:auto;right:4%;bottom:3%;transform:rotate(180deg)}'+
  '.pc .cf{position:absolute;left:22%;right:22%;top:9%;bottom:9%}'+
  '.pc .cf s{position:absolute;transform:translate(-50%,-50%);width:calc(var(--cw,64px)*.21);height:calc(var(--cw,64px)*.21);text-decoration:none}'+
  '.pc .cf s.ace{width:calc(var(--cw,64px)*.5);height:calc(var(--cw,64px)*.5)}'+
  '.pc .cf .fcs{position:absolute;left:-6%;right:-6%;top:-2%;width:112%;height:104%}'+
  '.pc.jk{background:linear-gradient(160deg,#fffbe8,#f4ead0)}'+
  '.pc.ok{cursor:pointer}.pc.no{filter:brightness(.55)}'+
  '.pc.sel{box-shadow:0 0 0 3px #ffe27a,0 2px 7px rgba(0,0,0,.5)}'+
  '.pc.sk{box-shadow:0 0 0 3px #4fd6ff,0 0 16px 4px #4fd6ffaa;animation:fxpulse 1.1s ease-in-out infinite}'+
  '.pc.sk::after{content:"Skat";position:absolute;left:0;right:0;bottom:0;background:#0aa6d6;color:#fff;font:700 calc(var(--cw,64px)*.17)/1.5 system-ui,sans-serif;text-align:center}'+
  '.pc.back{background:repeating-linear-gradient(45deg,#7a1f2b,#7a1f2b 4px,#a02a3a 4px,#a02a3a 8px);border:3px solid #fff}'+
  '@keyframes fxpulse{50%{box-shadow:0 0 0 3px #4fd6ff,0 0 24px 8px #4fd6ffdd}}'+
  '@keyframes fxdeal{from{transform:translate(var(--dx,0),-55vh) rotate(-25deg) scale(.5);opacity:0}to{transform:none;opacity:1}}'+
  '.deal{animation:fxdeal .45s cubic-bezier(.2,.8,.3,1) backwards}'+
  '@keyframes fxfromL{from{transform:translate(-45vw,-18vh) scale(.7);opacity:.2}to{transform:none;opacity:1}}'+
  '@keyframes fxfromR{from{transform:translate(45vw,-18vh) scale(.7);opacity:.2}to{transform:none;opacity:1}}'+
  '@keyframes fxfromM{from{transform:translate(0,30vh) scale(1.1);opacity:.4}to{transform:none;opacity:1}}'+
  '.inL{animation:fxfromL .35s ease-out}.inR{animation:fxfromR .35s ease-out}.inM{animation:fxfromM .3s ease-out}'+
  '@keyframes fxswL{to{transform:translate(-48vw,-22vh) scale(.5);opacity:0}}@keyframes fxswR{to{transform:translate(48vw,-22vh) scale(.5);opacity:0}}@keyframes fxswM{to{transform:translate(0,38vh) scale(.5);opacity:0}}'+
  '.swL{animation:fxswL .4s ease-in .9s forwards}.swR{animation:fxswR .4s ease-in .9s forwards}.swM{animation:fxswM .4s ease-in .9s forwards}'+
  '@keyframes fxpop{from{transform:scale(.6);opacity:0}to{transform:none;opacity:1}}.pop{animation:fxpop .25s ease-out}';
  var st=document.createElement('style');st.textContent=css;document.head.appendChild(st);

  /* ---- Neues Kartenbild, Avatar-Animationen, Flug-Helfer ---- */
  var css2='.pc{border-radius:calc(var(--cw,64px)*.14)!important;border:1px solid #c9c4b4!important;background:linear-gradient(165deg,#ffffff 0%,#fffaf0 60%,#f3ead6 100%)!important;box-shadow:0 1px 0 #fff inset,0 3px 9px rgba(0,0,0,.45)!important}'+
  '.pc .ix b{font-weight:800}'+
  '.pc.red{color:#e0262f}.pc:not(.red):not(.jk):not(.back){color:#1b2340}'+
  '.pc.back{border:calc(var(--cw,64px)*.06) solid #fff!important;background:radial-gradient(circle at 50% 50%,#ffd86b 0 9%,transparent 10%),repeating-conic-gradient(from 0deg,#2a7be0 0 15deg,#5a3fd1 15deg 30deg)!important}'+
  '.pc.ok:hover{transform:translateY(-6px);filter:brightness(1.04)}'+
  '.pc.sel{box-shadow:0 0 0 3px #ffd23f,0 6px 14px rgba(0,0,0,.5)!important;transform:translateY(-10px)}'+
  '@keyframes fxnew{0%,100%{box-shadow:0 0 0 4px #ffe14d,0 0 14px 4px #ffd23fcc,0 4px 10px rgba(0,0,0,.5)}50%{box-shadow:0 0 0 5px #fff3a0,0 0 30px 12px #ffd23f,0 4px 10px rgba(0,0,0,.5)}}'+
  '.pc.nw{outline:none!important;animation:fxnew 1s ease-in-out infinite;transform:translateY(-14px);z-index:3}'+
  '.pc.nw::before{content:"NEU";position:absolute;left:50%;top:-11px;transform:translateX(-50%);background:#ff6a00;color:#fff;font:800 calc(var(--cw,64px)*.17)/1 system-ui,sans-serif;padding:2px 6px;border-radius:8px;z-index:4}'+
  /* Avatar: Atmen, Stimmungen */
  '@keyframes fxbob{0%,100%{transform:translateY(0) scale(1)}50%{transform:translateY(-1.5px) scale(1.03)}}'+
  '.fxav svg{animation:fxbob 3.2s ease-in-out infinite}.fxav:nth-child(2n) svg{animation-delay:-1.1s}.fxav:nth-child(3n) svg{animation-delay:-2.1s}'+
  '@keyframes fxhappy{0%,100%{transform:translateY(0) rotate(0)}20%{transform:translateY(-9px) rotate(-8deg)}40%{transform:translateY(0)}60%{transform:translateY(-7px) rotate(8deg)}80%{transform:translateY(0)}}'+
  '@keyframes fxsad{0%,100%{transform:none}15%,45%,75%{transform:translateX(-4px) rotate(-6deg)}30%,60%,90%{transform:translateX(4px) rotate(6deg)}}'+
  '@keyframes fxwow{0%{transform:scale(1)}30%{transform:scale(1.28)}100%{transform:scale(1)}}'+
  '.fxav.m-happy svg{animation:fxhappy .9s ease-in-out}.fxav.m-sad svg{animation:fxsad .9s ease-in-out}.fxav.m-wow svg{animation:fxwow .6s ease-out}'+
  '.fxav{position:relative;overflow:visible!important}'+
  '.fxav .fxb{position:absolute;right:-8px;top:-12px;font-size:calc(var(--s,44px)*.5);line-height:1;animation:fxpop .25s ease-out;filter:drop-shadow(0 2px 2px rgba(0,0,0,.5));pointer-events:none;z-index:5}'+
  '.fxav.fxturn{box-shadow:0 0 0 3px #ffd23f,0 0 14px 3px #ffd23fbb}';
  var st2=document.createElement('style');st2.textContent=css2;document.head.appendChild(st2);
  var MOODS={happy:'😄',sad:'😖',wow:'😮',cool:'😎',angry:'😠',love:'😍'};
  function mood(el,m,ms){
    if(!el)return;['m-happy','m-sad','m-wow'].forEach(function(c){el.classList.remove(c)});
    var old=el.querySelector('.fxb');if(old)old.remove();
    void el.offsetWidth;var cls=(m==='happy'||m==='cool'||m==='love')?'m-happy':(m==='sad'||m==='angry')?'m-sad':'m-wow';el.classList.add(cls);
    var b=document.createElement('i');b.className='fxb';b.style.setProperty('--s',(el.offsetWidth||44)+'px');b.textContent=MOODS[m]||m;el.appendChild(b);
    setTimeout(function(){if(b.parentNode)b.remove();el.classList.remove(cls)},ms||1600);
  }
  function snap(sel){var m={};document.querySelectorAll(sel).forEach(function(e){var c=e.getAttribute('data-c');if(c!==null)m[c]=e.getBoundingClientRect()});return m}
  function flyIn(map,sel,fb){
    document.querySelectorAll(sel).forEach(function(e){
      var c=e.getAttribute('data-c'),o=map[c]||(fb&&fb(c));if(!o||!e.animate)return;
      var n=e.getBoundingClientRect(),dx=o.left-n.left,dy=o.top-n.top;if(Math.abs(dx)<3&&Math.abs(dy)<3)return;
      var a=e.animate([{transform:'translate('+dx+'px,'+dy+'px) rotate('+(dx>0?-10:10)+'deg) scale('+(o.width/n.width||1)+')',zIndex:50},{transform:'translate(0,0) rotate(0) scale(1)',zIndex:50}],{duration:520,easing:'cubic-bezier(.2,.8,.25,1)'});
      e.style.zIndex=50;a.onfinish=a.oncancel=function(){e.style.zIndex=''};
    });
  }
  function toast(t){var e=document.getElementById('fxtoast');if(!e){e=document.createElement('div');e.id='fxtoast';e.style.cssText='position:fixed;left:50%;top:50px;transform:translateX(-50%);background:#fff;color:#222;padding:8px 16px;border-radius:12px;z-index:50;font:700 14px system-ui,sans-serif;display:none;box-shadow:0 4px 14px #0008';document.body.appendChild(e)}e.textContent=t;e.style.display='block';clearTimeout(toast.t);toast.t=setTimeout(function(){e.style.display='none'},3500)}

  /* Siegesanimation: Konfetti, Feuerwerk, Pokal. o={title,sub,me,key} */
  var vLast='';
  function victory(o){
    o=o||{};if(o.key&&o.key===vLast)return;vLast=o.key||'';
    var old=document.getElementById('fxvic');if(old)old.remove();
    var big=!!o.me,dur=big?7000:3800,box=document.createElement('div');box.id='fxvic';
    box.style.cssText='position:fixed;inset:0;z-index:300;pointer-events:none;overflow:hidden';
    var cv=document.createElement('canvas'),W=innerWidth,H=innerHeight,dpr=Math.min(2,devicePixelRatio||1);cv.width=W*dpr;cv.height=H*dpr;cv.style.cssText='position:absolute;inset:0;width:100%;height:100%';
    var ban=document.createElement('div');ban.style.cssText='position:absolute;left:50%;top:14%;transform:translate(-50%,0);text-align:center;font-family:system-ui,sans-serif;color:#fff;text-shadow:0 3px 14px rgba(0,0,0,.65);transition:opacity .8s';
    ban.innerHTML='<div id="fxtr" style="font-size:'+(big?96:64)+'px;line-height:1;filter:drop-shadow(0 6px 10px rgba(0,0,0,.5))">🏆</div><div style="font-size:'+(big?34:24)+'px;font-weight:800;margin-top:6px;background:linear-gradient(90deg,#ffe27a,#fff,#ffe27a);-webkit-background-clip:text;background-clip:text;color:transparent;text-shadow:none;filter:drop-shadow(0 2px 6px rgba(0,0,0,.7))">'+(o.title||'Sieg!')+'</div>'+(o.sub?'<div style="font-size:17px;margin-top:4px;opacity:.95">'+o.sub+'</div>':'');
    box.appendChild(cv);box.appendChild(ban);document.body.appendChild(box);
    var c=cv.getContext('2d'),P=[],R=[],t0=performance.now(),last=t0,cols=['#ff5a5f','#ffd23f','#3bceac','#4cc9f0','#b388ff','#ff9f1c','#ffffff'];
    function conf(n,x0,x1){for(var i=0;i<n;i++)P.push({x:x0+Math.random()*(x1-x0),y:-20-Math.random()*H*.4,vx:(Math.random()-.5)*120,vy:90+Math.random()*190,r:Math.random()*6.28,vr:(Math.random()-.5)*10,w:6+Math.random()*7,h:3+Math.random()*5,c:cols[Math.random()*cols.length|0],ph:Math.random()*6.28})}
    function burst(x,y){var col=cols[Math.random()*6|0],n=big?70:44;for(var i=0;i<n;i++){var a=i/n*6.283+Math.random()*.1,v=90+Math.random()*190;R.push({x:x,y:y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,l:1.1+Math.random()*.5,c:i%5===0?'#fff':col})}}
    conf(big?170:70,0,W);var nb=0,nextB=250;
    var tr=document.getElementById('fxtr');if(tr&&tr.animate)tr.animate([{transform:'scale(.2) rotate(-25deg)',opacity:0},{transform:'scale(1.25) rotate(8deg)',opacity:1,offset:.4},{transform:'scale(1) rotate(-4deg)'},{transform:'scale(1.07) rotate(4deg)'},{transform:'scale(1) rotate(-4deg)'}],{duration:1700,iterations:Math.ceil(dur/1700),easing:'ease-in-out'});
    try{play('win')}catch(e){}
    function frame(now){
      var dt=Math.min(.05,(now-last)/1000);last=now;var el=now-t0;
      c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,W,H);
      if(el<dur-1500){if(el>nextB){nextB+=big?420:800;burst(W*(.15+Math.random()*.7),H*(.12+Math.random()*.38));if(big&&nb++%3===0)conf(26,0,W)}}
      else ban.style.opacity=0;
      P=P.filter(function(p){p.vy+=60*dt;p.x+=(p.vx+Math.sin(el/400+p.ph)*50)*dt;p.y+=p.vy*dt*.6;p.r+=p.vr*dt;if(p.y>H+30)return false;c.save();c.translate(p.x,p.y);c.rotate(p.r);c.scale(1,Math.cos(p.r*1.7));c.fillStyle=p.c;c.fillRect(-p.w/2,-p.h/2,p.w,p.h);c.restore();return true});
      c.globalCompositeOperation='lighter';
      R=R.filter(function(q){q.vy+=120*dt;q.vx*=.985;q.x+=q.vx*dt;q.y+=q.vy*dt;q.l-=dt;if(q.l<=0)return false;c.globalAlpha=Math.min(1,q.l*1.4);c.fillStyle=q.c;c.beginPath();c.arc(q.x,q.y,2.6,0,6.283);c.fill();return true});
      c.globalAlpha=1;c.globalCompositeOperation='source-over';
      if(el<dur&&document.body.contains(box))requestAnimationFrame(frame);else box.remove();
    }
    requestAnimationFrame(frame);
  }
  return {victory:victory,mood:mood,snap:snap,flyIn:flyIn,toast:toast,unlock:ac,play:play,avatar:avatar,cardInner:cardInner,suitHtml:suitHtml,muteBtn:muteBtn,isMuted:function(){return muted}};
})();
