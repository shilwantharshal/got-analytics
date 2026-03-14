# ⚔ GAME OF THRONES ANALYTICS
### // WESTEROS DATA TERMINAL

> *"When you play the game of thrones, you win or you die."*
> — Cersei Lannister

A fully interactive, browser-based analytics platform for exploring Game of Thrones data across all 8 seasons — characters, deaths, alliances, dialogue, screen time, and more. Built with D3.js, Chart.js, and a **Blood & Steel Brutalist** design theme.

---

## SCREENSHOTS

| Section | Description |
|---|---|
| Hero / Home | Animated stats counter, live character search |
| Characters | Filterable grid of 389 characters with profile modals |
| Houses | Comparative bar charts by screen time, dialogue, deaths |
| Episodes | Season slider, episode index, top 15 screen time |
| Network | D3 force-directed alliance graph (draggable, zoomable) |
| Deaths | Season lethality chart, top killers, confirmed death list |
| Analytics | Dialogue treemap, stacked season arcs, location breakdown |

---

## QUICK START

No build step. No backend. No dependencies to install.

**1. Clone or download the project**
```
got/
├── index.html
├── style.css
├── main.js
└── data/
    ├── characters.json
    ├── episodes.json
    ├── all_data.json
    ├── characters-groups.json
    ├── locations.json
    └── wordcount.json
```

**2. Serve with any static server**

Using Python (recommended):
```bash
cd got/
python3 -m http.server 8000
```

Using Node.js:
```bash
npx serve .
```

Using VS Code: install the **Live Server** extension, right-click `index.html` → *Open with Live Server*

**3. Open in browser**
```
http://localhost:8000
```

> ⚠️ Must be served via HTTP — do NOT open `index.html` directly as a `file://` URL. The data fetches will fail due to browser CORS restrictions.

---

## FILE STRUCTURE

```
got/
│
├── index.html              — Single-page app, all 7 sections
├── style.css               — Full theme: Blood & Steel Brutalist
│                             Fonts: Bebas Neue · Barlow Condensed · Share Tech Mono
│                             Colors: void black → ice blue → blood red
├── main.js                 — All logic, visualizations, and interactivity
│
└── data/
    ├── characters.json         Original dataset — 389 characters, house info, relationships
    ├── episodes.json           Original dataset — 73 episodes, all scenes + characters
    ├── all_data.json           Pre-processed — deaths/season, screen time, network graph,
    │                           top speakers, location times, character details
    ├── characters-groups.json  House/faction groupings for network coloring
    ├── locations.json          All Westeros locations and sub-locations
    └── wordcount.json          Per-episode dialogue word counts by character
```

---


The file `data/all_data.json` is pre-processed from the original datasets and contains:

| Key | Description |
|---|---|
| `character_screentime` | Per-character screen time in seconds, broken down by season |
| `deaths_per_season` | Total scene deaths per season (1–8) |
| `top_characters` | Top 30 characters by total screen time (in minutes) |
| `location_time` | Top 18 locations by total screen time (in minutes) |
| `top_speakers` | Top 40 characters by total word count |
| `char_detail` | Per-character details: house, actor, image, kills, killed-by, family |
| `network` | Force graph: nodes (characters) + edges (co-scene appearances) |

---

## VISUALIZATIONS

### Force-Directed Network (`#network`)
- Built with **D3.js v7**
- 55 nodes (characters with >1hr screen time)
- 558 edges (pairs who share >2 scenes)
- Node size = total screen time
- Node color = house/faction
- **Interactions:** drag nodes, scroll to zoom, click for character profile

### Dialogue Treemap (`#analytics`)
- Built with **D3.js treemap layout**
- 28 top speakers, sized by word count
- Top 3 speakers highlighted with ice-blue border

### Bar / Horizontal Bar Charts
- Built with **Chart.js v4**
- Screen time by house, deaths per season, top killers, location time, character arcs
- Stacked seasonal chart for top 8 characters

---

## FEATURES

- **Live search** — autocomplete across all 389 characters from the hero bar
- **Character modals** — portrait image, house, screen time, word count, fate, family
- **House filter** — filter character grid by Stark / Lannister / Targaryen / Baratheon / Greyjoy / Tyrell / Martell
- **Season slider** — filter episode list by season (1–8)
- **Animated counters** — hero stats count up on load
- **Responsive layout** — works on desktop, tablet, and mobile
- **No install / no build** — pure HTML + CSS + JS, runs from any static server

---

## TECH STACK

| Layer | Technology |
|---|---|
| Structure | HTML5 |
| Styling | CSS3 (Grid, Flexbox, custom properties, clip-path) |
| Logic | JavaScript ES6+ (vanilla, no framework) |
| Network graph | D3.js v7 |
| Bar / treemap charts | D3.js v7 |
| Bar / line charts | Chart.js v4 |
| Fonts | Google Fonts — Bebas Neue, Barlow Condensed, Share Tech Mono |
| Data | JSON (pre-processed from Harshal Shilwant's dataset) |

---

## BROWSER SUPPORT

| Browser | Status |
|---|---|
| Chrome 90+ | ✅ Fully supported |
| Firefox 88+ | ✅ Fully supported |
| Edge 90+ | ✅ Fully supported |
| Safari 14+ | ✅ Fully supported |
| Mobile Chrome | ✅ Responsive layout |
| IE 11 | ❌ Not supported |

---

## THEME

**Blood & Steel Brutalist — Night King Edition**

- **Colors:** `#020408` void black · `#4fc3f7` ice blue · `#b71c1c` blood red · `#607d8b` cold steel
- **Typography:** `Bebas Neue` (impact headers) · `Barlow Condensed` (body) · `Share Tech Mono` (labels/terminal)
- **Design language:** 1px steel-plate grid gaps · diagonal slash textures · sharp `clip-path` corners · left-border hover animations · `//` prefix terminal notation

---

## KNOWN LIMITATIONS

- Character images are loaded from external Amazon CDN URLs embedded in the original dataset. Some may fail to load if the URLs have expired — a placeholder icon is shown as fallback.
- The `all_data.json` file must be present in the `data/` folder. If missing, run the preprocessing script (see below) or re-download from the release.
- Deaths count is based on scene-level `alive: false` flags in `episodes.json`, which may differ slightly from other counts depending on methodology.

---

## REGENERATING all_data.json

If you want to regenerate `data/all_data.json` from the original source files, run:

```bash
python3 preprocess.py
```

Requirements: Python 3.7+ with no additional libraries (uses only `json` and `os` from stdlib).

The script reads from:
- `data/episodes.json`
- `data/characters.json`
- `data/wordcount.json`
- `data/characters-groups.json`

And writes `data/all_data.json`.

--

*Built with D3.js · Chart.js · Vanilla JS · No frameworks were harmed in the making of this dashboard.*