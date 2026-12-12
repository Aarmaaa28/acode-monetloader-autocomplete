// Monetloader AutoComplete for Acode: completions, tooltips, typo markers
// and a docs panel for MonetLoader Lua (GTA SA-MP). English first,
// Indonesian second; the data files carry both (xe/titleEn/mdEn vs x/title/md).
import db from "./data/db.json";
import rpc from "./data/rpc.json";
import fa from "./data/fa.json";
import faFont from "./data/fa_font.json";

const data = db.items.concat(rpc.items);
let lang = "en";
let enabled = true;
let minChars = 1;
let attached = false;
let lastError = "";
let maxShown = 60;
let cm = null;

const pick = (en, id) => (lang === "id" ? id || en : en || id) || "";
const desc = (e) => pick(e.xe, e.x);

function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = text;
  return node;
}

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) =>
  c === "&" ? "&amp;" : c === "<" ? "&lt;" : c === ">" ? "&gt;" : "&quot;");

// The docs borrow Acode's own theme colors, so the panel looks like part of
// the app in whatever theme is on instead of bringing its own palette.
const css = `
#monet{--line:var(--border-color,rgba(127,127,127,.25));
--bg:var(--secondary-color,#2d3134);--text:var(--secondary-text-color,#e4e4e4);
--head:var(--primary-color,#23272a);--head-text:var(--primary-text-color,#f5f5f5);
--accent:var(--active-color,#4285f4);--link:var(--link-text-color,#8ab4f8);
--mono:var(--editor-font-family,ui-monospace,Menlo,Consolas,monospace);
display:block;padding-bottom:28px;background:var(--bg);color:var(--text);
font-size:15px;line-height:1.55;text-align:left;
-webkit-user-select:text;user-select:text;-webkit-touch-callout:default}
#monet :focus-visible{outline:2px solid var(--accent);outline-offset:-2px}
#monet button{user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent}
#monet [hidden]{display:none!important}
#monet .bar{position:sticky;top:0;z-index:3;display:flex;overflow-x:auto;
background:var(--head);color:var(--head-text);scrollbar-width:none}
#monet .bar::-webkit-scrollbar,#monet .rail::-webkit-scrollbar{display:none}
#monet .bar button{flex:none;padding:11px 12px 9px;border:0;background:none;
color:inherit;font:inherit;font-size:13.5px;line-height:1.3;white-space:nowrap;
opacity:.7;cursor:pointer}
#monet .bar button.on{background:var(--bg);color:var(--text);opacity:1;
box-shadow:inset 0 -2px 0 var(--accent)}
#monet .bar .abbr{margin-right:5px;font:11px var(--mono);opacity:.55}
#monet .subbar{position:sticky;top:41px;z-index:2;display:grid;gap:2px;
padding:6px 12px 7px;border-bottom:1px solid var(--line);background:var(--bg)}
#monet .subrow{display:flex;align-items:center;gap:10px;min-width:0}
#monet .sub-label{flex:none;font-size:12.5px;opacity:.6}
#monet .rail{display:flex;gap:2px;overflow-x:auto;scrollbar-width:none}
#monet .rail button{flex:none;padding:6px 8px;border:0;background:none;
color:inherit;font:inherit;font-size:13px;white-space:nowrap;opacity:.75;cursor:pointer}
#monet .rail button.on{opacity:1;font-weight:600;box-shadow:inset 0 -2px 0 var(--accent)}
#monet .find{display:flex;align-items:center;gap:8px;padding:10px 12px;
border-bottom:1px solid var(--line)}
#monet .find input{flex:1;min-width:0;height:40px;padding:0 10px;
border:1px solid var(--line);border-radius:4px;background:var(--head);
color:var(--head-text);font:inherit;font-size:15px;outline:none;
-webkit-user-select:text;user-select:text}
#monet .find input:focus{border-color:var(--accent)}
#monet .find .count{flex:none;font-size:12.5px;opacity:.65;white-space:nowrap}
#monet .find .lang{flex:none;display:flex}
#monet .find .lang button{height:40px;padding:0 11px;border:1px solid var(--line);
background:none;color:inherit;font:600 12.5px var(--mono);cursor:pointer;opacity:.65}
#monet .find .lang button:first-child{border-radius:4px 0 0 4px}
#monet .find .lang button:last-child{border-left:0;border-radius:0 4px 4px 0}
#monet .find .lang button.on{background:var(--accent);
color:var(--active-text-color,#fff);border-color:var(--accent);opacity:1}
#monet .head{max-width:820px;margin:0 auto;padding:16px 14px 0}
#monet .crumb{margin:0 0 4px;font-size:12.5px;opacity:.6}
#monet .crumb .sep{margin:0 5px}
#monet .head h2{margin:0;font-size:21px;line-height:1.3;overflow-wrap:anywhere}
#monet .head h2 small{display:block;margin-top:3px;font-size:13px;font-weight:400;opacity:.65}
#monet .toc{margin-top:14px}
#monet .toc-h{margin:0 0 4px;font-size:13px;font-weight:600}
#monet .toc ul{margin:0;padding:0;list-style:none}
#monet .toc li{margin:0}
#monet .toc .jump{display:block;padding:5px 0;font-size:14px}
#monet .jump,#monet .out{color:var(--link);text-decoration:underline;
text-underline-offset:2px;cursor:pointer;touch-action:manipulation}
#monet .body{max-width:820px;margin:0 auto;padding:0 14px}
#monet section{margin-top:20px;padding-top:14px;border-top:1px solid var(--line);
content-visibility:auto;contain-intrinsic-size:auto 180px}
#monet .body>div>h2:first-child{margin-top:20px}
#monet h2{margin:24px 14px 0;font-size:18px;line-height:1.3}
#monet h3{margin:0 0 8px;font-size:15.5px;line-height:1.4}
#monet h1,#monet h2,#monet h3,#monet h4{scroll-margin-top:96px}
#monet h4,#monet h5,#monet h6{margin:14px 0 6px;font-size:14.5px;line-height:1.4}
#monet p{margin:8px 0}
#monet ul,#monet ol{margin:8px 0;padding-left:22px}
#monet li{margin:0 0 4px}
#monet li>ul,#monet li>ol{margin:4px 0 2px}
#monet mark{padding:0 1px;background:var(--accent);color:var(--active-text-color,#fff)}
#monet a{color:var(--link)}
#monet kbd{padding:1px 5px;border:1px solid var(--line);border-bottom-width:2px;
border-radius:3px;font:12px var(--mono)}
#monet sup,#monet sub{font-size:.75em;line-height:0}
#monet img{max-width:100%;height:auto;margin:8px 0}
#monet blockquote{margin:10px 0;padding:2px 0 2px 12px;
border-left:3px solid var(--line);opacity:.9}
#monet blockquote p{margin:5px 0}
#monet hr{margin:18px 0;border:0;border-top:1px solid var(--line)}
#monet li:has(>input[type="checkbox"]){list-style:none;margin-left:-22px}
#monet li input[type="checkbox"]{margin-right:7px;accent-color:var(--accent)}
#monet code{padding:1px 4px;border-radius:3px;background:var(--head);
color:var(--head-text);font:13px/1.5 var(--mono);overflow-wrap:anywhere}
#monet .code{margin:10px 0;border:1px solid var(--line);border-radius:4px;
overflow:hidden;background:var(--head);color:var(--head-text)}
#monet .cph{display:flex;align-items:center;justify-content:space-between;gap:8px;
padding:2px 6px 2px 10px;border-bottom:1px solid var(--line);font-size:12px;opacity:.85}
#monet pre{margin:0;padding:10px 12px;overflow-x:auto;
-webkit-overflow-scrolling:touch;overscroll-behavior-x:contain}
#monet pre code{display:block;padding:0;background:none;color:inherit;
font-size:13px;line-height:1.55;white-space:pre;tab-size:2}
#monet .copy-button{min-height:32px;padding:2px 8px;border:0;background:none;
color:inherit;font:inherit;font-size:12.5px;text-decoration:underline;
text-underline-offset:2px;cursor:pointer}
#monet .scroll{margin:10px 0;overflow-x:auto;
-webkit-overflow-scrolling:touch;overscroll-behavior-x:contain}
#monet table{width:100%;border-collapse:collapse;font-size:13.5px}
#monet th,#monet td{padding:6px 9px;border:1px solid var(--line);
text-align:left;vertical-align:top}
#monet th{background:var(--head);color:var(--head-text);font-weight:600;white-space:nowrap}
#monet h3.key{margin:16px 0 0;padding-top:12px;border-top:1px solid var(--line);
font:600 13.5px/1.5 var(--mono);overflow-wrap:anywhere}
#monet section>h3.key:first-of-type{margin-top:2px;border-top:0;padding-top:0}
#monet h3.key~p{margin:0;padding:1px 0;font-size:14px}
#monet h3.key~p strong{display:inline-block;min-width:88px;margin-right:6px;
font-weight:600;opacity:.65}
#monet h3.key+p{margin-top:3px}
#monet .more{display:block;width:100%;min-height:42px;margin-top:12px;padding:9px;
border:1px solid var(--line);border-radius:4px;background:var(--head);
color:var(--head-text);font:inherit;font-size:13.5px;cursor:pointer}
#monet .icons{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));
gap:6px;margin:10px 0}
#monet .icons .more{grid-column:1/-1}
#monet .ic{display:flex;flex-direction:column;align-items:center;gap:2px;
min-height:82px;padding:10px 5px 8px;border:1px solid var(--line);border-radius:4px;
background:none;color:inherit;font:inherit;text-align:center;cursor:pointer}
#monet .ic.on{border-color:var(--accent);box-shadow:inset 0 0 0 1px var(--accent)}
#monet .ic .fg{font-size:25px;line-height:1.2}
#monet .ic-name{margin-top:1px;font:11px/1.35 var(--mono);overflow-wrap:anywhere}
#monet .ic-code{padding:0;background:none;color:inherit;font:10.5px/1.4 var(--mono);opacity:.65}
#monet .ic small{display:block;margin-top:1px;font-size:10.5px;line-height:1.35;
overflow-wrap:anywhere;opacity:.6}
#monet .ic-pair .fg{font-size:10px;line-height:1;opacity:.8}
#monet .steps{margin:4px 0 0;padding:0;list-style:none}
#monet .steps li{margin:0;padding:9px 0 10px;border-bottom:1px solid var(--line)}
#monet .steps li:last-child{border-bottom:0}
#monet .steps li.done{opacity:.55}
#monet .steps li.done .step-h strong{text-decoration:line-through}
#monet .step-h{display:flex;align-items:center;gap:10px;margin:0 0 2px}
#monet .step-h strong{font-size:14.5px}
#monet .tick{flex:none;width:24px;height:24px;padding:0;border:1px solid var(--line);
border-radius:4px;background:none;color:inherit;font:600 12px var(--mono);cursor:pointer}
#monet .tick[aria-pressed="true"]{background:var(--accent);border-color:var(--accent);
color:var(--active-text-color,#fff)}
#monet .steps li>p:last-child{margin:0 0 0 34px;font-size:14px;opacity:.88}
#monet .empty{margin:24px 0;text-align:center;opacity:.65}
#monet .credit{margin:24px 14px 0;font-size:12px;line-height:1.5;opacity:.55}
#monet .toast{position:fixed;left:50%;bottom:24px;z-index:40;
max-width:min(86vw,420px);padding:9px 13px;border-radius:4px;
background:var(--popup-background-color,#23272a);color:var(--popup-text-color,#f5f5f5);
box-shadow:0 4px 16px var(--box-shadow-color,rgba(0,0,0,.35));
font-size:13.5px;line-height:1.45;opacity:0;visibility:hidden;
transform:translate(-50%,4px);transition:opacity 120ms linear,transform 120ms linear,visibility 0s linear 120ms}
#monet .toast.on{opacity:1;visibility:visible;transform:translate(-50%,0);
transition:opacity 120ms linear,transform 120ms linear}
#monet .sr{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;
clip-path:inset(50%);white-space:nowrap}
@media(max-width:380px){#monet .icons{grid-template-columns:repeat(auto-fill,minmax(92px,1fr))}}
@media(prefers-reduced-motion:reduce){#monet .toast{transition:none;transform:translate(-50%,0)}}
.home{padding:16px 14px 20px;background:var(--secondary-color,#2d3134);
color:var(--secondary-text-color,#e4e4e4);font-size:15px;line-height:1.55}
.home p{margin:8px 0}
.home ul{margin:8px 0;padding-left:22px}
.home li{margin:0 0 4px}
.home .open{min-height:44px;margin:8px 0 12px;padding:10px 18px;border:0;border-radius:4px;
background:var(--button-background-color,#4285f4);color:var(--button-text-color,#fff);
font:inherit;font-weight:600;cursor:pointer}
.home .fine{font-size:12.5px;opacity:.6}
.monet-doc{min-width:180px;max-width:min(420px,80vw);font-size:13px;line-height:1.5;color:inherit}
.monet-sig{margin-bottom:6px;padding:6px 8px;border-radius:4px;
background:rgba(127,127,127,.18);overflow-x:auto}
.monet-sig pre{margin:0;font:12.5px/1.5 ui-monospace,Menlo,Consolas,monospace;
white-space:pre-wrap;word-break:break-word;color:inherit}
.monet-note{margin:2px 0 5px;white-space:pre-wrap}
.monet-kv{margin-top:2px;font-size:12.5px;opacity:.8}
.monet-src{margin-top:6px;font-size:11.5px;opacity:.6}
.cm-tooltip-autocomplete .cm-completionIcon{width:13px;box-sizing:border-box;font-size:0;opacity:.8}
.cm-tooltip-autocomplete .cm-completionIcon::before{content:"\\00b7";font:700 11px/1 ui-monospace,Menlo,monospace}
.cm-tooltip-autocomplete .cm-completionIcon-function::before{content:"\\0192"}
.cm-tooltip-autocomplete .cm-completionIcon-method::before{content:"m"}
.cm-tooltip-autocomplete .cm-completionIcon-property::before{content:"p"}
.cm-tooltip-autocomplete .cm-completionIcon-enum::before{content:"e"}
.cm-tooltip-autocomplete .cm-completionIcon-constant::before{content:"c"}
.cm-tooltip-autocomplete .cm-completionIcon-namespace::before{content:"n"}
.cm-tooltip-autocomplete .cm-completionMatchedText{font-weight:700;text-decoration:none}
.cm-tooltip.cm-tooltip-autocomplete{max-width:min(560px,92vw)!important}
.cm-tooltip-autocomplete .cm-completionInfo,.cm-tooltip-hover{padding:10px 12px;
border:1px solid var(--popup-border-color,var(--border-color,rgba(127,127,127,.3)));
border-radius:4px;background:var(--popup-background-color,#23272a);
color:var(--popup-text-color,#f5f5f5);
box-shadow:0 4px 16px var(--box-shadow-color,rgba(0,0,0,.35))}
`;
// Small markdown renderer, only what the bundled docs actually use:
// headings, lists, tables, code fences, links, bold/italic, inline code.
const slug = (s) => String(s).toLowerCase().replace(/[^\w\s-]/g, "").trim()
  .replace(/[\s_]+/g, "-").replace(/-+/g, "-").slice(0, 60) || "section";

