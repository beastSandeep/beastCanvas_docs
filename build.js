import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pug from "pug";
import { buildApiIndex } from "./api-symbols.js";
import { highlightCode, highlightHtmlCodeBlocks } from "./highlight.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.join(__dirname, "dist");
fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });

// Copy the official Beast Canvas logo for header & favicon
const logoSrc = path.join(__dirname, "..", "playground", "public", "logo.png");
if (fs.existsSync(logoSrc)) {
  fs.copyFileSync(logoSrc, path.join(outDir, "logo.png"));
}

const apiData = JSON.parse(fs.readFileSync(path.join(__dirname, "api-data.json"), "utf-8"));
const apiIndex = buildApiIndex(apiData);

const PAGES = [
  { file: "intro", out: "index.html", title: "Overview", section: "Getting Started" },
  { file: "installation", out: "installation.html", title: "Installation & Setup", section: "Getting Started" },
  { file: "signals", out: "signals.html", title: "Signals & Decorators", section: "Core Engine" },
  { file: "node-and-shape", out: "node-and-shape.html", title: "Node", section: "API" },
  { file: "api-shape", out: "api-shape.html", title: "Shape", section: "API" },
  { file: "api-txt", out: "api-txt.html", title: "Txt", section: "API" },
  { file: "api-latex", out: "api-latex.html", title: "Latex", section: "API" },
  { file: "transforms-and-timing", out: "transforms-and-timing.html", title: "Position, Transforms & Timing", section: "Core Engine" },
  { file: "animation", out: "animation.html", title: "Animation & Presets", section: "Core Engine" },
  { file: "constraints-and-motion", out: "constraints-and-motion.html", title: "Constraints, Motions & Paths", section: "Core Engine" },
  { file: "shapes-2d", out: "shapes-2d.html", title: "Node, Shape, Txt & LaTeX", section: "2D, SVG & Media" },
  { file: "svg-and-media", out: "svg-and-media.html", title: "SVG, Img & Video", section: "2D, SVG & Media" },
  { file: "textures-and-fx", out: "textures-and-fx.html", title: "Textures, Blend & Shaders", section: "Textures, Glass & 3D" },
  { file: "glass-and-shaders", out: "glass-and-shaders.html", title: "GlassMaterial & Interactive Lab", section: "Textures, Glass & 3D" },
  { file: "procedural", out: "procedural.html", title: "Procedural Fields, Cloners & Null", section: "Textures, Glass & 3D" },
  { file: "api-particles", out: "api-particles.html", title: "ParticleSystem", section: "API" },
  { file: "api-physics", out: "api-physics.html", title: "Physics & Simulation", section: "API" },
  { file: "api-distributions", out: "api-distributions.html", title: "Distributions & Symmetry", section: "API" },
  { file: "api-surface-maps", out: "api-surface-maps.html", title: "Surface Maps", section: "API" },
  { file: "shapes-3d", out: "shapes-3d.html", title: "3D Mesh, Deform & Lights", section: "Textures, Glass & 3D" },
  { file: "lights", out: "lights.html", title: "Lights", section: "API" },
  { file: "api-spotlight", out: "api-spotlight.html", title: "SpotLight", section: "API" },
  { file: "api-pointlight", out: "api-pointlight.html", title: "PointLight", section: "API" },
  { file: "api-directionallight", out: "api-directionallight.html", title: "DirectionalLight", section: "API" },
  { file: "api-arealight", out: "api-arealight.html", title: "AreaLight", section: "API" },
  { file: "camera", out: "camera.html", title: "Camera", section: "API" },
  { file: "studio-and-export", out: "studio-and-export.html", title: "Studio, Audio & Export", section: "Studio, Guides & API" },
  { file: "shortcuts-and-workflow", out: "shortcuts-and-workflow.html", title: "Studio Workflow & Shortcuts", section: "Studio, Guides & API" },
  { file: "best-practices", out: "best-practices.html", title: "Techniques, Do's & Don'ts", section: "Studio, Guides & API" },
  { file: "api-guide", out: "api-guide.html", title: "API Guide", section: "API", hideSidebar: true },
  { file: "api-reference", out: "api-reference.html", title: "Full Symbol Index", section: "Studio, Guides & API" },
  { file: "changelog", out: "changelog.html", title: "Changelog", section: "Studio, Guides & API" },
  { file: "about", out: "about.html", title: "About Beast Canvas", section: "Studio, Guides & API" },
];

for (let i = 0; i < PAGES.length; i++) {
  const p = PAGES[i];
  const prevPage = i > 0 ? { title: PAGES[i - 1].title, href: `./${PAGES[i - 1].out}` } : null;
  const nextPage = i < PAGES.length - 1 ? { title: PAGES[i + 1].title, href: `./${PAGES[i + 1].out}` } : null;

  const rawHtml = pug.renderFile(path.join(__dirname, "views", "pages", `${p.file}.pug`), {
    activePage: p.file,
    pageTitle: p.title,
    sectionName: p.section,
    hideSidebar: Boolean(p.hideSidebar),
    prevPage,
    nextPage,
    apiData,
    apiIndex,
    activeCategory: "",
    highlight: highlightCode,
  });

  const html = highlightHtmlCodeBlocks(rawHtml);
  fs.writeFileSync(path.join(outDir, p.out), html, "utf-8");
  console.log(`Built dist/${p.out} (${(Buffer.byteLength(html) / 1024).toFixed(1)} kB)`);
}

// Motion Canvas-style per-symbol API pages: dist/api/<module>/<Symbol>.html
const symbolTplPath = path.join(__dirname, "views", "pages", "api-symbol.pug");
const renderSymbol = pug.compileFile(symbolTplPath);
let symCount = 0;
for (const sym of apiIndex.all) {
  const dest = path.join(outDir, sym.outPath);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  const rawHtml = renderSymbol({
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
  });
  const html = highlightHtmlCodeBlocks(rawHtml);
  fs.writeFileSync(dest, html, "utf-8");
  symCount++;
}
console.log(`Built ${symCount} per-symbol API pages under dist/api/<module>/<Symbol>.html`);
