// js/models.js — model catalogue, installed-model list, library and pulling.
// Model names/sizes are the public Ollama library names; all code here is my own.

var MODELS = [
  {id:'llama3.2:3b', name:'llama3.2', tag:'3b', size:'2.0 GB', sizeGB:2.0, quant:'Q4_K_M', ctx:'128K', params:'3.2B', icon:'L3', desc:'Meta Llama 3.2 — fast, general chat, tool calling.', caps:['tools','chat'], installed:true},
  {id:'llama3.2:1b', name:'llama3.2', tag:'1b', size:'1.3 GB', sizeGB:1.3, quant:'Q8_0', ctx:'128K', params:'1.2B', icon:'L3', desc:'Smallest Llama 3.2 — runs anywhere.', caps:['chat'], installed:false},
  {id:'llama3.3:70b', name:'llama3.3', tag:'70b', size:'40 GB', sizeGB:40, quant:'Q4_K_M', ctx:'128K', params:'70B', icon:'L3', desc:'Meta Llama 3.3 — near 405B quality at 70B size.', caps:['tools','chat'], installed:false},
  {id:'mistral:7b', name:'mistral', tag:'7b', size:'4.1 GB', sizeGB:4.1, quant:'Q4_K_M', ctx:'32K', params:'7.3B', icon:'M7', desc:'Mistral 7B — concise, strong reasoning per size.', caps:['tools','chat'], installed:true},
  {id:'deepseek-r1:7b', name:'deepseek-r1', tag:'7b', size:'4.7 GB', sizeGB:4.7, quant:'Q4_K_M', ctx:'128K', params:'7B', icon:'R1', desc:'DeepSeek-R1 distilled — shows its chain of thought.', caps:['thinking','chat'], installed:true, thinking:true},
  {id:'phi4:14b', name:'phi4', tag:'14b', size:'9.1 GB', sizeGB:9.1, quant:'Q4_K_M', ctx:'16K', params:'14B', icon:'Phi', desc:'Microsoft Phi-4 — excellent maths and reasoning.', caps:['chat'], installed:false},
  {id:'gemma3:4b', name:'gemma3', tag:'4b', size:'3.3 GB', sizeGB:3.3, quant:'Q4_K_M', ctx:'128K', params:'4B', icon:'G3', desc:'Google Gemma 3 — multimodal, vision + text.', caps:['vision','chat'], installed:false},
  {id:'qwen2.5:7b', name:'qwen2.5', tag:'7b', size:'4.7 GB', sizeGB:4.7, quant:'Q4_K_M', ctx:'128K', params:'7.6B', icon:'Q25', desc:'Alibaba Qwen2.5 — multilingual, long context.', caps:['tools','chat'], installed:false},
  {id:'qwen2.5-coder:7b', name:'qwen2.5-coder', tag:'7b', size:'4.7 GB', sizeGB:4.7, quant:'Q4_K_M', ctx:'128K', params:'7.6B', icon:'&lt;/&gt;', desc:'Qwen2.5-Coder — code generation and debugging.', caps:['code','chat'], installed:true},
  {id:'nomic-embed-text:latest', name:'nomic-embed-text', tag:'latest', size:'274 MB', sizeGB:0.27, quant:'F16', ctx:'8K', params:'137M', icon:'EMB', desc:'Embedding model for RAG and semantic search.', caps:['embedding'], installed:false}
];

function modelById(id){ for(var i=0;i<MODELS.length;i++){ if(MODELS[i].id===id) return MODELS[i]; } return MODELS[0]; }

function installedModels(){ return MODELS.filter(function(m){ return m.installed; }); }

