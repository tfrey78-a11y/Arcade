// Zentrale Einstellungen der Spielhalle. Hier eintragen, dann hochladen.
window.SITE = {
  goat: '',      // GoatCounter-Code, z. B. 'meine-spielhalle' (für https://meine-spielhalle.goatcounter.com). Leer = kein Zähler.
  discord: ''    // Einladungslink, z. B. 'https://discord.gg/XXXXXXX'. Leer = Hinweis wird ausgeblendet.
};
<script data-goatcounter="https://arcade.goatcounter.com/count"
        async src="//gc.zgo.at/count.js"></script>
(function () {
  var S = window.SITE;
  if (S.goat && /^[a-z0-9-]+$/i.test(S.goat)) {
    var s = document.createElement('script');
    s.async = true; s.src = 'https://gc.zgo.at/count.js';
    s.setAttribute('data-goatcounter', 'https://' + S.goat + '.goatcounter.com/count');
    document.head.appendChild(s);
  }
  document.addEventListener('DOMContentLoaded', function () {
    document.querySelectorAll('[data-discord]').forEach(function (e) {
      if (S.discord) { if (e.tagName === 'A') e.href = S.discord; e.hidden = false; } else e.hidden = true;
    });
    if (!document.getElementById('footer')) {
      var f = document.createElement('div');
      f.style.cssText = 'position:fixed;right:8px;bottom:3px;z-index:2;font:11px system-ui,sans-serif;opacity:.55';
      f.innerHTML = '<a href="impressum.html" style="color:#fff">Impressum</a> · <a href="datenschutz.html" style="color:#fff">Datenschutz</a>';
      document.body.appendChild(f);
    }
  });
})();
