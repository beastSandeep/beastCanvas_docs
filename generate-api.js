import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dtsRoot = path.join(__dirname, "..", "packages", "beast-canvas", "dist");

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (entry.name.endsWith(".d.ts") && entry.name !== "index.d.ts" && !entry.name.endsWith(".d.ts.map")) {
      out.push(full);
    }
  }
  return out;
}

/** Cleans a raw JSDoc block into `{ doc, example }`. */
function parseJsDoc(raw) {
  if (!raw) return { doc: "", example: "" };
  const cleaned = raw
    .replace(/^\/\*\*\s*/, "")
    .replace(/\s*\*\/$/, "")
    .split(/\r?\n/)
    .map((l) => l.replace(/^\s*\*\s?/, ""))
    .join("\n")
    .trim();

  let example = "";
  let doc = cleaned;
  const exMatch = /@example\s*([\s\S]*)$/.exec(cleaned);
  if (exMatch) {
    doc = cleaned.slice(0, exMatch.index).trim();
    example = exMatch[1]
      .replace(/^```(?:ts|typescript|js|javascript)?\s*/m, "")
      .replace(/```\s*$/m, "")
      .trim();
  }
  // Keep description crisp & single-line/readable (drop verbose tag noise)
  doc = doc
    .split(/\r?\n/)
    .filter((l) => !l.trim().startsWith("@param") && !l.trim().startsWith("@returns"))
    .join(" ")
    .replace(/@default\s+([^\s]+)/g, "(default: $1)")
    .replace(/\s+/g, " ")
    .trim();

  return { doc, example };
}

/** Extracts the single JSDoc block immediately preceding `index` in `text`. */
function getLeadingDoc(text, index) {
  const before = text.slice(0, index).trimEnd();
  if (!before.endsWith("*/")) return { doc: "", example: "" };
  const start = before.lastIndexOf("/**");
  if (start === -1) return { doc: "", example: "" };
  const block = before.slice(start);
  // Ensure the block is a single JSDoc comment (no earlier closing */ inside it)
  if (block.slice(3, -2).includes("*/")) return { doc: "", example: "" };
  return parseJsDoc(block);
}

function extractMembersWithDocs(block) {
  const members = [];
  const lines = block.split(/\r?\n/);
  let pendingDoc = "";
  let inDoc = false;
  let docBuf = [];

  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;

    if (line.startsWith("/**")) {
      inDoc = true;
      docBuf = [line];
      if (line.endsWith("*/")) {
        inDoc = false;
        pendingDoc = parseJsDoc(docBuf.join("\n")).doc;
        docBuf = [];
      }
      continue;
    }
    if (inDoc) {
      docBuf.push(line);
      if (line.endsWith("*/")) {
        inDoc = false;
        pendingDoc = parseJsDoc(docBuf.join("\n")).doc;
        docBuf = [];
      }
      continue;
    }

    if (
      line.startsWith("//") ||
      line.startsWith("/*") ||
      line.startsWith("*") ||
      line.startsWith("private ") ||
      line.startsWith("protected ") ||
      line.startsWith("#") ||
      line === "{" ||
      line === "}" ||
      line === "};"
    ) {
      pendingDoc = "";
      continue;
    }

    const sig = line.replace(/\s*\/\/.*$/, "").replace(/;$/, "");
    if (!sig) {
      pendingDoc = "";
      continue;
    }
    members.push({
      sig: sig.length > 160 ? sig.slice(0, 157) + "..." : sig,
      doc: pendingDoc,
    });
    pendingDoc = "";
  }
  return members;
}

function parseDts(filePath) {
  const rel = path.relative(dtsRoot, filePath).replace(/\\/g, "/");
  const category = rel.split("/")[0] || "root";
  const moduleName = rel.replace(/\.d\.ts$/, "");
  const text = fs.readFileSync(filePath, "utf-8");
  const items = [];

  // Exported classes & interfaces with their bodies + leading JSDoc
  const blockRe = /export\s+(?:declare\s+)?(?:abstract\s+)?(class|interface)\s+([A-Za-z0-9_]+)(?:[^{]*)\{([\s\S]*?)\n\}/g;
  let m;
  while ((m = blockRe.exec(text)) !== null) {
    const { doc, example } = getLeadingDoc(text, m.index);
    items.push({
      kind: m[1],
      name: m[2],
      category,
      module: moduleName,
      doc,
      example,
      signature: "",
      members: extractMembersWithDocs(m[3]).slice(0, 60),
    });
  }

  // Exported functions
  const fnRe = /export\s+(?:declare\s+)?function\s+([A-Za-z0-9_]+)\s*(<[^>]*>)?\s*\(([^)]*)\)\s*:\s*([^;{]+)/g;
  while ((m = fnRe.exec(text)) !== null) {
    const name = m[1];
    if (items.some((it) => it.name === name && it.kind === "function")) continue;
    const { doc, example } = getLeadingDoc(text, m.index);
    items.push({
      kind: "function",
      name,
      category,
      module: moduleName,
      doc,
      example,
      signature: `(${m[3].replace(/\s+/g, " ").trim()}): ${m[4].replace(/\s+/g, " ").trim()}`.slice(0, 180),
      members: [],
    });
  }

  // Exported types
  const typeRe = /export\s+(?:declare\s+)?type\s+([A-Za-z0-9_]+)\s*=\s*([^;]+);/g;
  while ((m = typeRe.exec(text)) !== null) {
    const { doc, example } = getLeadingDoc(text, m.index);
    items.push({
      kind: "type",
      name: m[1],
      category,
      module: moduleName,
      doc,
      example,
      signature: m[2].replace(/\s+/g, " ").trim().slice(0, 180),
      members: [],
    });
  }

  // Exported consts
  const constRe = /export\s+(?:declare\s+)?const\s+([A-Za-z0-9_]+)\s*:\s*([^;=]+);/g;
  while ((m = constRe.exec(text)) !== null) {
    const { doc, example } = getLeadingDoc(text, m.index);
    items.push({
      kind: "const",
      name: m[1],
      category,
      module: moduleName,
      doc,
      example,
      signature: m[2].replace(/\s+/g, " ").trim().slice(0, 180),
      members: [],
    });
  }

  return items;
}

const files = walk(dtsRoot);
const allItems = files.flatMap(parseDts).sort((a, b) => a.name.localeCompare(b.name));
const categories = [...new Set(allItems.map((it) => it.category))].sort();
const documented = allItems.filter((it) => it.doc).length;

const outFile = path.join(__dirname, "api-data.json");
fs.writeFileSync(
  outFile,
  JSON.stringify({ generatedAt: new Date().toISOString(), total: allItems.length, documented, categories, items: allItems }, null, 2),
  "utf-8",
);
console.log(`Generated api-data.json: ${allItems.length} symbols (${documented} with JSDoc descriptions) across ${categories.length} categories`);
