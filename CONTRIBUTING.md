# Contributing to Junimo Assistant

Start with the [Windows setup guide](docs/local-setup.md). For a gameplay correction, include the game version, platform, and any mods that change the result. Link the reference you used and include the smallest example that reproduces the issue.

## Find the right files

| Area | Start here |
| --- | --- |
| Crop Planner | [Planner](app/crop-planner/), [seed catalog](app/crop-catalog.ts), [calculations](app/crops.ts) |
| Gift Tracker | [Tracker, calendar, and villagers](app/gift-tracker/) |
| Fishing Guide | [Guide, filters, and fish data](app/fishing-guide/) |
| Themes and Junimo colors | [Customization](app/customization.tsx), [themes](app/themes.css), [sprites](app/junimo-colors.ts) |
| Chat and navigation | [Workspace](app/workspace.tsx), [chat route](app/api/chat/route.ts) |
| Game references | [Built-in notes](app/wiki-data.ts), [archive search](app/archive-search.ts), [snapshot and credits](data/README.md) |

## Run the checks

Use Node.js 24 from the repository root. Install dependencies with `npm.cmd ci` first. Enable [full wiki search](docs/local-setup.md#enable-full-wiki-search) for archive coverage.

Run the data and asset checks without starting a server.

```powershell
node --test scripts/archive.test.mjs scripts/crops.test.mjs scripts/feedback.test.mjs scripts/fishing.test.mjs scripts/gifts.test.mjs scripts/reply.test.mjs
```

GitHub runs these checks and the production build on every pull request and push to `main`.

For the conversation tests, start the app with `npm.cmd run dev`. In a second PowerShell window, run

```powershell
node --test scripts/chat.test.mjs
```

The chat suite defaults to localhost on port 3000. To check a deployment you control, set `JUNIMO_TEST_URL` to its origin in that terminal. Hosted tests may use model quota.

Stop the development server before checking the production build.

```powershell
npm.cmd run build
git diff --check
```

## Submit a change

- Keep the change focused. Include a regression test for a corrected calculation or chat answer where possible.
- For interface changes, check a narrow phone and desktop, including the Midnight palette. Use sample data in screenshots.
- For a chat issue, test the original question and follow-up in the same conversation.
- Describe what changed and which checks passed. Keep API keys, local settings, and personal chat history out of the pull request.