function inline(src, ids) {
  const held = [];
  const hold = (html) => "\u0000" + (held.push(html) - 1) + "\u0000";
  let s = String(src)
    .replace(/`+([^`]+?)`+/g, (m, code) => hold("<code>" + esc(code) + "</code>"))
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, label, href) => {
      const safe = esc(href);
      return hold('<span class="' + (href[0] === "#" ? "jump" : "out") + '" data-href="' + safe + '">' + esc(label) + "</span>");
    })
    .replace(/<[^>]+>/g, (tag) => (/^<\/?(b|i|s|u|del|em|strong|code|kbd|sup|sub|mark|small|br|span|abbr)[\s/>]/i.test(tag)
      ? hold(tag.replace(/ on\w+="[^"]*"/gi, "")) : "\u0002" + tag.slice(1)));
  // escape first, emphasis after, held pieces go back last
  s = esc(s.replace(/\u0000(\d+)\u0000/g, (m, i) => "\u0001" + i + "\u0001"))
    .replace(/\*\*(\S(?:.*?\S)?)\*\*/g, "<strong>$1</strong>")
    .replace(/__(\S(?:.*?\S)?)__/g, "<strong>$1</strong>")
    .replace(/(^|[\s(])\*(\S(?:.*?\S)?)\*(?=[\s).,;:!?]|$)/g, "$1<em>$2</em>")
    .replace(/(^|[\s(])_(\S(?:.*?\S)?)_(?=[\s).,;:!?]|$)/g, "$1<em>$2</em>")
    .replace(/\\([\\`*_{}[\]()#+.\-!>~|])/g, "$1")
    .replace(/\u0002/g, "&lt;");
  return s.replace(/\u0001(\d+)\u0001/g, (m, i) => held[i]);
}

function cells(line) {
  const out = [];
  let cell = "";
  let code = false;
  for (let i = 0; i < line.length; i++) {
    if (line[i] === "\\" && line[i + 1] === "|") { cell += "|"; i++; continue; }
    if (line[i] === "`") code = !code;
    if (line[i] === "|" && !code) { out.push(cell); cell = ""; continue; }
    cell += line[i];
  }
  out.push(cell);
  if (out.length && !out[0].trim()) out.shift();
  if (out.length && !out[out.length - 1].trim()) out.pop();
  return out.map((c) => c.trim());
}

