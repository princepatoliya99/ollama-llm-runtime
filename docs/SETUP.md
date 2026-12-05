# Setup

## 1. Install Ollama (the real runtime)

Ollama is a separate open-source project by Ollama Inc. This repo is only
my own UI and Python backend for it — it does not include Ollama itself.

- macOS / Linux: run the install script from ollama.com (curl -fsSL ollama.com/install.sh | sh)
- Windows: download the installer from ollama.com/download
- Docker: docker run -d -v ollama:/root/.ollama -p 11434:11434 --name ollama ollama/ollama

Check it works:

```
ollama --version
ollama pull llama3.2
ollama list
ollama run llama3.2
```

## 2. Run this UI

```
python3 -m pip install -r requirements.txt
python3 server.py
```

Open localhost:8000 in a browser. The page checks `/health` on load:
- Ollama running → status shows "Live · localhost:11434"
- Ollama not running → status shows "Demo · Simulated" and replies are
  simulated in the browser, so you can still explore the whole UI.

## 3. No-backend option

Open `index.html` directly in a browser (double-click it). That works too,
but the browser can only reach Ollama if the page is served from the same
machine — for real chat, use `python server.py` instead.

## 4. Change the defaults

Edit `config.py`, or set environment variables:

```
OLLAMA_HOST=http://localhost:11434
WEB_PORT=8000
DEFAULT_MODEL=llama3.2
```

## 5. Project layout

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
docs/SETUP.md     this file
docs/API.md       API reference
```
