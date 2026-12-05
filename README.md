# Ollama LLM Runtime

A beautiful, interactive web UI for running local LLMs with Ollama.

**This is my own frontend and backend for Ollama — it is NOT Ollama itself.**
Ollama is the open-source runtime by Ollama Inc. (ollama/ollama on GitHub)
that downloads and runs models locally. This repo is the chat UI, model
library, CLI terminal, settings panel, and a small Python backend that
talk to Ollama's local API at localhost:11434.

## Features

- Streaming chat with per-model answers, code blocks, copy / regenerate
- Installed-models sidebar — llama3.2, mistral, deepseek-r1, qwen2.5-coder
- Model library — search models, pull a model and see download progress
- CLI terminal — `ollama list`, `ollama pull`, `ollama run`, `ollama ps`, `ollama show`, `ollama rm`
- REST API panel — cURL examples for the local 11434 endpoint, plus a live request log
- Settings — temperature, top-p, top-k, context size, system prompt, Modelfile view
- Live stats — tokens/sec, VRAM, context, uptime
- Light / dark mode with a gradient theme, mobile-friendly
- Demo mode — clearly labelled "Demo · Simulated" when Ollama is not
  running, so you can still explore the whole UI

## How to run

1. Install Ollama from ollama.com/download
2. Pull a model:
   ```
   ollama pull llama3.2
   ollama list
   ```
3. Run this UI:
   ```
   python3 -m pip install -r requirements.txt
   python3 server.py
   ```
4. Open localhost:8000 in a browser

No-backend option: open `index.html` directly. It works in Demo mode;
for real chat, use `python server.py`.

## Project layout

```
index.html        slim shell — loads css/ and js/
css/style.css     layout, chat, sidebar, terminal, library styles
css/themes.css    light/dark variables + gradient theme
js/api.js         Ollama REST client + live/demo detection
js/app.js         state, helpers, startup wiring
js/models.js      model catalogue, installed list, library, pulling
js/chat.js        chat UI, streaming, simulated answer engine
js/terminal.js    simulated Ollama CLI terminal
js/settings.js    temperature / top-p / top-k / context sliders
server.py         Flask backend, serves UI, proxies to Ollama
ollama_client.py  Python Ollama API client
config.py         host / port / model defaults
docs/SETUP.md     full setup guide
docs/API.md       API reference (Ollama API + this backend)
```

See `docs/SETUP.md` for the full setup guide and `docs/API.md` for the
API reference.

## Tech

- Frontend: single-page HTML / CSS / JavaScript — no build step
- Backend: Python + Flask, `requests` only — see `requirements.txt`
- Ollama API: `GET /api/tags`, `POST /api/chat` (streaming), `POST /api/pull`

## Credits

- Ollama runtime: ollama/ollama on GitHub
- UI, backend, and docs built by Prince Patoliya

## License

MIT — see `LICENSE`.
