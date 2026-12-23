/* Laitteen oma puhesynteesi (Web Speech API). Taustat: docs/opitut-asiat.md */
var Speech = (function () {
  var synth = window.speechSynthesis, voices = [], live = [], job = 0, listeners = [];
  var ISO3 = { fin: 'fi', swe: 'sv', eng: 'en', rus: 'ru', ukr: 'uk', ara: 'ar', est: 'et', deu: 'de', spa: 'es', fra: 'fr' };

  function base(tag) {
    var p = String(tag || '').toLowerCase().split(/[-_]/)[0];
    return ISO3[p] || p;
  }
  function refresh() {
    if (!synth) return;
    var n = synth.getVoices() || [];
    var changed = n.length !== voices.length;
    voices = Array.prototype.slice.call(n);
    if (changed) listeners.forEach(function (f) { f(); });
  }
  /* Osa selaimista palauttaa aluksi tyhjän listan, joten kysytään hetken aikaa uudelleen. */
  function load() {
    if (!synth) return;
    if (synth.addEventListener) synth.addEventListener('voiceschanged', refresh); else synth.onvoiceschanged = refresh;
    var tries = 0;
    (function poll() { refresh(); if (!voices.length && ++tries < 20) setTimeout(poll, 250); })();
  }
  function forLang(lang) {
    var full = String(lang).toLowerCase().replace('_', '-');
    function score(v) { return (v.localService ? 4 : 0) + (v.lang.toLowerCase().replace('_', '-') === full ? 2 : 0) + (v.default ? 1 : 0); }
    return voices.filter(function (v) { return base(v.lang) === base(lang); }).sort(function (a, b) { return score(b) - score(a); });
  }
  function idOf(v) { return v.name + '|' + v.lang; }
  function pick(lang, chosen) {
    var list = forLang(lang), hit = list.filter(function (v) { return idOf(v) === chosen; })[0];
    if (hit && (hit.localService || navigator.onLine !== false)) return hit;
    return list[0];
  }
  /* Pitkä teksti pilkotaan: osa Chromen äänistä vaikenee noin 15 sekunnin kohdalla. */
  function chunks(text) {
    if (text.length <= 180) return [text];
    var out = [], cur = '';
    text.split(/\s+/).forEach(function (w) {
      if (cur && (cur.length + w.length > 180 || (cur.length > 40 && /[.!?…؟]$/.test(cur)))) { out.push(cur); cur = ''; }
      cur += (cur ? ' ' : '') + w;
    });
    if (cur) out.push(cur);
    return out;
  }
  function stop() { job++; live = []; if (synth) synth.cancel(); }

  /* onstate: 'unsupported' | 'no-voice' | 'offline' | 'speaking' | 'done' | 'silent' */
  function speak(text, o) {
    text = String(text || '').trim();
    if (!text) return;
    var cb = o.onstate || function () {};
    if (!synth || !window.SpeechSynthesisUtterance) return cb('unsupported');
    refresh();
    var v = pick(o.lang, o.voice);
    /* Ei puhuta väärällä kielellä, jos ääniä on mutta ei tälle kielelle. */
    if (voices.length && !v) { stop(); return cb('no-voice'); }
    if (v && !v.localService && navigator.onLine === false) { stop(); return cb('offline'); }
    var busy = synth.speaking || synth.pending, id = ++job;
    if (busy) synth.cancel();
    function go() {
      if (id !== job) return;
      var started = false, parts = chunks(text), failed = false;
      live = parts.map(function (p, i) {
        var u = new SpeechSynthesisUtterance(p);
        if (v) u.voice = v;
        u.lang = v && /^[a-z]{2}([-_]|$)/i.test(v.lang) ? v.lang.replace('_', '-') : o.lang;
        u.rate = o.rate || 1; u.pitch = o.pitch || 1;
        u.onstart = function () { if (id === job && !started) { started = true; cb('speaking'); } };
        u.onend = function () { if (id === job && i === parts.length - 1) cb('done'); };
        u.onerror = function (e) {
          if (id !== job || failed || e.error === 'canceled' || e.error === 'interrupted') return;
          failed = true; cb('silent');
        };
        return u;
      });
      if (synth.paused) synth.resume();
      live.forEach(function (u) { synth.speak(u); });
      setTimeout(function () { if (id === job && !started && !failed) cb('silent'); }, 5000);
    }
    /* Ensimmäinen puhe on käynnistettävä suoraan painalluksesta. cancel() tarvitsee pienen tauon. */
    if (busy) setTimeout(go, 200); else go();
  }
  return { load: load, refresh: refresh, speak: speak, stop: stop, forLang: forLang, idOf: idOf, base: base,
    all: function () { return voices; }, onVoices: function (f) { listeners.push(f); }, chunks: chunks, supported: !!synth };
})();
