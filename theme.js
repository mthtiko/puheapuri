/* Ladataan ennen tyylejä, jotta väärä teema ei välähdä. */
var STORE_KEY = 'puheapuri:v1';
var THEMES = ['light', 'dark', 'contrast', 'calm', 'forest', 'berry'];
function applyTheme(choice) {
  var m = function (q) { return window.matchMedia && matchMedia(q).matches; };
  if (THEMES.indexOf(choice) < 0) choice = m('(prefers-contrast: more)') ? 'contrast' : m('(prefers-color-scheme: dark)') ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', choice);
}
(function () {
  var s = null;
  try { s = JSON.parse(localStorage.getItem(STORE_KEY)); } catch (e) {}
  applyTheme(s && s.set && s.set.theme);
})();
