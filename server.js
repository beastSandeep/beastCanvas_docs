import fs from "node:fs";
import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildApiIndex } from "./api-symbols.js";
import { highlightCode, highlightHtmlCodeBlocks } from "./highlight.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const apiDataPath = path.join(__dirname, "api-data.json");
const app = express();
const PORT = Number(process.env.PORT) || 4174;

const PAGES = [
  { file: "intro", route: "index", title: "Overview", section: "Getting Started" },
  { file: "installation", route: "installation", title: "Installation & Setup", section: "Getting Started" },
  { file: "signals", route: "signals", title: "Signals & Decorators", section: "Core Engine" },
  { file: "node-and-shape", route: "node-and-shape", title: "Node", section: "API" },
  { file: "api-shape", route: "api-shape", title: "Shape", section: "API" },
  { file: "api-txt", route: "api-txt", title: "Txt", section: "API" },
  { file: "api-latex", route: "api-latex", title: "Latex", section: "API" },
  { file: "transforms-and-timing", route: "transforms-and-timing", title: "Position, Transforms & Timing", section: "Core Engine" },
  { file: "animation", route: "animation", title: "Animation & Presets", section: "Core Engine" },
  { file: "constraints-and-motion", route: "constraints-and-motion", title: "Constraints, Motions & Paths", section: "Core Engine" },
  { file: "shapes-2d", route: "shapes-2d", title: "Node, Shape, Txt & LaTeX", section: "2D, SVG & Media" },
  { file: "svg-and-media", route: "svg-and-media", title: "SVG, Img & Video", section: "2D, SVG & Media" },
  { file: "textures-and-fx", route: "textures-and-fx", title: "Textures, Blend & Shaders", section: "Textures, Glass & 3D" },
  { file: "glass-and-shaders", route: "glass-and-shaders", title: "GlassMaterial Lab", section: "Textures, Glass & 3D" },
  { file: "procedural", route: "procedural", title: "Procedural Fields, Cloners & Null", section: "Textures, Glass & 3D" },
  { file: "api-particles", route: "api-particles", title: "ParticleSystem", section: "API" },
  { file: "api-physics", route: "api-physics", title: "Physics & Simulation", section: "API" },
  { file: "api-distributions", route: "api-distributions", title: "Distributions & Symmetry", section: "API" },
  { file: "api-surface-maps", route: "api-surface-maps", title: "Surface Maps", section: "API" },
  { file: "shapes-3d", route: "shapes-3d", title: "3D Mesh, Deform & Lights", section: "Textures, Glass & 3D" },
  { file: "lights", route: "lights", title: "Lights", section: "API" },
  { file: "api-spotlight", route: "api-spotlight", title: "SpotLight", section: "API" },
  { file: "api-pointlight", route: "api-pointlight", title: "PointLight", section: "API" },
  { file: "api-directionallight", route: "api-directionallight", title: "DirectionalLight", section: "API" },
  { file: "api-arealight", route: "api-arealight", title: "AreaLight", section: "API" },
  { file: "camera", route: "camera", title: "Camera", section: "API" },
  { file: "studio-and-export", route: "studio-and-export", title: "Studio, Audio & Export", section: "Studio, Guides & API" },
  { file: "shortcuts-and-workflow", route: "shortcuts-and-workflow", title: "Studio Workflow & Shortcuts", section: "Studio, Guides & API" },
  { file: "best-practices", route: "best-practices", title: "Techniques, Do's & Don'ts", section: "Studio, Guides & API" },
  { file: "api-guide", route: "api-guide", title: "API Guide", section: "API", hideSidebar: true },
  { file: "api-reference", route: "api-reference", title: "Full Symbol Index", section: "API" },
  { file: "changelog", route: "changelog", title: "Changelog", section: "Studio, Guides & API" },
  { file: "about", route: "about", title: "About Beast Canvas", section: "Studio, Guides & API" },
];

// Always compile fresh Pug templates on request (true SSR)
app.set("view engine", "pug");
app.set("views", path.join(__dirname, "views"));
app.set("view cache", false);

// Serve only non-HTML static assets (logo/favicon)
const logoPath = path.join(__dirname, "..", "playground", "public", "logo.jpg");
app.get("/logo.jpg", (_req, res) => res.sendFile(logoPath));
app.get("/favicon.ico", (_req, res) => res.sendFile(logoPath));

function readApiData() {
  return JSON.parse(fs.readFileSync(apiDataPath, "utf-8"));
}

function renderPage(res, index) {
  const p = PAGES[index];
  const hrefFor = (page) => (page.file === "intro" ? "/" : page.file === "api-guide" ? "/api" : `/${page.route}`);
  const prevPage = index > 0 ? { title: PAGES[index - 1].title, href: hrefFor(PAGES[index - 1]) } : null;
  const nextPage = index < PAGES.length - 1 ? { title: PAGES[index + 1].title, href: hrefFor(PAGES[index + 1]) } : null;

  const apiData = readApiData();
  const apiIndex = buildApiIndex(apiData);
  res.render(
    `pages/${p.file}`,
    {
      activePage: p.file,
      activeCategory: "",
      pageTitle: p.title,
      sectionName: p.section,
      hideSidebar: Boolean(p.hideSidebar),
      prevPage,
      nextPage,
      apiData,
      apiIndex,
      highlight: highlightCode,
    },
    (err, html) => {
      if (err) return res.status(500).type("text/plain").send(err.message);
      res.type("html").send(highlightHtmlCodeBlocks(html));
    }
  );
}

// Root & convenient aliases
app.get("/", (_req, res) => renderPage(res, 0));
app.get("/api", (_req, res) => renderPage(res, PAGES.findIndex((p) => p.file === "api-guide")));

// Dynamic SSR routes for both clean URLs (/lights) and legacy links (/lights.html)
for (let i = 0; i < PAGES.length; i++) {
  const r = PAGES[i].route;
  app.get(`/${r}`, (_req, res) => renderPage(res, i));
  app.get(`/${r}.html`, (_req, res) => renderPage(res, i));
}

// Dynamic SSR routes for Motion Canvas-style per-symbol API pages: /api/<module>/<Symbol>
app.get("/api/:category/:symbol", (req, res) => {
  const apiData = readApiData();
  const apiIndex = buildApiIndex(apiData);
  const symName = String(req.params.symbol).replace(/\.html$/i, "");
  const key = `${req.params.category}/${symName}`;
  const sym = apiIndex.byRoute.get(key) ?? apiIndex.byName.get(symName);
  if (!sym) return res.status(404).type("text/plain").send(`API symbol not found: ${key}`);

  res.render(
    "pages/api-symbol",
    {
      activePage: `sym:${sym.categorySlug}/${sym.name}`,
      activeCategory: sym.categorySlug,
      pageTitle: sym.name,
      sectionName: "API",
      hideSidebar: false,
      prevPage: null,
      nextPage: null,
      symbol: sym,
      apiData,
      apiIndex,
      highlight: highlightCode,
    },
    (err, html) => {
      if (err) return res.status(500).type("text/plain").send(err.message);
      res.type("html").send(highlightHtmlCodeBlocks(html));
    },
  );
});

app.use((_req, res) => {
  res.status(404).type("text/plain").send("Page not found");
});

app.listen(PORT, () => {
  console.log(`Beast Canvas SSR Docs (Pug + Express) running at http://localhost:${PORT}`);
});