function md(src, ids = new Map()) {
  const lines = String(src || "").replace(/\r\n?/g, "\n").split("\n");
  const out = [];
  const indent = (line) => line.match(/^[ \t]*/)[0].replace(/\t/g, "    ").length;
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i++; continue; }

    const fence = /^ {0,3}(`{3,}|~{3,})\s*([^\s`]*)\s*$/.exec(line);
    if (fence) {
      const body = [];
      const close = new RegExp("^ {0,3}" + fence[1][0] + "{" + fence[1].length + ",}\\s*$");
      for (i++; i < lines.length && !close.test(lines[i]); i++) body.push(lines[i]);
      i++;
      out.push("<pre><code" + (fence[2] ? ' class="language-' + esc(fence[2]) + '"' : "") + ">" +
        esc(body.join("\n")) + "</code></pre>");
      continue;
    }

    const head = /^ {0,3}(#{1,6})\s+(.*?)\s*#*\s*$/.exec(line);
    if (head) {
      const text = inline(head[2], ids);
      let id = slug(text.replace(/<[^>]+>/g, "").replace(/&[a-z]+;/gi, " "));
      const seen = ids.get(id) || 0;
      ids.set(id, seen + 1);
      if (seen) id += "-" + (seen + 1);
      out.push("<h" + head[1].length + ' id="' + esc(id) + '">' + text + "</h" + head[1].length + ">");
      i++;
      continue;
    }

    if (/^ {0,3}>\s?/.test(line)) {
      const body = [];
      while (i < lines.length && (/^ {0,3}>\s?/.test(lines[i]) || (lines[i].trim() && body.length))) {
        body.push(lines[i].replace(/^ {0,3}>\s?/, ""));
        i++;
      }
      out.push("<blockquote>" + md(body.join("\n"), ids) + "</blockquote>");
      continue;
    }

    if (line.includes("|") && i + 1 < lines.length &&
        /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(lines[i + 1])) {
      const headCells = cells(line);
      const align = cells(lines[i + 1]).map((c) =>
        c.startsWith(":") && c.endsWith(":") ? "center" : c.endsWith(":") ? "right" : c.startsWith(":") ? "left" : "");
      const rows = [];
      for (i += 2; i < lines.length && lines[i].trim() && lines[i].includes("|"); i++) rows.push(cells(lines[i]));
      const cell = (tag, text, n) => "<" + tag + (align[n] ? ' style="text-align:' + align[n] + '"' : "") +
        ">" + inline(text, ids) + "</" + tag + ">";
      out.push("<table><thead><tr>" + headCells.map((c, n) => cell("th", c, n)).join("") + "</tr></thead>" +
        (rows.length ? "<tbody>" + rows.map((row) =>
          "<tr>" + headCells.map((c, n) => cell("td", row[n] || "", n)).join("") + "</tr>").join("") + "</tbody>" : "") +
        "</table>");
      continue;
    }

    const item = /^( {0,3})([-*+]|\d{1,9}[.)]) +(.*)$/.exec(line);
    if (item) {
      const ordered = /\d/.test(item[2]);
      const base = indent(line);
      const items = [];
      while (i < lines.length) {
        const hit = /^( {0,3})([-*+]|\d{1,9}[.)]) +(.*)$/.exec(lines[i]);
        if (hit && /\d/.test(hit[2]) === ordered && indent(lines[i]) <= base + 1) {
          items.push({ body: hit[3], rest: [] });
          i++;
        } else if (items.length && lines[i].trim() && indent(lines[i]) > base) {
          items[items.length - 1].rest.push(lines[i].slice(Math.min(indent(lines[i]), base + 2)));
          i++;
        } else if (!lines[i].trim() && lines[i + 1] &&
            /^( {0,3})([-*+]|\d{1,9}[.)]) +/.test(lines[i + 1]) && indent(lines[i + 1]) <= base + 1) {
          i++;
        } else break;
      }
      const tag = ordered ? "ol" : "ul";
      const start = ordered && parseInt(item[2], 10) !== 1 ? ' start="' + parseInt(item[2], 10) + '"' : "";
      out.push("<" + tag + start + ">" + items.map((it) =>
        "<li>" + inline(it.body, ids) + (it.rest.length ? md(it.rest.join("\n"), ids) : "") + "</li>").join("") +
        "</" + tag + ">");
      continue;
    }

    const para = [];
    while (i < lines.length && lines[i].trim()) {
      if (para.length && (/^ {0,3}(`{3,}|~{3,}|#{1,6}\s|>)/.test(lines[i]) ||
          /^( {0,3})([-*+]|\d{1,9}[.)]) +/.test(lines[i]))) break;
      if (para.length && lines[i + 1] && lines[i].includes("|") &&
          /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(lines[i + 1])) break;
      para.push(lines[i].replace(/^\s+/, ""));
      i++;
    }
    out.push("<p>" + inline(para.join("\n"), ids) + "</p>");
  }
  return out.join("\n");
}

const plain = (src) => md(src)
  .replace(/<br\s*\/?>/g, "\n")
  .replace(/<\/(p|h[1-6]|li|pre|blockquote|div)>/g, "\n")
  .replace(/<li[^>]*>/g, "- ")
  .replace(/<[^>]+>/g, "")
  .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&amp;/g, "&")
  .replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();

// Completion data, indexed once at load.
const byLabel = new Map();
const byModule = new Map();
const members = new Map();
for (const e of data) {
  if (!byLabel.has(e.l)) byLabel.set(e.l, e);
  if (!byModule.has(e.m)) byModule.set(e.m, []);
  byModule.get(e.m).push(e);
  if (e.m === "lib" && e.mb) {
    const head = e.l.slice(0, e.l.lastIndexOf("."));
    if (!members.has(head)) members.set(head, []);
    members.get(head).push(e);
  }
}
const lookup = (name) => byLabel.get(name) || byLabel.get("imgui." + name) || null;

// names people reach for first get a boost
const rank = {};
"main wait isSampAvailable sampRegisterChatCommand sampAddChatMessage sampSendChat sampShowDialog require PLAYER_PED script_name lua_thread.create print"
  .split(" ").forEach((name, i) => { rank[name] = 400 - i * 8; });

// what a typed prefix like "sampev." or "sf." actually points at
const alias = {
  imgui: "mimgui", mimgui: "mimgui", sf: "samp", sampfuncs: "samp",
  samp: "samp.events", sampev: "samp.events", wg: "widgets", widgets: "widgets",
  ml: "loader", moonloader: "loader", monetloader: "loader",
};

const snippets = [
  ["main", "while not isSampAvailable() do wait(0) end\n${}\nwhile true do\n  wait(0)\nend"],
  ["cmd", 'sampRegisterChatCommand("${name}", ${fn})'],
  ["dialog", 'sampShowDialog(${id}, "${title}", "${text}", "OK", "Cancel", sampfuncs.DIALOG_STYLE_MSGBOX)'],
  ["event", 'local sampev = require("samp.events")'],
  ["imgui", 'local imgui = require("mimgui")\nlocal show = imgui.new.bool(false)\n\n' +
    'imgui.OnFrame(function() return show[0] end, function()\n  imgui.Begin("${title}", show)\n  ${}\n  imgui.End()\nend)'],
];

// where the cursor sits: comment, string, require("..."), member access, plain name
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
    if (!body.includes('"') && !body.includes("'") && /require\s*\(?\s*$/.test(line.slice(0, quote - 1))) {
      return { kind: "require", prefix: body };
    }
    return { kind: "string", prefix: "" };
  }
  const member = /([A-Za-z_]\w*(?:\.[A-Za-z_]\w*)*)\.([A-Za-z_]\w*)?$/.exec(line);
  if (member) {
    const parts = member[1].split(".");
    const dotted = parts.length > 1 && members.has(member[1]);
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

const inString = (text, pos) => ["comment", "string"].includes(context(text, pos).kind);

// tables and requires defined in the open file, so their keys can complete too
function locals(text) {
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
    const keys = found.get(hit[1]) || [];
    const body = text.slice(hit.index + hit[0].length, end);
    const assignment = /(?:^|[{,\s])\s*(?:\[\s*["']([^"']+)["']\s*\]|([A-Za-z_]\w*))\s*=/g;
    let key;
    while ((key = assignment.exec(body))) {
      const name = key[1] || key[2];
      if (!/^(and|break|do|else|elseif|end|false|for|function|goto|if|in|local|nil|not|or|repeat|return|then|true|until|while)$/.test(name) &&
          !keys.includes(name)) keys.push(name);
    }
    found.set(hit[1], keys);
  }
  const importing = /(?:local\s+)?([A-Za-z_]\w*)\s*=\s*require\s*\(?\s*["']([^"']+)[^"']*["']/g;
  while ((hit = importing.exec(text))) found.set(hit[1], hit[2]);
  return found;
}

function describe(e) {
  const box = el("div", "monet-doc");
  const sig = el("div", "monet-sig");
  const pre = el("pre");
  const code = el("code");
  const text = e.s || e.l + (e.v !== undefined ? " = " + e.v : "");
  let hl = null;
  try {
    hl = window.acode.require("codeHighlight");
  } catch {
    // older Acode has no codeHighlight; plain text is fine
  }
  code.className = (hl && hl.HIGHLIGHT_CLASS) || "cm-highlighted";
  code.textContent = text;
  if (hl && hl.highlightCodeBlock) {
    const out = hl.highlightCodeBlock(text, "lua");
    if (out && out.then) out.then((html) => { code.innerHTML = html; }, () => {});
    else if (out) code.innerHTML = out;
  }
  pre.appendChild(code);
  sig.appendChild(pre);
  box.appendChild(sig);
  if (desc(e)) box.appendChild(el("div", "monet-note", plain(desc(e))));
  if (e.out) box.appendChild(el("div", "monet-kv", pick("returns: ", "hasil: ") + e.out.join(", ")));
  if (e.o) box.appendChild(el("div", "monet-kv", "opcode " + e.o));
  box.appendChild(el("div", "monet-src", e.d + " · " + e.l));
  return box;
}

function complete(text, pos, explicit) {
  if (!enabled && !explicit) return null;
  const ctx = context(text, pos);
  if (ctx.kind === "comment" || ctx.kind === "string") return null;
  const typed = ctx.prefix.toLowerCase();
  if (!explicit && ctx.kind === "global" && typed.length < minChars) return null;

  const hits = [];
  const push = (entry, label, fixed) => hits.push({ entry, label, fixed });

  if (ctx.kind === "member") {
    const scope = locals(text);
    const required = scope.get(ctx.root);
    const module = alias[ctx.root] || (typeof required === "string" ? required : "");
    const group = ctx.groups.length ? "imgui." + ctx.groups.join(".") : "";
    const imgui = byModule.get("mimgui") || [];
    const enumGroup = group && imgui.find((e) => e.members && e.l === group);
    const lib = group
      ? (members.has(ctx.root + "." + group) ? ctx.root + "." + group : "")
      : (members.has(ctx.root) ? ctx.root : (module && members.has(module) ? module : ""));

    if (enumGroup) {
      for (const member of enumGroup.members) {
        if (!member.toLowerCase().startsWith(typed)) continue;
        const value = Object.hasOwn(enumGroup.values, member) ? enumGroup.values[member] : 0;
        push(null, member, {
          detail: String(value), type: "enum",
          note: member + " = " + value + ", " + pick("member of", "anggota") + " `" + enumGroup.l + "`. " + desc(enumGroup),
        });
      }
    } else if (module === "mimgui") {
      const top = ["new", "Begin", "End", "Text", "Button", "Checkbox", "InputText", "Combo", "SliderFloat", "ImVec2", "OnFrame"];
      const list = [];
      for (const e of imgui) {
        if (group ? !e.l.startsWith(group + ".") : e.l.split(".").length > 2) continue;
        const name = group ? e.l.slice(group.length + 1) : e.mb || e.l.slice(6);
        if (!name.toLowerCase().startsWith(typed)) continue;
        const at = group ? -1 : top.indexOf(name);
        list.push({ entry: e, name, at: at < 0 ? top.length : at });
      }
      list.sort((a, b) => a.at - b.at || (a.name < b.name ? -1 : 1));
      for (const item of list) push(item.entry, item.name);
    } else if (lib) {
      for (const e of members.get(lib)) if (e.mb.toLowerCase().startsWith(typed)) push(e, e.mb);
    } else if (module && byModule.has(module)) {
      for (const e of byModule.get(module)) if (e.l.toLowerCase().startsWith(typed)) push(e, e.l);
    } else {
      for (const key of scope.get(ctx.root) || []) {
        if (!key.startsWith(typed)) continue;
        push(null, key, {
          detail: "field " + ctx.root, type: "property",
          note: pick("`" + ctx.root + "." + key + "`, a key of the `" + ctx.root + "` table in this file.",
                     "`" + ctx.root + "." + key + "`, kunci tabel `" + ctx.root + "` di file ini."),
        });
      }
    }
  } else if (ctx.kind === "require") {
    for (const e of byModule.get("lib") || []) if (e.k === "module" && e.l.startsWith(typed)) push(e, e.l);
    for (const e of byModule.get("module") || []) if (e.l.startsWith(typed)) push(e, e.l);
  } else {
    for (const e of data) {
      const at = e.l.toLowerCase().indexOf(typed);
      let score = 0;
      if (!typed) score = 1;
      else if (at === 0) score = 600 - Math.min(200, e.l.length);
      else if (at > 0) score = 200 - Math.min(150, at);
      else {
        // camelCase initials, so "sgcp" finds sampGetCharPos and friends
        let step = 1;
        let camel = e.l[0].toLowerCase() === typed[0];
        for (let k = 1; camel && k < typed.length; k++) {
          while (step < e.l.length && (e.l[step] < "A" || e.l[step] > "Z")) step++;
          camel = !!e.l[step] && e.l[step].toLowerCase() === typed[k];
          step++;
        }
        if (camel) score = 300;
      }
      if (score) hits.push({ entry: e, label: e.l, score: score + (rank[e.l] || 0) });
    }
    hits.sort((a, b) => b.score - a.score);
    hits.length = Math.min(hits.length, 200);
    if (typed.length < 2) {
      for (let i = snippets.length - 1; i >= 0; i--) {
        if (!typed || snippets[i][0].startsWith(typed)) {
          hits.unshift({ label: snippets[i][0], snippet: snippets[i][1], boost: 99 });
        }
      }
    }
  }

  const seen = new Set();
  const options = [];
  for (const hit of hits) {
    if (seen.has(hit.label) || options.length === maxShown) continue;
    seen.add(hit.label);
    const boost = (hits.length - options.length) * 10 + (hit.boost ? 600 : 0);
    if (hit.snippet) {
      const body = hit.snippet.replace(/\$\{[^}]*\}/g, "${}");
      const make = cm && cm.autocomplete && cm.autocomplete.snippetCompletion;
      const item = make
        ? make(body, { label: hit.label, detail: pick("snippet", "kerangka"), type: "text" })
        : { label: hit.label, detail: pick("snippet", "kerangka"), type: "text", apply: body.replace(/\$\{\}/g, "") };
      item.boost = boost;
      options.push(item);
    } else if (hit.fixed) {
      options.push({
        label: hit.label, boost, detail: hit.fixed.detail, type: hit.fixed.type || "text",
        info: () => {
          const box = el("div", "monet-doc");
          box.appendChild(el("div", "monet-note", plain(hit.fixed.note)));
          return box;
        },
      });
    } else if (hit.entry) {
      const e = hit.entry;
      options.push({
        label: hit.label, boost,
        type: e.k === "event" || e.k === "constructor" ? "function" : e.k === "module" ? "namespace" : e.k,
        detail: desc(e)
          ? plain(desc(e).split("\n")[0].replace(/^#{1,6}\s+/, "")).slice(0, 120)
          : e.d,
        info: () => describe(e),
      });
    }
  }
  return options.length ? { from: pos - ctx.prefix.length, options } : null;
}

// closest known name within edit distance 2, same first three letters
function typo(name) {
  let best = null;
  let score = 3;
  const lower = name.toLowerCase();
  for (const label of byLabel.keys()) {
    if (label.length < 5 || Math.abs(label.length - name.length) > 4) continue;
    if (label.slice(0, 3).toLowerCase() !== lower.slice(0, 3)) continue;
    let row = Array.from({ length: name.length + 1 }, (_, i) => i);
    for (let i = 1; i <= label.length; i++) {
      const next = [i];
      for (let j = 1; j <= name.length; j++) {
        next[j] = Math.min(row[j] + 1, next[j - 1] + 1,
          row[j - 1] + (label[i - 1].toLowerCase() === lower[j - 1] ? 0 : 1));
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

// Docs panel pages. Each page builds a list of <section> cards; the panel
// shows, searches and filters them.
const groups = [
  { id: "opcode", abbr: "OP", mods: ["opcode"],
    title: ["Game opcodes", "Opcode game"],
    sub: ["One SCM opcode per function", "Pembungkus satu opcode SCM"],
    intro: ["Every function wraps one SCM opcode from `cpp/script/opcodes.cpp`. The number is in the Opcode column in hex, and the argument order follows the original opcode, so the Sanny Builder docs work with the same function names. Arguments marked `int` in the signature still take plain decimal numbers.",
      "Setiap fungsi membungkus satu opcode SCM dari `cpp/script/opcodes.cpp`. Nomornya ada di kolom Opcode dalam heksadesimal, dan urutan argumennya mengikuti opcode asli, jadi dokumentasi Sanny Builder bisa dipakai dengan nama fungsi yang sama. Argumen bertanda `int` di signature tetap menerima angka desimal biasa."] },
  { id: "sampapi", abbr: "SA", mods: ["samp", "raknet"],
    title: ["SA-MP functions", "Fungsi SA-MP"],
    sub: ["samp*, raknet*, and sampfuncs constants", "samp*, raknet*, dan konstanta sampfuncs"],
    intro: ["The `samp*` functions are registered straight from `cpp/script/luafuncs.cpp` and `cpp/script/script_manager.cpp`, no SAMPFUNCS involved, and `raknet*` wraps RakNet bitstreams. This group has no opcode numbers, and none of it works until `isSampAvailable()` returns true.",
      "Fungsi `samp*` didaftarkan langsung dari `cpp/script/luafuncs.cpp` dan `cpp/script/script_manager.cpp`, tanpa SAMPFUNCS, dan `raknet*` membungkus bitstream RakNet. Tidak ada nomor opcode untuk kelompok ini, dan semuanya hanya hidup setelah `isSampAvailable()` bernilai benar."] },
  { id: "imguiapi", abbr: "IM", mods: ["mimgui"],
    title: ["mimgui interface", "Antarmuka mimgui"],
    sub: ["Members of the imgui module", "Anggota modul imgui"],
    intro: ["Members of the `imgui` module from `dist/lib/mimgui/`, built on Dear ImGui 1.72. That version has no `BeginTable`, `BeginDisabled`, or `TableSetupColumn` yet; layouts are done with `Columns` or `SameLine`. Sizes are always multiplied by `MONET_DPI_SCALE`.",
      "Anggota modul `imgui` dari `dist/lib/mimgui/`, dibangun di atas Dear ImGui 1.72. Versi itu belum punya `BeginTable`, `BeginDisabled`, dan `TableSetupColumn`; tata letak dibuat dengan `Columns` atau `SameLine`. Ukuran selalu dikalikan `MONET_DPI_SCALE`."] },
  { id: "libapi", abbr: "LB", mods: ["lib", "module"],
    title: ["dist/lib libraries", "Pustaka dist/lib"],
    sub: ["Modules and their members", "Modul dan anggotanya"],
    intro: ["Modules you can load with `require` from the `lib` folder, plus each module's members: `requests`, `socket`, `copas`, `ltn12`, `memory`, `encoding`, `inicfg`, `cjson`, and the rest. Dotted names like `socket.http` are called as one piece.",
      "Modul yang bisa dimuat dengan `require` dari folder `lib`, dan anggota tiap modul: `requests`, `socket`, `copas`, `ltn12`, `memory`, `encoding`, `inicfg`, `cjson`, dan sisanya. Nama bertitik seperti `socket.http` dipanggil utuh."] },
  { id: "widgetapi", abbr: "WG", mods: ["widget"],
    title: ["Widgets and touch", "Widget dan sentuhan"],
    sub: ["WIDGET_ constants from widgets.lua", "Konstanta WIDGET_ dari widgets.lua"],
    intro: ["The `WIDGET_*` constants from `dist/lib/widgets.lua`, for the game's built-in touch buttons. Use them with `isWidgetPressed` and `isWidgetPressedEx`. A widget that isn't on screen always returns false.",
      "Konstanta `WIDGET_*` dari `dist/lib/widgets.lua` untuk tombol sentuh bawaan game. Dipakai bersama `isWidgetPressed` dan `isWidgetPressedEx`; widget yang tidak sedang tampil selalu mengembalikan nilai salah."] },
  { id: "eventapi", abbr: "EV", mods: ["samp.events"],
    title: ["samp.events events", "Event samp.events"],
    sub: ["SAMP.Lua hooks", "Hook SAMP.Lua"],
    intro: ["Fields of the `samp.events` table from `dist/lib/samp/events.lua`. Each event gets arguments matching the typed list below. Return a table with new values to change the data, or `false` to block the packet.",
      "Field tabel `samp.events` dari `dist/lib/samp/events.lua`. Tiap event menerima argumen sesuai daftar bertipe di bawah. Kembalikan tabel berisi nilai baru untuk mengubah data, atau `false` untuk memblokir paket."] },
  { id: "nativeapi", abbr: "NV", mods: ["native", "global", "audio", "render", "loader", "lua", "keyword"],
    title: ["Natives and constants", "Native dan konstanta"],
    sub: ["loader, globals, audio, rendering, lua", "loader, global, audio, render, lua"],
    intro: ["Functions the loader registers itself: files and memory, audio, 2D rendering, global constants, script directives, and the Lua 5.1 functions available in LuaJIT. Names here come from neither opcodes nor Lua libraries.",
      "Fungsi yang didaftarkan loader sendiri: file dan memori, audio, render 2D, konstanta global, direktif skrip, dan fungsi Lua 5.1 yang tersedia di LuaJIT. Nama di sini tidak berasal dari opcode maupun pustaka Lua."] },
];

function copyText(text) {
  const legacy = () => {
    const field = el("textarea");
    field.value = text;
    field.setAttribute("readonly", "");
    field.style.cssText = "position:fixed;top:0;left:0;opacity:0;pointer-events:none";
    const previous = document.activeElement;
    (document.body || document.documentElement).appendChild(field);
    field.select();
    try {
      field.setSelectionRange(0, text.length);
    } catch {
      // some WebViews refuse this; select() already picked everything
    }
    let done = false;
    try {
      done = document.execCommand("copy");
    } catch {
      done = false;
    }
    field.remove();
    if (previous && previous.focus) previous.focus({ preventScroll: true });
    return done;
  };
  if (navigator.clipboard && navigator.clipboard.writeText) {
    return navigator.clipboard.writeText(text).then(() => true, legacy);
  }
  return Promise.resolve(legacy());
}

// markdown part -> cards. parts with rows:true are long entry lists,
// shown a page at a time behind a "load more" button
function cards(part) {
  if (part.rows) {
    const box = el("section");
    box.appendChild(el("h3", "", part.title));
    for (const chunk of String(part.md).split(/\n{2,}/)) {
      for (const line of chunk.split("\n")) {
        if (!line.trim()) continue;
        const heading = /^###\s+(.*)$/.exec(line.trim());
        const field = /^-\s+\*\*([^*]+):\*\*\s*([\s\S]*)$/.exec(line.trim());
        if (heading) {
          box.appendChild(el("h3", "key", heading[1]));
        } else {
          const para = el("p");
          para.innerHTML = field
            ? "<strong>" + esc(field[1]) + ":</strong> " + md(field[2]).replace(/^<p>|<\/p>$/g, "")
            : md(line.trim()).replace(/^<p>|<\/p>$/g, "");
          box.appendChild(para);
        }
      }
    }
    const keys = [...box.children].filter((n) => n.classList.contains("key"));
    if (keys.length <= 120) return [box];
    const more = el("button", "more");
    more.type = "button";
    let shown = 120;
    const paint = () => {
      keys.forEach((key, i) => {
        for (let node = key; node && (node === key || !node.classList.contains("key")); node = node.nextElementSibling) {
          node.hidden = i >= shown;
          if (i >= shown) node.dataset.paced = "1";
          else delete node.dataset.paced;
        }
      });
      more.textContent = pick("Load " + Math.min(120, keys.length - shown) + " more entries (" + shown + "/" + keys.length + ")",
        "Muat " + Math.min(120, keys.length - shown) + " entri lagi (" + shown + "/" + keys.length + ")");
      more.hidden = shown >= keys.length;
    };
    more.addEventListener("click", () => {
      shown = Math.min(keys.length, shown + 120);
      paint();
    });
    paint();
    return [box, more];
  }

  const holder = el("div");
  if (part.md) holder.innerHTML = md(part.md);
  for (const table of holder.querySelectorAll("table")) {
    const wrap = el("div", "scroll");
    table.parentNode.insertBefore(wrap, table);
    wrap.appendChild(table);
  }
  for (const pre of holder.querySelectorAll("pre")) {
    const wrap = el("div", "code");
    const top = el("div", "cph");
    top.appendChild(el("span", null, pick("code", "kode")));
    const button = el("button", "copy-button", pick("Copy", "Salin"));
    button.type = "button";
    button.setAttribute("aria-label", pick("Copy the code example", "Salin contoh kode"));
    top.appendChild(button);
    pre.parentNode.insertBefore(wrap, pre);
    wrap.append(top, pre);
  }
  const out = [];
  let section = null;
  for (const node of [...holder.childNodes]) {
    if (node.nodeType === 1 && node.tagName === "H3") {
      section = el("section");
      section.appendChild(node);
      out.push(section);
      continue;
    }
    if (!section) {
      section = el("section");
      if (part.title) section.appendChild(el("h3", "", part.title));
      out.push(section);
    }
    section.appendChild(node);
  }
  return out.filter((node) => node.textContent.trim() || node.querySelector("pre,table,code,ul,ol,div,blockquote,img"));
}

function listing(items, title, intro, opcodeOnly) {
  if (!items.length) return [{ title, md: pick("This page is empty in the database.", "Halaman ini kosong di database.") }];
  const cut = (s) => {
    if (s.length <= 170) return s;
    const at = s.lastIndexOf(" ", 170);
    return s.slice(0, at > 40 ? at : 170).replace(/[.,;:]$/, "") + " ...";
  };
  const body = items.slice()
    .sort((a, b) => (a.l < b.l ? -1 : a.l > b.l ? 1 : 0))
    .map((e) => {
      // backticks off: the signature column already renders as code
      const sig = String(e.s || (e.v !== undefined ? e.l + " = " + e.v : e.l)).replace(/`/g, "");
      const lines = [
        [pick("Signature", "Tanda panggil"), sig],
        ["Opcode", opcodeOnly ? e.o || "" : e.o ? "`" + e.o + "`" : ""],
        [pick("Description", "Keterangan"), cut(desc(e).split("\n")[0])],
      ];
      if (!opcodeOnly) lines.push([pick("File", "File"), e.d ? "`" + e.d + "`" : ""]);
      return "### " + e.l + "\n\n" + lines
        .filter(([, value]) => value)
        .map(([label, value]) => "- **" + label + ":** " + plain(value))
        .join("\n");
    }).join("\n\n");
  return [{ title, md: intro }, { title: pick("Full list", "Daftar lengkap"), md: body, rows: true }];
}

