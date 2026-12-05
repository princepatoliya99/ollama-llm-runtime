# config.py — defaults for the Ollama LLM Runtime UI (my own code).
# Override any value with an environment variable, e.g. OLLAMA_HOST.
import os

OLLAMA_HOST = os.environ.get("OLLAMA_HOST", "http://localhost:11434")
WEB_HOST = os.environ.get("WEB_HOST", "127.0.0.1")
WEB_PORT = int(os.environ.get("WEB_PORT", "8000"))
DEFAULT_MODEL = os.environ.get("DEFAULT_MODEL", "llama3.2")
DEFAULT_TEMPERATURE = float(os.environ.get("DEFAULT_TEMPERATURE", "0.7"))
DEFAULT_TOP_P = float(os.environ.get("DEFAULT_TOP_P", "0.9"))
DEFAULT_TOP_K = int(os.environ.get("DEFAULT_TOP_K", "40"))
DEFAULT_NUM_CTX = int(os.environ.get("DEFAULT_NUM_CTX", "4096"))
REQUEST_TIMEOUT = int(os.environ.get("OLLAMA_TIMEOUT", "120"))
