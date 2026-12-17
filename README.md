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

Junimo searches a local index of selected Stardew Valley Wiki records for crops, fish, villagers, gifts, and a few guides. Exact lookups and supported seed-budget questions use verified data and the Crop Planner’s calculations. Broader game questions stream from Ollama with up to three relevant records. Try asking where to catch Catfish, then follow up with “What about summer?” Wiki references appear beneath the reply.

The starter index works offline and covers selected base-game topics. Its facts come from the [Stardew Valley Wiki](https://stardewvalleywiki.com/), which publishes its content under [CC BY-NC-SA 3.0](https://stardewvalleywiki.com/Stardew_Valley_Wiki:Copyrights).
