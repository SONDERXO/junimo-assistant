# English wiki snapshot

`wiki-index.json.gz` contains text by [Stardew Valley Wiki contributors](https://stardewvalleywiki.com/),
adapted from the [October 1, 2026 Kiwix snapshot](https://download.kiwix.org/zim/other/stardewvalleywiki_en_all_2026-10.zim).
The source text and this adapted dataset are licensed under
[CC BY-NC-SA 3.0](https://creativecommons.org/licenses/by-nc-sa/3.0/).
See the [wiki copyright notice](https://stardewvalleywiki.com/Stardew_Valley_Wiki:Copyrights).
Each record names its source article in `title`. The article's History tab lists contributors.

The importer removes markup, splits articles by heading, and turns tables into searchable rows.
This noncommercial distribution contains 2,004 articles and 22,530 passages.
Keep this attribution and license with the dataset.

## Refresh the hosted copy

Run the [local importer](../docs/local-setup.md#import-the-english-wiki-archive) first. From the repository root in PowerShell, run

```powershell
node -e "const fs = require('node:fs'); const data = fs.readFileSync(process.env.LOCALAPPDATA + '/JunimoAssistant/wiki-index.json'); fs.writeFileSync('data/wiki-index.json.gz', require('node:zlib').gzipSync(data, { level: 9 }))"
node --test scripts/archive.test.mjs
```

Check the snapshot date, source link, license and record counts before committing a refresh.
