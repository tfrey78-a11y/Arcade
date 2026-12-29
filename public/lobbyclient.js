// Gemeinsamer Lobby-Client fuer alle Spiele der Spielhalle.
(function(){
  function wsUrl(){
    if(window.LOBBY_URL)return window.LOBBY_URL;
    return (location.protocol==='https:'?'wss://':'ws://')+location.host;
  }
  function params(){
    var q=new URLSearchParams(location.search),name=q.get('name')||'';
    try{if(!name)name=localStorage.getItem('sh_name')||'';}catch(e){}
    return {host:q.get('host')==='1',join:q.get('join')||'',name:name||'Spieler'};
  }
  // opts: {game,name,host:bool,join:id,onStatus(text),onReady(),onPeer(name),onData(str),onLeft(who),onClose(text)}
  function cid(){var k='sh_cid',v='';try{v=sessionStorage.getItem(k)||'';if(!v){v=Math.random().toString(36).slice(2,12)+Date.now().toString(36);sessionStorage.setItem(k,v);}}catch(e){v=Math.random().toString(36).slice(2,12);}return v;}
  function connect(opts){
    var ws,closed=false,api={};
    try{ws=new WebSocket(wsUrl());}catch(e){opts.onClose('Keine Verbindung zum Spielserver möglich.');return api;}
    api.ws=ws;
    api.raw=function(s){if(ws.readyState===1)ws.send(s);};
    api.json=function(o){if(ws.readyState===1)ws.send(JSON.stringify(o));};
    api.buffered=function(){return ws.bufferedAmount;};
    api.close=function(){closed=true;try{ws.send(JSON.stringify({t:'leave'}));}catch(e){}try{ws.close();}catch(e){}};
    ws.onopen=function(){
      if(opts.host)ws.send(JSON.stringify({t:'create',cid:cid(),game:opts.game,name:opts.name}));
      else ws.send(JSON.stringify({t:'join',cid:cid(),id:opts.join,game:opts.game,name:opts.name}));
    };
    ws.onmessage=function(e){
      var s=e.data;if(typeof s!=='string')return;
      var c=s.charCodeAt(0);
      if(c===115||c===105){opts.onData(s);return;}
      var m;try{m=JSON.parse(s);}catch(x){return;}
      if(m.t==='created')opts.onStatus('created',m);
      else if(m.t==='joined'){opts.onStatus('joined',m);opts.onReady();}
      else if(m.t==='peer')opts.onPeer(m.name,m.slot);
      else if(m.t==='left')opts.onLeft(m.who,m.slot);
      else if(m.t==='promoted'){if(opts.onPromoted)opts.onPromoted(m.slot,m.snap)}
      else if(m.t==='hostchange'){if(opts.onHostChange)opts.onHostChange(m.name)}
      else if(m.t==='err'){closed=true;opts.onClose(m.m);try{ws.close();}catch(x){}}
    };
    ws.onclose=function(){if(!closed){closed=true;opts.onClose('Die Verbindung zum Spielserver wurde getrennt.');}};
    ws.onerror=function(){};
    return api;
  }
  window.Lobby={cid:cid,connect:connect,params:params,wsUrl:wsUrl};
})();
