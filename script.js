/* Wortbrücke – kleine Helfer für die Webseite. Kein Tracking, keine Netzwerkanfragen, keine Speicherung.
   1) Ersatzbild, falls ein Screenshot fehlt
   2) App-Store-Knopf zeigt „Bald im App Store“, solange der Platzhalter [APPSTORE_URL] drinsteht
   3) Mini-Rätsel „Probier es aus“ (ohne Tipps, wie das Tagesrätsel) */
(function () {
  'use strict';

  /* ---------- 1) Screenshot-Ersatz ---------- */
  document.querySelectorAll('[data-bild] img').forEach(function (img) {
    var fig = img.closest('[data-bild]');
    var fehlt = function () { fig.classList.add('fehlt'); };
    if (img.complete && img.naturalWidth === 0) fehlt();
    else img.addEventListener('error', fehlt);
  });

  /* ---------- 2) App-Store-Platzhalter ---------- */
  document.querySelectorAll('[data-appstore]').forEach(function (a) {
    var href = a.getAttribute('href') || '';
    if (href.indexOf('[') === -1 && href !== '' && href !== '#') return; // echte Adresse eingetragen
    a.classList.add('bald');
    a.setAttribute('aria-disabled', 'true');
    a.removeAttribute('href');
    var klein = a.querySelector('[data-appstore-klein]');
    if (klein) klein.textContent = 'Bald im';
  });

  /* ---------- 3) Mini-Rätsel ---------- */
  var form = document.getElementById('kette');
  if (!form) return;
  var meldung = document.getElementById('probe-meldung');
  var reihen = Array.prototype.slice.call(form.querySelectorAll('.reihe.offen'));
  var fehler = 0;

  function felder(reihe) { return Array.prototype.slice.call(reihe.querySelectorAll('input.k')); }
  function alleFelder() { return reihen.reduce(function (a, r) { return a.concat(r.classList.contains('geloest') ? [] : felder(r)); }, []); }
  function normal(s) { return (s || '').toLocaleUpperCase('de-DE').replace(/[^A-ZÄÖÜẞß]/g, '').replace(/ẞ/g, 'ß'); }
  function wortVon(reihe) {
    return reihe.querySelector('.gegeben').textContent + felder(reihe).map(function (i) { return i.value; }).join('');
  }
  function sag(text, art) {
    meldung.textContent = text;
    meldung.className = 'meldung' + (art ? ' ' + art : '');
  }

  reihen.forEach(function (reihe) {
    felder(reihe).forEach(function (input, idx, liste) {
      input.addEventListener('input', function () {
        var v = normal(input.value);
        input.value = v.slice(-1);
        input.classList.toggle('voll', input.value !== '');
        if (input.value && idx < liste.length - 1) liste[idx + 1].focus();
        else if (input.value) {
          var alle = alleFelder(); var pos = alle.indexOf(input);
          if (pos > -1 && pos < alle.length - 1) alle[pos + 1].focus();
        }
      });
      input.addEventListener('keydown', function (e) {
        if (e.key === 'Backspace' && !input.value && idx > 0) {
          var vor = liste[idx - 1];
          if (!vor.readOnly) { vor.value = ''; vor.classList.remove('voll'); }
          vor.focus(); e.preventDefault();
        } else if (e.key === 'ArrowLeft' && idx > 0) { liste[idx - 1].focus(); e.preventDefault(); }
        else if (e.key === 'ArrowRight' && idx < liste.length - 1) { liste[idx + 1].focus(); e.preventDefault(); }
      });
      input.addEventListener('focus', function () { input.select(); });
    });
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var offen = reihen.filter(function (r) { return !r.classList.contains('geloest'); });
    if (!offen.length) return;
    var neuGeloest = 0, unvollstaendig = false, falsch = [];
    offen.forEach(function (r) {
      var w = normal(wortVon(r));
      var ok = [r.dataset.loesung].concat(r.dataset.auch ? [r.dataset.auch] : []);
      if (w.length < r.dataset.loesung.length) { unvollstaendig = true; return; }
      if (ok.indexOf(w) > -1) {
        r.classList.add('geloest');
        felder(r).forEach(function (i) { i.readOnly = true; i.tabIndex = -1; });
        neuGeloest++;
      } else falsch.push(r);
    });
    markiereVerbindungen();
    falsch.forEach(function (r) {
      r.classList.remove('wackeln'); void r.offsetWidth; r.classList.add('wackeln');
    });
    if (falsch.length) fehler++;
    var rest = reihen.filter(function (r) { return !r.classList.contains('geloest'); });
    if (!rest.length) {
      sag('Brücke gebaut! Haustür, Türschloss, Schlossgarten' + (fehler ? '' : ' – ganz ohne Fehler') + '.', 'gut');
    } else if (falsch.length) {
      sag('Das passt noch nicht. Denk an beide Nachbarn – oben und unten.', 'schlecht');
      felder(falsch[0]).filter(function (i) { return !i.readOnly; })[0].focus();
    } else if (neuGeloest) {
      sag('Richtig! Weiter mit der nächsten Lücke.', 'gut');
      var naechstes = alleFelder().filter(function (i) { return !i.value; })[0];
      if (naechstes) naechstes.focus();
    } else if (unvollstaendig) {
      sag('Füll erst alle Kästchen einer Lücke aus.', '');
    }
  });

  function markiereVerbindungen() {
    var g = reihen.map(function (r) { return r.classList.contains('geloest'); });
    var texte = [
      g[0] ? 'Haus·tür' : 'Haus·…',
      g[0] && g[1] ? 'Tür·schloss' : (g[0] ? 'Tür·…' : (g[1] ? '…·schloss' : '…·…')),
      g[1] ? 'Schloss·garten' : '…·garten'
    ];
    var fertig = [g[0], g[0] && g[1], g[1]];
    form.querySelectorAll('.verbindung').forEach(function (v, i) {
      v.querySelector('span').textContent = texte[i];
      v.classList.toggle('fertig', !!fertig[i]);
    });
  }

  form.classList.add('aktiv');
})();

