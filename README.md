# Junimo Assistant

Junimo Assistant is an unofficial Stardew Valley chat guide. It runs locally by default.

## Optional hosted preview

Import this repository into Vercel as a Next.js project. Set these variables for the Preview environment before building a preview branch.

- Set `NEXT_PUBLIC_CHAT_PROVIDER` to `groq`.
- Set `GROQ_API_KEY` to a private [Groq API key](https://console.groq.com/keys). Keep the key server-side. Never give it a public prefix.

Redeploy after changing settings. Try “What does Abigail love? And what does she hate?” to test a model-backed reply. Built-in answers can work even if the key is missing.

The preview uses Qwen 3.8 27B on Groq. Recent messages and selected notes may be sent to Groq for drafting and verification. Saved chats stay in the browser. The sidebar links to the [privacy page](https://junimo-assistant.vercel.app/privacy).

Hosted chat searches the [bundled English wiki snapshot](data/README.md) on the server. Local Ollama still uses the optional import below.

Each server instance allows up to ten model calls per rolling minute. One reply can use several calls. [Groq account limits](https://console.groq.com/docs/rate-limits) also apply. Keep preview access restricted until shared usage controls are in place.

## Run on Windows

1. Install [Node.js](https://nodejs.org/) and [Ollama for Windows](https://docs.ollama.com/windows). Launch Ollama from the Windows Start menu and leave it running in the background.
2. Open a fresh PowerShell window and run `ollama --version`. If PowerShell cannot find `ollama` in an existing terminal, restart the terminal app or IDE so it picks up the installer’s PATH update.
3. Run `ollama pull qwen2.5:3b` once to download Junimo’s default model (about 1.9 GB). Wait for the download to finish.
4. In this project's folder, run `npm.cmd ci`, then `npm.cmd run dev`.
5. Open [http://localhost:3000](http://localhost:3000) and send a message.

If you use another local model, set `OLLAMA_MODEL` to its exact name in a local `.env.local` file and restart the app.

The browser sends recent messages to `/api/chat`. When Junimo needs to generate a reply, the Next.js server asks Ollama on the same computer to draft it and check its gameplay claims before sending it back. Chat history, names, pins, and groups are saved in the current browser.

Junimo checks local Stardew Valley Wiki references for gameplay questions. Exact lookups and supported seed budgets use built-in wiki records and the Crop Planner’s calculations. For broader questions, Junimo searches the imported archive and gives Ollama up to three relevant passages or records to draft and check the reply. If Junimo can’t verify a detail, it says so. To stop an active reply, use the stop button in the composer. Your message stays in the chat so you can retry.

The starter index works offline and covers selected base-game topics. Its facts come from the [Stardew Valley Wiki](https://stardewvalleywiki.com/), which publishes its text under [CC BY-NC-SA 3.0](https://stardewvalleywiki.com/Stardew_Valley_Wiki:Copyrights).

## Import the English wiki archive

Download the [October 2026 Kiwix snapshot](https://download.kiwix.org/zim/other/stardewvalleywiki_en_all_2026-10.zim) or a newer English snapshot. With Python installed, run these commands in PowerShell from the project folder. Replace the archive path with the location of your download.

```powershell
py -m venv .wiki-tools
.\.wiki-tools\Scripts\python.exe -m pip install libzim==4.1.0 beautifulsoup4==4.14.3
.\.wiki-tools\Scripts\python.exe scripts/import-wiki.py 'C:\path\to\stardewvalleywiki_en_all_2026-10.zim'
```

The importer saves searchable text from the snapshot’s English articles, including headings, lists, and tables, under `%LOCALAPPDATA%\JunimoAssistant\wiki-index.json`. Restart the app after refreshing the index. Junimo searches the archive offline, so its coverage reflects the snapshot you imported. The archive and generated index are local data downloads.
