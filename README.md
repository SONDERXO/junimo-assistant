# Junimo Assistant

Junimo Assistant is an unofficial Stardew Valley chat guide that runs locally.

## Run on Windows

1. Install [Node.js](https://nodejs.org/) and [Ollama for Windows](https://docs.ollama.com/windows). Launch Ollama from the Windows Start menu and leave it running in the background.
2. Open a fresh PowerShell window and run `ollama --version`. If PowerShell cannot find `ollama` in an existing terminal, restart the terminal app or IDE so it picks up the installer’s PATH update.
3. Run `ollama pull qwen2.5:3b` once to download Junimo’s default model (about 1.9 GB). Wait for the download to finish.
4. In this project's folder, run `npm.cmd ci`, then `npm.cmd run dev`.
5. Open [http://localhost:3000](http://localhost:3000) and send a message.

If you use another local model, set `OLLAMA_MODEL` to its exact name in a local `.env.local` file and restart the app.

The browser sends recent messages to `/api/chat`. The Next.js server sends them to Ollama on the same computer and streams the reply back. Chat history, names, pins, and groups are saved in the current browser.
