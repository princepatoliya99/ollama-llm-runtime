# API reference

There are two APIs in this project. Do not mix them up.

## A. Ollama's own API (upstream, localhost:11434)

These endpoints belong to Ollama itself. Both `js/api.js` and
`ollama_client.py` call them.

| Method | Path | What it does |
| --- | --- | --- |
| GET | / | Server is up (used by `/health`) |
| GET | /api/tags | List models downloaded on this machine |
| GET | /api/ps | List models currently loaded in memory |
| POST | /api/show | Details for one model — body: {"model": "llama3.2"} |
| POST | /api/pull | Download a model — body: {"model": "phi4", "stream": true} |
| POST | /api/chat | Chat — body: {"model", "messages": [{"role": "user", "content": "..."}], "options": {...}, "stream": true/false} |
| POST | /api/generate | Single-prompt completion — body: {"model", "prompt", "stream": false} |
| POST | /api/embed | Generate embeddings |
| DELETE | /api/delete | Delete a model |

Chat options (same names as the Settings panel):

```
{
  "temperature": 0.7,
  "top_p": 0.9,
  "top_k": 40,
  "num_ctx": 4096
}
```

cURL example:

```
curl localhost:11434/api/chat -d '{
  "model": "llama3.2",
  "messages": [{"role": "user", "content": "Why is the sky blue?"}],
  "stream": false
}'
```

## B. This project's backend API (server.py, localhost:8000)

| Method | Path | What it does |
| --- | --- | --- |
| GET | / | Serves index.html |
| GET | /health | {"app": "ok", "ollama_running": true/false, "mode": "live"/"demo"} |
| GET | /api/models | Proxies Ollama /api/tags; 503 + mode "demo" when Ollama is down |
| POST | /api/chat | Proxies Ollama /api/chat. Body: {"model", "messages", "options", "stream": true/false}. Streamed replies come back as newline-delimited JSON. |

## Demo mode

When no Ollama server answers, the frontend does not fail: it shows
"Demo · Simulated", and `js/chat.js` answers locally in the browser with
the simulated answer engine. That is for exploring the UI only — it is
not a real model, and the UI says so.
