# server.py — Flask backend for the Ollama LLM Runtime UI (my own code).
# Serves the files in this folder and proxies chat/model calls to a real
# Ollama server, so the browser never has to call Ollama directly.
# Run:  python server.py        then open localhost:8000 in a browser.
# No Ollama server? The page still loads in clearly-labelled Demo mode.
import json

from flask import Flask, Response, jsonify, request, send_from_directory

from config import (
    DEFAULT_MODEL,
    DEFAULT_NUM_CTX,
    DEFAULT_TEMPERATURE,
    DEFAULT_TOP_K,
    DEFAULT_TOP_P,
    OLLAMA_HOST,
    WEB_HOST,
    WEB_PORT,
)
from ollama_client import OllamaClient, OllamaNotRunning

app = Flask(__name__, static_folder=".")
client = OllamaClient()


@app.route("/")
def home():
    return send_from_directory(".", "index.html")


@app.route("/css/<path:name>")
def css(name):
    return send_from_directory("css", name)


@app.route("/js/<path:name>")
def js(name):
    return send_from_directory("js", name)


@app.route("/health")
def health():
    """Health of this app AND of the Ollama server behind it."""
    running = client.health()
    return jsonify(
        {
            "app": "ok",
            "ollama_host": OLLAMA_HOST,
            "ollama_running": running,
            "mode": "live" if running else "demo",
            "default_model": DEFAULT_MODEL,
        }
    )


@app.route("/api/models")
def models():
    try:
        return jsonify({"models": client.list_models(), "mode": "live"})
    except OllamaNotRunning as exc:
        return jsonify({"models": [], "mode": "demo", "error": str(exc)}), 503


@app.route("/api/chat", methods=["POST"])
def chat():
    data = request.get_json(force=True) or {}
    model = data.get("model", DEFAULT_MODEL)
    messages = data.get("messages", [])
    options = data.get("options") or {
        "temperature": DEFAULT_TEMPERATURE,
        "top_p": DEFAULT_TOP_P,
        "top_k": DEFAULT_TOP_K,
        "num_ctx": DEFAULT_NUM_CTX,
    }
    if not messages:
        return jsonify({"error": "messages is required"}), 400
    if data.get("stream"):
        def generate():
            try:
                for chunk in client.chat(model, messages, options, stream=True):
                    yield json.dumps(chunk) + "\n"
            except OllamaNotRunning as exc:
                yield json.dumps({"error": str(exc)}) + "\n"

        return Response(generate(), mimetype="application/x-ndjson")
    try:
        reply = client.chat(model, messages, options, stream=False)
    except OllamaNotRunning as exc:
        return jsonify({"error": str(exc), "mode": "demo"}), 503
    return jsonify({"model": model, "reply": reply, "mode": "live"})


if __name__ == "__main__":
    print("Ollama LLM Runtime UI — open http://%s:%s" % (WEB_HOST, WEB_PORT))
    print("Ollama server:", OLLAMA_HOST, "running:", client.health())
    app.run(host=WEB_HOST, port=WEB_PORT, debug=False)
