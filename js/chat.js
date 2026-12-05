// js/chat.js — chat UI, streaming replies and the simulated answer engine.
// When Ollama is reachable, sendMessage prefers the real /api/chat stream
// (see js/api.js); otherwise it uses the local simulated brain, labelled Demo.

function mdLite(text){
  var t = escapeHtml(text);
  t = t.replace(/```(\w*)\n([\s\S]*?)```/g, function(m, l, c){ return '<pre><code>' + c.replace(/^\n+|\n+$/g,'') + '</code></pre>'; });
  t = t.replace(/`([^`\n]+)`/g, '<code>$1</code>');
  t = t.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  var lines = t.split('\n').map(function(line){
    if(line.indexOf('### ')===0) return '<p><strong>' + line.slice(4) + '</strong></p>';
    if(line.indexOf('- ')===0 || line.indexOf('• ')===0) return '<ul><li>' + line.slice(2) + '</li></ul>';
    return line.trim() ? '<p>' + line + '</p>' : '';
  }).join('');
  return lines.replace(/<\/ul>\s*<ul>/g, '');
}

function logApi(method, path, ms){
  var el = $('#apiLog'); if(!el) return;
  var d = document.createElement('div');
  d.innerHTML = '<b>[GIN]</b> ' + method + ' &nbsp;"' + path + '" · 200 · ' + ms + 'ms · model=' + modelById(currentModelId).name;
  el.appendChild(d); el.scrollTop = el.scrollHeight;
}

function pickAnswer(p, raw, name){
  if(/\b(hi|hello|hey|namaste)\b/.test(p) && p.length < 40){
    return "Hello! I'm running locally as **" + name + "** via Ollama — no cloud, no API key, everything on your machine.\n\nAsk me to write code, explain a topic, summarise text, or try a CLI command in the terminal like `ollama list`.";
  }
  if(p.indexOf('prime') > -1){
    return "Here's a clean Python check — trial division up to √n:\n\n```python\ndef is_prime(n):\n    if n < 2:\n        return False\n    if n % 2 == 0:\n        return n == 2\n    r = int(n ** 0.5)\n    for i in range(3, r + 1, 2):\n        if n % i == 0:\n            return False\n    return True\n\nprint([n for n in range(2, 30) if is_prime(n)])\n# [2, 3, 5, 7, 11, 13, 17, 19, 23, 29]\n```\n\n**Why it works:** any composite number has a factor ≤ √n, so you never need to check further. For very large numbers, switch to a deterministic Miller–Rabin test.";
  }
  if(p.indexOf('ollama') > -1 && (p.indexOf('api') > -1 || p.indexOf('use') > -1 || p.indexOf('how') > -1)){
    return "Ollama exposes a local REST API on **port 11434** — if `ollama serve` is running, you're ready.\n\n**Chat (recommended):**\n```bash\ncurl " + HOST + "/api/chat -d '{\n  \"model\": \"llama3.2\",\n  \"messages\": [{\"role\": \"user\", \"content\": \"Hello!\"}],\n  \"stream\": false\n}'\n```\n\n**Other endpoints:**\n- `GET /api/tags` — list downloaded models\n- `POST /api/generate` — single-prompt completion\n- `POST /api/pull` — download a model\n- `GET /api/ps` — models currently loaded in memory\n\nIn Python it's one call with the official client: `ollama.chat(model='llama3.2', messages=[...])`. Open the **API tab** — every message you send here logs a request there.";
  }
  if(p.indexOf('ollama') > -1 && (p.indexOf('what') > -1 || p.indexOf('explain') > -1 || p.indexOf('simple') > -1)){
    return "**Ollama, in simple words:** it's a free tool that lets you download and run AI models (like Llama, Mistral, Qwen) **on your own laptop** — like having a chat AI's engine at home, without the internet.\n\n- **Download once:** `ollama pull llama3.2` fetches the model (~2 GB)\n- **Run it:** `ollama run llama3.2` opens a chat right in your terminal\n- **Private by design:** your prompts never leave your machine\n- **Also an API:** apps can talk to it at `localhost:11434`\n\nThat's why the GitHub repo tagline is **\"Get up and running with large language models.\"** This page recreates that exact experience in your browser.";
  }
  if(p.indexOf('haiku') > -1 || p.indexOf('poem') > -1){
    return "Silent weights awake —\na laptop hums with answers,\nno cloud in the sky.\n\nWant another one? Try asking for a haiku about monsoons, cricket, or your city.";
  }
  if(p.indexOf('slow') > -1 || p.indexOf('debug') > -1 || p.indexOf('performance') > -1){
    return "If a local model feels slow, check these in order:\n\n- **Model size vs RAM/VRAM** — a 70B model on 8 GB RAM will swap and crawl. Run `ollama ps` to see what's loaded.\n- **Quantization** — `Q4_K_M` is the sweet spot. Full precision (F16) is about 4× larger for little gain in chat.\n- **Context length** — a huge `num_ctx` (e.g. 32768) eats memory. 4096 is plenty for chat.\n- **GPU offload** — make sure Ollama detects your GPU; on Apple Silicon it uses Metal automatically.\n- **First-token delay is normal** — the model loads into memory on the first request, then stays warm for 5 minutes.\n\nQuick test: run the **1B** model — if that's fast, your machine is fine and the big model is simply too big.";
  }
  if(p.indexOf('compare') > -1 || p.indexOf(' vs') > -1 || p.indexOf('versus') > -1){
    return "**Llama 3.2 (3B) vs Mistral (7B) vs Qwen2.5 (7B)** — the honest short version:\n\n- **Llama 3.2 3B** — smallest and fastest here, great everyday chat, strong tool calling. Best first download.\n- **Mistral 7B** — punchier reasoning and tighter, shorter answers for its size. Great on 8 GB machines.\n- **Qwen2.5 7B** — best multilingual support and long documents.\n\nRule of thumb: pick by **RAM first, vibes second**. 8 GB → 3B–7B Q4 models. 16 GB+ → try Phi-4 14B or DeepSeek-R1 7B for reasoning. Switch models in the left sidebar and ask me the same question — you'll feel the difference.";
  }
  if(p.indexOf('sky') > -1 && p.indexOf('blue') > -1){
    return "The sky is blue because of **Rayleigh scattering**. Sunlight looks white but contains all colours. Air molecules are tiny — much smaller than the wavelength of light — and they scatter short blue wavelengths far more strongly than long red ones (roughly as 1/λ⁴).\n\nSo blue light gets bounced in every direction and reaches your eyes from the whole sky. At sunset the light travels through more air, the blue is scattered away, and reds and oranges survive.";
  }
  if(p.indexOf('code') > -1 || p.indexOf('function') > -1 || p.indexOf('javascript') > -1 || p.indexOf('python') > -1 || p.indexOf('write a') > -1){
    return "Here's a solid starting point — calling your local model from JavaScript:\n\n```javascript\nasync function askOllama(prompt) {\n  const res = await fetch('" + HOST + "/api/chat', {\n    method: 'POST',\n    headers: { 'Content-Type': 'application/json' },\n    body: JSON.stringify({\n      model: '" + name + "',\n      messages: [{ role: 'user', content: prompt }],\n      stream: false\n    })\n  });\n  const data = await res.json();\n  return data.message.content;\n}\n```\n\nTell me the exact thing you want to build — language, inputs, outputs — and I'll write the full version with error handling and an example run.";
  }
  if(p.indexOf('who are you') > -1 || p.indexOf('your name') > -1 || p.indexOf('which model') > -1){
    return "I'm **" + currentModelId + "**, running through the Ollama runtime pattern — model weights stored locally in `~/.ollama/models`, served at `localhost:11434`.\n\nIn this web demo my replies are simulated in your browser so you can explore the full Ollama UI — sidebar, terminal, library, API and settings — without installing anything.";
  }
  var short = raw.length > 70 ? raw.slice(0,70) + '…' : raw;
  return "Here's how I'd approach **\"" + short + "\"**:\n\n- **Start with the core idea:** break the problem into its smallest piece and solve that first — most hard questions are three easy questions stacked together.\n- **Then add context:** an example, a number, or a constraint usually turns a vague answer into a useful one. Feel free to paste code, an error message, or your draft.\n- **Want depth?** Ask me to \"explain step by step\", \"give an example\", or \"write the code\" and I'll switch modes.\n\nI'm " + name + " running locally via Ollama (temperature " + settings.temp.toFixed(2) + ", top_p " + settings.topP.toFixed(2) + "). The lower the temperature, the more focused I get — try changing it in **Settings** and asking again.";
}