function rpcPage() {
  const nums = data.filter((e) => e.m === "rpcnum").sort((a, b) => a.v - b.v);
  const packets = data.filter((e) => e.m === "packetnum").sort((a, b) => a.v - b.v);
  const card = (e, labels) => "### " + esc(e.v + " · " + e.l) + "\n\n" +
    labels.filter(([, value]) => value).map(([label, value]) => "- **" + label + ":** " + value).join("\n");
  const direction = pick("Direction", "Arah");
  const intro = pick(
    "RPC numbers are used by `raknetSendRpc`, `raknetSendRpcEx`, `onReceiveRpc`, and `onSendRpc`. " +
      "Packet numbers are used by `raknetSendBitStream` and `onReceivePacket`.\n\n" +
      "Direction is written from the client's point of view: **server to client** for RPCs that change what " +
      "shows in the game, **client to server** for reports of what the player did, and **both ways** for numbers " +
      "both sides use. The arguments column lists field types and names in bitstream order. " +
      "`string8` means one length byte followed by the contents, and `2 bit` / `6 bit` are parts " +
      "of a byte shared with other fields. The event name is the function in " +
      "`dist/lib/samp/events.lua` that gets called for that RPC.\n\n" +
      "`" + nums.length + " RPC numbers` and `" + packets.length + " packet numbers`. Read the argument order " +
      "exactly as written: a bitstream doesn't store field names, so one wrong type throws off everything after it.",
    "Nomor RPC dipakai `raknetSendRpc`, `raknetSendRpcEx`, `onReceiveRpc`, dan `onSendRpc`. " +
      "Nomor paket dipakai `raknetSendBitStream` dan `onReceivePacket`.\n\n" +
      "Arah ditulis dari sudut pandang klien: **server ke klien** untuk RPC yang mengubah apa yang " +
      "tampil di game, **klien ke server** untuk laporan tindakan pemain, dan **dua arah** untuk nomor " +
      "yang dipakai kedua pihak. Kolom argumen berisi tipe dan nama field sesuai urutan bitstream. " +
      "`string8` berarti satu byte panjang diikuti isinya, sedangkan `2 bit` dan `6 bit` adalah bagian " +
      "dari satu byte yang dipakai bersama field lain. Nama event menyebut fungsi di " +
      "`dist/lib/samp/events.lua` yang dipanggil untuk RPC itu.\n\n" +
      "`" + nums.length + " nomor RPC` dan `" + packets.length + " nomor paket`. Urutan argumen harus " +
      "dibaca persis seperti tertulis: bitstream tidak menyimpan nama field, jadi satu tipe yang salah " +
      "membuat sisa isi paket ikut salah dibaca.");
  return [
    { title: pick("How to read this page", "Cara membaca halaman ini"), md: intro },
    { title: pick("RPC numbers", "Nomor RPC"), rows: true, md: nums.map((e) => card(e, [
      [direction, pick(e.dire, e.dir)],
      [pick("Arguments", "Argumen"), e.p],
      [pick("Reply arguments", "Argumen balasan"), e.p2],
      [pick("SAMP.Lua event", "Event SAMP.Lua"), e.ev ? "`" + e.ev + "`" : ""],
      [pick("Description", "Keterangan"), desc(e)],
    ])).join("\n\n") },
    { title: pick("Packet numbers", "Nomor paket"), rows: true, md: packets.map((e) => card(e, [
      [direction, pick(e.dire, e.dir)],
      [pick("Packet contents", "Isi paket"), e.p],
      [pick("Description", "Keterangan"), desc(e)],
    ])).join("\n\n") },
  ];
}

