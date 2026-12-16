# Junimo Assistant

Junimo Assistant is an unofficial Stardew Valley chat guide that runs locally.

## Run on Windows

1. Install [Node.js](https://nodejs.org/) and [Ollama for Windows](https://docs.ollama.com/windows). Launch Ollama from the Windows Start menu and leave it running in the background.
2. Open a fresh PowerShell window and run `ollama --version`. If PowerShell cannot find `ollama` in an existing terminal, restart the terminal app or IDE so it picks up the installer’s PATH update.
3. Run `ollama pull qwen2.5:3b` once to download Junimo’s default model (about 1.9 GB). Wait for the download to finish.
4. In this project's folder, run `npm.cmd ci`, then `npm.cmd run dev`.
5. Open [http://localhost:3000](http://localhost:3000) and send a message.

If you use another local model, set `OLLAMA_MODEL` to its exact name in a local `.env.local` file and restart the app.

The browser sends recent messages to `/api/chat`. When Junimo needs to generate a reply, the Next.js server calls Ollama on the same computer and streams the response back. Chat history, names, pins, and groups are saved in the current browser.

Junimo uses local notes from the Stardew Valley Wiki for crops, fishing, selected villagers and gifts, and the Mines. Simple lookups can answer directly from the notes, and broader advice streams from Ollama. Replies link to their reference pages. When the notes do not cover a question, Junimo says what it could not verify. Wiki links open in your browser when clicked.
