#!/usr/bin/env node
// ui-lint: static checks for Roblox / Luau UI code, from the rules of these skills.
//
//   node ui-lint.mjs [--json] [--strict] [--ignore=RU-PERF-03,RU-TEXT-04] <file|dir>...
//
// Exit code: 0 clean, 1 errors (or warnings with --strict), 2 usage problem.
// Heuristics only: a clean run does not mean the UI is fast or well designed.
// Silence one line with a comment on it: -- ui-lint-ignore RU-TEXT-01 <reason>

import fs from "node:fs";
import path from "node:path";

const RULES = {
  "RU-TEXT-01": ["error", "Separator glued between words in a UI string. Split it into a title and a caption, or a title and a value."],
  "RU-TEXT-02": ["error", "Emoji or symbol used as an icon in a UI string. Use a line icon or nothing."],
  "RU-TEXT-03": ["warning", "Capital letters for emphasis. Use sentence case."],
  "RU-TEXT-04": ["warning", "Exclamation mark in a UI string."],
  "RU-TEXT-05": ["warning", "Toggle named as an order. Name the feature: \"Auto farm\", not \"Enable auto farm\"."],
  "RU-TEXT-06": ["info", "Hype word or tag in a UI string. Say what the feature does."],
  "RU-PERF-01": ["warning", "Reparenting to nil to hide. Hide with Visible = false (roblox-ui-tabs)."],
  "RU-PERF-02": ["warning", "TextScaled. Use fixed sizes per breakpoint."],
  "RU-PERF-03": ["warning", ".Changed fires for every property. Use GetPropertyChangedSignal."],
  "RU-PERF-04": ["info", "RenderStepped connection. UI work belongs in Heartbeat or one shared loop; disconnect it when done."],
  "RU-PERF-05": ["info", "CanvasGroup. Fine for a short fade, never as a container for scrolling content."],
  "RU-PERF-06": ["info", "BlurEffect. Off by default, the player turns it on."],
  "RU-PERF-07": ["info", "Destroy inside a loop. If the list is shown again, pool and reuse instead (roblox-ui-lists)."],
  "RU-LEAK-01": ["warning", "while true loop. Check an unloaded flag so it ends with the UI (roblox-ui-memory)."],
  "RU-INPUT-01": ["warning", "MouseButton1Click. Use Activated so touch and gamepad work (roblox-ui-input)."],
  "RU-CODE-01": ["warning", "Deprecated wait / spawn / delay. Use the task library."],
  "RU-CODE-02": ["warning", "Instance.new with a parent argument. Set Parent last."],
  "RU-LOOK-01": ["warning", "Full-round corner. Only for true circles."],
  "RU-LOOK-02": ["warning", "Many literal colors in one file. Move them into one theme."],
  "RU-LOOK-03": ["warning", "Many UIStrokes in one file. Give strokes one job."],
};

const SKIP_DIRS = new Set(["node_modules", ".git", "Packages", "DevPackages", "ServerPackages"]);
const EXT = new Set([".lua", ".luau"]);

// Splits Luau source into: code with strings and comments blanked, and the string literals.
function lex(src) {
  const code = src.split("");
  const strings = [];
  const n = src.length;
  let i = 0;
  let line = 1;
  const blank = (a, b) => { for (let k = a; k < b && k < n; k++) if (code[k] !== "\n") code[k] = " "; };
  const lines = (a, b) => { let c = 0; for (let k = a; k < b && k < n; k++) if (src[k] === "\n") c++; return c; };
  const longLevel = (at) => {
    if (src[at] !== "[") return -1;
    let j = at + 1;
    while (src[j] === "=") j++;
    return src[j] === "[" ? j - at - 1 : -1;
  };
  while (i < n) {
    const c = src[i];
    if (c === "-" && src[i + 1] === "-") {
      const lvl = longLevel(i + 2);
      let end;
      if (lvl >= 0) {
        const close = "]" + "=".repeat(lvl) + "]";
        const f = src.indexOf(close, i + 4 + lvl);
        end = f === -1 ? n : f + close.length;
      } else {
        const f = src.indexOf("\n", i);
        end = f === -1 ? n : f;
      }
      blank(i, end); line += lines(i, end); i = end; continue;
    }
    const lvl = longLevel(i);
    if (lvl >= 0) {
      const close = "]" + "=".repeat(lvl) + "]";
      const f = src.indexOf(close, i + 2 + lvl);
      const end = f === -1 ? n : f + close.length;
      strings.push({ text: src.slice(i + 2 + lvl, f === -1 ? n : f), line });
      blank(i, end); line += lines(i, end); i = end; continue;
    }
    if (c === '"' || c === "'" || c === "`") {
      let j = i + 1;
      while (j < n && src[j] !== c && src[j] !== "\n") { if (src[j] === "\\") j++; j++; }
      strings.push({ text: src.slice(i + 1, j), line });
      blank(i, j + 1); i = j + 1; continue;
    }
    if (c === "\n") line++;
    i++;
  }
  return { code: code.join(""), strings };
}

const EMOJI = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B50}\u{2B55}\u{2705}\u{274C}\u{2714}\u{2716}\u{2728}\u{2192}\u{279C}\u{25B6}\u{2605}\u{2606}\u{2713}]/u;
const SEPARATOR = /\S\s+(·|•|\||—|>>|-{1,2}>?)\s+\S|^\s*(·|•|\|)\s*$/;
const CAPS_WORDS = /\b[A-Z]{4,}(\s+[A-Z]{2,})+\b/;
const ORDER = /^(Enable|Disable|Toggle|Turn on|Turn off)\s+\S/i;
const HYPE = /(\[NEW\]|\bOP\b|\bINSANE\b|\bGOD ?MODE\b|\bULTRA\b|\bBEST\b|\bOVERPOWERED\b|\(WORKING\))/i;

