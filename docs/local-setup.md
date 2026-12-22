# Run Junimo Assistant on Windows

[Project overview](../README.md) · [Tests](../CONTRIBUTING.md#run-the-checks) · [Hosted setup](deployment.md)

Use PowerShell from the repository root. This project has been tested with Node.js 24. Install [Node.js](https://nodejs.org/) and [Ollama for Windows](https://docs.ollama.com/windows), then launch Ollama from the Start menu.

## Start the app

Open a fresh PowerShell window after installing Ollama. If you already have the default model, skip the download.

```powershell
ollama --version
ollama pull qwen2.5:3b
npm.cmd ci
npm.cmd run dev
```

Open [localhost:3000](http://localhost:3000). Keep the terminal open while playing. Press Ctrl+C to stop the development server.

To use another installed local model, put its exact name in `.env.local` and restart the server.

```dotenv
OLLAMA_MODEL=qwen2.5:3b
```

Leave `NEXT_PUBLIC_CHAT_PROVIDER` unset for local use. Local mode connects to Ollama on the same computer and rejects cloud models. A successful built-in lookup alone does not confirm that Ollama is running.

## Enable full wiki search

The local app can use built-in records alone. For broader coverage and the archive tests, install the [bundled snapshot](../data/README.md) with the command below. It creates the index only if one does not already exist.

```powershell
node -e "const fs = require('node:fs'); const dir = process.env.LOCALAPPDATA + '/JunimoAssistant'; fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(dir + '/wiki-index.json', require('node:zlib').gunzipSync(fs.readFileSync('data/wiki-index.json.gz')), { flag: 'wx' })"
```

If you see `EEXIST`, your existing index was preserved. Restart the app and try “How do I get a bigger backpack?” The local server reads `%LOCALAPPDATA%\JunimoAssistant\wiki-index.json` and searches it offline.

## Import the English wiki archive

Use this alternative to refresh the index from a different snapshot. It replaces your existing local index. Download the [October 2026 Kiwix archive](https://download.kiwix.org/zim/other/stardewvalleywiki_en_all_2026-10.zim) or a newer English snapshot. With Python installed, replace the example path below with your download location.

```powershell
py -m venv .wiki-tools
.\.wiki-tools\Scripts\python.exe -m pip install libzim==4.1.0 beautifulsoup4==4.14.3
.\.wiki-tools\Scripts\python.exe scripts/import-wiki.py 'C:\path\to\stardewvalleywiki_en_all_2026-10.zim'
```

Restart the app after importing. Updating this file only affects local search. See the [snapshot refresh instructions](../data/README.md#refresh-the-hosted-copy) for hosted deployments.
