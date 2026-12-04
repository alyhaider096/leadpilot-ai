# Local model setup

The development machine has a GTX 1650 with 4 GB VRAM, 32 GB RAM, and a Ryzen 5 5600H. Ollama 0.40.19 standalone CLI is installed in `D:\Tools\Ollama`. The user-level `OLLAMA_MODELS` variable points to `D:\AI\OllamaModels`, and the CLI folder is on the user PATH. Open a new PowerShell session to pick up that PATH change.

Start the local server if it is not already running:

```powershell
ollama serve
```

The model allocation uses one shared `qwen3:4b-instruct` model for qualification explanations and the other planned language agents. Email verification and suppression use deterministic rules. `nomic-embed-text` is installed for future business-document retrieval. The 8B model is an optional quality benchmark; its 5.2 GB download exceeds available GPU memory, so it will use system RAM and run more slowly. The original `qwen3:4b` thinking model is also installed for comparison, but a short response test spent its output budget on thinking text; the Instruct variant returned `OK` as requested in two generated tokens.

```powershell
ollama pull qwen3:4b-instruct
ollama pull nomic-embed-text
ollama list
ollama ps
```

The project stores model parameters in `src/agents/agent-profiles.ts`. `LocalModelService` calls Ollama over its local HTTP API. The qualification agent calculates its score with code, then requests a short JSON explanation from Qwen3. If Ollama is offline or returns invalid output, the score still returns with `model.used: false`. The manual preview does not discover companies, verify URLs, store records, or send messages. Run `GET /api/agents/local-model` to check model availability. Benchmark outputs before changing defaults.

Sources: [Ollama Windows installation](https://docs.ollama.com/windows), [Qwen3 model tags](https://ollama.com/library/qwen3/tags), [nomic-embed-text](https://ollama.com/library/nomic-embed-text).
