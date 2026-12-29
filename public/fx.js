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
  var AV=['🐻','🐰','🦉','🐔','🦊','🐱','🐸','🐑','🦁','🐼','🐙','🐯','🐨','🐵','🦄','🐺'],NM={Karl:'🐻',Heidi:'🐰',Otto:'🦉',Erna:'🐔',Fritz:'🦊',Lotte:'🐱',Willi:'🐸',Gerda:'🐑'};
  function hash(s){var h=0;for(var i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))|0;return Math.abs(h)}
  function avatar(name,size,human){
    var base=String(name).replace(/ \(PC\)$/,''),em=NM[base]||AV[hash(base)%AV.length],hue=hash(base)*47%360;
    size=size||44;
    return '<span class="fxav" style="width:'+size+'px;height:'+size+'px;font-size:'+(size*.62)+'px;background:radial-gradient(circle at 35% 30%,hsl('+hue+',70%,70%),hsl('+hue+',55%,38%))">'+em+'</span>';
  }
  var PIP={1:[[50,50]],2:[[50,18],[50,82]],3:[[50,18],[50,50],[50,82]],4:[[30,18],[70,18],[30,82],[70,82]],5:[[30,18],[70,18],[50,50],[30,82],[70,82]],6:[[30,18],[70,18],[30,50],[70,50],[30,82],[70,82]],7:[[30,18],[70,18],[50,34],[30,50],[70,50],[30,82],[70,82]],8:[[30,18],[70,18],[50,34],[30,50],[70,50],[50,66],[30,82],[70,82]],9:[[30,16],[70,16],[30,38],[70,38],[50,50],[30,62],[70,62],[30,84],[70,84]],10:[[30,16],[70,16],[50,27],[30,38],[70,38],[30,62],[70,62],[50,73],[30,84],[70,84]]};
  /* sym: Farbsymbol, rk: Rangtext, red: bool, pips: Anzahl (0 = Bildkarte), face: Buchstabe der Bildkarte, ace: bool */
  function cardInner(sym,rk,red,pips,face){
    var h='<i class="ix"><b>'+rk+'</b><u>'+sym+'</u></i><i class="ix ix2"><b>'+rk+'</b><u>'+sym+'</u></i><div class="cf">';
    if(pips&&PIP[pips])PIP[pips].forEach(function(p){h+='<s style="left:'+p[0]+'%;top:'+p[1]+'%'+(p[1]>50?';transform:translate(-50%,-50%) rotate(180deg)':'')+'">'+sym+'</s>'});
    else if(face==='A')h+='<s class="ace" style="left:50%;top:50%">'+sym+'</s>';
    else h+='<div class="fc"><span>'+face+'</span><em>'+sym+'</em></div>';
    return h+'</div>';
  }
  function setMute(m){muted=m;try{localStorage.setItem('sh_mute',m?'1':'0')}catch(e){}}
  function muteBtn(){
    var b=document.createElement('button');b.className='fxmute';b.title='Ton an/aus';
    function u(){b.textContent=muted?'🔇':'🔊'}u();
    b.onclick=function(){setMute(!muted);u();if(!muted){ac();play('ping')}};
    document.body.appendChild(b);return b;
  }
  var css='.fxav{display:inline-flex;align-items:center;justify-content:center;border-radius:50%;border:2px solid rgba(255,255,255,.75);box-shadow:0 2px 6px rgba(0,0,0,.5);flex:none;line-height:1}'+
  '.fxmute{position:fixed;left:104px;top:6px;z-index:21;background:rgba(0,0,0,.45);border:1px solid #fff4;color:#fff;border-radius:8px;padding:2px 8px;font-size:16px;cursor:pointer}'+
  '.pc{position:relative;width:var(--cw,64px);height:calc(var(--cw,64px)*1.45);background:linear-gradient(160deg,#fff,#f0eee6);border-radius:calc(var(--cw,64px)*.11);border:1px solid #9a9a90;box-shadow:0 2px 7px rgba(0,0,0,.5);flex:none;color:#15151a;font-family:Georgia,"Times New Roman",serif;user-select:none;overflow:hidden}'+
  '.pc.red{color:#c4161c}'+
  '.pc .ix{position:absolute;left:6%;top:4%;display:flex;flex-direction:column;align-items:center;line-height:.95;font-style:normal;width:22%}'+
  '.pc .ix b{font-size:calc(var(--cw,64px)*.27);font-weight:700}.pc .ix u{text-decoration:none;font-size:calc(var(--cw,64px)*.22)}'+
  '.pc .ix2{left:auto;top:auto;right:6%;bottom:4%;transform:rotate(180deg)}'+
  '.pc .cf{position:absolute;left:24%;right:24%;top:11%;bottom:11%}'+
  '.pc .cf s{position:absolute;transform:translate(-50%,-50%);text-decoration:none;font-size:calc(var(--cw,64px)*.27);line-height:1}'+
  '.pc .cf s.ace{font-size:calc(var(--cw,64px)*.62)}'+
  '.pc .fc{position:absolute;inset:0;border:1.5px solid currentColor;border-radius:4px;display:flex;flex-direction:column;align-items:center;justify-content:center;background:linear-gradient(180deg,rgba(255,215,120,.28),rgba(255,215,120,.06))}'+
  '.pc .fc span{font-size:calc(var(--cw,64px)*.42);font-weight:700}.pc .fc em{font-style:normal;font-size:calc(var(--cw,64px)*.3)}'+
  '.pc.jk{background:linear-gradient(160deg,#fff8dc,#f3e6b3)}'+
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
  function toast(t){var e=document.getElementById('fxtoast');if(!e){e=document.createElement('div');e.id='fxtoast';e.style.cssText='position:fixed;left:50%;top:50px;transform:translateX(-50%);background:#fff;color:#222;padding:8px 16px;border-radius:12px;z-index:50;font:700 14px system-ui,sans-serif;display:none;box-shadow:0 4px 14px #0008';document.body.appendChild(e)}e.textContent=t;e.style.display='block';clearTimeout(toast.t);toast.t=setTimeout(function(){e.style.display='none'},3500)}
  return {toast:toast,unlock:ac,play:play,avatar:avatar,cardInner:cardInner,muteBtn:muteBtn,isMuted:function(){return muted}};
})();
