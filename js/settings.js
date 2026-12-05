// js/settings.js — model settings panel (temperature, top-p, top-k, context).
// My own code. Binds the sliders in the Settings tab and applies them to
// the next chat message, exactly like Ollama's /set parameter and the
// API "options" object. Settings live in the shared `settings` object
// defined in js/app.js.
function bindSettingsControls() {
  function bindRange(id, out, fmt, key) {
    var el = document.querySelector(id);
    if (!el) return;
    el.addEventListener('input', function (e) {
      var v = parseFloat(e.target.value);
      settings[key] = v;
      var o = document.querySelector(out);
      if (o) o.textContent = fmt(v);
    });
  }
  bindRange('#sTemp', '#oTemp', function (v) { return v.toFixed(2); }, 'temp');
  bindRange('#sTopP', '#oTopP', function (v) { return v.toFixed(2); }, 'topP');
  bindRange('#sTopK', '#oTopK', function (v) { return String(Math.round(v)); }, 'topK');
  bindRange('#sCtx', '#oCtx', function (v) { return String(Math.round(v)); }, 'ctx');
  var ctx = document.querySelector('#sCtx');
  if (ctx) ctx.addEventListener('input', function (e) {
    var pill = document.querySelector('#ctxPill');
    if (pill) pill.textContent = 'ctx ' + e.target.value;
  });
  var apply = document.querySelector('#applySettings');
  if (apply) apply.addEventListener('click', function (e) {
    if (typeof termPrint === 'function') {
      termPrint('<span class="d">/set parameter temperature ' + settings.temp +
        ' \u00b7 top_p ' + settings.topP + ' \u00b7 num_ctx ' + settings.ctx + '</span>');
    }
    e.target.textContent = 'Applied \u2713';
    setTimeout(function () { e.target.textContent = 'Apply \u2014 /set parameter'; }, 1200);
    if (typeof openInspector === 'function') openInspector('terminal');
  });
}
document.addEventListener('DOMContentLoaded', bindSettingsControls);
