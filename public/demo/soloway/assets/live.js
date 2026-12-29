// Soloway's page in the portfolio is a still copy; this brings its buttons to life: the menu on a phone, films and photos on the whole
// window, sound, the filters, the formats of an event and the arrows of the team. What the filters and formats show was taken with the page.
(function () {
  var data = JSON.parse(document.getElementById('kept').textContent);
  var root = document.documentElement;
  var all = function (s, from) { return Array.prototype.slice.call((from || document).querySelectorAll(s)); };

  // the menu
  var toggle = document.querySelector('header button[aria-expanded][class*="_toggle"]');
  var sheet = document.querySelector('[class*="_sheet"]');
  var header = document.querySelector('header');
  var open = header.className.split(' ')[0].replace('_header', '_open');
  var menu = function (on) {
    toggle.setAttribute('aria-expanded', on);
    sheet.dataset.open = on;
    sheet.toggleAttribute('inert', !on);
    header.classList.toggle(open, on);
    root.style.overflow = on ? 'hidden' : '';
  };
  if (toggle && sheet) {
    toggle.addEventListener('click', function () { menu(toggle.getAttribute('aria-expanded') !== 'true'); });
    sheet.addEventListener('click', function (e) { if (e.target.closest('a')) menu(false); });
    addEventListener('keydown', function (e) { if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') menu(false); });
    addEventListener('resize', function () { if (!toggle.offsetWidth) menu(false); });
  }

  // a film or a photo on the whole window
  document.addEventListener('click', function (e) {
    var tile = e.target.closest('button[class*="_open"]');
    if (tile) {
      var from = tile.querySelector('video, img');
      var box = tile.closest('section').querySelector('dialog');
      if (!from || !box) return;
      var big = document.createElement(from.tagName);
      big.src = from.currentSrc || from.src;
      big.className = from.className.split(' ')[0].replace('_video', '_viewerVideo');
      if (from.tagName === 'VIDEO') { big.controls = big.autoplay = big.playsInline = true; big.poster = from.poster; big.dataset.whole = ''; } else big.alt = from.alt;
      box.append(big);
      box.showModal();
      return;
    }
    var sound = e.target.closest('button[class*="_sound"]');
    if (sound) {
      var on = sound.getAttribute('aria-pressed') !== 'true';
      all('button[class*="_sound"]').forEach(function (b) {
        var film = b.parentElement.querySelector('video');
        b.setAttribute('aria-pressed', b === sound && on);
        if (film) film.muted = !(b === sound && on);
      });
    }
  });
  all('dialog').forEach(function (box) {
    box.addEventListener('click', function (e) { if (e.target === box || e.target.closest('button')) box.close(); });
    box.addEventListener('close', function () { all('video, img', box).forEach(function (m) { if (m.pause) m.pause(); m.remove(); }); });
  });

  // the filters
  var filters = all('#projects button[aria-pressed][class*="_filter"]');
  var cards = all('#projects button[class*="_open"]');
  var list = cards[0];
  while (list && !cards.every(function (c) { return list.contains(c); })) list = list.parentElement;
  var items = cards.map(function (c) { while (c.parentElement !== list) c = c.parentElement; return c; });
  filters.forEach(function (b, n) {
    b.addEventListener('click', function () {
      filters.forEach(function (o) { o.setAttribute('aria-pressed', o === b); });
      items.forEach(function (it, i) { it.style.display = data.filters[n].indexOf(i) < 0 ? 'none' : ''; });
    });
  });

  // the formats of an event
  var tabs = all('#events [role="tab"]');
  var panel = document.querySelector('#events [role="tabpanel"]');
  tabs.forEach(function (b, n) {
    b.addEventListener('click', function () {
      tabs.forEach(function (o) { o.setAttribute('aria-selected', o === b); o.tabIndex = o === b ? 0 : -1; });
      if (panel) panel.innerHTML = data.tabs[n];
    });
  });

  // the team
  var track = document.querySelector('#team [class*="_track"]');
  var arrows = all('#team button[class*="_arrow"]');
  if (track && arrows.length === 2) {
    var fill = document.querySelector('#team [class*="_progressFill"]');
    var at = function () {
      var room = track.scrollWidth - track.clientWidth;
      arrows[0].disabled = track.scrollLeft < 4;
      arrows[1].disabled = track.scrollLeft > room - 4;
      if (fill) fill.style.transform = 'scaleX(' + (room > 0 ? track.scrollLeft / room : 1) + ')';
    };
    arrows.forEach(function (b, n) { b.addEventListener('click', function () { track.scrollBy({ left: (n ? 1 : -1) * track.clientWidth * 0.8, behavior: 'smooth' }); }); });
    track.addEventListener('scroll', at, { passive: true });
    addEventListener('resize', at);
    at();
  }
})();
