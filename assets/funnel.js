(function () {
  var CFG = window.NIMOS_FUNNEL || {};
  var ID = CFG.ga4_measurement_id || null;
  var ENDPOINT = CFG.analytics_endpoint || null;

  window.nimosEventQueue = window.nimosEventQueue || [];

  function attribution() {
    var stored = null;
    try { stored = JSON.parse(sessionStorage.getItem('nimos_attribution') || 'null'); } catch (err) { stored = null; }
    if (stored && typeof stored === 'object') { return stored; }
    var out = {};
    try {
      var params = new URLSearchParams(window.location.search);
      ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'].forEach(function (key) {
        var value = params.get(key);
        if (value) { out[key] = value.slice(0, 120); }
      });
      if (Object.keys(out).length) { sessionStorage.setItem('nimos_attribution', JSON.stringify(out)); }
    } catch (err) { out = {}; }
    return out;
  }

  var ATTR = attribution();

  window.nimosTrack = function (name, params) {
    var payload = { event: name, ts: Date.now(), page: window.location.pathname };
    var extras = params || {};
    for (var k in extras) { if (Object.prototype.hasOwnProperty.call(extras, k)) { payload[k] = extras[k]; } }
    for (var a in ATTR) { if (Object.prototype.hasOwnProperty.call(ATTR, a) && payload[a] === undefined) { payload[a] = ATTR[a]; } }
    window.nimosEventQueue.push(payload);
    if (window.nimosEventQueue.length > 100) { window.nimosEventQueue.shift(); }

    if (ID && window.gtag) { window.gtag('event', name, extras); }
    if (ENDPOINT && /^https:\/\//.test(ENDPOINT) && navigator.sendBeacon) {
      try { navigator.sendBeacon(ENDPOINT, JSON.stringify(payload)); } catch (err) {}
    }
    return payload;
  };

  function loadGA(id) {
    if (!id || !/^G-[A-Z0-9]+$/.test(id)) { return; }
    if (window.gtag) { return; }
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', id);
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(id);
    document.head.appendChild(s);
  }
  loadGA(ID);

  document.addEventListener('click', function (e) {
    var el = (e.target && e.target.closest) ? e.target.closest('[data-go]') : null;
    if (!el) { return; }
    var slug = el.getAttribute('data-go') || '';
    var dest = el.getAttribute('href') || '';
    window.nimosTrack('go_click', { go_slug: slug, destination: dest });
    var specific = el.getAttribute('data-go-event');
    if (specific && specific !== 'go_click') { window.nimosTrack(specific, { go_slug: slug, destination: dest }); }
  });

  window.nimosTrack(/\/plugins\/?$/.test(window.location.pathname) ? 'portfolio_view' : 'landing_view', {});
})();