function renderModels(){
  $('#modelList').innerHTML = installedModels().map(function(m){
    return '<button type="button" class="model-item' + (m.id===currentModelId?' active':'') + '" data-model="' + m.id + '">' +
      '<span class="mi-icon">' + m.icon + '</span>' +
      '<span style="flex:1;min-width:0"><b>' + m.id + '</b><span class="sub">' + m.size + ' · ' + m.quant + ' · ' + m.ctx + '</span></span>' +
      (m.id===currentModelId ? '<span class="badge">Running</span>' : '') + '</button>';
  }).join('');
  $$('#modelList .model-item').forEach(function(b){ b.onclick = function(){ selectModel(b.getAttribute('data-model')); }; });
  var opts = installedModels().map(function(m){ return '<option value="' + m.id + '"' + (m.id===currentModelId?' selected':'') + '>' + m.id + '</option>'; }).join('');
  $('#topModelSelect').innerHTML = opts; $('#composerModelSelect').innerHTML = opts;
  var m = modelById(currentModelId);
  $('#statModel').textContent = m.name; $('#statSize').textContent = m.size + ' · ' + m.quant;
  $('#statCtx').textContent = m.ctx; $('#statVram').textContent = (m.sizeGB*1.2+0.4).toFixed(1) + ' GB';
  $('#vramBar').style.width = Math.min(92, 18 + m.sizeGB*4) + '%';
  $('#heroCmd').textContent = 'ollama run ' + m.name;
  $('#input').placeholder = 'Message ' + m.name + '…';
  $('#curlBox').textContent = 'curl ' + HOST + '/api/chat -d \'{\n  "model": "' + m.name + '",\n  "messages": [\n    { "role": "user", "content": "Why is the sky blue?" }\n  ],\n  "stream": false\n}\'';
}

function renderLibrary(filter){
  var q = (filter||'').toLowerCase();
  $('#libList').innerHTML = MODELS.filter(function(m){ return !q || (m.id + ' ' + m.desc + ' ' + m.caps.join(' ')).toLowerCase().indexOf(q) > -1; }).map(function(m){
    return '<article class="lib-card"><header><div style="flex:1;min-width:0"><b class="mono">' + m.id + '</b><p>' + m.desc + '</p>' +
      '<div class="tags"><span>' + m.size + '</span><span>' + m.params + ' params</span><span>' + m.ctx + ' ctx</span>' + m.caps.map(function(c){ return '<span>' + c + '</span>'; }).join('') + '</div></div>' +
      '<button type="button" class="pull-btn' + (m.installed?' done':'') + '" data-pull="' + m.id + '">' + (m.installed ? '✓ Installed' : '↓ Pull') + '</button></header>' +
      '<div class="progress"><i></i></div><div class="progress-label"></div></article>';
  }).join('');
  $$('[data-pull]').forEach(function(b){ b.onclick = function(){ pullModel(b.getAttribute('data-pull'), b); }; });
}

function pullModel(id, btn){
  var m = modelById(id);
  if(m.installed){ selectModel(id); openInspector('terminal'); return; }
  var card = btn.closest('.lib-card'); var bar = card.querySelector('.progress'); var fill = card.querySelector('.progress i'); var label = card.querySelector('.progress-label');
  bar.style.display = 'block'; label.style.display = 'block'; btn.disabled = true; btn.textContent = 'Pulling…';
  termPrint('pulling manifest'); termPrint('pulling ' + m.id + '...');
  var pct = 0;
  var iv = setInterval(function(){
    pct += Math.random()*9 + 3;
    if(pct >= 100){
      pct = 100; clearInterval(iv);
      m.installed = true; btn.disabled = false; btn.textContent = '✓ Installed'; btn.classList.add('done');
      fill.style.width = '100%';
      label.textContent = 'success — ' + m.size + ' downloaded to ~/.ollama/models';
      termPrint('<span class="g">success</span> — pulled ' + m.id + ' (' + m.size + ')');
      renderModels();
    } else {
      fill.style.width = pct + '%';
      label.textContent = 'pulling a1b2c3: ' + (m.sizeGB * pct / 100).toFixed(2) + ' GB / ' + m.size + ' — ' + Math.floor(pct) + '% · verifying sha256 digest…';
    }
  }, 140);
}
