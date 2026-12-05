// js/terminal.js — the simulated Ollama CLI terminal in the inspector panel.
// Commands mirror the public Ollama CLI (list, pull, run, ps, show, rm) and
// act on the local model list; with a real server they also call js/api.js.

function termPrint(html){
  var o = $('#termOut'); if(!o) return;
  var d = document.createElement('div'); d.innerHTML = html; o.appendChild(d); o.scrollTop = o.scrollHeight;
}

function termWelcome(){
  $('#termOut').innerHTML = '';
  termPrint('<span class="g">Ollama</span> demo runtime — simulated terminal ready.');
  termPrint('<span class="d">Usage: ollama [flags] · ollama [command]</span>');
  termPrint('<span class="d">Type</span> help <span class="d">to see every command.</span>');
}

function findModel(q){
  for(var i=0;i<MODELS.length;i++){ if(MODELS[i].id.indexOf(q)===0 || MODELS[i].name===q) return MODELS[i]; }
  return null;
}

function runTerm(raw){
  var cmd = raw.trim(); if(!cmd) return;
  termPrint('<span class="g">➜ ~</span> ' + escapeHtml(cmd));
  var parts = cmd.toLowerCase().split(/\s+/);
  var c = parts.join(' ');
  if(c === 'clear'){ $('#termOut').innerHTML = ''; return; }
  if(c === 'help' || c === 'ollama' || c === 'ollama help' || c === 'ollama --help'){
    termPrint('Available Commands:\n  serve       Start ollama\n  create      Create a model from a Modelfile\n  show        Show information for a model\n  run         Run a model\n  stop        Stop a running model\n  pull        Pull a model from the registry\n  push        Push a model to the registry\n  list        List models\n  ps          List running models\n  cp          Copy a model\n  rm          Remove a model\n  help        Help about any command');
    return;
  }
  if(c === 'ollama --version' || c === 'ollama -v' || c === 'ollama version'){ termPrint('ollama version is 0.9.6'); return; }
  if(c === 'ollama list' || c === 'ollama ls'){
    termPrint('NAME                    ID              SIZE    MODIFIED');
    installedModels().forEach(function(m){ termPrint(m.id + '  ·  a1b2c3d4e5f6  ·  ' + m.size + '  ·  2 days ago'); });
    return;
  }
  if(c === 'ollama ps'){
    var m = modelById(currentModelId);
    termPrint('NAME            ID              SIZE      PROCESSOR   UNTIL');
    termPrint(m.id + '  ·  a1b2c3d4e5f6  ·  ' + (m.sizeGB*1.2).toFixed(1) + ' GB  ·  100% GPU  ·  4 minutes from now');
    return;
  }
  if(parts[0] === 'ollama' && parts[1] === 'show' && parts[2]){
    var sm = findModel(parts[2]);
    if(!sm){ termPrint('<span class="w">Error:</span> model \'' + escapeHtml(parts[2]) + '\' not found'); return; }
    termPrint('  Model\n    architecture    llama\n    parameters      ' + sm.params + '\n    context length  ' + sm.ctx + '\n    quantization    ' + sm.quant + '\n\n  Capabilities\n    completion\n    ' + sm.caps.join('\n    '));
    return;
  }
  if(parts[0] === 'ollama' && parts[1] === 'pull' && parts[2]){
    var pm = findModel(parts[2]);
    if(!pm){ termPrint('<span class="w">Error:</span> model \'' + escapeHtml(parts[2]) + '\' not found in registry'); return; }
    if(pm.installed){ termPrint('<span class="d">' + pm.id + ' is already up to date.</span>'); return; }
    openInspector('library');
    var btn = document.querySelector('[data-pull="' + pm.id + '"]');
    if(btn) pullModel(pm.id, btn);
    else { pm.installed = true; renderModels(); renderLibrary($('#libSearch').value); termPrint('<span class="g">success</span> — pulled ' + pm.id); }
    return;
  }
  if(parts[0] === 'ollama' && parts[1] === 'run' && parts[2]){
    var rm2 = findModel(parts[2]);
    if(!rm2){ termPrint('<span class="w">Error:</span> model \'' + escapeHtml(parts[2]) + '\' not found — try: ollama pull ' + escapeHtml(parts[2])); return; }
    if(!rm2.installed){ termPrint('pulling ' + rm2.id + ' first…'); rm2.installed = true; renderModels(); renderLibrary($('#libSearch').value); }
    selectModel(rm2.id);
    termPrint('<span class="g">●</span> Running ' + rm2.id + ' — use the chat box, or type: ask your question');
    $('#input').focus();
    return;
  }
  if(parts[0] === 'ollama' && parts[1] === 'rm' && parts[2]){
    var dm = findModel(parts[2]);
    if(dm && dm.installed){
      dm.installed = false; termPrint('deleted \'' + dm.id + '\'');
      if(currentModelId === dm.id && installedModels().length) currentModelId = installedModels()[0].id;
      renderModels(); renderLibrary($('#libSearch').value);
    } else termPrint('<span class="w">Error:</span> model not found');
    return;
  }
  if(parts[0] === 'ask' && parts.length > 1){ sendMessage(cmd.slice(4)); return; }
  if(c === 'ollama serve'){ termPrint('Listening on 127.0.0.1:11434 (version 0.9.6)\n<span class="d">[GIN] GET "/api/tags" · 200</span>'); return; }
  termPrint('<span class="w">Unknown command.</span> Type <b>help</b> — try: ollama list · ollama ps · ollama pull phi4 · ollama run mistral');
}

// Terminal wiring: form submit + quick-command buttons + install copy.
document.addEventListener('DOMContentLoaded', function () {
  var form = document.querySelector('#termForm');
  if (form) form.addEventListener('submit', function (e) {
    e.preventDefault();
    var input = document.querySelector('#termInput');
    var v = input.value; input.value = ''; runTerm(v);
  });
  Array.prototype.slice.call(document.querySelectorAll('.quick-cmds [data-cmd]')).forEach(function (b) {
    b.addEventListener('click', function () { runTerm(b.getAttribute('data-cmd')); });
  });
  var copyInstall = document.querySelector('#copyInstall');
  if (copyInstall) copyInstall.addEventListener('click', function (e) {
    if (navigator.clipboard) navigator.clipboard.writeText('curl -fsSL ' + INSTALL_SH + ' | sh');
    var old = e.target.textContent; e.target.textContent = 'Copied \u2713';
    setTimeout(function () { e.target.textContent = 'Copy install command (macOS / Linux)'; }, 1200);
  });
});
