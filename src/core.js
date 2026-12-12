import db from "./data/db.json";
import rpc from "./data/rpc.json";
import fa from "./data/fa.json";
import faFont from "./data/fa_font.json";
import { text as plain } from "./markdown.js";
import { lang, pick, setLang, state, t } from "./i18n.js";

export { lang, pick, setLang, t };
// English description first, Indonesian as the fallback (and the other way
// round in Indonesian mode).
export const desc = (e) => pick(e.xe, e.x);

export const DATA = db.items.concat(rpc.items);
export const FADATA = fa;
export const FAFONT = faFont || null;
export const DOCS = db.docs || [];
export const CATS = db.cats || {};
export const ERRORS = db.errors || [];
export const cfg = { enabled: true, minChars: 2, maxShown: 60, cm: null, get lang() { return state.lang; } };

const RANK = new Map(
  ("main wait isSampAvailable sampRegisterChatCommand sampAddChatMessage sampSendChat " +
    "sampShowDialog require PLAYER_PED script_name lua_thread.create print")
    .split(" ")
    .map((name, i) => [name, 400 - i * 8])
);

const MODULE = new Map([
  ["imgui", "mimgui"], ["mimgui", "mimgui"],
  ["sf", "samp"], ["sampfuncs", "samp"],
  ["samp", "samp.events"], ["sampev", "samp.events"],
  ["wg", "widgets"], ["widgets", "widgets"],
  ["ml", "loader"], ["moonloader", "loader"], ["monetloader", "loader"],
]);

const IMGUI_TOP = ["new", "Begin", "End", "Text", "Button", "Checkbox", "InputText",
  "Combo", "SliderFloat", "ImVec2", "OnFrame"];

const SNIPPETS = [
  ["main", "while not isSampAvailable() do wait(0) end\n${}\nwhile true do\n  wait(0)\nend"],
  ["cmd", 'sampRegisterChatCommand("${name}", ${fn})'],
  ["dialog", 'sampShowDialog(${id}, "${title}", "${text}", "OK", "Cancel", sampfuncs.DIALOG_STYLE_MSGBOX)'],
  ["event", 'local sampev = require("samp.events")'],
  ["imgui", 'local imgui = require("mimgui")\nlocal show = imgui.new.bool(false)\n\n' +
    'imgui.OnFrame(function() return show[0] end, function()\n  imgui.Begin("${title}", show)\n  ${}\n  imgui.End()\nend)'],
];

const GROUP = new Map();
const LABEL = new Map();
const MEMBER = new Map();
for (const e of DATA) {
  if (!GROUP.has(e.m)) GROUP.set(e.m, []);
  GROUP.get(e.m).push(e);
  if (!LABEL.has(e.l)) LABEL.set(e.l, e);
  if (e.m !== "lib" || !e.mb) continue;
  const head = e.l.slice(0, e.l.lastIndexOf("."));
  if (!MEMBER.has(head)) MEMBER.set(head, []);
  MEMBER.get(head).push(e);
}

const TYPE = { function: "function", event: "function", method: "method", enum: "enum",
  constant: "constant", property: "property", module: "namespace", constructor: "function" };

export const el = (tag, cls, text) => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = text;
  return node;
};

export const esc = (text) => String(text === undefined || text === null ? "" : text)
  .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export const lookup = (name) => LABEL.get(name) || LABEL.get("imgui." + name) || null;
export const known = (name) => !!lookup(name) || RANK.has(name);

