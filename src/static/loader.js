(function () {
  var el = document.getElementById('loader');
  if (!el) return;

  // 1. Riconosci se è un ricaricamento (F5 / Cmd+R)
  var isReload = false;
  try {
    var nav = performance.getEntriesByType('navigation')[0];
    if (nav) {
      isReload = (nav.type === 'reload');
    } else if (performance.navigation) {
      isReload = (performance.navigation.type === 1);
    }
  } catch (e) {}

  // 2. Riconosci se proviene da una navigazione interna (altra pagina del sito)
  var isInternalNav = false;
  if (document.referrer) {
    try {
      var ref = new URL(document.referrer);
      if (ref.origin === window.location.origin) {
        isInternalNav = true;
      }
    } catch (e) {}
  }

  var skipOnce = false;
  try {
    skipOnce = (sessionStorage.getItem('fatpix_skip_loader_once') === '1');
    if (skipOnce) sessionStorage.removeItem('fatpix_skip_loader_once');
  } catch (e) {}

  var alreadyShown = null;
  try { alreadyShown = sessionStorage.getItem('portfolio_loader_shown'); } catch (e) {}

  // Se si arriva da Works o da navigazione interna (e non è un reload): salta il loader!
  if (!isReload && (skipOnce || (isInternalNav && alreadyShown))) {
    try {
      sessionStorage.setItem('portfolio_loader_shown', '1');
    } catch (e) {}
    el.remove();
    return;
  }

  // Segna che è stato mostrato per la sessione corrente
  try {
    sessionStorage.setItem('portfolio_loader_shown', '1');
  } catch (e) {}

  var label = document.getElementById('loaderLabel');
  var bar   = document.getElementById('loaderBar');
  var pct   = document.getElementById('loaderPct');
  if (!label || !bar || !pct) return;

  var steps = ['Creating lobby', 'Joining lobby', 'Loading assets', 'Loading works', 'All systems go'];
  var BLOCKS = 20;
  var DURATION = 3000; // ms: durata della barra

  for (var b = 0; b < BLOCKS; b++) bar.appendChild(document.createElement('i'));
  var blocks = bar.children;
  document.body.style.overflow = 'hidden';

  function close() {
    el.classList.add('apri');
    setTimeout(function () {
      el.remove();
      document.body.style.overflow = '';
    }, 850);
  }

  var start = null;
  function frame(now) {
    if (start === null) start = now;
    var t = Math.min((now - start) / DURATION, 1);
    var step = steps[Math.min(Math.floor(t * steps.length), steps.length - 1)];
    if (label.textContent !== step) label.textContent = step;
    pct.textContent = Math.floor(t * 100) + '% complete';
    var on = Math.floor(t * BLOCKS);
    for (var i = 0; i < BLOCKS; i++) blocks[i].className = i < on ? 'on' : '';
    if (t < 1) requestAnimationFrame(frame);
    else setTimeout(close, 450);
  }
  requestAnimationFrame(frame);
})();