function brain(prompt, model){
  var p = prompt.toLowerCase();
  var text = pickAnswer(p, prompt, model.name);
  if(model.thinking){
    return { think: 'Let me break this down step by step. The user is asking about "' + prompt.slice(0,60) + '". I should reason carefully, check the key facts, then give a clear final answer.', text: text };
  }
  return { think: null, text: text };
}

function scrollChat(){ var s = $('#chatScroll'); s.scrollTop = s.scrollHeight; }

function addMsg(role, html){
  var wrap = document.createElement('div'); wrap.className = 'msg' + (role==='user' ? ' user' : '');
  wrap.innerHTML = '<div class="avatar">' + (role==='user' ? 'PP' : '🦙') + '</div><div style="min-width:0;flex:1;display:flex;' + (role==='user' ? 'justify-content:flex-end' : '') + '"><div class="bubble"><div class="content">' + html + '</div></div></div>';
  $('#messages').appendChild(wrap); scrollChat(); return wrap;
}

function selectModel(id){
  currentModelId = id; renderModels();
  termPrint('<span class="d"># switched to ' + modelById(id).id + ' — try: ollama run ' + modelById(id).name + '</span>');
  logApi('POST', '/api/show', 2);
  if(window.innerWidth <= 760) $('#sidebar').classList.remove('open');
}