/* Auftritte der Figur und sanftes Einblenden beim Scrollen. Nur transform/opacity (CSS und Web Animations API),
   keine Bibliothek, keine Netzwerkanfragen, keine Speicherung. Ohne JavaScript ist alles sichtbar. */
(function () {
  'use strict';
  var ruhigWunsch = window.matchMedia('(prefers-reduced-motion: reduce)');
  function ruhig() { return ruhigWunsch.matches; }
  var uhren = new WeakMap();

  function pose(figur, name) {
    figur.className = figur.className.replace(/\bp-[a-z-]+/, 'p-' + name);
  }
  /** Bewegung einmal abspielen; danach zurück in die Ruhepose "danach" */
  function spiele(figur, anim, start, danach) {
    figur.className = figur.className.replace(/\s*\b(spielt|a-[a-z-]+)\b/g, '');
    pose(figur, start);
    clearTimeout(uhren.get(figur));
    if (ruhig()) return;
    void figur.offsetWidth; // Neustart bei schnellem erneutem Antippen
    figur.classList.add('spielt', 'a-' + anim);
    if (danach) uhren.set(figur, setTimeout(function () {
      figur.classList.remove('spielt', 'a-' + anim);
      pose(figur, danach);
    }, 2100));
  }

  /* ---------- Hero: Antippen (kleines Extra) ---------- */
  var buehne = document.getElementById('buehne');
  var knopf = document.getElementById('figur-knopf');
  if (buehne && knopf && knopf.animate) {
    var figur = knopf.querySelector('.figur');
    var blase = document.getElementById('blase');
    var steine = Array.prototype.slice.call(buehne.querySelectorAll('.bruecke i'));
    var NUMMERN = [
      { anim: 'freuen', pose: 'froh', still: 'froh', text: 'Hui!' },
      { anim: 'sprung-winken', pose: 'froh', still: 'arme-hoch', text: 'Juhu!' },
      { anim: 'winken', pose: 'ruhe', still: 'winkt', text: 'Hallo!' },
      { anim: 'hallo', pose: 'ruhe', still: 'froh', text: 'Das kitzelt!' },
      { anim: 'freuen', pose: 'froh', still: 'arme-hoch', text: 'Wort für Wort!', welle: true }
    ];
    var mal = 0;
    var konfetti = function () {
      var buchstaben = 'WORTBRÜCKE';
      for (var n = 0; n < 10; n++) {
        var s = document.createElement('i');
        s.className = 'funke f' + (n % 3);
        s.setAttribute('aria-hidden', 'true');
        s.setAttribute('data-b', buchstaben[n]);
        buehne.appendChild(s);
        var winkel = -Math.PI * (0.08 + 0.84 * (n / 9));
        var weit = 90 + Math.random() * 40;
        var x = Math.cos(winkel) * weit * 1.25, y = Math.sin(winkel) * weit;
        var dreh = (Math.random() * 120 - 60);
        var a = s.animate([
          { transform: 'translate(0,0) rotate(0deg) scale(.7)', opacity: 1, easing: 'cubic-bezier(.23,1,.32,1)' },
          { transform: 'translate(' + x + 'px,' + y + 'px) rotate(' + dreh + 'deg) scale(1)', opacity: 1, offset: 0.55, easing: 'cubic-bezier(.55,0,.8,.5)' },
          { transform: 'translate(' + x * 1.15 + 'px,' + (y + 70) + 'px) rotate(' + dreh * 1.8 + 'deg) scale(.9)', opacity: 0 }
        ], { duration: 900, fill: 'forwards' });
        a.onfinish = (function (el) { return function () { el.remove(); }; })(s);
      }
    };
    knopf.disabled = false;
    knopf.addEventListener('click', function () {
      var nr = NUMMERN[mal++ % NUMMERN.length];
      buehne.classList.add('angetippt');
      blase.textContent = nr.text;
      if (ruhig()) { pose(figur, nr.still); return; }
      spiele(figur, nr.anim, nr.pose, 'ruhe');
      blase.animate([{ transform: 'scale(.9)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }],
        { duration: 200, easing: 'cubic-bezier(.23,1,.32,1)' });
      if (buehne.querySelectorAll('.funke').length < 20) konfetti();
      if (nr.welle) steine.forEach(function (stein, i) {
        stein.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-14px)' }, { transform: 'translateY(0)' }],
          { duration: 420, delay: i * 60, easing: 'cubic-bezier(.45,0,.55,1)' });
      });
    });
  }

  /* ---------- Mini-Rätsel gelöst: die Figur freut sich mit ---------- */
  var form = document.getElementById('kette');
  var jubel = document.getElementById('probe-jubel');
  if (form && jubel) form.addEventListener('submit', function () {
    // läuft nach der Prüfung weiter oben (gleiche Reihenfolge der Listener)
    if (jubel.hidden && !form.querySelector('.reihe.offen:not(.geloest)')) {
      jubel.hidden = false;
      spiele(jubel.querySelector('.figur'), 'freuen', 'froh');
    }
  });

  if (!('IntersectionObserver' in window)) return;

  /* ---------- Weitere Auftritte: einmal, sobald die Figur zu sehen ist ---------- */
  var auftritte = new IntersectionObserver(function (liste) {
    liste.forEach(function (e) {
      if (!e.isIntersecting) return;
      auftritte.unobserve(e.target);
      var f = e.target.querySelector('.figur');
      spiele(f, e.target.getAttribute('data-auftritt'), (f.className.match(/\bp-([a-z-]+)/) || [])[1] || 'ruhe');
    });
  }, { threshold: 0.7 });
  document.querySelectorAll('[data-auftritt]').forEach(function (el) { auftritte.observe(el); });

  /* ---------- Einblenden beim Scrollen: nur, was beim Laden noch unter dem Bildschirm liegt ---------- */
  if (ruhig()) return;
  var ziele = Array.prototype.slice.call(document.querySelectorAll(
    '.abschnitt-kopf, .schritte li, .probe, .funktion, .vertrauen, .galerie, .naechstes-karte, .faq, .schluss h2'));
  var unten = ziele.filter(function (el) { return el.getBoundingClientRect().top > window.innerHeight * 0.92; });
  if (!unten.length) return;
  function fertig(el) { el.classList.remove('rv', 'da'); }
  var sicht = new IntersectionObserver(function (liste) {
    liste.forEach(function (e) {
      // auch zeigen, was schon übersprungen wurde (Sprungmarke, schnelles Wischen)
      if (!e.isIntersecting && e.boundingClientRect.top > 0) return;
      sicht.unobserve(e.target);
      e.target.classList.add('da');
      setTimeout(fertig, 1100, e.target); // danach gelten wieder die normalen Stile (z. B. Anheben bei Maus darüber)
    });
  }, { rootMargin: '0px 0px -6% 0px' });
  unten.forEach(function (el) { el.classList.add('rv'); sicht.observe(el); });
  // Tastatur: was den Fokus bekommt, ist sofort da
  document.addEventListener('focusin', function (e) {
    var el = e.target.closest && e.target.closest('.rv');
    if (el) { sicht.unobserve(el); fertig(el); }
  });
  window.addEventListener('beforeprint', function () { unten.forEach(fertig); });
})();
