# Browser Enhancer — MyTab Liquid Glass Dashboard

A Manifest V3 new tab dashboard extension for **Google Chrome** and **Brave**, crafted in customizable **Liquid Glass** over a misty Batman backdrop (or any wallpaper/color you pick). Pulls **Google News**, publisher headlines, **live cricket scores**, **weather**, and **precision world timing** straight from public websites with **zero API keys**.

![Browser Enhancer running in Brave](assets/brave-preview.jpg)

![Liquid Glass Dashboard Full View](assets/preview.jpg)

## Features

- **Google News + Multi-Source News Desk** — Primary **Google News** tab plus **India**, **World**, **Markets**, and **Tech** streams pulled directly from public RSS/Atom feeds (`Google News`, `BBC News`, `The Hindu`, `Al Jazeera`, `Indian Express`, `NDTV`, `Livemint`, `The Verge`, `Ars Technica`). Includes keyword filtering, pressing `Enter` to search Google News, `Compact / Magazine` density toggle, source-share analytics bar, and one-click bookmarking.
- **Sports Arena & Discover Hub** — Real-time **Live Match Board** and ticker from Cricinfo RSS (`static.cricinfo.com/rss/livescores.xml`), sub-filters (**All / Cricket / Football / F1**), plus **HN & Dev**, **Science & Space**, **Culture & Cinema**, and **Saved** Reading Shelf tabs.
- **Liquid Glass Wallpaper & Background Color Studio** — Starts in rose-pearl glass over the local Batman rooftop wallpaper (`assets/batman-bg.jpg`), with full live customization from the **Wallpaper** button in the top bar (or Settings):
  - **8 One-Click Color Presets**: `Rose Pink`, `Pure White`, `Ice Blue`, `Lavender`, `Mint Sage`, `Warm Peach`, `Champagne`, and `Midnight`.
  - **Custom Color Pickers**: Pick your own **Color 1**, **Color 2**, and **Accent** hex colors, toggle **Gradient / Solid**, and auto-adapt light/dark glass & text contrast (WCAG luminance).
  - **Image & Optics**: Upload your own photo, paste an HTTPS image URL, switch to **Color Only (No Photo)**, pick focal framing, tune **Glass Blur** (`0–26px`) and **Color Veil** (`0–65%`), or reset to **Default Batman**.
- **Timing & Daylight** — Precision analog SVG dial, live digital clock, world clocks (`DEL`, `LDN`, `NYC`, `TYO`, `DXB`), Day/Week/Year progress bars, and sunrise–sunset arc.
- **Focus Studio & Workspace** — Built-in Pomodoro timer (`25m / 15m / 5m`) and Stopwatch with daily session counter, persistent To Do checklist, and autosaved Quick Notes.
- **Direct Weather (`wttr.in`)** — Current temperature pill plus frosted popover with feels-like, humidity, wind, moon phase, sunrise/sunset, and 3-day outlook (no API key).
- **Multi-Engine Search & Ask AI Launcher** — Search with **Brave Search**, Google, Google News, DuckDuckGo, ChatGPT, Claude, Perplexity, DeepSeek, Gemini, or YouTube, plus a floating AI prompt composer that launches official AI websites directly.
- **Chrome & Brave Native** — Auto-detects Chrome vs. Brave (`navigator.brave.isBrave()`), stores data locally via `chrome.storage.local` with stale-while-revalidate caching, supports adding custom RSS/Atom website feeds, and exports JSON backups.

## Installation (Chrome & Brave)

1. Clone or download this repository:
   ```bash
   git clone https://github.com/Madryon/browser-enhancer.git
   ```
2. Open **`chrome://extensions`** (Chrome) or **`brave://extensions`** (Brave).
3. Enable **Developer mode** (top-right toggle).
4. Click **Load unpacked** and select the cloned `browser-enhancer` folder (containing `manifest.json`).
5. Open a new tab to launch the dashboard.

> **Upgrading from an older MyTab version in Brave / Chrome?** If News or Sports only shows `1/9` feeds (e.g. only ESPN & weather), the browser has withheld newly added `host_permissions` during reload. Click the in-app **Enable Live Sites** button (when shown), **or** remove the old extension and click **Load unpacked** again in `brave://extensions` / `chrome://extensions`.
>
> **Note:** Live news, scores, and weather require loading the folder as an unpacked extension. Opening `newtab.html` directly via `file://` will be blocked by browser CORS rules.

## Keyboard Shortcuts

- `/` — Focus the search bar
- `Enter` (in News filter) — Search directly on Google News
- `R` — Refresh all website streams
- `Esc` — Close open menus, popovers, or modals

## Privacy & Permissions

- **Zero API keys, zero telemetry, zero backend servers.** All tasks, notes, bookmarks, shortcuts, custom feeds, and cached streams stay inside `chrome.storage.local`.
- Explicit `host_permissions` cover only the curated public RSS/website sources listed in `manifest.json`; `optional_host_permissions` (`https://*/*`) is requested only when you add your own custom RSS feed.

## Project Structure

```text
manifest.json        MV3 extension manifest and website host permissions
newtab.html          Semantic dashboard layout
newtab.css           Rose-Pearl Liquid Glass styling & responsive grid
sources.js           Direct website RSS/Atom feeds, search engines & clocks
newtab.js            Feed parser, caching, live scores, weather & widgets
assets/
  batman-bg.jpg      Local 16:9 rose-white atmospheric Batman wallpaper
  brave-preview.jpg  Real Brave browser dashboard screenshot
  preview.jpg        Full-resolution dashboard preview screenshot
icons/               16 / 48 / 128 px extension icons
```

## License

MIT — see [LICENSE](LICENSE).