function indexPage(api) {
  const count = (mod) => data.filter((e) => e.m === mod).length;
  const grid = api.map((page) =>
    "- [" + esc(page.title) + "](#" + esc(page.id) + ") (" +
    data.filter((e) => page.mods.includes(e.m)).length + pick(" entries", " entri") + ")").join("\n");
  const quick = (lang === "id" ? [
    ["Perintah chat", "sampRegisterChatCommand(nama, fn)"],
    ["Dialog", "sampShowDialog(id, judul, isi, tombol1, tombol2, gaya)"],
    ["Menunggu SA-MP", "while not isSampAvailable() do wait(0) end"],
    ["Thread", "lua_thread.create(fungsi)"],
    ["Kirim chat", "sampSendChat(teks)"],
    ["Chat lokal", "sampAddChatMessage(teks, warna)"],
    ["Gambar kotak", "renderDrawBox(x, y, lebar, tinggi, warna)"],
    ["Jendela ImGui", "imgui.OnFrame + Begin/End"],
    ["Baca memori", "readMemory(alamat, ukuran)"],
    ["Unduh file", "requests.get{url, timeout}"],
  ] : [
    ["Chat command", "sampRegisterChatCommand(name, fn)"],
    ["Dialog", "sampShowDialog(id, title, body, button1, button2, style)"],
    ["Waiting for SA-MP", "while not isSampAvailable() do wait(0) end"],
    ["Thread", "lua_thread.create(fn)"],
    ["Send chat", "sampSendChat(text)"],
    ["Local chat", "sampAddChatMessage(text, color)"],
    ["Draw a box", "renderDrawBox(x, y, width, height, color)"],
    ["ImGui window", "imgui.OnFrame + Begin/End"],
    ["Read memory", "readMemory(address, size)"],
    ["Download a file", "requests.get{url, timeout}"],
  ]).map(([need, call]) => "- **" + need + ":** `" + call + "`").join("\n");
  return [
    { title: pick("What's in the docs", "Isi dokumentasi"), md: pick(
      "Each tab is the API list for one group. The guides are in the next tab. The search box at the top searches every page, not just the open tab.\n\n",
      "Tiap tab isinya daftar API satu kelompok. Panduan ada di tab berikutnya. Kotak pencarian di atas nyari ke semua halaman, bukan cuma tab yang lagi kebuka.\n\n") + grid },
    { title: pick("Quick lookup", "Cari cepat"), md: pick(
      "The calls people look up most. Every function name here is in the data.\n\n",
      "Pemanggilan yang paling sering dicari, semua nama fungsinya ada di data.\n\n") + quick },
    { title: pick("Database numbers", "Angka basis data"), md: pick(
      "`" + data.length + " entries`, `" + count("opcode") + " opcodes`, `" + count("samp.events") + " samp.events events`, `" +
        (count("rpcnum") + count("packetnum")) + " RPC and packet numbers`.\n\nTaken from the MonetLoaderOSS 3.8.0 source (GPL-3.0).",
      "`" + data.length + " entri`, `" + count("opcode") + " opcode`, `" + count("samp.events") + " event samp.events`, `" +
        (count("rpcnum") + count("packetnum")) + " nomor RPC dan paket`.\n\nDiambil dari source MonetLoaderOSS 3.8.0 (GPL-3.0).") },
  ];
}

// Font Awesome tab: glyphs come from the base85 fonts in fa_font.json,
// loaded only when the tab opens
let faSheet = null;
let faLists = null;

function faEntries() {
  const onlySolid = new Set(fa.onlySolid);
  const pro = new Map(fa.pro);
  const solid = new Map(fa.solid);
  const hex = (code) => "0x" + code.toString(16).toUpperCase();
  return {
    solid: fa.solid.map(([name, code]) => ({
      name, code, style: "solid", pair: pro.has(name) ? pro.get(name) : null,
      note: onlySolid.has(name) ? pick("solid only", "hanya solid") : "",
    })),
    regular: fa.pro.map(([name, code]) => {
      const alt = solid.get(name);
      return {
        name, code, style: "regular", pair: null,
        note: alt === undefined ? "" : alt === code ? pick("same in solid", "sama di solid") : "solid " + hex(alt),
      };
    }),
  };
}

function faGrid(entries, needle, shown) {
  const hex = (code) => "0x" + code.toString(16).toUpperCase();
  const list = needle
    ? entries.filter((e) => e.name.toLowerCase().includes(needle) || hex(e.code).toLowerCase().includes(needle))
    : entries;
  const holder = el("div", "icons");
  holder.setAttribute("aria-label", pick("Icon list, tap to copy the call", "Daftar ikon, ketuk untuk menyalin pemanggilannya"));
  for (const e of list.slice(0, shown)) {
    const call = 'fa("' + e.name + '")';
    const box = el("button", "ic");
    box.type = "button";
    box.dataset.copy = call;
    box.title = call;
    box.setAttribute("aria-label", pick("Copy " + call, "Salin " + call));
    const glyph = el("span", "fg", String.fromCodePoint(e.code));
    glyph.style.fontFamily = "monet-fa-" + e.style;
    glyph.setAttribute("aria-hidden", "true");
    box.append(glyph, el("span", "ic-name", e.name), el("code", "ic-code", hex(e.code)));
    if (e.pair !== null) {
      const row = el("small", "ic-pair");
      const twin = el("span", "fg", String.fromCodePoint(e.pair));
      twin.style.fontFamily = "monet-fa-regular";
      twin.setAttribute("aria-hidden", "true");
      row.append(twin, document.createTextNode("regular " + hex(e.pair)));
      box.appendChild(row);
    }
    if (e.note) box.appendChild(el("small", null, e.note));
    holder.appendChild(box);
  }
  if (list.length > shown) {
    const more = el("button", "more");
    more.type = "button";
    more.textContent = pick(
      "Load " + Math.min(400, list.length - shown) + " more icons (" + shown + "/" + list.length + ")",
      "Muat " + Math.min(400, list.length - shown) + " ikon lagi (" + shown + "/" + list.length + ")");
    holder.appendChild(more);
  }
  holder.dataset.hits = String(list.length);
  holder.dataset.needle = needle;
  return holder;
}

function faPage() {
  const list = faEntries();
  const kb = (part) => Math.round((faFont[part].length * 3) / 4 / 1024);
  const intro = pick(
    list.regular.length + " names in `fAwesome6.lua` (regular) and " + list.solid.length +
      " names in `fAwesome6_solid.lua` (solid). The glyphs below come from the base85 fonts inside those two files, " +
      "subset down to the codes in use: " + kb("solid") + " KB for solid and " + kb("regular") +
      " KB for regular once packed as woff2. The font only loads when you open this tab.\n\n" +
      "The small number under a glyph is its U+ code from the source file. Names that use different codes in the two files " +
      "show the matching code, and Pro icons that Font Awesome Free never released are still drawn in regular " +
      "because there's no solid shape for them.\n\n" +
      "The search box searches names and codes across all " + (list.solid.length + list.regular.length) +
      " icons, not just the ones on screen. Every tile is a button: one tap copies `fa(\"NAME\")`. " +
      "Code blocks on other pages have their own Copy button, and all the text in this panel can be selected.",
    list.regular.length + " nama di `fAwesome6.lua` (gaya regular) dan " + list.solid.length +
      " nama di `fAwesome6_solid.lua` (gaya solid). Glif di bawah diambil dari font base85 di dalam kedua file itu, " +
      "lalu disubset ke kode yang dipakai: " + kb("solid") + " KB untuk solid dan " + kb("regular") +
      " KB untuk regular setelah dikemas woff2. Font hanya dimuat saat tab ini dibuka.\n\n" +
      "Angka kecil di bawah glif adalah kode U+ dari file asalnya. Nama yang memakai kode berbeda di kedua file diberi " +
      "keterangan kode pasangannya, dan ikon Pro yang belum pernah dirilis Font Awesome Free tetap digambar dengan gaya " +
      "regular karena bentuk solidnya tidak ada.\n\n" +
      "Kotak pencarian mencari nama dan kode di seluruh " + (list.solid.length + list.regular.length) +
      " ikon, bukan cuma yang sedang tampil. Tiap petak itu tombol: sekali ketuk langsung menyalin `fa(\"NAMA\")`. " +
      "Blok kode di halaman lain punya tombol Salin sendiri, dan semua teks di panel ini bisa diseleksi.");
  const section = (title, key, entries) => {
    const box = el("section");
    box.dataset.fa = key;
    box.append(el("h3", "", title), faGrid(entries, "", 400));
    return box;
  };
  return cards({ md: intro }).concat([
    section(pick("Solid from fAwesome6_solid.lua (", "Solid dari fAwesome6_solid.lua (") + list.solid.length + ")", "solid", list.solid),
    section(pick("Regular from fAwesome6.lua (", "Regular dari fAwesome6.lua (") + list.regular.length + ")", "regular", list.regular),
  ]);
}

function errorPage() {
  const rows = db.errors.map((error) => {
    const text = lang === "id" ? error.id : error.en;
    return "### " + esc(text.name) + "\n\n- **" + pick("Log message", "Pesan di log") + ":** " + esc(error.log) +
      "\n- **" + pick("Cause", "Sebab") + ":** " + esc(text.cause) +
      "\n- **" + pick("Fix", "Perbaikan") + ":** " + text.steps.map(esc).join(" ") +
      (error.code ? "\n- **" + pick("Example", "Contoh") + ":**\n\n```lua\n" + error.code + "\n```" : "");
  }).join("\n\n");
  return [
    { title: pick("Common errors", "Galat yang sering muncul"), md: pick(
      "The messages below are written exactly as they appear in `moonloader.log`, so the search box can find them. " +
        "They're ordered by how often they show up: most dead scripts stop at one of the first four.",
      "Pesan di bawah ditulis apa adanya seperti di `moonloader.log`, jadi bisa dicari dengan kotak pencarian. " +
        "Urutannya dari yang paling sering: sebagian besar skrip yang mati berhenti di empat pesan pertama.") },
    { title: pick("Error list", "Daftar galat"), md: rows, rows: true },
  ];
}

function startPage() {
  const steps = lang === "id" ? [
    ["Siapkan game", "Pasang GTA SA-MP, MonetLoader, lalu klien SA-MP-nya di Android. Skrip ditaruh di folder `monetloader` pada penyimpanan bersama."],
    ["Tulis kerangka", "File `.lua` baru: direktif nama, `require`, lalu `main`. Tanpa `main` skrip tetap hidup hanya bila punya event."],
    ["Tunggu SA-MP", "`while not isSampAvailable() do wait(100) end` sebelum memakai fungsi `samp*`."],
    ["Pasang perintah", "`sampRegisterChatCommand('kerja', fungsi)` mendaftarkan perintah chat; argumennya masuk sebagai teks kedua."],
    ["Beri kabar", "`sampAddChatMessage` untuk pesan di chat, `printStringNow` untuk teks singkat di layar."],
    ["Uji di game", "Masuk server, ketik perintahnya, lihat `moonloader.log` bila tidak ada reaksi."],
    ["Rawat", "Pisahkan pekerjaan berjeda ke `lua_thread.create`, dan simpan pengaturan dengan `inicfg`."],
  ] : [
    ["Set up the game", "Install GTA SA-MP, MonetLoader, and the SA-MP client on Android. Scripts go in the `monetloader` folder on shared storage."],
    ["Write the skeleton", "A new `.lua` file: the name directive, `require`, then `main`. Without `main`, a script only stays alive if it has events."],
    ["Wait for SA-MP", "`while not isSampAvailable() do wait(100) end` before using any `samp*` functions."],
    ["Add a command", "`sampRegisterChatCommand('work', fn)` registers a chat command; its argument comes in as the second text value."],
    ["Say something", "`sampAddChatMessage` for chat messages, `printStringNow` for short text on screen."],
    ["Test in game", "Join a server, type the command, and check `moonloader.log` if nothing happens."],
    ["Keep it tidy", "Move delayed work into `lua_thread.create`, and save settings with `inicfg`."],
  ];
  const done = () => {
    try {
      return JSON.parse(localStorage.getItem("monet-start-done") || "[]");
    } catch {
      return [];
    }
  };
  const card = el("section");
  card.appendChild(el("h3", "", pick("Seven steps", "Tujuh langkah")));
  const list = el("ol", "steps");
  const state = done();
  steps.forEach(([title, text], i) => {
    const item = el("li");
    const check = el("button", "tick", String(i + 1));
    check.type = "button";
    check.setAttribute("aria-pressed", state.includes(i) ? "true" : "false");
    if (state.includes(i)) item.classList.add("done");
    check.addEventListener("click", () => {
      const on = !item.classList.contains("done");
      item.classList.toggle("done", on);
      check.setAttribute("aria-pressed", on ? "true" : "false");
      const now = done().filter((n) => n !== i);
      if (on) now.push(i);
      try {
        localStorage.setItem("monet-start-done", JSON.stringify(now));
      } catch {
        // storage can be refused; the tick still works for this session
      }
    });
    const head = el("p", "step-h");
    head.append(check, el("strong", "", title));
    item.append(head, el("p", "", text));
    list.appendChild(item);
  });
  card.appendChild(list);
  return cards({ md: pick(
    "This order follows how scripts run on Android: one file, `main` as the entry point, and SA-MP not necessarily ready when the script loads. You can mark each step done; the marks are saved in the browser, not in the script file.",
    "Urutan ini mengikuti cara skrip dijalankan di Android: satu file, `main` sebagai titik masuk, dan SA-MP yang belum tentu siap saat skrip dimuat. Setiap langkah bisa ditandai selesai; tandanya disimpan di browser, bukan di file skrip.") })
    .concat([card]);
}

