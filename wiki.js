(function () {
  var root = document.body.dataset.root, lang = document.body.dataset.lang, L = lang === 'tr' ? 1 : 0;
  var tur = { hero: ['Hero', 'Kahraman'], power: ['Power', 'Güç'], skill: ['Skill', 'Yetenek'], suit: ['Suit', 'Kostüm'], item: ['Item', 'Eşya'], guide: ['Guide', 'Rehber'], place: ['World', 'Dünya'] };
  var soon = ['page coming', 'yakında'];

  // --- arama: Türkçe harf, ek ve küçük yazım hatası fark etmez
  function duz(s) { return s.replace(/[İIı]/g, 'i').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim(); }
  function uzak(a, b) { // en fazla 1 hata: ekleme, silme, değiştirme, yer değiştirme
    if (Math.abs(a.length - b.length) > 1) return false;
    var i = 0; while (i < a.length && a[i] === b[i]) i++;
    return a.slice(i + 1) === b.slice(i + 1) || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i) ||
      (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
  }
  var veri = (window.WIKI || []).map(function (x) {
    return { x: x, n: [duz(x.n[0]), duz(x.n[1]), duz(x.a || '')], k: duz(x.k) };
  });
  function puanla(v, sozler) {
    var top = 0;
    for (var i = 0; i < sozler.length; i++) {
      var s = sozler[i], en = 0;
      for (var d = 0; d < 3; d++) {
        var ad = v.n[d], yakin = d === L ? 1 : 0;
        if (ad === s) en = Math.max(en, 100 + yakin);
        else if (ad.indexOf(s) === 0) en = Math.max(en, 80 + yakin);
        else if ((' ' + ad).indexOf(' ' + s) >= 0) en = Math.max(en, 65 + yakin);
        else if (s.length > 2 && ad.indexOf(s) >= 0) en = Math.max(en, 45 + yakin);
        else if (s.length > 3 && ad.split(' ').some(function (w) { return uzak(s, w); })) en = Math.max(en, 35 + yakin);
      }
      if (!en && (' ' + v.k).indexOf(' ' + s) >= 0) en = 20;
      if (!en && s.length > 4 && v.k.split(' ').some(function (w) { return uzak(s, w); })) en = 8;
      if (!en) return 0;
      top += en;
    }
    return top / sozler.length + (v.x.c === 'hero' ? 25 : v.x.c === 'item' ? 5 : 0) + v.x.r * 3;
  }
  var bos = /^(nasil|nerede|nereden|nedir|ne|olunur|bulunur|yapilir|alinir|kazanilir|icin|how|to|do|i|where|what|is|the|a|an|get|find|make|become|in|of|for)$/; // soru kelimeleri aramayı bozmasın
  function ara(q) {
    var s = duz(q); if (!s) return [];
    var tam = s.split(' '), oz = tam.filter(function (w) { return !bos.test(w); });
    if (oz.length) { tam = oz; s = oz.join(' '); }
    return veri.map(function (v) { return { v: v.x, p: Math.max(puanla(v, tam), v.n[0] === s || v.n[1] === s ? 130 : 0) }; })
      .filter(function (r) { return r.p > 0; }).sort(function (a, b) { return b.p - a.p || a.v.n[L].localeCompare(b.v.n[L], lang); }).slice(0, 12);
  }
  window.wikiSearch = ara;

  var q = document.getElementById('q'), hits = document.getElementById('hits'), sec = -1;
  function kapat() { hits.hidden = true; q.setAttribute('aria-expanded', 'false'); q.removeAttribute('aria-activedescendant'); sec = -1; }
  function goster() {
    if (!q.value.trim()) return kapat();
    var r = ara(q.value); hits.textContent = ''; sec = -1;
    r.forEach(function (o, i) {
      var li = document.createElement('li'), a = document.createElement('a'), im = document.createElement('img'), b = document.createElement('b'), t = document.createElement('small');
      li.id = 'hit' + i; li.setAttribute('role', 'option'); li.setAttribute('aria-selected', 'false');
      a.href = root + (L ? 'tr/' : '') + o.v.u; a.tabIndex = -1; im.src = root + o.v.i; im.alt = '';
      b.textContent = o.v.n[L]; t.textContent = tur[o.v.c][L] + (o.v.r ? '' : ', ' + soon[L]);
      a.append(im, b, t); li.append(a); hits.append(li);
      a.addEventListener('click', kapat);
    });
    if (!r.length) { var li = document.createElement('li'); li.className = 'none'; li.textContent = hits.dataset.none; hits.append(li); }
    hits.hidden = false; hits.scrollTop = 0; q.setAttribute('aria-expanded', 'true');
  }
  function sect(i) {
    var l = hits.querySelectorAll('[role=option]'); if (!l.length) return;
    if (l[sec]) l[sec].setAttribute('aria-selected', 'false');
    sec = (i + l.length) % l.length; l[sec].setAttribute('aria-selected', 'true'); l[sec].scrollIntoView({ block: 'nearest' });
    q.setAttribute('aria-activedescendant', l[sec].id);
  }
  q.addEventListener('input', goster); q.addEventListener('focus', goster);
  q.addEventListener('keydown', function (ev) {
    if (ev.key === 'ArrowDown') { ev.preventDefault(); sect(sec + 1); }
    else if (ev.key === 'ArrowUp') { ev.preventDefault(); sect(sec < 0 ? -1 : sec - 1); }
    else if (ev.key === 'Escape') kapat();
    else if (ev.key === 'Enter') { var a = hits.querySelectorAll('a')[Math.max(sec, 0)]; if (a) { ev.preventDefault(); a.click(); } }
  });
  document.addEventListener('click', function (ev) { if (!ev.target.closest('.search,.try')) kapat(); });
  document.addEventListener('keydown', function (ev) { if (ev.key === '/' && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { ev.preventDefault(); q.focus(); } });
  document.querySelectorAll('[data-try]').forEach(function (b) { b.addEventListener('click', function () { q.value = b.dataset.try; q.focus(); goster(); }); });

  // --- kostüm değiştirme
  var resim = document.getElementById('suit');
  document.querySelectorAll('[data-suit]').forEach(function (b, _, l) {
    b.addEventListener('click', function () { resim.src = b.dataset.suit; l.forEach(function (o) { o.setAttribute('aria-pressed', o === b); }); });
  });

  // --- yetenek ağacı
  var dugum = document.querySelectorAll('.node');
  function ac(id) {
    dugum.forEach(function (o) { o.setAttribute('aria-pressed', o.dataset.node === id); });
    document.querySelectorAll('.nodecard').forEach(function (c) { c.hidden = c.id !== 'n-' + id; });
    document.querySelectorAll('.treemap path').forEach(function (p) { p.classList.toggle('on', p.dataset.to === id); });
  }
  dugum.forEach(function (b) { b.addEventListener('click', function () { ac(b.dataset.node); }); });
  function capa() {
    if (location.hash.indexOf('#n-') !== 0) return;
    var id = location.hash.slice(3);
    if (document.getElementById('n-' + id)) { ac(id); document.getElementById('tree').scrollIntoView(); }
  }
  window.addEventListener('hashchange', function () { kapat(); capa(); }); capa();
})();