function context(text, pos) {
  const line = text.slice(text.lastIndexOf("\n", pos - 1) + 1, pos);
  let quote = 0;
  let comment = false;
  let long = text.lastIndexOf("--[[", pos) > text.lastIndexOf("]]", pos);
  for (let i = 0; i < line.length && !comment; i++) {
    const c = line[i];
    if (long) {
      if (c === "]" && line[i + 1] === "]") { long = false; i++; }
    } else if (quote) {
      if (c === "\\") i++;
      else if (c === line[quote - 1]) quote = 0;
    } else if (c === "-" && line[i + 1] === "-") {
      if (line[i + 2] === "[" && line[i + 3] === "[") { long = true; i += 3; }
      else comment = true;
    } else if (c === '"' || c === "'") quote = i + 1;
  }
  if (long || comment) return { kind: "comment", prefix: "" };
  if (quote) {
    const body = line.slice(quote);
    if (body.indexOf('"') < 0 && body.indexOf("'") < 0 &&
      /require\s*\(?\s*$/.test(line.slice(0, quote - 1))) return { kind: "require", prefix: body };
    return { kind: "string", prefix: "" };
  }
  const member = /([A-Za-z_]\w*(?:\.[A-Za-z_]\w*)*)\.([A-Za-z_]\w*)?$/.exec(line);
  if (member) {
    const parts = member[1].split(".");
    const dotted = parts.length > 1 && MEMBER.has(member[1]);
    return {
      kind: "member",
      prefix: member[2] || "",
      root: dotted ? member[1] : parts[0],
      groups: dotted ? [] : parts.slice(1),
    };
  }
  const word = /[A-Za-z_]\w*$/.exec(line);
  return { kind: "global", prefix: word ? word[0] : "" };
}

export const quoted = (text, pos) => {
  const kind = context(text, pos).kind;
  return kind === "comment" || kind === "string";
};

function local(text) {
  const found = new Map();
  const opening = /(?:^|\n)\s*(?:local\s+)?([A-Za-z_]\w*)\s*=\s*\{/g;
  let hit;
  while ((hit = opening.exec(text))) {
    let depth = 0;
    let end = -1;
    for (let i = hit.index + hit[0].length - 1; i < text.length; i++) {
      if (text[i] === "{") depth++;
      else if (text[i] === "}" && --depth === 0) { end = i; break; }
    }
    if (end < 0) continue;
    const body = text.slice(hit.index + hit[0].length, end);
    const keys = found.get(hit[1]) || [];
    const assignment = /(?:^|[{,\s])\s*(?:\[\s*["']([^"']+)["']\s*\]|([A-Za-z_]\w*))\s*=/g;
    let key;
    while ((key = assignment.exec(body))) {
      const name = key[1] || key[2];
      if (!/^(?:and|break|do|else|elseif|end|false|for|function|goto|if|in|local|nil|not|or|repeat|return|then|true|until|while)$/.test(name) && keys.indexOf(name) < 0) keys.push(name);
    }
    found.set(hit[1], keys);
  }
  const importing = /(?:local\s+)?([A-Za-z_]\w*)\s*=\s*require\s*\(?\s*["']([^"']+)[^"']*["']/g;
  let imp;
  while ((imp = importing.exec(text))) found.set(imp[1], imp[2]);
  return found;
}

export function complete(text, pos, explicit) {
  if (!cfg.enabled && !explicit) return null;
  const ctx = context(text, pos);
  if (ctx.kind === "comment" || ctx.kind === "string") return null;
  const typed = ctx.prefix.toLowerCase();
  if (!explicit && ctx.kind === "global" && typed.length < cfg.minChars) return null;

  const hits = [];
  const push = (entry, label, fixed) => hits.push({ entry, label, fixed });

  if (ctx.kind === "member") {
    const scope = local(text);
    const required = scope.get(ctx.root);
    const module = MODULE.get(ctx.root) || (typeof required === "string" ? required : "");
    const group = ctx.groups.length ? "imgui." + ctx.groups.join(".") : "";
    const all = GROUP.get("mimgui") || [];
    const enumGroup = group && all.find((e) => e.members && e.l === group);
    const lib = group
      ? (MEMBER.has(ctx.root + "." + group) ? ctx.root + "." + group : "")
      : (MEMBER.has(ctx.root) ? ctx.root : (module && MEMBER.has(module) ? module : ""));

    if (enumGroup) {
      for (const member of enumGroup.members) {
        if (!member.toLowerCase().startsWith(typed)) continue;
        const value = Object.prototype.hasOwnProperty.call(enumGroup.values, member) ? enumGroup.values[member] : 0;
        push(null, member, {
          label: member,
          detail: String(value),
          type: "enum",
          note: member + " = " + value + ", " + t("memberOf") + " `" + enumGroup.l + "`. " + desc(enumGroup),
        });
      }
    } else if (module === "mimgui") {
      const list = [];
      for (const e of all) {
        if (group ? !e.l.startsWith(group + ".") : e.l.split(".").length > 2) continue;
        const name = group ? e.l.slice(group.length + 1) : e.mb || e.l.slice(6);
        if (!name.toLowerCase().startsWith(typed)) continue;
        const top = group ? -1 : IMGUI_TOP.indexOf(name);
        list.push({ entry: e, name, top: top < 0 ? IMGUI_TOP.length : top });
      }
      list.sort((a, b) => a.top - b.top || (a.name < b.name ? -1 : 1));
      for (const item of list) push(item.entry, item.name);
    } else if (lib) {
      for (const e of MEMBER.get(lib)) if (e.mb.toLowerCase().startsWith(typed)) push(e, e.mb);
    } else if (module && GROUP.has(module)) {
      for (const e of GROUP.get(module)) if (e.l.toLowerCase().startsWith(typed)) push(e, e.l);
    } else {
      for (const key of scope.get(ctx.root) || []) {
        if (!key.startsWith(typed)) continue;
        push(null, key, {
          label: key,
          detail: "field " + ctx.root,
          type: "property",
          note: t("tableKey", { root: ctx.root, key }),
        });
      }
    }
  } else if (ctx.kind === "require") {
    for (const e of GROUP.get("lib") || []) if (e.k === "module" && e.l.startsWith(typed)) push(e, e.l);
    for (const e of GROUP.get("module") || []) if (e.l.startsWith(typed)) push(e, e.l);
  } else {
    for (const e of DATA) {
      const name = e.l;
      const at = name.toLowerCase().indexOf(typed);
      let score = 0;
      if (!typed) score = 1;
      else if (at === 0) score = 600 - Math.min(200, name.length);
      else if (at > 0) score = 200 - Math.min(150, at);
      else {

        let step = 1;
        let camel = name[0].toLowerCase() === typed[0];
        for (let k = 1; camel && k < typed.length; k++) {
          while (step < name.length && (name[step] < "A" || name[step] > "Z")) step++;
          camel = !!name[step] && name[step].toLowerCase() === typed[k];
          step++;
        }
        if (camel) score = 300;
      }
      if (score) hits.push({ entry: e, label: name, score: score + (RANK.get(name) || 0) });
    }
    hits.sort((a, b) => b.score - a.score);
    hits.length = Math.min(hits.length, 200);
    if (typed.length < 2) {
      for (let i = SNIPPETS.length - 1; i >= 0; i--) {
        if (typed && !SNIPPETS[i][0].startsWith(typed)) continue;
        hits.unshift({ label: SNIPPETS[i][0], snippet: SNIPPETS[i][1], boost: 99 });
      }
    }
  }

  const seen = new Set();
  const options = [];
  for (const hit of hits) {
    if (seen.has(hit.label)) continue;
    seen.add(hit.label);
    options.push(hit);
    if (options.length === cfg.maxShown) break;
  }
  return options.length ? { from: pos - ctx.prefix.length, options } : null;
}

export function describe(e) {
  const box = el("div", "monet-doc");
  const holder = el("div", "monet-sig");
  const pre = el("pre");
  const code = el("code");
  const text = e.s || e.l + (e.v !== undefined ? " = " + e.v : "");
  let hl = null;
  try {
    hl = window.acode && window.acode.require ? window.acode.require("codeHighlight") : null;
  } catch {
    // without codeHighlight the signature shows uncoloured
    hl = null;
  }
  code.className = hl && hl.HIGHLIGHT_CLASS ? hl.HIGHLIGHT_CLASS : "cm-highlighted";
  code.textContent = text;
  if (hl && typeof hl.highlightCodeBlock === "function") {

    // Acode's own output (string or Promise), not free text
    const out = hl.highlightCodeBlock(text, "lua");
    if (out && typeof out.then === "function") out.then((html) => { code.innerHTML = html; }, () => {});
    else if (out) code.innerHTML = out;
  }
  pre.appendChild(code);
  holder.appendChild(pre);
  box.appendChild(holder);
  const note = desc(e);
  if (note) box.appendChild(el("div", "monet-note", plain(note)));
  if (e.out) box.appendChild(el("div", "monet-kv", t("returns") + e.out.join(", ")));
  if (e.o) box.appendChild(el("div", "monet-kv", "opcode " + e.o));
  box.appendChild(el("div", "monet-src", e.d + " · " + e.l));
  return box;
}

export function decorate(options) {
  const out = [];
  for (let i = 0; i < options.length; i++) {
    const o = options[i];
    const boost = (options.length - i) * 10 + (o.boost ? 600 : 0);
    if (o.snippet) {
      const body = o.snippet.replace(/\$\{[^}]*\}/g, "${}");
      const snip = cfg.cm && cfg.cm.autocomplete && cfg.cm.autocomplete.snippetCompletion;
      const item = snip
        ? snip(body, { label: o.label, detail: t("snippet"), type: "text" })
        : { label: o.label, detail: t("snippet"), type: "text", apply: body.replace(/\$\{\}/g, "") };
      item.boost = boost;
      out.push(item);
      continue;
    }
    if (o.fixed) {
      const fixed = o.fixed;
      out.push({
        label: fixed.label,
        boost,
        detail: fixed.detail,
        type: typeof fixed.type === "string" ? fixed.type : "text",
        info: () => {
          const box = el("div", "monet-doc");
          box.appendChild(el("div", "monet-note", plain(fixed.note)));
          return box;
        },
      });
      continue;
    }
    const e = o.entry;
    if (!e) continue;
    out.push({
      label: o.label,
      boost,
      type: TYPE[e.k] || "text",
      detail: desc(e) ? plain(String(desc(e)).split("\n")[0].replace(/^#{1,6}\s+/, "")).split("\n")[0].slice(0, 120) : e.d,
      info: () => describe(e),
    });
  }
  return out;
}

export function typo(name) {
  let best = null;
  let score = 3;
  const lower = name.toLowerCase();
  for (const label of LABEL.keys()) {
    if (label.length < 5 || Math.abs(label.length - name.length) > 4) continue;
    if (label.slice(0, 3).toLowerCase() !== lower.slice(0, 3)) continue;
    let row = Array.from({ length: name.length + 1 }, (_, i) => i);
    for (let i = 1; i <= label.length; i++) {
      const next = [i];
      for (let j = 1; j <= name.length; j++) {
        next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (label[i - 1].toLowerCase() === lower[j - 1] ? 0 : 1));
      }
      row = next;
    }
    if (row[name.length] < score) {
      score = row[name.length];
      best = label;
    }
  }
  return best;
}
