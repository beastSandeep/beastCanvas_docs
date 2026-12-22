// Zero-dependency build-time syntax highlighter for Beast Canvas docs
// Produces clean <span class="tok-..."> markup styled in layout.pug (Motion Canvas / One Dark palette)

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function unescapeHtml(str) {
  return String(str)
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&");
}

const JS_KEYWORDS = new Set([
  "import", "from", "export", "default", "as", "const", "let", "var",
  "function", "return", "new", "class", "extends", "implements", "super",
  "this", "if", "else", "switch", "case", "break", "continue", "for",
  "while", "do", "of", "in", "try", "catch", "finally", "throw", "yield",
  "async", "await", "typeof", "instanceof", "void", "null", "undefined",
  "true", "false", "type", "interface", "enum", "public", "private",
  "protected", "readonly", "static", "get", "set", "abstract", "override",
  "declare", "satisfies", "keyof", "infer", "never", "unknown", "any",
]);

const GLSL_KEYWORDS = new Set([
  "void", "float", "int", "uint", "bool", "vec2", "vec3", "vec4",
  "ivec2", "ivec3", "ivec4", "mat2", "mat3", "mat4", "sampler2D",
  "uniform", "in", "out", "inout", "const", "attribute", "varying",
  "precision", "highp", "mediump", "lowp", "return", "if", "else",
  "for", "while", "break", "continue", "discard", "struct", "fn",
  "let", "var", "true", "false", "f32", "u32", "i32",
]);

const SHELL_CMDS = new Set([
  "npm", "npx", "pnpm", "yarn", "node", "cd", "git", "mkdir", "ls", "cp", "rm", "curl", "echo", "vite",
]);

const TOKEN_RE =
  /(\/\/[^\n]*|\/\*[\s\S]*?\*\/|#[^\n]*)|(`(?:\\[\s\S]|[^`])*`|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|(@[A-Za-z_]\w*)|(\b(?:0x[\da-fA-F]+|\d+(?:\.\d+)?(?:e[+-]?\d+)?)\b)|(\b[A-Za-z_]\w*\b)|([=+\-*/%<>!&|^~?:]+)/g;

function highlightCode(raw, lang = "ts") {
  const code = String(raw || "");
  const norm = String(lang || "ts").toLowerCase().trim();

  if (norm === "text" || norm === "plain" || norm === "txt" || norm === "tree") {
    return escapeHtml(code);
  }

  if (norm === "bash" || norm === "sh" || norm === "shell" || norm === "terminal" || norm === "powershell") {
    return code
      .split("\n")
      .map((line) => {
        const trimmed = line.trimStart();
        if (trimmed.startsWith("#")) {
          return `<span class="tok-comment">${escapeHtml(line)}</span>`;
        }
        return line.replace(
          /("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|(--?[A-Za-z][\w-]*)|(\b[A-Za-z_][\w-]*\b)/g,
          (m, str, flag, word, offset) => {
            if (str) return `<span class="tok-string">${escapeHtml(str)}</span>`;
            if (flag) return `<span class="tok-prop">${escapeHtml(flag)}</span>`;
            if (word && SHELL_CMDS.has(word)) {
              return `<span class="tok-fn">${escapeHtml(word)}</span>`;
            }
            if (offset === line.length - line.trimStart().length && word) {
              return `<span class="tok-fn">${escapeHtml(word)}</span>`;
            }
            return escapeHtml(m);
          }
        );
      })
      .join("\n");
  }

  if (norm === "json") {
    return code.replace(
      /("(?:\\.|[^"\\])*"(?=\s*:))|("(?:\\.|[^"\\])*")|(\b(?:true|false|null)\b)|(-?\b\d+(?:\.\d+)?\b)/g,
      (m, key, str, kw, num) => {
        if (key) return `<span class="tok-prop">${escapeHtml(key)}</span>`;
        if (str) return `<span class="tok-string">${escapeHtml(str)}</span>`;
        if (kw) return `<span class="tok-kw">${escapeHtml(kw)}</span>`;
        if (num) return `<span class="tok-num">${escapeHtml(num)}</span>`;
        return escapeHtml(m);
      }
    );
  }

  const isShader = norm === "glsl" || norm === "wgsl" || norm === "shader";
  const kwSet = isShader ? GLSL_KEYWORDS : JS_KEYWORDS;

  let out = "";
  let lastIndex = 0;
  TOKEN_RE.lastIndex = 0;
  let match;
  while ((match = TOKEN_RE.exec(code)) !== null) {
    if (match.index > lastIndex) {
      out += escapeHtml(code.slice(lastIndex, match.index));
    }
    const [full, comment, str, dec, num, ident, op] = match;
    if (comment) {
      // Only treat '#' as comment in shader/python/yaml, not JS private fields
      if (comment.startsWith("#") && !isShader && norm !== "yaml" && norm !== "py") {
        out += escapeHtml(comment);
      } else {
        out += `<span class="tok-comment">${escapeHtml(comment)}</span>`;
      }
    } else if (str) {
      out += `<span class="tok-string">${escapeHtml(str)}</span>`;
    } else if (dec) {
      out += `<span class="tok-dec">${escapeHtml(dec)}</span>`;
    } else if (num) {
      out += `<span class="tok-num">${escapeHtml(num)}</span>`;
    } else if (ident) {
      const nextChar = code[TOKEN_RE.lastIndex];
      const prevChar = match.index > 0 ? code[match.index - 1] : "";
      if (kwSet.has(ident)) {
        out += `<span class="tok-kw">${escapeHtml(ident)}</span>`;
      } else if (nextChar === "(") {
        out += `<span class="tok-fn">${escapeHtml(ident)}</span>`;
      } else if (/^[A-Z]/.test(ident)) {
        out += `<span class="tok-type">${escapeHtml(ident)}</span>`;
      } else if (prevChar === ".") {
        out += `<span class="tok-prop">${escapeHtml(ident)}</span>`;
      } else {
        out += escapeHtml(ident);
      }
    } else if (op) {
      out += `<span class="tok-op">${escapeHtml(op)}</span>`;
    } else {
      out += escapeHtml(full);
    }
    lastIndex = TOKEN_RE.lastIndex;
  }
  if (lastIndex < code.length) {
    out += escapeHtml(code.slice(lastIndex));
  }
  return out;
}

// Post-processes any un-highlighted <pre><code>...</code></pre> tags in final HTML
function highlightHtmlCodeBlocks(html) {
  return html.replace(
    /<pre([^>]*)><code(?:\s+class="([^"]*)")?>([\s\S]*?)<\/code><\/pre>/g,
    (full, preAttrs, cls = "", inner) => {
      if (inner.includes('class="tok-')) return full;
      const langMatch = cls.match(/language-([\w-]+)/);
      const lang = langMatch ? langMatch[1] : "ts";
      const decoded = unescapeHtml(inner);
      const colored = highlightCode(decoded, lang);
      const clsAttr = cls ? ` class="${cls}"` : "";
      return `<pre${preAttrs}><code${clsAttr}>${colored}</code></pre>`;
    }
  );
}

export { highlightCode, highlightHtmlCodeBlocks };
