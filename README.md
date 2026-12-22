# Beast Canvas Docs

Official documentation site and API reference for **Beast Canvas** (`v0.4.0`), built with **Node.js, Express, Pug (SSR), Tailwind CSS, and Alpine.js**.

- **Main Library:** https://github.com/beastSandeep/beastCanvas
- **npm Package:** https://www.npmjs.com/package/beast-canvas
- **Docs Repository:** https://github.com/beastSandeep/beastCanvas_docs

## Features

- **Server-Side Rendering (SSR):** Express + Pug compiles templates dynamically on every request with clean extensionless routes (`/`, `/api`, `/signals`, `/transforms-and-timing`, `/animation`, `/constraints-and-motion`, `/lights`, `/camera`, `/node-and-shape`, `/api-shape`, `/api-txt`, `/api-latex`, `/api-spotlight`, etc.).
- **Zero-Dependency Syntax Highlighting:** Build-time / SSR tokenizer (`highlight.js`) with One Dark / Motion Canvas colors for TypeScript, JavaScript, JSON, Bash, and GLSL/WGSL.
- **Separated Docs & API Architecture:**
  - `views/layout.pug` — 3-column Motion Canvas-style guides with breadcrumbs, collapsible sidebar, and right-side scroll-spy TOC.
  - `views/layout-api.pug` + `views/partials/api-sidebar.pug` + `views/mixins/api.pug` — dedicated per-class API reference layout with collapsible Category → Class navigation.
- **Interactive Playgrounds:** Live previews for Easing curves, all 28 animation presets, motions & constraints, `GlassMaterial`, and procedural MoGraph demos.
- **Static Build Option:** `build.js` can also pre-render all 28 pages to `dist/`.

## Quick Start

```bash
npm install
npm start
```

Open http://localhost:4174.

### Scripts

| Command | Description |
| --- | --- |
| `npm start` | Start the Express + Pug SSR server on port `4174` (or `PORT` env var). |
| `npm run dev` | Run SSR server with `nodemon` auto-reload. |
| `npm run build` | Pre-render all Pug pages into static HTML inside `dist/`. |
| `node generate-api.js` | Regenerate `api-data.json` from `packages/beast-canvas/dist/*.d.ts`. |

## Project Structure

```text
docs-pug/
├── server.js                  # Express + Pug SSR server (clean routes)
├── build.js                   # Optional static HTML generator (outputs to dist/)
├── highlight.js               # Zero-dependency syntax highlighter
├── generate-api.js            # Extracts clean JSDoc & signatures into api-data.json
├── api-data.json              # Generated symbol index (463 symbols)
└── views/
    ├── layout.pug             # 3-column Docs layout
    ├── layout-api.pug         # Standalone API layout
    ├── mixins/
    │   ├── docs.pug           # +code, +table, +callout
    │   └── api.pug            # +apiHeader, +apiProps, +apiMethods, +apiInherited
    ├── partials/
    │   ├── header.pug         # Top navigation bar & search trigger
    │   ├── sidebar.pug        # Docs sidebar
    │   └── api-sidebar.pug    # API Category -> Class sidebar
    └── pages/                 # 28 Docs & per-class API pages
```

## License

MIT — Beast Canvas
