# Ollama LLM Runtime

A beautiful, interactive web UI for running local LLMs with Ollama.

This is my own frontend - chat, model library, CLI terminal, and settings - that talks to Ollamas local API at localhost:11434. It is not Ollama itself.

## Features

- Streaming chat, copy / regenerate
- Installed-models sidebar - llama3.2, mistral, deepseek-r1, qwen2.5-coder
- Model library - search and pull models
- CLI terminal - ollama list, pull, run, ps, show, rm
- REST API panel for the local 11434 endpoint
- Settings - temperature, top-p, top-k, context, system prompt
- Live stats - tokens/sec, VRAM, context, uptime

## Run it for real

1. Install Ollama
2. ollama pull llama3.2
3. Open index.html, or run: python3 -m http.server 8000

Demo version is labelled Demo - Simulated.

## Credits

- Ollama runtime: ollama/ollama on GitHub
- UI built by Prince Patoliya