function looksLikeUiText(s) {
  if (s.length < 2 || s.length > 200) return false;
  if (/^(rbxasset|rbxassetid|https?:)\/\//.test(s)) return false;
  if (/^[\w.]+$/.test(s) && !/\s/.test(s)) return false;    // identifiers, keys, paths
  if (/%[sdq]|%\d/.test(s) && !/\s/.test(s)) return false;  // bare format strings
  return /[A-Za-z]/.test(s) || EMOJI.test(s);
}

function lintFile(file, ignoreSet) {
  const src = fs.readFileSync(file, "utf8");
  const srcLines = src.split("\n");
  const { code, strings } = lex(src);
  const codeLines = code.split("\n");
  const out = [];
  const add = (id, line, detail) => {
    if (ignoreSet.has(id)) return;
    const raw = srcLines[line - 1] || "";
    const m = raw.match(/ui-lint-ignore\s+([\w-]+)/);
    if (m && m[1] === id) return;
    out.push({ file, line, id, severity: RULES[id][0], message: RULES[id][1], detail });
  };

  for (const s of strings) {
    if (!looksLikeUiText(s.text)) continue;
    const t = s.text;
    if (SEPARATOR.test(t)) add("RU-TEXT-01", s.line, t);
    if (EMOJI.test(t)) add("RU-TEXT-02", s.line, t);
    if (CAPS_WORDS.test(t)) add("RU-TEXT-03", s.line, t);
    if (/!\s*$|!!/.test(t) && /\s/.test(t + " ")) add("RU-TEXT-04", s.line, t);
    if (ORDER.test(t)) add("RU-TEXT-05", s.line, t);
    if (HYPE.test(t)) add("RU-TEXT-06", s.line, t);
  }

  let colors = 0, strokes = 0;
  let loopDepth = [];
  codeLines.forEach((l, idx) => {
    const line = idx + 1;
    if (/:upper\(\)/.test(l) && /(Text|Title)\s*=/.test(l)) add("RU-TEXT-03", line);
    if (/\.Parent\s*=\s*nil\b/.test(l)) add("RU-PERF-01", line);
    if (/\bTextScaled\s*=\s*true\b/.test(l)) add("RU-PERF-02", line);
    if (/\.Changed:Connect\s*\(/.test(l)) add("RU-PERF-03", line);
    if (/RenderStepped:Connect\s*\(/.test(l)) add("RU-PERF-04", line);
    if (/["']CanvasGroup["']/.test(srcLines[idx] || "")) add("RU-PERF-05", line);
    if (/["']BlurEffect["']/.test(srcLines[idx] || "")) add("RU-PERF-06", line);
    if (/\bwhile\s+true\s+do\b/.test(l)) add("RU-LEAK-01", line);
    if (/\bMouseButton1Click\b/.test(l)) add("RU-INPUT-01", line);
    if (/(^|[^.:\w])(wait|spawn|delay)\s*\(/.test(l)) add("RU-CODE-01", line);
    if (/Instance\.new\s*\(\s*["'][^"']+["']\s*,/.test(srcLines[idx] || "")) add("RU-CODE-02", line);
    if (/CornerRadius\s*=\s*UDim\.new\s*\(\s*1\s*,\s*0\s*\)/.test(l)) add("RU-LOOK-01", line);
    colors += (l.match(/Color3\.fromRGB\s*\(/g) || []).length;
    strokes += ((srcLines[idx] || "").match(/["']UIStroke["']/g) || []).length;
    if (/\bfor\b.*\bdo\b/.test(l)) loopDepth.push(line);
    if (loopDepth.length && /:Destroy\s*\(\s*\)/.test(l)) add("RU-PERF-07", line);
    if (/^\s*end\b/.test(l) && loopDepth.length) loopDepth.pop();
  });
  if (colors > 15) add("RU-LOOK-02", 1, `${colors} Color3.fromRGB literals`);
  if (strokes > 8) add("RU-LOOK-03", 1, `${strokes} UIStrokes`);
  return out;
}

function walk(p, files) {
  const st = fs.statSync(p);
  if (st.isDirectory()) {
    for (const e of fs.readdirSync(p)) {
      if (SKIP_DIRS.has(e)) continue;
      walk(path.join(p, e), files);
    }
  } else if (EXT.has(path.extname(p))) {
    files.push(p);
  }
}

const args = process.argv.slice(2);
const json = args.includes("--json");
const strict = args.includes("--strict");
const ignoreArg = args.find((a) => a.startsWith("--ignore="));
const ignoreSet = new Set(ignoreArg ? ignoreArg.slice(9).split(",") : []);
const targets = args.filter((a) => !a.startsWith("--"));
if (targets.length === 0) {
  console.error("usage: node ui-lint.mjs [--json] [--strict] [--ignore=ID,ID] <file|dir>...");
  process.exit(2);
}
const files = [];
for (const t of targets) {
  if (!fs.existsSync(t)) { console.error(`not found: ${t}`); process.exit(2); }
  walk(t, files);
}
const findings = files.flatMap((f) => lintFile(f, ignoreSet));
if (json) {
  console.log(JSON.stringify(findings, null, 2));
} else {
  for (const f of findings) {
    console.log(`${f.file}:${f.line}  ${f.severity.padEnd(7)} ${f.id}  ${f.message}${f.detail ? `\n    ${f.detail}` : ""}`);
  }
  const count = (s) => findings.filter((f) => f.severity === s).length;
  console.log(`\n${files.length} files, ${count("error")} errors, ${count("warning")} warnings, ${count("info")} info`);
}
const failed = findings.some((f) => f.severity === "error" || (strict && f.severity === "warning"));
process.exit(failed ? 1 : 0);
