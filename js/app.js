// js/app.js — app state, shared helpers, shell wiring and startup.
// Loads first after api.js; other modules share its globals (no build step).

var currentModelId = 'llama3.2:3b';

var totalTokens = 0, startTime = Date.now(), generating = false, stopFlag = false;

var chats = [{id:1, title:'New chat', active:true}];

var settings = {temp:0.7, topP:0.9, topK:40, ctx:4096};

function $(s){ return document.querySelector(s); }

function $$(s){ return Array.prototype.slice.call(document.querySelectorAll(s)); }

function escapeHtml(s){ return String(s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }

function wait(ms){ return new Promise(function(r){ setTimeout(r, ms); }); }

function renderChats(){
  $('#chatList').innerHTML = chats.map(function(c){ return '<button type="button" class="chat-item' + (c.active?' active':'') + '" data-chat="' + c.id + '">💬 &nbsp;' + escapeHtml(c.title) + '</button>'; }).join('');
  $$('#chatList .chat-item').forEach(function(b){ b.onclick = function(){ chats.forEach(function(c){ c.active = String(c.id)===b.getAttribute('data-chat'); }); renderChats(); }; });
}

function openInspector(tab){
  var insp = $('#inspector');
  if(window.innerWidth <= 1020){ insp.classList.add('open'); $('#closeInsp').style.display = 'block'; }
  $$('.insp-tabs [data-tab]').forEach(function(b){ b.classList.toggle('active', b.getAttribute('data-tab') === tab); });
  $$('.panel').forEach(function(p){ p.classList.toggle('active', p.id === 'panel-' + tab); });
  $$('.top-actions .icon-btn').forEach(function(b){ b.classList.toggle('active', b.getAttribute('data-insp') === tab); });
}

function autoGrow(){ var t = $('#input'); t.style.height = 'auto'; t.style.height = Math.min(140, t.scrollHeight) + 'px'; }

function newChat(){
  chats.forEach(function(c){ c.active = false; });
  chats.unshift({id: Date.now(), title: 'New chat', active: true});
  renderChats();
  $('#messages').innerHTML = ''; $('#hero').style.display = 'block';
  totalTokens = 0; $('#statTokens').textContent = '0 tokens'; $('#statUsed').textContent = '0 used';
  $('#input').focus();
  if(window.innerWidth <= 760) $('#sidebar').classList.remove('open');
}

document.addEventListener('DOMContentLoaded', function(){
  $('#ghLink').href = GH; $('#libLink').href = LIB;
  $('#hostInput').value = HOST;
  $('#installBox').textContent = 'macOS / Linux\ncurl -fsSL ' + INSTALL_SH + ' | sh\n\nWindows (PowerShell)\nirm ' + INSTALL_PS + ' | iex\n\nDocker\ndocker run -d -v ollama:/root/.ollama -p 11434:11434 --name ollama ollama/ollama';
  renderModels(); renderChats(); renderLibrary(''); termWelcome();
  setInterval(function(){
    var s = Math.floor((Date.now() - startTime) / 1000);
    $('#statUptime').textContent = String(Math.floor(s/60)).padStart(2,'0') + ':' + String(s%60).padStart(2,'0');
  }, 1000);

  $('#topModelSelect').onchange = function(e){ selectModel(e.target.value); };
  $('#composerModelSelect').onchange = function(e){ selectModel(e.target.value); };
  $('#composerForm').onsubmit = function(e){ e.preventDefault(); sendMessage(); };
  $('#input').addEventListener('input', function(e){ $('#charCount').textContent = e.target.value.length + ' chars'; autoGrow(); });
  $('#input').addEventListener('keydown', function(e){ if(e.key === 'Enter' && !e.shiftKey){ e.preventDefault(); sendMessage(); } });
  $('#stopBtn').onclick = function(){ stopFlag = true; };
  $('#newChatBtn').onclick = newChat;
  $('#refreshModels').onclick = function(){ termPrint('<span class="d"># models refreshed from ~/.ollama/models</span>'); renderModels(); };
  $('#restartBtn').onclick = function(e){
    e.target.textContent = '…'; $('#statusText').textContent = 'Restarting';
    setTimeout(function(){ e.target.textContent = 'Restart'; $('#statusText').textContent = 'Demo · Simulated'; startTime = Date.now(); logApi('GET', '/', 1); }, 900);
  };
  $('#menuBtn').onclick = function(){ $('#sidebar').classList.toggle('open'); };
  $$('#suggestionChips .chip').forEach(function(ch){ ch.onclick = function(){ sendMessage(ch.textContent); }; });
  function copyFeedback(btn, text, restore){
    if(navigator.clipboard) navigator.clipboard.writeText(text);
    var old = btn.textContent; btn.textContent = 'Copied ✓';
    setTimeout(function(){ btn.textContent = restore || old; }, 1200);
  }
  $('#copyCmd').onclick = function(e){ copyFeedback(e.target, $('#heroCmd').textContent, 'Copy'); };
  $('#copyCurl').onclick = function(e){ copyFeedback(e.target, $('#curlBox').textContent, 'Copy cURL'); };

  $$('.top-actions [data-insp]').forEach(function(b){
    b.onclick = function(){
      var insp = $('#inspector');
      if(insp.classList.contains('open') && b.classList.contains('active')){ insp.classList.remove('open'); b.classList.remove('active'); }
      else openInspector(b.getAttribute('data-insp'));
    };
  });
  $$('.insp-tabs [data-tab]').forEach(function(b){ b.onclick = function(){ openInspector(b.getAttribute('data-tab')); }; });
  $('#closeInsp').onclick = function(){ $('#inspector').classList.remove('open'); $$('.top-actions .icon-btn').forEach(function(b){ b.classList.remove('active'); }); };
  if(window.innerWidth > 1020) openInspector('terminal');

  $('#libSearch').addEventListener('input', function(e){ renderLibrary(e.target.value); });


  document.addEventListener('keydown', function(e){
    if((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k'){ e.preventDefault(); newChat(); }
    if((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'j'){ e.preventDefault(); openInspector('terminal'); $('#termInput').focus(); }
  });
});
