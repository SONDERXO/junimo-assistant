# Junimo Assistant

Junimo Assistant is an unofficial Stardew Valley chat guide that runs locally.

## Run on Windows

1. Install [Node.js](https://nodejs.org/) and [Ollama for Windows](https://docs.ollama.com/windows). Open Ollama so it can answer requests.
2. In PowerShell, run `ollama pull qwen2.5:3b` to download the default model.
3. In this project's folder, run `npm.cmd ci`, then `npm.cmd run dev`.
4. Open [http://localhost:3000](http://localhost:3000) and send a message.

If you use another local model, set `OLLAMA_MODEL` to its exact name in a local `.env.local` file and restart the app.

The browser sends recent messages to `/api/chat`. The Next.js server sends them to Ollama on the same computer and streams the reply back. Chat history, names, pins, and groups are saved in the current browser.