// tabs, built once per language since titles are baked in
let pages = null;
let subs = null;
const cache = new Map();

function pageList() {
  if (pages) return pages;
  const api = groups.map((group) => {
    const n = data.filter((e) => group.mods.includes(e.m)).length;
    return {
      id: group.id, abbr: group.abbr, title: pick(...group.title), mods: group.mods,
      sub: pick(...group.sub) + " · " + n + pick(" entries", " entri"),
      build: () => listing(data.filter((e) => group.mods.includes(e.m)),
        pick(...group.title), pick(...group.intro)).flatMap(cards),
    };
  });
  api[0].parent = "opcode";

  const docs = db.docs.map((doc) => {
    const title = pick(doc.titleEn, doc.title);
    const words = title.split(/\s+/).filter(Boolean);
    return {
      id: doc.id, title, parent: "panduan",
      abbr: ((words[0] || "?")[0] + ((words[1] || words[0] || "?")[1] || "")).toUpperCase(),
      md: pick(doc.mdEn, doc.md),
      group: pick(doc.groupEn, doc.group) || pick("Basics", "Dasar"),
      build() { return cards({ title, md: this.md }); },
    };
  });
  const docGroups = [];
  for (const page of docs) {
    let group = docGroups.find((g) => g.name === page.group);
    if (!group) docGroups.push((group = { name: page.group, pages: [] }));
    group.pages.push(page);
  }

  const tally = new Map();
  for (const e of data) if (e.m === "opcode" && e.c) tally.set(e.c, (tally.get(e.c) || 0) + 1);
  const cats = [...tally.entries()]
    .filter(([key]) => db.cats[key])
    .sort((a, b) => b[1] - a[1])
    .map(([key, n]) => {
      const name = pick(db.cats[key].nEn, db.cats[key].n);
      return {
        id: "op-" + key, abbr: db.cats[key].abbr, title: name, sub: n + " opcodes", parent: "opcode",
        build: () => listing(data.filter((e) => e.m === "opcode" && e.c === key), name, pick(
          n + " opcodes that work on " + key + " objects, per the Sanny Builder Library. The opcode numbers and argument order match what's written there.",
          n + " opcode yang bekerja pada objek " + key + " menurut Sanny Builder Library. Nomor opcode dan urutan argumennya sama dengan yang tertulis di sana."),
          true).flatMap(cards),
      };
    });

  subs = {
    opcode: { pages: [api[0], ...cats] },
    panduan: { groups: docGroups },
  };
  pages = [
    { id: "indeks", abbr: "IX", title: pick("Documentation index", "Indeks dokumentasi"),
      sub: data.length + pick(" entries", " entri"), build: () => indexPage(api).flatMap(cards) },
    { id: "brangkas", abbr: "MU", title: pick("Starting from scratch", "Mulai dari nol"),
      sub: pick("Seven steps", "Tujuh langkah"), build: startPage },
    { id: "galat", abbr: "GA", title: pick("Errors and what causes them", "Galat dan penyebabnya"),
      sub: db.errors.length + pick(" messages", " pesan"), build: () => errorPage().flatMap(cards) },
    ...api,
    { id: "panduan", abbr: "PD", title: pick("Guides", "Panduan"),
      sub: docs.length + pick(" pages", " halaman"), guide: docs[0] },
    { id: "rpcapi", abbr: "RP", title: pick("Network events and RPC", "Event jaringan dan RPC"),
      build: () => rpcPage().flatMap(cards) },
    { id: "fa", abbr: "FA", title: "Font Awesome",
      sub: fa.pro.length + " regular, " + fa.solid.length + " solid", build: faPage },
  ];
  return pages;
}

function subPages(id) {
  const spec = subs && subs[id];
  if (!spec) return [];
  return spec.pages || spec.groups.flatMap((g) => g.pages);
}

function pageContent(page) {
  const real = page.guide || page;
  if (!cache.has(real.id)) cache.set(real.id, real.build());
  return cache.get(real.id);
}

