const CATEGORY_ORDER = [
  "core",
  "animation",
  "shapes",
  "renderer",
  "scene",
  "procedural",
  "particles",
  "physics",
  "ui",
  "buffer",
  "types",
  "utils",
  "vite-plugin",
];

export function slugifyCategory(cat) {
  return String(cat || "misc")
    .replace(/\.d\.ts$/i, "")
    .replace(/[^a-z0-9]+/gi, "-")
    .replace(/^-|-$/g, "")
    .toLowerCase();
}

export function buildApiIndex(apiData) {
  const items = Array.isArray(apiData?.items) ? apiData.items : [];
  const byCategory = new Map();
  const byName = new Map();
  const byRoute = new Map();

  for (const item of items) {
    const categorySlug = slugifyCategory(item.category);
    const route = `/api/${categorySlug}/${item.name}`;
    const outPath = `api/${categorySlug}/${item.name}.html`;

    const constructors = [];
    const properties = [];
    const methods = [];

    for (const m of item.members || []) {
      const sig = String(m.sig || "").trim();
      if (/^constructor\b/.test(sig)) {
        constructors.push(m);
      } else if (/^(get|set)\s+/.test(sig) || !sig.includes("(")) {
        properties.push(m);
      } else {
        methods.push(m);
      }
    }

    const enriched = {
      ...item,
      categorySlug,
      route,
      outPath,
      constructors,
      properties,
      methods,
    };

    if (!byCategory.has(categorySlug)) {
      byCategory.set(categorySlug, {
        slug: categorySlug,
        label: String(item.category || categorySlug).replace(/\.d\.ts$/i, ""),
        items: [],
      });
    }
    byCategory.get(categorySlug).items.push(enriched);
    if (!byName.has(item.name)) byName.set(item.name, enriched);
    byRoute.set(`${categorySlug}/${item.name}`, enriched);
  }

  // Sort items within each category: classes first, then functions, interfaces, types, consts; alpha within kind
  const kindRank = { class: 0, function: 1, interface: 2, type: 3, const: 4 };
  for (const cat of byCategory.values()) {
    cat.items.sort((a, b) => {
      const kr = (kindRank[a.kind] ?? 9) - (kindRank[b.kind] ?? 9);
      return kr !== 0 ? kr : a.name.localeCompare(b.name);
    });
  }

  // Link companion *Options / *Props / *Config interfaces
  for (const item of byRoute.values()) {
    item.related = [];
    if (item.kind === "class") {
      for (const suffix of ["Options", "Props", "Config"]) {
        const match = byName.get(`${item.name}${suffix}`);
        if (match) item.related.push({ name: match.name, route: match.route, kind: match.kind });
      }
    } else if (/(Options|Props|Config)$/.test(item.name)) {
      const base = item.name.replace(/(Options|Props|Config)$/, "");
      const match = byName.get(base);
      if (match) item.related.push({ name: match.name, route: match.route, kind: match.kind });
    }
  }

  const categories = [...byCategory.values()].sort((a, b) => {
    const ai = CATEGORY_ORDER.indexOf(a.slug);
    const bi = CATEGORY_ORDER.indexOf(b.slug);
    if (ai !== -1 && bi !== -1) return ai - bi;
    if (ai !== -1) return -1;
    if (bi !== -1) return 1;
    return a.slug.localeCompare(b.slug);
  });

  return {
    categories,
    all: [...byRoute.values()],
    byRoute,
    byName,
  };
}
