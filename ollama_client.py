# ollama_client.py — small Python client for the Ollama REST API.
# My own code, written for this project. It only calls the public Ollama
# API (the same endpoints documented in docs/API.md); it contains no
# Ollama source code. Requires: requests.
import json

import requests

from config import OLLAMA_HOST, REQUEST_TIMEOUT


class OllamaNotRunning(RuntimeError):
    """Raised when no Ollama server answers on OLLAMA_HOST."""


class OllamaClient:
    """Thin wrapper around Ollama's local HTTP API."""

    def __init__(self, host=None, timeout=None):
        self.host = (host or OLLAMA_HOST).rstrip("/")
        self.timeout = timeout or REQUEST_TIMEOUT

    def _url(self, path):
        return self.host + path

    def _handle(self, response):
        try:
            response.raise_for_status()
        except requests.RequestException as exc:
            raise OllamaNotRunning("Ollama did not answer: %s" % exc) from exc
        return response.json()

    def health(self):
        """True when a server answers, False otherwise (never raises)."""
        try:
            requests.get(self._url("/"), timeout=3).raise_for_status()
            return True
        except requests.RequestException:
            return False

    def list_models(self):
        """GET /api/tags — models downloaded on this machine."""
        try:
            response = requests.get(self._url("/api/tags"), timeout=self.timeout)
            return self._handle(response).get("models", [])
        except requests.RequestException as exc:
            raise OllamaNotRunning(str(exc)) from exc

    def running_models(self):
        """GET /api/ps — models currently loaded in memory."""
        try:
            response = requests.get(self._url("/api/ps"), timeout=self.timeout)
            return self._handle(response).get("models", [])
        except requests.RequestException as exc:
            raise OllamaNotRunning(str(exc)) from exc

    def show(self, model):
        """POST /api/show — details for one model."""
        try:
            response = requests.post(
                self._url("/api/show"), json={"model": model}, timeout=self.timeout
            )
            return self._handle(response)
        except requests.RequestException as exc:
            raise OllamaNotRunning(str(exc)) from exc

    def pull(self, model):
        """POST /api/pull — download a model, yielding progress dicts."""
        try:
            response = requests.post(
                self._url("/api/pull"),
                json={"model": model, "stream": True},
                timeout=self.timeout,
                stream=True,
            )
            response.raise_for_status()
        except requests.RequestException as exc:
            raise OllamaNotRunning(str(exc)) from exc
        for line in response.iter_lines(decode_unicode=True):
            if line:
                yield json.loads(line)

    def chat(self, model, messages, options=None, stream=False):
        """POST /api/chat — one chat call.

        With stream=False returns the full reply text.
        With stream=True yields each streamed chunk (dict) as it arrives.
        """
        payload = {
            "model": model,
            "messages": messages,
            "options": options or {},
            "stream": stream,
        }
        try:
            response = requests.post(
                self._url("/api/chat"), json=payload, timeout=self.timeout, stream=stream
            )
            response.raise_for_status()
        except requests.RequestException as exc:
            raise OllamaNotRunning(str(exc)) from exc
        if not stream:
            return self._handle(response)["message"]["content"]
        for line in response.iter_lines(decode_unicode=True):
            if line:
                yield json.loads(line)

    def generate(self, model, prompt, options=None):
        """POST /api/generate — single-prompt completion, returns text."""
        try:
            response = requests.post(
                self._url("/api/generate"),
                json={"model": model, "prompt": prompt, "options": options or {}, "stream": False},
                timeout=self.timeout,
            )
            return self._handle(response)["response"]
        except requests.RequestException as exc:
            raise OllamaNotRunning(str(exc)) from exc


if __name__ == "__main__":
    client = OllamaClient()
    print("Ollama running:", client.health())
    if client.health():
        for model in client.list_models():
            print("-", model.get("name"), model.get("size"))