function mountPanel() {
  const root = el("div");
  root.id = "monet";
  const bar = el("div", "bar");
  bar.setAttribute("role", "tablist");
  const subbar = el("div", "subbar");
  subbar.setAttribute("role", "tablist");
  subbar.hidden = true;
  const find = el("div", "find");
  const box = el("input");
  box.type = "search";
  box.placeholder = pick("Search cards and rows on this page", "Cari kartu dan baris di halaman ini");
  box.setAttribute("aria-label", pick("Search the docs", "Cari dokumentasi"));
  const tally = el("span", "count");
  const langBar = el("div", "lang");
  langBar.setAttribute("role", "group");
  langBar.setAttribute("aria-label", "Language / Bahasa");
  for (const code of ["en", "id"]) {
    const button = el("button", lang === code ? "on" : "", code.toUpperCase());
    button.type = "button";
    button.setAttribute("aria-pressed", lang === code ? "true" : "false");
    button.addEventListener("click", () => setLang(code, "panel"));
    langBar.appendChild(button);
  }
  find.append(box, tally, langBar);
  const head = el("div", "head");
  const body = el("div", "body");
  const empty = el("p", "empty", pick("No cards match. Clear the search box or tap All.",
    "Tidak ada kartu yang cocok. Hapus kata di kotak pencarian atau tekan Semua."));
  empty.hidden = true;
  const toast = el("div", "toast");
  toast.setAttribute("role", "status");
  toast.setAttribute("aria-live", "polite");
  const live = el("span", "sr");
  live.setAttribute("role", "status");
  live.setAttribute("aria-live", "polite");
  const fromSource = data.filter((e) => e.m !== "rpcnum" && e.m !== "packetnum").length;
  root.append(bar, subbar, find, head, body, toast, live, el("p", "credit", pick(
    data.length + " entries (" + fromSource + " from the MonetLoaderOSS 3.8.0 source, " +
      (data.length - fromSource) + " RPC and packet numbers). Font Awesome 6 Free icons (OFL 1.1). Glyphs come from fAwesome6.lua.",
    data.length + " entri (" + fromSource + " dari source MonetLoaderOSS 3.8.0, " +
      (data.length - fromSource) + " nomor RPC dan paket). Ikon Font Awesome 6 Free (OFL 1.1). Glif diambil dari fAwesome6.lua.")));

  const list = pageList();
  const pageOf = (id) => list.find((p) => p.id === id) || subPages("panduan").find((p) => p.id === id) || null;
  let current = null;
  let fillToken = 0;

  function copied(what, done) {
    const line = done
      ? pick(what + " copied", what + " tersalin")
      : pick("Copy failed. Select the text and copy it by hand.", "Gagal menyalin. Pilih teksnya lalu salin manual.");
    toast.textContent = line;
    toast.classList.toggle("on", !done);
    live.textContent = line;
  }

  function filter(text) {
    const needle = (text || "").trim().toLowerCase();
    let shownCards = 0;
    let shownRows = 0;
    let icons = 0;
    for (const card of body.querySelectorAll("section")) {
      if (card.dataset.fa && faLists) {
        const old = card.querySelector(".icons");
        if (old && old.dataset.needle !== needle) {
          old.replaceWith(faGrid(faLists[card.dataset.fa], needle, 400));
        }
        const hits = Number(card.querySelector(".icons").dataset.hits);
        card.hidden = hits === 0;
        if (!card.hidden) {
          shownCards++;
          icons += hits;
        }
        continue;
      }
      const hit = !needle || card.textContent.toLowerCase().includes(needle);
      card.hidden = !hit;
      if (hit) shownCards++;
      for (const key of card.querySelectorAll("h3.key")) {
        const block = [key];
        for (let next = key.nextElementSibling; next && !next.classList.contains("key"); next = next.nextElementSibling) {
          block.push(next);
        }
        const blockHit = needle && block.some((n) => n.textContent.toLowerCase().includes(needle));
        const paced = !needle && key.dataset.paced === "1";
        for (const node of block) node.hidden = needle ? !blockHit : paced;
        if (needle ? blockHit : !paced) shownRows++;
      }
    }
    for (const more of body.querySelectorAll(".more")) {
      if (!more.closest(".icons")) more.hidden = !!needle;
    }
    for (const group of body.querySelectorAll(":scope > div")) {
      group.hidden = !!needle && ![...group.querySelectorAll("section")].some((c) => !c.hidden);
    }
    const total = body.querySelectorAll("section").length;
    const extra = icons ? icons + pick(" icons", " ikon") : shownRows ? shownRows + pick(" rows", " baris") : "";
    tally.textContent = total
      ? shownCards + "/" + total + pick(" cards", " kartu") + (needle && extra ? ", " + extra : "")
      : "";
    empty.hidden = shownCards > 0 || !total;
  }

  function show(page) {
    fillToken++;
    current = page.id;
    if (page.id === "fa" || page.id === "*") {
      if (!faSheet) {
        faSheet = el("style");
        for (const style of ["solid", "regular"]) {
          faSheet.textContent += "@font-face{font-family:monet-fa-" + style +
            ";src:url(data:font/woff2;base64," + faFont[style] + ") format(\"woff2\");font-display:block}";
        }
        (document.head || document.documentElement).appendChild(faSheet);
      }
      faLists = faEntries();
    }
    body.innerHTML = "";
    if (page.id === "*") {
      const slots = [];
      for (const entry of list) {
        const entries = subs[entry.id]
          ? subPages(entry.id).filter((p) => p !== entry)
          : entry.build ? [entry] : [];
        for (const sub of entries) {
          const group = el("div");
          group.appendChild(el("h2", "", sub.title));
          const slot = el("div");
          group.appendChild(slot);
          body.appendChild(group);
          slots.push([slot, sub]);
        }
      }
      const token = fillToken;
      let at = 0;
      const fill = () => {
        if (token !== fillToken) return;
        for (const end = Math.min(slots.length, at + 2); at < end; at++) {
          for (const node of pageContent(slots[at][1])) slots[at][0].appendChild(node);
        }
        filter(box.value);
        if (at < slots.length) setTimeout(fill, 0);
      };
      fill();
    } else {
      const parts = pageContent(page);
      for (const node of parts) body.appendChild(node);
      if (!parts.length) body.appendChild(el("p", "empty", pick("Nothing here yet.", "Halaman ini belum ada isinya.")));
    }
    body.appendChild(empty);

    head.innerHTML = "";
    const crumb = el("p", "crumb");
    crumb.append(document.createTextNode(pick("Documentation", "Dokumentasi")),
      el("span", "sep", "/"), document.createTextNode(page.title));
    const heading = el("h2", "", page.title);
    if (page.sub) heading.appendChild(el("small", "", page.sub));
    head.append(crumb, heading);
    if (page.md) {
      const heads = [];
      const deeper = [];
      for (const line of page.md.split("\n")) {
        const hit = /^ {0,3}(#{2,3})\s+(.*?)\s*#*\s*$/.exec(line);
        if (hit) (hit[1].length === 2 ? heads : deeper).push(hit[2].replace(/[*_`~]/g, ""));
      }
      const toc = (heads.length >= 4 ? heads : deeper).slice(0, 40);
      if (toc.length >= 4) {
        const nav = el("nav", "toc");
        nav.setAttribute("aria-label", pick("Page contents", "Daftar isi halaman"));
        nav.appendChild(el("p", "toc-h", pick("On this page", "Di halaman ini")));
        const ul = el("ul");
        for (const text of toc) {
          const li = el("li");
          const link = el("span", "jump", text);
          link.dataset.href = "#" + slug(text);
          link.setAttribute("role", "link");
          link.tabIndex = 0;
          li.appendChild(link);
          ul.appendChild(li);
        }
        nav.appendChild(ul);
        head.appendChild(nav);
      }
    }
    box.value = "";
    filter("");
    if (root.parentNode && root.parentNode.scrollTop) root.parentNode.scrollTop = 0;

    const parent = page.parent || page.id;
    for (const button of bar.querySelectorAll("button")) {
      const on = button.dataset.id === parent;
      button.classList.toggle("on", on);
      button.setAttribute("aria-selected", on ? "true" : "false");
      if (on && button.scrollIntoView) button.scrollIntoView({ block: "nearest", inline: "nearest" });
    }
    subbar.innerHTML = "";
    subbar.hidden = !subs[parent];
    if (!subbar.hidden) {
      const chip = (target, active) => {
        const button = el("button", target.id === active ? "on" : "", target.title);
        button.type = "button";
        button.dataset.id = target.id;
        button.setAttribute("role", "tab");
        button.setAttribute("aria-selected", target.id === active ? "true" : "false");
        button.addEventListener("click", () => show(target.pages ? target.pages[0] : target));
        return button;
      };
      const row = (label, targets, active) => {
        const wrap = el("div", "subrow");
        if (label) wrap.appendChild(el("span", "sub-label", label));
        const rail = el("div", "rail");
        for (const target of targets) rail.appendChild(chip(target, active));
        wrap.appendChild(rail);
        subbar.appendChild(wrap);
      };
      const spec = subs[parent];
      if (spec.pages) {
        row("", spec.pages, page.id);
      } else {
        const at = spec.groups.find((g) => g.pages.some((p) => p.id === page.id)) || spec.groups[0];
        row(pick("Group", "Kelompok"),
          spec.groups.map((g) => ({ id: "__g-" + g.name, title: g.name, pages: g.pages })), "__g-" + at.name);
        row(pick("Page", "Halaman"), at.pages, page.id);
      }
      const on = subbar.querySelector("button.on");
      if (on && on.scrollIntoView) on.scrollIntoView({ block: "nearest", inline: "nearest" });
    }
    try {
      localStorage.setItem("monet-tab", current);
    } catch {
      // last tab just won't be remembered
    }
  }

  const tabs = [{ id: "*", abbr: "ALL", title: pick("All sections", "Semua bagian") }, ...list];
  for (const entry of tabs) {
    const button = el("button");
    button.type = "button";
    button.dataset.id = entry.id;
    button.setAttribute("role", "tab");
    button.title = entry.sub ? entry.title + " (" + entry.sub + ")" : entry.title;
    button.append(el("span", "abbr", entry.abbr),
      document.createTextNode(entry.id === "*" ? pick("All", "Semua") : entry.title));
    button.addEventListener("click", () => show(entry.guide || entry));
    bar.appendChild(button);
  }

  // swipe or alt+arrow moves between tabs; sub-tabbed tabs open on their guide
  function step(direction) {
    let at = tabs.findIndex((entry) => entry.id === current || (entry.guide && entry.guide.id === current));
    if (at < 0) at = 0;
    const next = tabs[Math.min(tabs.length - 1, Math.max(0, at + direction))];
    if (next) show(next.guide || next);
  }
  let touchStart = null;
  root.addEventListener("touchstart", (event) => {
    const rail = event.target.closest && event.target.closest(".bar, .subbar, .rail, input");
    const point = event.touches && event.touches.length === 1 && event.touches[0];
    touchStart = !rail && point ? { x: point.clientX, y: point.clientY, at: Date.now() } : null;
  }, { passive: true });
  root.addEventListener("touchend", (event) => {
    const point = event.changedTouches && event.changedTouches[0];
    if (!touchStart || !point) return;
    const dx = point.clientX - touchStart.x;
    const dy = point.clientY - touchStart.y;
    const elapsed = Date.now() - touchStart.at;
    touchStart = null;
    if (Math.abs(dx) >= 70 && Math.abs(dx) >= Math.abs(dy) * 1.4 && elapsed <= 900) step(dx < 0 ? 1 : -1);
  }, { passive: true });
  root.addEventListener("touchcancel", () => { touchStart = null; }, { passive: true });
  root.addEventListener("keydown", (event) => {
    if (!event.altKey || (event.key !== "ArrowLeft" && event.key !== "ArrowRight")) return;
    event.preventDefault();
    step(event.key === "ArrowRight" ? 1 : -1);
  });

  function follow(hash) {
    const id = decodeURIComponent(hash.replace(/^#/, ""));
    const target = id && pageOf(id);
    if (target) {
      show(target);
      return;
    }
    const node = id && body.querySelector('[id="' + id.replace(/["\\]/g, "") + '"]');
    if (node && node.scrollIntoView) node.scrollIntoView({ block: "start" });
  }

  body.addEventListener("click", (event) => {
    const target = event.target;
    const closest = (sel) => target.closest && target.closest(sel);
    const jump = closest(".jump[data-href^='#']");
    if (jump) return follow(jump.dataset.href);
    const out = closest(".out[data-href]");
    if (out) {
      try {
        window.acode.require("openUrl")(out.dataset.href);
      } catch {
        // no openUrl in this Acode; the link stays dead
      }
      return;
    }
    const more = closest(".icons .more");
    if (more) {
      const grid = more.parentNode;
      const section = grid.closest("section");
      const source = section && faLists && faLists[section.dataset.fa];
      if (source) {
        grid.replaceWith(faGrid(source, box.value.trim().toLowerCase(),
          grid.querySelectorAll(".ic").length + 400));
      }
      return;
    }
    const tile = closest(".ic");
    if (tile) {
      copyText(tile.dataset.copy).then((done) => {
        copied(tile.dataset.copy, done);
        if (!done) return;
        const code = tile.querySelector(".ic-code");
        if (code && !code.dataset.text) code.dataset.text = code.textContent;
        if (code) code.textContent = pick("copied", "tersalin");
        tile.classList.add("on");
        clearTimeout(tile.timer);
        tile.timer = setTimeout(() => {
          tile.classList.remove("on");
          if (code) code.textContent = code.dataset.text;
        }, 900);
      });
      return;
    }
    const copy = closest(".copy-button");
    if (copy) {
      const pre = copy.closest(".code").querySelector("pre");
      copyText(pre.textContent.replace(/\n+$/, ""))
        .then((done) => copied(pick("Code example", "Contoh kode"), done));
    }
  });
  body.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    const jump = event.target.closest && event.target.closest(".jump[data-href^='#']");
    if (!jump) return;
    event.preventDefault();
    follow(jump.dataset.href);
  });
  box.addEventListener("input", () => filter(box.value));

  let saved = null;
  try {
    saved = localStorage.getItem("monet-tab");
  } catch {
    // fresh start below
  }
  const restored = saved === "*" ? tabs[0] : saved && pageOf(saved);
  show(restored || list[0]);
  return root;
}

// Acode glue: editor hooks, plugin page, settings, side button.
const PLUGIN_ID = "com.monetloader.autocomplete";
let page = null;
let panel = null;
let side = null;
let view = null;
let box = null;
let timers = [];

// a reloaded plugin leaves its old hooks behind; only the newest copy answers
const session = {};
const mine = () => window.__monetOwner === session;

// acode.require throws for modules this Acode version doesn't have
function need(name) {
  try {
    return window.acode.require(name);
  } catch {
    return null;
  }
}

function ensureStyle() {
  if (document.getElementById("monet-css")) return;
  const sheet = el("style");
  sheet.id = "monet-css";
  sheet.textContent = css;
  (document.head || document.documentElement).appendChild(sheet);
}

function setLang(code, redraw) {
  if (lang === code && redraw) return;
  lang = code === "id" ? "id" : "en";
  try {
    localStorage.setItem("monet-lang", lang);
  } catch {
    // setting still applies for this session
  }
  pages = null;
  subs = null;
  cache.clear();
  panel = null;
  saveSettings();
  sideButton(true);
  if (redraw === "panel") showPanel();
  else if (redraw === "home") home();
}

function saveSettings() {
  const store = need("settings");
  if (!store) return;
  store.value[PLUGIN_ID] = { enabled, minChars, maxShown, lang };
  if (store.update) store.update();
}

function closeTip(host) {
  const target = host || view;
  const close = cm && cm.view && cm.view.closeHoverTooltips;
  if (!close || !target) return;
  try {
    target.dispatch({ effects: close });
  } catch {
    if (target === view) view = null;
  }
}

// Acode swaps in a fresh editor state when a file loads or its mode changes,
// and anything appended to the old state is gone with it. So this runs again
// on every editor event and right before typing, and does nothing when the
// current state already has the extensions.
function attach() {
  const manager = window.editorManager;
  if (!manager) return;
  if (!cm) {
    cm = need("codemirror") || {
      state: need("@codemirror/state"),
      view: need("@codemirror/view"),
      autocomplete: need("@codemirror/autocomplete"),
      lint: need("@codemirror/lint"),
    };
  }
  if (!cm.state || !cm.view) return;
  // kept on window so a plugin reload reuses the same compartment and can
  // replace the old copy's extensions instead of stacking a second set
  if (!box) box = window.__monetBox || (window.__monetBox = new cm.state.Compartment());
  const panes = (manager.panes || []).map((pane) => pane && pane.editor).filter(Boolean);
  for (const live of new Set([...panes, manager.editor].filter(Boolean))) {
    if (!live.state || !live.dispatch || box.get(live.state) === extensions()) continue;
    view = live;
    ensureStyle();
    try {
      live.dispatch({ effects: box.get(live.state) === undefined
        ? cm.state.StateEffect.appendConfig.of(box.of(extensions()))
        : box.reconfigure(extensions()) });
      attached = true;
    } catch (error) {
      lastError = String(error && error.message || error);
      continue;
    }
    // keep the file's saved state in sync, or the next switch restores the
    // state from before this dispatch and the extensions vanish again
    const pane = live.__editorPane || (manager.panes || []).find((p) => p && p.editor === live);
    const file = (pane && pane.activeFile) || (manager.editor === live ? manager.activeFile : null);
    if (file && file.type === "editor") file.session = live.state;
  }
}

// This has to be one stable function. CodeMirror tells sources apart by
// identity, and languageData callbacks run again on every state change, so a
// fresh inline function each time looks like a brand new source: the old
// query never settles, it just re-runs forever and no popup ever opens.
function completionSource(context) {
  if (!mine()) return null;
  let result = null;
  try {
    result = complete(context.state.doc.toString(), context.pos, context.explicit);
  } catch (error) {
    lastError = String(error && error.message || error);
    return null;
  }
  // filter off: complete() already ranked these, and CodeMirror's own matcher
  // would drop the substring and camelCase hits
  return result && { from: result.from, filter: false, options: result.options };
}

let ext = null;
let kick = null;

function extensions() {
  if (ext) return ext;
  const { EditorState } = cm.state;
  const list = [EditorState.languageData.of(() => [{ autocomplete: completionSource }])];

  // Acode only opens suggestions while typing when its own Live
  // autocompletion setting is on. This plugin has its own on/off switch, so
  // ask for the popup directly instead of depending on that setting.
  if (cm.autocomplete && cm.autocomplete.startCompletion && cm.view.EditorView) {
    list.push(cm.view.EditorView.updateListener.of((update) => {
      if (!enabled || !mine() || !update.docChanged) return;
      if (!update.transactions.some((tr) => tr.isUserEvent("input"))) return;
      clearTimeout(kick);
      kick = setTimeout(() => {
        if (!mine() || cm.autocomplete.completionStatus(update.view.state)) return;
        const pos = update.view.state.selection.main.head;
        const ctx = context(update.view.state.doc.toString(), pos);
        if (ctx.kind === "comment" || ctx.kind === "string") return;
        if (ctx.kind === "global" && ctx.prefix.length < minChars) return;
        cm.autocomplete.startCompletion(update.view);
      }, 150);
    }));
  }

  if (cm.view.hoverTooltip) {
    list.push(cm.view.hoverTooltip((target, pos, side) => {
      if (!mine()) return null;
      const word = target.state.wordAt(pos);
      if (!word || (word.from === pos && side < 0) || (word.to === pos && side > 0)) return null;
      if (inString(target.state.doc.toString(), word.from)) return null;
      const head = target.state.sliceDoc(Math.max(0, word.from - 60), word.to);
      const chain = /[A-Za-z_]\w*(?:\.[A-Za-z_]\w*)*/g.exec(head);
      const entry = lookup((chain && chain[0]) || target.state.sliceDoc(word.from, word.to));
      if (!entry) return null;
      return {
        pos: word.from,
        end: Math.max(word.to, pos + 1),
        above: true,
        hideOnChange: true,
        create(self) {
          const box = el("div", "monet-hover");
          box.appendChild(describe(entry));
          // touch screens never send mouseleave, so close on any tap or key
          const shut = () => closeTip(self);
          document.addEventListener("pointerdown", shut, true);
          document.addEventListener("keydown", shut, true);
          window.addEventListener("scroll", shut, { capture: true, passive: true });
          return {
            dom: box,
            destroy() {
              document.removeEventListener("pointerdown", shut, true);
              document.removeEventListener("keydown", shut, true);
              window.removeEventListener("scroll", shut, { capture: true, passive: true });
            },
          };
        },
      };
    }));
  }

  if (cm.lint && cm.lint.linter) {
    list.push(cm.lint.linter((self) => {
      if (!mine() || self.state.doc.length > 60000) return [];
      const doc = self.state.doc;
      const found = [];
      const lines = doc.toString().split("\n");
      for (let i = 0; i < lines.length && found.length < 20; i++) {
        if (lines[i].length < 6 || /^\s*--/.test(lines[i])) continue;
        let at = 0;
        for (const name of lines[i].match(/[A-Za-z_]\w*(?:\.[A-Za-z_]\w*)*/g) || []) {
          at = lines[i].indexOf(name, at);
          const known = lookup(name) || rank[name];
          if ((name.length >= 6 || name.includes(".")) && !known && !inString(lines[i], at)) {
            const fix = typo(name);
            if (fix) found.push({ line: i, at, name, fix });
          }
          at += name.length;
        }
      }
      return found.map((f) => {
        const from = doc.line(f.line + 1).from + f.at;
        return {
          from,
          to: from + f.name.length,
          severity: "warning",
          message: pick(f.name + " isn't in the MonetLoader data. Did you mean " + f.fix + "?",
            f.name + " tidak ada di data Monetloader. Mungkin " + f.fix + "?"),
          actions: [{
            name: pick("Change to " + f.fix, "Ganti ke " + f.fix),
            apply(target, a, b) {
              target.dispatch({ changes: { from: a, to: b, insert: f.fix } });
            },
          }],
        };
      });
    }));
  }

  ext = list;
  return ext;
}

// the state swap can land a beat after the event, so check again shortly after
function reattach() {
  if (!mine()) return;
  attach();
  for (const ms of [50, 250]) {
    clearTimeout(timers[ms]);
    timers[ms] = setTimeout(() => mine() && attach(), ms);
  }
}

function showPanel() {
  closeTip();
  if (!page) return;
  if (!panel) {
    panel = el("div");
    panel.appendChild(mountPanel());
  }
  const host = page.body || page;
  host.innerHTML = "";
  host.appendChild(panel);
  ensureStyle();
  if (page.show) page.show();
}

function home() {
  if (!page) return;
  ensureStyle();
  const wrap = el("div", "home");
  const title = el("p");
  title.append(el("b", null, "Monetloader AutoComplete"), document.createTextNode(pick(
    ". " + data.length + " entries from the MonetLoaderOSS 3.8.0 source, and the guides are written from that same source.",
    ". " + data.length + " entri dari source MonetLoaderOSS 3.8.0, dan panduannya ditulis dari source yang sama.")));
  const list = el("ul");
  for (const line of [
    pick("Completions while you type: opcode functions, samp* functions, members of imgui., sampfuncs., sampev., and library names inside require(\"...\").",
      "Saran saat ngetik: fungsi opcode, fungsi samp*, anggota imgui., sampfuncs., sampev., dan nama pustaka di dalam require(\"...\")."),
    pick("Tooltips when you hold a name, plus markers for names that aren't in the data.",
      "Tooltip waktu nama ditahan, plus penanda buat nama yang nggak ada di data."),
    pick("The API index by group, RPC numbers, and guides by topic are in the docs panel.",
      "Indeks API per kelompok, nomor RPC, dan panduan per topik ada di panel dokumentasi."),
  ]) list.appendChild(el("li", null, line));

  const langBar = el("div");
  langBar.style.cssText = "display:flex;gap:6px;margin:10px 0";
  langBar.setAttribute("role", "group");
  langBar.setAttribute("aria-label", "Language / Bahasa");
  for (const [code, label] of [["en", "English"], ["id", "Indonesia"]]) {
    const button = el("button", "open", label);
    button.type = "button";
    button.setAttribute("aria-pressed", lang === code ? "true" : "false");
    if (lang === code) button.style.fontWeight = "700";
    button.addEventListener("click", () => setLang(code, "home"));
    langBar.appendChild(button);
  }
  const open = el("button", "open", pick("Open the docs", "Buka dokumentasi"));
  open.type = "button";
  open.addEventListener("click", showPanel);
  attach();
  const store = need("settings");
  const app = (store && store.value) || {};
  const yes = pick("on", "menyala");
  const no = pick("off", "mati");
  const status = el("ul");
  for (const line of [
    pick("Suggestions: ", "Saran: ") + (enabled ? yes : no) +
      pick(", from ", ", mulai ") + minChars + pick(" letter(s)", " huruf"),
    pick("Editor hook: ", "Hook editor: ") + (attached
      ? pick("attached", "terpasang") : pick("not attached yet, open a file", "belum terpasang, buka file dulu")),
    "Acode Live autocompletion: " + (app.liveAutoCompletion === false ? no : yes) +
      ", Language completion: " + (app.languageCompletion === false ? no : yes),
    ...(app.languageCompletion === false ? [pick(
      "Language completion is off, and Acode then skips plugin suggestions entirely. Turn it on in Settings, Editor settings.",
      "Language completion mati, dan Acode jadi melewati saran dari plugin sama sekali. Nyalakan di Settings, Editor settings.")] : []),
    ...(lastError ? [pick("Last error: ", "Galat terakhir: ") + lastError] : []),
  ]) status.appendChild(el("li", null, line));
  if (!enabled) {
    const turnOn = el("button", "open", pick("Turn suggestions on", "Nyalakan saran"));
    turnOn.type = "button";
    turnOn.addEventListener("click", () => { save("enabled", true); home(); });
    wrap.appendChild(turnOn);
  }
  wrap.append(title, list, langBar, open, status,
    el("p", "fine", pick("Data from the GPL-3.0 source (MonetLoaderOSS).",
      "Data dari source GPL-3.0 (MonetLoaderOSS).")));
  const host = page.body || page;
  host.innerHTML = "";
  host.appendChild(wrap);
}

// sideButton only exists in newer Acode, so the side button is a bonus
function sideButton(recreate) {
  if (side && recreate) {
    try {
      side.hide();
    } catch {
      // already gone
    }
    side = null;
  }
  if (side) {
    side.show();
    return;
  }
  const make = need("sideButton");
  if (typeof make !== "function") return;
  if (window.acode.addIcon) {
    window.acode.addIcon("monet-docs", "data:image/svg+xml," + encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#fff" ' +
      'stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H11v16H5.5A1.5 ' +
      '1.5 0 0 1 4 18.5Z"/><path d="M11 4h7.5A1.5 1.5 0 0 1 20 5.5v13a1.5 1.5 0 0 1-1.5 1.5H11"/><path d="M14.5 9h2.5"/>' +
      '<path d="M14.5 12h2.5"/><path d="M14.5 15h2.5"/></svg>'), { monochrome: true });
  }
  side = make({ text: pick("Documentation", "Dokumentasi"), icon: "monet-docs", onclick: showPanel });
  side.show();
}

// settings labels are static in Acode, so they carry both languages
const settings = [
  { key: "lang", text: "Language / Bahasa (en/id)", prompt: "en", value: "en" },
  { key: "enabled", text: "Suggestions while typing / Saran saat ngetik", checkbox: true, value: true },
  { key: "minChars", text: "Minimum letters before suggestions / Huruf minimal sebelum saran muncul", prompt: "1", promptType: "number", value: 1 },
  { key: "maxShown", text: "Max suggestions shown / Saran maksimal yang ditampilkan", prompt: "60", promptType: "number", value: 60 },
];

function save(key, value) {
  if (key === "lang") {
    setLang(String(value || "en").trim().toLowerCase(), "home");
    return;
  }
  if (key === "enabled") enabled = !!value;
  else {
    const n = parseInt(value, 10);
    // caps keep the suggestion list light on a phone
    if (n > 0) {
      if (key === "minChars") minChars = Math.min(n, 3);
      if (key === "maxShown") maxShown = Math.min(n, 200);
    }
  }
  saveSettings();
}

function start(host) {
  page = host || null;
  window.__monetOwner = session;
  const store = need("settings");
  const saved = store && store.value && store.value[PLUGIN_ID];
  let stored = null;
  try {
    stored = localStorage.getItem("monet-lang");
  } catch {
    // English default below
  }
  lang = (saved && saved.lang) || stored || "en";
  if (lang !== "id") lang = "en";
  if (saved) {
    if (typeof saved.enabled === "boolean") enabled = saved.enabled;
    if (saved.minChars > 0) minChars = Math.min(saved.minChars, 3);
    if (saved.maxShown > 0) maxShown = saved.maxShown;
  }
  reattach();
  for (const ms of [600, 1400, 3000, 6000]) setTimeout(() => mine() && attach(), ms);
  try { sideButton(); } catch { /* bonus button only */ }
  try {
    const commands = need("commands");
    if (commands && commands.addCommand) {
      commands.addCommand({
        name: "monetloader.showSuggestions",
        description: "MonetLoader: show suggestions",
        exec: () => {
          attach();
          const live = window.editorManager && window.editorManager.editor;
          if (live && cm && cm.autocomplete) cm.autocomplete.startCompletion(live);
          return true;
        },
      });
      commands.addCommand({
        name: "monetloader.openDocs",
        description: "MonetLoader: open docs",
        exec: () => { showPanel(); return true; },
      });
    }
  } catch { /* command palette is a bonus too */ }
  const manager = window.editorManager;
  if (manager && manager.on) {
    for (const name of ["switch-file", "file-loaded", "new-file", "rename-file",
      "editor-state-changed", "update:read-only"]) {
      manager.on(name, reattach);
    }
  }
  // last chance before a keystroke lands in a state that lost the extensions
  for (const name of ["focusin", "pointerdown", "beforeinput"]) {
    document.addEventListener(name, reattach, true);
  }
  try { home(); } catch { /* page is a bonus too */ }
}

function stop() {
  if (window.__monetOwner === session) window.__monetOwner = null;
  try {
    const commands = need("commands");
    if (commands && commands.removeCommand) {
      commands.removeCommand("monetloader.showSuggestions");
      commands.removeCommand("monetloader.openDocs");
    }
  } catch { /* already gone */ }
  if (side) {
    try {
      side.hide();
    } catch {
      // already gone
    }
    side = null;
  }
  for (const name of ["focusin", "pointerdown", "beforeinput"]) {
    document.removeEventListener(name, reattach, true);
  }
  for (const timer of timers) clearTimeout(timer);
  timers = [];
  closeTip();
  view = null;
  const manager = window.editorManager;
  if (manager && manager.off) {
    for (const name of ["switch-file", "file-loaded", "new-file", "rename-file",
      "editor-state-changed", "update:read-only"]) {
      manager.off(name, reattach);
    }
  }
  if (box && manager) {
    const panes = (manager.panes || []).map((pane) => pane && pane.editor).filter(Boolean);
    for (const live of new Set([...panes, manager.editor].filter(Boolean))) {
      try {
        if (live.state && box.get(live.state) !== undefined) {
          live.dispatch({ effects: box.reconfigure([]) });
        }
      } catch {
        // pane already gone
      }
    }
    for (const file of manager.files || []) {
      const state = file && file.session && (file.session.__rawState || file.session);
      if (state && state.update && box.get(state) !== undefined) {
        file.session = state.update({ effects: box.reconfigure([]) }).state;
      }
    }
  }
  const host = page && (page.body || page);
  if (host) host.innerHTML = "";
  if (faSheet) faSheet.remove();
  faSheet = null;
  const sheet = document.getElementById("monet-css");
  if (sheet) sheet.remove();
  page = null;
  panel = null;
}

if (window.acode) {
  window.acode.setPluginInit(PLUGIN_ID, (baseUrl, $page) => start($page), { list: settings, cb: save });
  window.acode.setPluginUnmount(PLUGIN_ID, stop);
}
