(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var all = function (q) { return Array.prototype.slice.call(document.querySelectorAll(q)); };
  var has = function (o, k) { return Object.prototype.hasOwnProperty.call(o, k); };

  /* ---------- Tallennus ---------- */
  var DEF = { theme: 'auto', ui: '', speech: '', kb: '', voices: {}, rate: 1, pitch: 1, textSize: '100', layout: 'qwerty', keySize: '60', keyFs: 50, keyFw: 2, phFs: 50, phFw: 2, tapAct: 'speak', hold: '0', repeat: '0', upper: false, tapBox: true, keepHist: true };
  var S = { v: 1, set: {}, user: [], hidden: [], order: {}, hist: [] };

  function str(x, max) { return typeof x === 'string' ? x.slice(0, max) : ''; }
  function cleanUser(list) {
    return (Array.isArray(list) ? list : []).slice(0, 2000).map(function (p) {
      p = p || {};
      return { id: str(p.id, 40), text: str(p.text, 500).trim(), lang: str(p.lang, 20), cat: CATS.indexOf(p.cat) < 0 ? 'own' : p.cat };
    }).filter(function (p) { return /^u[\w-]+$/.test(p.id) && p.text; });
  }
  function cleanIds(list) { return (Array.isArray(list) ? list : []).filter(function (x) { return typeof x === 'string' && x.length < 41; }).slice(0, 3000); }
  function cleanOrder(o) { var r = {}; CATS.forEach(function (c) { if (o && has(o, c)) r[c] = cleanIds(o[c]); }); return r; }

  function loadStore() {
    var d = null;
    try { d = JSON.parse(localStorage.getItem(STORE_KEY)); } catch (e) {}
    if (!d || typeof d !== 'object') {
      try { d = JSON.parse(localStorage.getItem(STORE_KEY + ':prev')); } catch (e) {}
    }
    d = d || {};
    Object.keys(DEF).forEach(function (k) { S.set[k] = d.set && typeof d.set[k] === typeof DEF[k] && d.set[k] !== null ? d.set[k] : DEF[k]; });
    [['keyFs', 0, 100], ['keyFw', 1, 5], ['phFs', 0, 100], ['phFw', 1, 5]].forEach(function (r) { S.set[r[0]] = Math.min(r[2], Math.max(r[1], S.set[r[0]])); });
    S.user = cleanUser(d.user); S.hidden = cleanIds(d.hidden); S.order = cleanOrder(d.order);
    S.hist = (Array.isArray(d.hist) ? d.hist : []).filter(function (h) { return h && typeof h.text === 'string'; }).slice(0, 50);
  }
  function save() {
    try {
      var old = localStorage.getItem(STORE_KEY);
      localStorage.setItem(STORE_KEY, JSON.stringify(S));
      if (old) { try { localStorage.setItem(STORE_KEY + ':prev', old); } catch (e) {} }
      return true;
    } catch (e) { toast(t('saveFail')); return false; }
  }
  function askPersist() { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {}); }

  /* ---------- Kielet ---------- */
  function ui() { return S.set.ui; }
  function t(k) { return LANGS[ui()].t[k] || LANGS.en.t[k] || k; }
  function speechLang() { return S.set.speech || ui(); }
  function phraseLang() { return has(LANGS, speechLang()) ? speechLang() : ui(); }
  function kbLang() { return S.set.kb || phraseLang(); }
  function tagOf(l) { return has(LANGS, l) ? LANGS[l].tag : l; }
  function langName(l) {
    if (has(LANGS, l)) return LANGS[l].name;
    try { return new Intl.DisplayNames([ui()], { type: 'language' }).of(l) || l; } catch (e) { return l; }
  }
  function firstLang() {
    var n = navigator.languages || [navigator.language];
    for (var i = 0; i < n.length; i++) { var b = Speech.base(n[i]); if (has(LANGS, b)) return b; }
    return 'fi';
  }

  /* ---------- Pienet apurit ---------- */
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }
  function btn(cls, text) { var b = el('button', cls, text); b.type = 'button'; return b; }
  function icon(name) {
    var ns = 'http://www.w3.org/2000/svg', s = document.createElementNS(ns, 'svg'), u = document.createElementNS(ns, 'use');
    u.setAttribute('href', '#i-' + name); s.setAttribute('aria-hidden', 'true'); s.appendChild(u); return s;
  }
  function empty(e) { while (e.firstChild) e.removeChild(e.firstChild); }
  function option(value, text) { var o = el('option', '', text); o.value = value; return o; }

  var toastTimer, toastFn;
  function toast(text, label, fn, keep) {
    /* Avoimen ikkunan päällä näkyvä ilmoitus on lisättävä ikkunan sisään. */
    var open = all('dialog[open]').pop();
    (open || document.body).appendChild($('toast'));
    $('toastText').textContent = text; $('toastBtn').hidden = !label; $('toastBtn').textContent = label || '';
    toastFn = fn; $('toast').hidden = false;
    clearTimeout(toastTimer);
    if (!keep) toastTimer = setTimeout(function () { $('toast').hidden = true; }, label ? 12000 : 5000);
  }
  function openD(d) {
    if (d.open) return;
    if (d.showModal) d.showModal(); else { d.className += ' plain'; d.setAttribute('open', ''); }
  }
  function closeD(d) {
    if ($('toast').parentNode === d) document.body.appendChild($('toast'));
    if (d.close) d.close(); else d.removeAttribute('open');
  }
  function notice(text) { $('notice').hidden = !text; $('notice').textContent = text || ''; }

  /* ---------- Puhe ---------- */
  function osHelp() {
    var u = navigator.userAgent;
    if (/android/i.test(u)) return t('h_android');
    if (/iphone|ipad|ipod/i.test(u) || (/mac/i.test(u) && navigator.maxTouchPoints > 1)) return t('h_ios');
    if (/windows/i.test(u)) return t('h_win');
    if (/mac/i.test(u)) return t('h_mac');
    return t('h_other');
  }
  function speechProblem(state) {
    if (state === 'no-voice') return t('noVoice') + ': ' + langName(speechLang()) + '. ' + osHelp();
    if (state === 'offline') return t('offlineVoice') + ' ' + osHelp();
    if (state === 'unsupported' || state === 'silent') return t(state);
    return '';
  }
  function say(text, lang, opts) {
    opts = opts || {};
    text = String(text).trim();
    if (!text) return;
    lang = lang || speechLang();
    Speech.speak(text, {
      lang: tagOf(lang), voice: S.set.voices[lang], rate: S.set.rate, pitch: S.set.pitch,
      onstate: function (st) {
        var msg = speechProblem(st);
        T.classList.toggle('speaking', st === 'speaking');
        if (st === 'no-voice') msg = t('noVoice') + ': ' + langName(lang) + '. ' + osHelp();
        if (opts.onstate) return opts.onstate(msg);
        notice(msg);
        if (msg && !$('dLarge').open && !$('dSettings').open) showLarge(text, lang);
      }
    });
    if (opts.log !== false && S.set.keepHist) {
      S.hist = S.hist.filter(function (h) { return h.text !== text; });
      S.hist.unshift({ text: text, lang: lang }); S.hist = S.hist.slice(0, 50);
      save();
    }
  }

  /* ---------- Teksti suurena ---------- */
  var largeNow = { text: '', lang: '' };
  function showLarge(text, lang) {
    text = String(text).trim();
    if (!text) return;
    largeNow = { text: text, lang: lang || speechLang() };
    var b = $('largeText');
    b.textContent = text; b.className = '';
    openD($('dLarge')); fitLarge();
  }
  function fitLarge() {
    var b = $('largeText'), size = 180;
    /* Sanoja ei katkaista keskeltä, ellei teksti muuten mahdu. */
    b.style.overflowWrap = 'normal';
    do { b.style.fontSize = size + 'px'; size -= 8; } while (size > 24 && (b.scrollHeight > b.clientHeight + 1 || b.scrollWidth > b.clientWidth + 1));
    b.style.overflowWrap = '';
  }

  /* Huomioääni: kaksi lyhyttä piippausta */
  var actx;
  function chime() {
    var A = window.AudioContext || window.webkitAudioContext;
    if (!A) return;
    try {
      actx = actx || new A();
      if (actx.resume) actx.resume();
      [660, 880, 660, 880].forEach(function (f, i) {
        var o = actx.createOscillator(), g = actx.createGain(), at = actx.currentTime + 0.02 + i * 0.22;
        o.frequency.value = f; o.connect(g); g.connect(actx.destination);
        g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(0.6, at + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.2);
        o.start(at); o.stop(at + 0.21);
      });
    } catch (e) {}
  }

  /* ---------- Lauseet ---------- */
  var cat = 'quick', editing = false, current = null;
  function phrasesIn(c) {
    var pl = phraseLang(), list = LANGS[pl].p[c].map(function (text, i) { return { id: c + '.' + i, text: text, lang: pl, cat: c }; })
      .filter(function (p) { return S.hidden.indexOf(p.id) < 0; })
      .concat(S.user.filter(function (p) { return p.cat === c; }));
    var ord = S.order[c] || [];
    return list.map(function (p, i) { var k = ord.indexOf(p.id); return { p: p, k: k < 0 ? 10000 + i : k }; })
      .sort(function (a, b) { return a.k - b.k; }).map(function (x) { return x.p; });
  }
  /* Pienellä näytöllä ryhmät veisivät lauseiden tilan. Siksi näkyy vain valittu ryhmä, ja painallus avaa koko listan. */
  var small = window.matchMedia ? matchMedia('(max-width: 600px), (max-height: 480px)') : { matches: false }, catsOpen = false;
  if (small.addEventListener) small.addEventListener('change', function () { drawCats(); });
  function drawCats(focus) {
    var box = $('cats'); empty(box);
    if (small.matches) {
      var top = btn('current', t('category') + ': ' + t(cat));
      top.appendChild(icon(catsOpen ? 'up' : 'down')); top.setAttribute('aria-expanded', catsOpen);
      top.onclick = function () { catsOpen = !catsOpen; drawCats(true); };
      box.appendChild(top);
      if (focus) top.focus({ preventScroll: true });
      if (!catsOpen) return;
    }
    CATS.forEach(function (c) {
      var b = btn('', t(c)); b.setAttribute('aria-pressed', c === cat);
      b.onclick = function () { cat = c; catsOpen = false; drawCats(true); drawPhrases(); };
      box.appendChild(b);
      if (focus && c === cat && !small.matches) b.focus({ preventScroll: true });
    });
  }
  function phraseButton(p) {
    var b = btn('tap', p.text); b.dir = 'auto'; b.lang = p.lang;
    b.onclick = function () { if (S.set.tapAct === 'insert') insertPhrase(p.text); else say(p.text, p.lang); };
    return b;
  }
  function drawPhrases() {
    var box = $('phrases'), list = phrasesIn(cat); empty(box);
    box.className = 'phrases' + (editing ? ' editing' : '') + (list.length ? '' : ' none');
    $('emNote').hidden = cat !== 'emergency';
    $('editLabel').textContent = editing ? t('done') : t('edit');
    $('editMode').setAttribute('aria-pressed', editing);
    if (!list.length) box.appendChild(el('p', '', t('emptyOwn')));
    list.forEach(function (p, i) {
      if (!editing) return box.appendChild(phraseButton(p));
      var row = el('div', 'phrase'), txt = el('p', '', p.text), tools = el('div'); txt.dir = 'auto'; txt.lang = p.lang;
      [['up', 'up', i > 0], ['down', 'down', i < list.length - 1], ['edit', 'edit', true], ['clear', 'del', true]].forEach(function (a) {
        var b = btn(a[1] === 'del' ? 'del' : ''); b.appendChild(icon(a[0]));
        b.setAttribute('aria-label', t(a[1]) + ': ' + p.text); b.title = t(a[1]); b.disabled = !a[2]; b.setAttribute('data-act', a[1] + p.id);
        if (b.disabled) b.style.visibility = 'hidden';
        b.onclick = function () { act(a[1], p, i, list); };
        tools.appendChild(b);
      });
      row.appendChild(txt); row.appendChild(tools); box.appendChild(row);
    });
    fitPhrases();
  }

  /* Lauseiden koko: 0 % on tavallinen teksti, 100 % suurin koko, jolla tavalliset sanat mahtuvat näytön leveydelle.
     Koko kasvaa suhteellisin askelin, joten säädin toimii koko matkaltaan kapealla ja leveällä näytöllä. */
  var phSize = 20;
  function weightOf(v) { return WEIGHTS[Math.min(5, Math.max(1, Math.round(v))) - 1]; }
  function measurer(w) {
    pen = pen || document.createElement('canvas').getContext('2d');
    pen.font = w[0] + ' 100px ' + getComputedStyle(document.body).fontFamily;
    return function (s) { return pen.measureText(s).width / 100 + w[1]; };
  }
  /* Tekstin pisimmän sanan leveys, kun kirjainkoko on 1. */
  function widestWord(text, measure) { return Math.max.apply(null, text.split(/\s+/).map(measure)); }
  function fitPhrases() {
    var w = weightOf(S.set.phFw), measure = measurer(w), root = document.documentElement, rem = parseFloat(getComputedStyle(root).fontSize);
    var wide = Math.min(1600, root.clientWidth) - 16, words = [];
    CATS.forEach(function (c) { LANGS[phraseLang()].p[c].forEach(function (s) { words.push(widestWord(s, measure)); }); });
    words.sort(function (a, b) { return a - b; });
    var most = Math.min((wide - 24) / words[Math.floor(words.length * 0.9)], Math.max(48, Math.min(160, window.innerHeight * 0.14))), least = Math.min(rem, most * 0.6);
    phSize = least * Math.pow(most / least, S.set.phFs / 100);
    var chips = Math.min(Math.max(rem, Math.min(phSize * 0.55, rem * 1.75, wide * 0.06)), (wide - 12 - rem * 1.7) / Math.max.apply(null, CATS.map(function (c) { return widestWord(t(c), measure); })));
    root.style.setProperty('--ph-fs', phSize.toFixed(1) + 'px');
    root.style.setProperty('--ph-fs-cat', chips.toFixed(1) + 'px');
    root.style.setProperty('--ph-btn', Math.max(48, Math.min(72, phSize * 1.4, (wide - 20) / 4 - 8)).toFixed(0) + 'px');
    root.style.setProperty('--ph-fw', w[0]);
    root.style.setProperty('--ph-stroke', w[1] + 'em');
    fitGrid($('phrases'), measure, true); fitGrid($('histList'), measure);
    var box = $('phSample'); empty(box); box.setAttribute('aria-label', t('phSample'));
    var one = el('span', 'phr', LANGS[phraseLang()].p.need[0]); one.dir = 'auto'; box.appendChild(one); fitGrid(box, measure);
  }
  /* Valitsee palstojen määrän: ensin sellainen, jolla kaikki mahtuu näkyviin, muuten matalin.
     Sanoja ei katkaista: jos yksittäinen sana on palstaa leveämpi, vain sen lauseen tekstiä pienennetään. */
  function fitGrid(box, measure, fill) {
    var items = Array.prototype.slice.call(box.children), n = items.length, edit = box.classList.contains('editing');
    if (box.classList.contains('none')) { box.style.gridTemplateColumns = box.style.maxHeight = ''; return; }
    if (!n || !box.offsetWidth) return;
    var texts = items.map(function (e) { return edit ? e.firstChild : e; }), need = texts.map(function (e) { return widestWord(e.textContent, measure); });
    var widest = Math.max.apply(null, need), pad = edit ? 36 : 2 * parseFloat(getComputedStyle(items[0]).paddingLeft) + 4, best = null, free = 0;
    var width = function (cols) { return (box.clientWidth - (cols - 1) * 8) / cols - pad; };
    var lay = function (cols) {
      box.style.gridTemplateColumns = 'repeat(' + cols + ', minmax(0, 1fr))';
      items.forEach(function (e, i) {
        /* Viimeinen lause täyttää vajaan rivin. */
        var span = i === n - 1 ? cols - i % cols : 1, room = width(cols) + (span - 1) * (width(cols) + pad + 8);
        e.style.gridColumnEnd = span > 1 ? 'span ' + span : '';
        texts[i].style.fontSize = need[i] * phSize > room ? Math.max(14, Math.floor(room / need[i] * 10) / 10) + 'px' : '';
      });
    };
    box.style.flex = 'none'; box.style.maxHeight = '';
    if (fill) free = window.innerHeight - box.getBoundingClientRect().top - window.pageYOffset - box.nextElementSibling.offsetHeight - 16 + ($('notice').offsetHeight && $('notice').offsetHeight + 8);
    for (var c = 1; c <= (edit ? 1 : Math.min(6, n)); c++) {
      if (c > 1 && widest * phSize * 0.9 > width(c)) break;
      lay(c);
      var h = box.offsetHeight, rows = Math.ceil(n / c), fits = h <= free, off = Math.abs(Math.log((width(c) + pad) / (free / rows) / 3));
      if (!best || (fits ? !best.fits || off < best.off : !best.fits && h < best.h)) best = { c: c, h: h, fits: fits, off: off };
    }
    if (c - 1 !== best.c) lay(best.c);
    box.style.flex = '';
    /* Yksi tai kaksi lausetta ei veny koko ruudun korkuiseksi. */
    if (fill && !edit && best.fits) box.style.maxHeight = Math.max(best.h, Math.ceil(n / best.c) * window.innerHeight * 0.3) + 'px';
  }
  function act(what, p, i, list) {
    if (what === 'edit') return openPhrase(p);
    if (what === 'del') return removePhrase(p);
    var ids = list.map(function (x) { return x.id; }), j = what === 'up' ? i - 1 : i + 1;
    ids[i] = ids[j]; ids[j] = p.id; S.order[p.cat] = ids; save(); drawPhrases();
    var f = all('[data-act="' + what + p.id + '"]')[0];
    if (f && f.disabled) f = all('[data-act="' + (what === 'up' ? 'down' : 'up') + p.id + '"]')[0];
    if (f) f.focus();
  }
  function removePhrase(p) {
    var before = JSON.stringify([S.user, S.hidden, S.order]);
    if (p.id.charAt(0) === 'u') S.user = S.user.filter(function (x) { return x.id !== p.id; }); else S.hidden.push(p.id);
    save(); drawPhrases();
    toast(t('deleted'), t('undo'), function () { var b = JSON.parse(before); S.user = b[0]; S.hidden = b[1]; S.order = b[2]; save(); drawPhrases(); });
  }
  function openPhrase(p) {
    current = p || null;
    $('phraseTitle').textContent = t(p ? 'editPhrase' : 'add');
    $('pText').value = p ? p.text : $('text').value.trim();
    var s = $('pCat'); empty(s); CATS.forEach(function (c) { s.appendChild(option(c, t(c))); });
    s.value = p ? p.cat : cat;
    openD($('dPhrase')); $('pText').focus();
  }
  function newId() { return 'u' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
  function savePhrase() {
    var text = $('pText').value.trim(), c = $('pCat').value, p = current;
    if (!text) return $('pText').focus();
    if (p && p.id.charAt(0) === 'u') {
      S.user.forEach(function (x) { if (x.id === p.id) { x.text = text; x.cat = c; } });
    } else {
      var n = { id: newId(), text: text, lang: p ? p.lang : speechLang(), cat: c };
      if (p) {
        /* Valmiin lauseen muokkaus tekee siitä oman kopion samalle paikalle. */
        if (c === p.cat) S.order[c] = phrasesIn(c).map(function (x) { return x.id === p.id ? n.id : x.id; });
        S.hidden.push(p.id);
      }
      S.user.push(n);
    }
    cat = c; catsOpen = false;
    var ok = save();
    closeD($('dPhrase')); drawCats(); drawPhrases(); setView('phrases');
    if (ok) { toast(t('saved')); askPersist(); }
  }

  /* ---------- Kirjoittaminen ---------- */
  var T = $('text'), shift = 1, page = 'abc';
  function insert(s) {
    var a = T.selectionStart, b = T.selectionEnd, v = T.value;
    T.value = v.slice(0, a) + s + v.slice(b);
    T.selectionStart = T.selectionEnd = a + s.length;
    changed();
  }
  function insertPhrase(s) {
    var before = T.value.slice(0, T.selectionStart);
    insert((before && !/\s$/.test(before) ? ' ' : '') + s + ' ');
  }
  function backspace() {
    var a = T.selectionStart, b = T.selectionEnd, v = T.value;
    if (a === b && a > 0) a -= Array.from ? Array.from(v.slice(0, a)).pop().length : 1;
    T.value = v.slice(0, a) + v.slice(b); T.selectionStart = T.selectionEnd = a; changed();
  }
  function moveCursor(d) {
    var at = Math.max(0, Math.min(T.value.length, (d < 0 ? T.selectionStart : T.selectionEnd) + d));
    T.selectionStart = T.selectionEnd = at;
    T.blur(); T.focus(); /* selain vierittää kohdistimen näkyviin vain kohdistettaessa */
    changed();
  }
  /* Lyhyt painallus tekstilaatikossa puhuu tekstin. Kohdistin palautetaan paikalleen, jotta kirjoittaminen jatkuu
     oikeasta kohdasta. Pitkä painallus tai raahaus siirtää kohdistinta tai valitsee tekstiä kuten tavallisesti. */
  var press = null;
  T.addEventListener(window.PointerEvent ? 'pointerdown' : 'touchstart', function (e) {
    var p = e.touches ? e.touches[0] : e;
    press = { at: Date.now(), x: p.clientX, y: p.clientY, a: T.selectionStart, b: T.selectionEnd };
  });
  T.addEventListener('click', function (e) {
    var p = press; press = null;
    if (!S.set.tapBox || !p || !T.value.trim()) return;
    var held = Date.now() - p.at, least = +S.set.hold * 1000;
    if (held > least + 500 || Math.abs(e.clientX - p.x) > 12 || Math.abs(e.clientY - p.y) > 12) return;
    T.setSelectionRange(p.a, p.b);
    if (e.detail < 2 && held >= least) say(T.value);
  });
  /* Vieritys pysähtyy aina kokonaiseen riviin, jotta mikään rivi ei jää puoliksi näkyviin. */
  function lineH() { return parseFloat(getComputedStyle(T).lineHeight); }
  var snapTimer;
  T.addEventListener('scroll', function () {
    clearTimeout(snapTimer);
    snapTimer = setTimeout(function () { var h = lineH(), to = Math.round(T.scrollTop / h) * h; if (Math.abs(to - T.scrollTop) > 1) T.scrollTop = to; }, 150);
  });
  function changed() {
    if (T.selectionEnd === T.value.length) T.scrollTop = T.scrollHeight;
    var want = autoShift(); if (shift !== 2 && want !== shift) { shift = want; paintShift(); }
  }
  function autoShift() { return /(^|[.!?…]\s+|\n)$/.test(T.value.slice(0, T.selectionStart)) ? 1 : 0; }
  function setText(v) { T.value = v; T.selectionStart = T.selectionEnd = v.length; changed(); }

  function upper(ch) { return ch === '’' ? ch : ch.toLocaleUpperCase(tagOf(kbLang())); }
  function paintShift() {
    all('#keys [data-ch]').forEach(function (b) { var c = b.getAttribute('data-ch'); b.textContent = shift ? upper(c) : c; });
    all('#keys [data-shift]').forEach(function (b) { b.classList.toggle('on', shift > 0); b.setAttribute('aria-pressed', shift > 0); b.style.borderBottomWidth = shift === 2 ? '7px' : ''; });
  }
  function charKey(c) {
    var b = btn('tap ch', c); b.setAttribute('data-ch', c);
    b.onclick = function () { insert(shift ? upper(c) : c); }; return b;
  }
  function plainKey(c) { var b = btn('tap', c); b.onclick = function () { insert(c); }; return b; }
  function special(cls, content, label, fn) {
    var b = btn('tap sp ' + cls); if (typeof content === 'string') b.textContent = content; else b.appendChild(content);
    b.setAttribute('aria-label', label); b.onclick = fn; return b;
  }
  function row(items) { var r = el('div', 'row'); items.forEach(function (i) { r.appendChild(i); }); $('keys').appendChild(r); return r; }
  function shiftKey() {
    var b = special('w15', icon('shift'), t('shift'), function () { shift = (shift + 1) % 3; paintShift(); }); b.setAttribute('data-shift', ''); return b;
  }
  function backKey() { return special('w15', icon('back'), t('back'), backspace); }
  function drawKeys() {
    var box = $('keys'), kl = kbLang(), rows = KEYS[kl].map(function (r) { return Array.from ? Array.from(r) : r.split(''); }), rtl = kl === 'ar';
    empty(box); box.lang = kl; box.classList.toggle('up', S.set.upper);
    if (page === '123') {
      row('1234567890'.split('').map(plainKey));
      row('.,?!:;-"\''.split('').map(plainKey));
      row('()/+=%€@&'.split('').map(plainKey));
      if (EXTRA[kl]) row(EXTRA[kl].split('').map(charKey).concat([backKey()])); else row([el('span', 'gap'), backKey()]);
    } else if (S.set.layout === 'abc') {
      var letters = [].concat.apply([], rows).sort(function (a, b) { return a.localeCompare(b, kl); }), i, per = letters.length > 30 ? 7 : 6;
      for (i = 0; i < letters.length; i += per) {
        var r = letters.slice(i, i + per).map(charKey);
        if (rtl) r.reverse();
        while (r.length < per) r[rtl ? 'unshift' : 'push'](el('span', 'gapfull'));
        row(r);
      }
      row((rtl ? [] : [shiftKey()]).concat([plainKey(rtl ? '،' : ','), plainKey(rtl ? '؟' : '?'), backKey()]));
    } else {
      row(rows[0].map(charKey));
      row((rows[1].length < rows[0].length ? [el('span', 'gap')] : []).concat(rows[1].map(charKey), rows[1].length < rows[0].length ? [el('span', 'gap')] : []));
      row((rtl ? [] : [shiftKey()]).concat(rows[2].map(charKey), [backKey()]));
    }
    var sw = page === '123' ? special('w15', rtl ? 'ابت' : KEYS[kl][0].length && kl !== 'ru' && kl !== 'uk' ? 'ABC' : 'АБВ', t('letters'), function () { page = 'abc'; drawKeys(); })
      : special('w15', '123', t('symbols'), function () { page = '123'; drawKeys(); });
    if (page === '123') row([sw, special('', '←', t('curLeft'), function () { moveCursor(rtl ? 1 : -1); }),
      special('w5', t('space'), t('space'), function () { insert(' '); }), special('', '→', t('curRight'), function () { moveCursor(rtl ? -1 : 1); })]);
    else row([sw, plainKey(rtl ? '،' : ','), special('w5', t('space'), t('space'), function () { insert(' '); }), plainKey('.'), plainKey(rtl ? '؟' : '?')]);
    paintShift(); fitKeys();
  }

  /* Kirjainten koko lasketaan näppäimen mukaan: 100 % on suurin koko, jossa tavallinen kirjain mahtuu näppäimeen.
     Leveät kirjaimet, kuten W ja M, pienennetään yksitellen, jotta ne eivät rajoita muiden kokoa.
     Näin säädin toimii koko matkaltaan sekä kapealla puhelimella että isolla näytöllä. */
  var WEIGHTS = [[400, 0], [600, 0], [700, 0], [800, 0.015], [800, 0.035]], keyBox = { w: 40, h: 60 }, pen;
  function fitKeys() {
    var kl = kbLang(), first = document.querySelector('#keys .ch'), root = document.documentElement;
    if (first && first.offsetWidth) keyBox = { w: first.offsetWidth, h: first.offsetHeight };
    var w = weightOf(S.set.keyFw), measure = measurer(w);
    var wide = function (c) { return Math.max(measure(c), measure(upper(c))); };
    var widths = Array.from(KEYS[kl].join('')).map(wide).sort(function (x, y) { return x - y; });
    var room = keyBox.w - 4, most = Math.max(14, Math.min(room / widths[Math.floor(widths.length / 2)], (keyBox.h - 6) * 0.72)), least = Math.min(14, most);
    var size = least + (most - least) * Math.min(100, Math.max(0, S.set.keyFs)) / 100;
    var own = function (k, c) { var m = (k.offsetWidth ? k.offsetWidth - 4 : room) / wide(c); k.style.fontSize = m < size ? m.toFixed(1) + 'px' : ''; };
    root.style.setProperty('--key-fs', size.toFixed(1) + 'px');
    root.style.setProperty('--key-fs-sp', Math.max(13, Math.min(28, size * 0.6)).toFixed(1) + 'px');
    root.style.setProperty('--key-fw', w[0]);
    root.style.setProperty('--key-stroke', w[1] + 'em');
    all('#keys .tap:not(.sp)').forEach(function (b) { own(b, b.getAttribute('data-ch') || b.textContent); });
    var box = $('keySample'), row2 = Array.from(KEYS[kl][1]); empty(box); box.setAttribute('aria-label', t('keySample'));
    row2.slice(0, 2).concat(row2.slice(-1)).forEach(function (c, i) {
      var k = el('span', 'key', i === 0 || S.set.upper ? upper(c) : c); k.style.width = keyBox.w + 'px'; k.style.height = Math.min(110, keyBox.h) + 'px'; box.appendChild(k); own(k, c);
    });
  }
  if (window.ResizeObserver) new ResizeObserver(fitKeys).observe($('keys')); else window.addEventListener('resize', fitKeys);
  window.addEventListener('resize', fitPhrases);
  /* Tekstilaatikon tai painikkeiden korkeus muuttaa lauseille jäävää tilaa. */
  var composeH = 0;
  if (window.ResizeObserver) new ResizeObserver(function () { var h = document.querySelector('.compose').offsetHeight; if (h !== composeH) { composeH = h; fitPhrases(); } }).observe(document.querySelector('.compose'));

  /* Vapina-apu: liian lyhyet ja toistuvat painallukset ohitetaan ennen kuin ne ehtivät näppäimelle. */
  var downAt = 0, lastAt = 0, lastBtn = null;
  document.addEventListener(window.PointerEvent ? 'pointerdown' : 'touchstart', function () { downAt = Date.now(); }, true);
  document.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('.tap') : null, now = Date.now();
    if (!b) return;
    var tooShort = e.detail > 0 && now - downAt < +S.set.hold * 1000, again = b === lastBtn && now - lastAt < +S.set.repeat * 1000;
    if (tooShort || again) { e.stopPropagation(); e.preventDefault(); return; }
    lastBtn = b; lastAt = now;
  }, true);
  /* Näppäimen painaminen ei vie kohdistusta tekstikentältä. */
  $('keys').addEventListener('mousedown', function (e) { e.preventDefault(); });

  function view() { return document.body.getAttribute('data-view'); }
  function setView(v) {
    document.body.setAttribute('data-view', v);
    var open = v === 'phrases';
    $('togglePhrases').setAttribute('aria-expanded', open);
    $('toggleLabel').textContent = t(open ? 'keyboard' : 'phrases');
    $('toggleIcon').setAttribute('href', open ? '#i-keys' : '#i-phrases');
    fitPhrases();
  }

  /* ---------- Historia ---------- */
  function drawHist() {
    var box = $('histList'); empty(box);
    S.hist.forEach(function (h) { var b = btn('tap', h.text); b.dir = 'auto'; b.onclick = function () { say(h.text, h.lang, { log: false }); }; box.appendChild(b); });
    $('noHist').hidden = $('clearHist').hidden = false;
    if (S.hist.length) $('noHist').hidden = true; else $('clearHist').hidden = true;
  }

  /* ---------- Asetukset ---------- */
  function drawThemes() {
    var box = $('themes'); empty(box); box.setAttribute('aria-label', t('theme'));
    ['auto'].concat(THEMES).forEach(function (th) {
      var b = btn(''), i = el('i'); if (th !== 'auto') b.setAttribute('data-theme', th);
      Array.from(KEYS[kbLang()][1]).slice(0, 3).forEach(function (c) { i.appendChild(el('b', '', c)); });
      i.setAttribute('aria-hidden', 'true'); b.appendChild(i); b.appendChild(el('span', '', t('th_' + th)));
      b.setAttribute('aria-pressed', S.set.theme === th);
      b.onclick = function () {
        S.set.theme = th; save(); applyLook();
        all('#themes button').forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
      };
      box.appendChild(b);
    });
  }
  function drawVoices() {
    var sl = speechLang(), s = $('voice'), list = Speech.forLang(tagOf(sl));
    empty(s); s.appendChild(option('', t('autoVoice')));
    list.forEach(function (v) { s.appendChild(option(Speech.idOf(v), v.name + (v.localService ? '' : ' (' + t('online') + ')'))); });
    s.value = S.set.voices[sl] || ''; if (s.selectedIndex < 0) s.value = '';
    $('voiceHelp').textContent = !Speech.supported ? t('unsupported') : !list.length ? speechProblem('no-voice')
      : !list.some(function (v) { return v.localService; }) ? speechProblem('offline') : /android/i.test(navigator.userAgent) ? t('h_android') : '';
    $('voiceHelp').hidden = !$('voiceHelp').textContent;

    /* Puheen kieleksi voi valita minkä tahansa kielen, jolle laitteessa on ääni. */
    var sp = $('speechLang'), codes = Object.keys(LANGS);
    Speech.all().forEach(function (v) { var b = Speech.base(v.lang); if (b && codes.indexOf(b) < 0) codes.push(b); });
    if (codes.indexOf(sl) < 0) codes.push(sl);
    empty(sp); sp.appendChild(option('', t('same')));
    codes.forEach(function (c) { sp.appendChild(option(c, langName(c))); });
    sp.value = S.set.speech;
  }
  function seconds(id) {
    var s = $(id); empty(s);
    ['0', '0.1', '0.3', '0.5', '1'].forEach(function (v) { s.appendChild(option(v, v === '0' ? t('off') : v.replace('.', ui() === 'en' ? '.' : ',') + ' ' + t('sec'))); });
  }
  function drawSettings() {
    var u = $('uiLang'), k = $('kbLang');
    empty(u); empty(k); k.appendChild(option('', t('sameSpeech')));
    Object.keys(LANGS).forEach(function (l) { u.appendChild(option(l, LANGS[l].name)); k.appendChild(option(l, LANGS[l].name)); });
    u.value = ui(); k.value = S.set.kb;
    seconds('hold'); seconds('repeat');
    ['textSize', 'layout', 'keySize', 'tapAct', 'hold', 'repeat', 'rate', 'pitch', 'keyFs', 'keyFw', 'phFs', 'phFw'].forEach(function (id) { $(id).value = S.set[id]; });
    $('upper').checked = S.set.upper; $('tapBox').checked = S.set.tapBox; $('keepHist').checked = S.set.keepHist;
    outs(); drawThemes(); drawVoices();
  }
  function outs() { $('rateOut').textContent = Math.round(S.set.rate * 100) + ' %'; $('pitchOut').textContent = Math.round(S.set.pitch * 100) + ' %'; $('keyFsOut').textContent = S.set.keyFs + ' %'; $('keyFwOut').textContent = S.set.keyFw + ' / 5'; $('phFsOut').textContent = S.set.phFs + ' %'; $('phFwOut').textContent = S.set.phFw + ' / 5'; }

  function applyLook() {
    applyTheme(S.set.theme);
    var root = document.documentElement;
    root.style.fontSize = S.set.textSize + '%'; document.body.setAttribute('data-keys', S.set.keySize); document.body.classList.toggle('big', +S.set.textSize >= 150);
    var m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = getComputedStyle(root).getPropertyValue('--bg').trim();
    var dev = S.set.layout === 'device';
    document.body.classList.toggle('device', dev);
    if (dev) T.removeAttribute('inputmode'); else T.setAttribute('inputmode', 'none');
  }
  function drawAll() {
    var root = document.documentElement; root.lang = ui(); root.dir = LANGS[ui()].dir;
    all('[data-t]').forEach(function (e) { e.textContent = t(e.getAttribute('data-t')); });
    T.placeholder = t('placeholder');
    applyLook(); setView(view()); drawCats(); drawPhrases(); drawKeys(); drawSettings();
  }
  function onSet(id, key, fn) {
    $(id).addEventListener('change', function () {
      var e = $(id); S.set[key] = e.type === 'checkbox' ? e.checked : e.type === 'range' ? +e.value : e.value; save(); fn();
    });
  }

  /* ---------- Vienti ja tuonti ---------- */
  function exportFile() {
    var data = JSON.stringify({ app: 'puheapuri', v: 1, user: S.user, hidden: S.hidden, order: S.order }, null, 1);
    var a = el('a'), url = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
    a.href = url; a.download = 'puheapuri-lauseet.json'; document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
  }
  function importFile(f) {
    if (!f) return;
    if (f.size > 3e6) return toast(t('impBad'));
    var r = new FileReader();
    r.onerror = function () { toast(t('impBad')); };
    r.onload = function () {
      var d;
      try { d = JSON.parse(r.result); } catch (e) {}
      if (!d || d.app !== 'puheapuri' || !Array.isArray(d.user)) return toast(t('impBad'));
      var before = JSON.stringify([S.user, S.hidden, S.order]);
      /* Tuonti yhdistää: laitteella jo olevat lauseet säilyvät. */
      cleanUser(d.user).forEach(function (p) {
        if (!S.user.some(function (x) { return x.id === p.id || (x.text === p.text && x.cat === p.cat); })) S.user.push(p);
      });
      cleanIds(d.hidden).forEach(function (id) { if (S.hidden.indexOf(id) < 0) S.hidden.push(id); });
      var o = cleanOrder(d.order); CATS.forEach(function (c) { if (!S.order[c] && o[c]) S.order[c] = o[c]; });
      if (!save()) return;
      drawPhrases();
      toast(t('impOk'), t('undo'), function () { var b = JSON.parse(before); S.user = b[0]; S.hidden = b[1]; S.order = b[2]; save(); drawPhrases(); });
    };
    r.readAsText(f);
  }

  /* ---------- Tapahtumat ---------- */
  $('speak').onclick = function () { say(T.value); };
  $('stop').onclick = function () { Speech.stop(); T.classList.remove('speaking'); notice(''); };
  $('large').onclick = function () { showLarge(T.value); };
  $('clear').onclick = function () {
    var old = T.value; if (!old) return;
    setText(''); toast(t('cleared'), t('undo'), function () { setText(old); });
  };
  $('attention').onclick = function () { chime(); showLarge(LANGS[phraseLang()].t.attnText, phraseLang()); };
  $('largeSpeak').onclick = function () { say(largeNow.text, largeNow.lang, { log: false }); };
  $('flip').onclick = function () { $('largeText').classList.toggle('flipped'); };
  $('toastBtn').onclick = function () { $('toast').hidden = true; if (toastFn) toastFn(); };
  /* Sama painike avaa lauseet näppäimistön tilalle ja palauttaa näppäimistön. */
  $('togglePhrases').onclick = function () { setView(view() === 'phrases' ? 'keys' : 'phrases'); };
  $('editMode').onclick = function () { editing = !editing; drawPhrases(); };
  $('addPhrase').onclick = function () { openPhrase(); };
  $('pSave').onclick = savePhrase;
  $('openHistory').onclick = function () { drawHist(); openD($('dHistory')); fitPhrases(); };
  $('clearHist').onclick = function () { S.hist = []; save(); try { localStorage.removeItem(STORE_KEY + ':prev'); } catch (e) {} drawHist(); };
  $('openSettings').onclick = function () { Speech.refresh(); drawSettings(); openD($('dSettings')); fitPhrases(); };
  $('testVoice').onclick = function () {
    var l = phraseLang() === speechLang() ? speechLang() : null;
    say(l ? LANGS[l].t.testText : '1, 2, 3, 4, 5', speechLang(), { log: false, onstate: function (m) { $('voiceHelp').textContent = m; $('voiceHelp').hidden = !m; } });
  };
  $('recheck').onclick = function () { Speech.refresh(); drawVoices(); };
  $('export').onclick = exportFile;
  $('import').onclick = function () { $('file').value = ''; $('file').click(); };
  $('file').onchange = function () { importFile(this.files[0]); };
  $('restore').onclick = function () { S.hidden = []; save(); drawPhrases(); toast(t('restored')); };
  all('[data-close]').forEach(function (b) { b.onclick = function () { closeD(b.closest('dialog')); }; });
  T.addEventListener('input', changed);
  /* Fyysisellä näppäimistöllä Ctrl+Enter puhuu. */
  T.addEventListener('keydown', function (e) { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); say(T.value); } });
  window.addEventListener('resize', function () { if ($('dLarge').open) fitLarge(); });
  window.addEventListener('pagehide', function () { Speech.stop(); });
  if (window.matchMedia) ['(prefers-color-scheme: dark)', '(prefers-contrast: more)'].forEach(function (q) { var m = matchMedia(q); if (m.addEventListener) m.addEventListener('change', applyLook); });

  onSet('uiLang', 'ui', drawAll);
  onSet('speechLang', 'speech', drawAll);
  onSet('kbLang', 'kb', function () { drawKeys(); drawThemes(); });
  $('voice').onchange = function () { S.set.voices[speechLang()] = this.value; save(); };
  ['keyFs', 'keyFw', 'phFs', 'phFw'].forEach(function (id) {
    var fit = id.charAt(0) === 'k' ? fitKeys : fitPhrases;
    /* Esimerkki muuttuu jo säädintä liikutettaessa, tallennus tapahtuu vasta lopuksi. */
    $(id).addEventListener('input', function () { S.set[id] = +$(id).value; outs(); fit(); });
    onSet(id, id, function () { outs(); fit(); });
  });
  onSet('rate', 'rate', outs); onSet('pitch', 'pitch', outs);
  onSet('textSize', 'textSize', function () { applyLook(); fitPhrases(); }); onSet('keySize', 'keySize', function () { applyLook(); fitKeys(); });
  onSet('layout', 'layout', function () { applyLook(); drawKeys(); fitPhrases(); });
  onSet('tapBox', 'tapBox', function () {});
  onSet('upper', 'upper', drawKeys);
  onSet('tapAct', 'tapAct', function () {}); onSet('hold', 'hold', function () {}); onSet('repeat', 'repeat', function () {});
  onSet('keepHist', 'keepHist', function () { if (!S.set.keepHist) $('clearHist').onclick(); });

  /* ---------- Käynnistys ---------- */
  loadStore();
  if (!has(LANGS, S.set.ui)) S.set.ui = firstLang();
  if (S.set.kb && !has(KEYS, S.set.kb)) S.set.kb = '';
  setView('keys'); drawAll();
  Speech.onVoices(drawVoices); Speech.load();

  var installEvent;
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); installEvent = e; $('install').hidden = false; });
  $('install').onclick = function () { if (installEvent) { installEvent.prompt(); installEvent = null; $('install').hidden = true; } };

  if ('serviceWorker' in navigator) {
    var wanted = false;
    navigator.serviceWorker.addEventListener('controllerchange', function () { if (wanted) { wanted = false; location.reload(); } });
    var offer = function (w) { toast(t('update'), t('updateBtn'), function () { wanted = true; w.postMessage('SKIP_WAITING'); }, true); };
    navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then(function (reg) {
      if (reg.waiting && navigator.serviceWorker.controller) offer(reg.waiting);
      reg.addEventListener('updatefound', function () {
        var w = reg.installing;
        w.addEventListener('statechange', function () { if (w.state === 'installed' && navigator.serviceWorker.controller) offer(w); });
      });
    }).catch(function () {});
  }
})();
