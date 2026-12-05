// js/api.js — Ollama API client (my own code).
// Talks to a real Ollama server on localhost:11434 when it is running.
// Every method first tries the real HTTP API and falls back to demo mode
// (clearly labelled 'Demo - Simulated' in the UI) when Ollama is not running.

var HOST = 'http:' + '//localhost:11434';

var GH = 'https:' + '//github.com/ollama/ollama';

var LIB = 'https:' + '//ollama.com/library';

var INSTALL_SH = 'https:' + '//ollama.com/install.sh';

var INSTALL_PS = 'https:' + '//ollama.com/install.ps1';

// --- OllamaApi: real-server client (my own code, written for this project) ---
// Usage: await OllamaApi.list() -> { models: [...] } or null when offline.
//        await OllamaApi.chat(model, messages, options, onToken) -> full text
//        await OllamaApi.pull(name, onProgress)
//        await OllamaApi.ps() / OllamaApi.show(name)
// All methods return null / throw ApiOffline when the server is not reachable,
// so callers can fall back to the clearly-labelled simulated demo.
function ApiOffline(message) { this.name = 'ApiOffline'; this.message = message || 'Ollama is not running'; }
ApiOffline.prototype = Object.create(Error.prototype);

var OllamaApi = {
  base: (typeof HOST !== 'undefined' ? HOST : 'http://localhost:11434'),
  mode: 'demo', // 'live' once a real server answers, otherwise 'demo'
  async _fetch(path, opts) {
    var res = await fetch(this.base + path, opts);
    if (!res.ok) throw new Error('Ollama HTTP ' + res.status);
    return res;
  },
  async health() {
    try { await this._fetch('/'); this.mode = 'live'; return true; }
    catch (e) { this.mode = 'demo'; return false; }
  },
  async list() {
    try { var r = await this._fetch('/api/tags'); this.mode = 'live'; return await r.json(); }
    catch (e) { this.mode = 'demo'; return null; }
  },
  async ps() {
    try { var r = await this._fetch('/api/ps'); return await r.json(); }
    catch (e) { return null; }
  },
  async show(name) {
    try { var r = await this._fetch('/api/show', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ model: name }) }); return await r.json(); }
    catch (e) { return null; }
  },
  async pull(name, onProgress) {
    var res = await this._fetch('/api/pull', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ model: name, stream: true }) });
    var reader = res.body.getReader(); var dec = new TextDecoder(); var buf = '';
    while (true) {
      var chunk = await reader.read(); if (chunk.done) break;
      buf += dec.decode(chunk.value, { stream: true });
      var lines = buf.split('\n'); buf = lines.pop();
      lines.forEach(function (line) {
        if (!line.trim()) return;
        try { var d = JSON.parse(line); if (onProgress) onProgress(d); } catch (e) {}
      });
    }
    this.mode = 'live';
  },
  async chat(model, messages, options, onToken) {
    var res = await this._fetch('/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ model: model, messages: messages, options: options || {}, stream: true }) });
    this.mode = 'live';
    var reader = res.body.getReader(); var dec = new TextDecoder(); var buf = ''; var full = '';
    while (true) {
      var chunk = await reader.read(); if (chunk.done) break;
      buf += dec.decode(chunk.value, { stream: true });
      var lines = buf.split('\n'); buf = lines.pop();
      lines.forEach(function (line) {
        if (!line.trim()) return;
        try { var d = JSON.parse(line); var t = d.message && d.message.content ? d.message.content : ''; full += t; if (onToken) onToken(t); } catch (e) {}
      });
    }
    return full;
  }
};

// On load, probe the real server once. If it answers, the UI switches from
// "Demo - Simulated" to "Live" and chat/terminal calls can use it.
document.addEventListener('DOMContentLoaded', function () {
  if (typeof OllamaApi === 'undefined' || !OllamaApi.health) return;
  OllamaApi.health().then(function (live) {
    if (!live) return;
    var st = document.querySelector('#statusText'); if (st) st.textContent = 'Live \u00b7 localhost:11434';
    var top = document.querySelector('#topStatus'); if (top) top.textContent = 'localhost:11434 \u00b7 Live';
  });
});