function sendMessage(text){
  var prompt = (typeof text === 'string' ? text : $('#input').value).trim();
  if(!prompt || generating) return Promise.resolve();
  $('#hero').style.display = 'none'; $('#input').value = ''; $('#charCount').textContent = '0 chars'; autoGrow();
  var model = modelById(currentModelId);
  addMsg('user', '<p>' + escapeHtml(prompt) + '</p>');
  if(chats[0] && chats[0].title === 'New chat'){ chats[0].title = prompt.slice(0,42); renderChats(); }
  generating = true; stopFlag = false; $('#stopBtn').style.display = 'grid'; $('#sendBtn').style.display = 'none';
  var t0 = performance.now();
  var bubbleWrap = addMsg('assistant', '<span class="typing"><i></i><i></i><i></i></span>');
  var contentEl = bubbleWrap.querySelector('.content');
  var result = brain(prompt, model);
  return wait(model.thinking ? 700 : 450).then(function(){
    if(stopFlag){ finishGen(bubbleWrap, contentEl, '', t0, true, ''); return; }
    var prefixHtml = result.think ? '<div class="think"><strong>Thinking…</strong><br>' + escapeHtml(result.think) + '</div>' : '';
    var tokens = result.text.split(/(?<=\s)/); var shown = '';
    var speedBase = model.sizeGB > 8 ? 26 : (model.sizeGB > 4 ? 42 : 68);
    var i = 0;
    function step(){
      if(stopFlag || i >= tokens.length){ finishGen(bubbleWrap, contentEl, stopFlag ? shown : result.text, t0, stopFlag, prefixHtml); return; }
      shown += tokens[i]; i++;
      contentEl.innerHTML = prefixHtml + mdLite(shown) + ' ▍';
      var elapsed = (performance.now() - t0) / 1000;
      var words = shown.split(/\s+/).length;
      $('#statTps').textContent = Math.max(8, Math.round((words / Math.max(elapsed, 0.4)) * (speedBase / 40))) + ' tok/s';
      scrollChat();
      setTimeout(step, Math.max(6, 20 + Math.random()*26 - settings.temp*6));
    }
    step();
  });
}

function finishGen(wrap, contentEl, textShown, t0, stopped, prefixHtml){
  generating = false; $('#stopBtn').style.display = 'none'; $('#sendBtn').style.display = 'grid';
  var secs = ((performance.now() - t0) / 1000).toFixed(1);
  var toks = textShown.split(/\s+/).filter(Boolean).length; totalTokens += toks;
  $('#statTokens').textContent = totalTokens + ' tokens'; $('#statUsed').textContent = totalTokens + ' used';
  contentEl.innerHTML = (prefixHtml || '') + mdLite(textShown) + (stopped ? '<p><em>— generation stopped</em></p>' : '');
  var bubble = wrap.querySelector('.bubble');
  var meta = document.createElement('div'); meta.className = 'meta';
  meta.innerHTML = '<span>' + currentModelId + ' · ' + toks + ' tokens · ' + secs + 's' + (stopped ? ' · stopped' : '') + '</span>';
  var copyBtn = document.createElement('button'); copyBtn.type = 'button'; copyBtn.textContent = 'Copy';
  copyBtn.onclick = function(){ if(navigator.clipboard) navigator.clipboard.writeText(textShown); copyBtn.textContent = 'Copied ✓'; setTimeout(function(){ copyBtn.textContent = 'Copy'; }, 1200); };
  var regenBtn = document.createElement('button'); regenBtn.type = 'button'; regenBtn.textContent = '↻ Regenerate';
  regenBtn.onclick = function(){ var users = $$('#messages .msg.user .content p'); if(users.length) sendMessage(users[users.length-1].textContent); };
  meta.appendChild(copyBtn); meta.appendChild(regenBtn); bubble.appendChild(meta);
  logApi('POST', '/api/chat', Math.round(performance.now() - t0));
  scrollChat();
}
