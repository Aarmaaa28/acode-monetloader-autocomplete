

const esc = (text) => String(text).replace(/[&<>"]/g, (ch) =>
  ch === "&" ? "&amp;" : ch === "<" ? "&lt;" : ch === ">" ? "&gt;" : "&quot;");

const slug = (text) =>
  String(text).toLowerCase().replace(/[^\w\s-]/g, "").trim().replace(/[\s_]+/g, "-").replace(/-+/g, "-").slice(0, 60) || "bagian";

function heading(ctx, level, text) {
  let id = slug(text.replace(/<[^>]+>/g, "").replace(/&[a-z]+;/gi, " ").trim());
  const seen = ctx.ids.get(id) || 0;
  ctx.ids.set(id, seen + 1);
  if (seen) id += "-" + (seen + 1);
  return "<h" + level + ' id="' + esc(id) + '">' + text + "</h" + level + ">";
}

function emphasis(text) {
  let s = text;
  s = s.replace(/\*\*\*(\S(?:.*?\S)?)\*\*\*/g, "<strong><em>$1</em></strong>");
  s = s.replace(/\*\*(\S(?:.*?\S)?)\*\*/g, "<strong>$1</strong>");
  s = s.replace(/__(\S(?:.*?\S)?)__/g, "<strong>$1</strong>");
  s = s.replace(/(^|[\s(])\*(\S(?:.*?\S)?)\*(?=[\s).,;:!?]|$)/g, "$1<em>$2</em>");
  s = s.replace(/(^|[\s(])_(\S(?:.*?\S)?)_(?=[\s).,;:!?]|$)/g, "$1<em>$2</em>");
  s = s.replace(/~~(\S(?:.*?\S)?)~~/g, "<del>$1</del>");
  s = s.replace(/==(\S(?:.*?\S)?)==/g, "<mark>$1</mark>");
  return s;
}

function anchor(label, href, title) {
  const attr = title ? ' title="' + esc(title) + '"' : "";
  const safe = href.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const link = href.charAt(0) === "#" ? "jump" : "out";
  return '<span class="' + link + '" data-href="' + safe + '"' + attr + ">" + label + "</span>";
}

function inline(src, ctx) {
  const slots = [];
  let s = String(src);
  const hold = (html) => {
    slots.push(html);
    return "\u0000" + (slots.length - 1) + "\u0000";
  };

  s = s.replace(/`+([^`]+?)`+/g, (all, code) => hold("<code>" + esc(code) + "</code>"));
  s = s.replace(/!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)/g, (all, alt, url, title) => {
    if (!/^(https?:|mailto:|#|\/|\.)/i.test(url)) return hold(esc(alt));
    return hold('<img src="' + esc(url) + '" alt="' + esc(alt) + '"' + (title ? ' title="' + esc(title) + '"' : "") + " loading=\"lazy\">");
  });
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)/g, (all, label, href, title) =>
    hold(anchor(emphasis(esc(label)), href, title)));
  s = s.replace(/\[([^\]]+)\]\[([^\]]*)\]/g, (all, label, key) => {
    const target = ctx.links.get((key || label).toLowerCase());
    return target ? hold(anchor(emphasis(esc(label)), target.href, target.title)) : all;
  });
  s = s.replace(/<(https?:[^>\s]+)>/g, (all, url) =>
    hold('<span class="out" data-href="' + esc(url) + '">' + esc(url) + "</span>"));
  s = s.replace(/<([\w.+-]+@[\w-]+\.[\w.-]+)>/g, (all, mail) =>
    hold('<span class="out" data-href="mailto:' + esc(mail) + '">' + esc(mail) + "</span>"));
  s = s.replace(/<[^>]+>/g, (tag) => (/^<\/?(b|i|s|u|del|em|strong|code|kbd|sup|sub|mark|small|br|span|abbr)[\s/>]/i.test(tag)
    ? hold(tag.replace(/ on\w+="[^"]*"/gi, "")) : "\u0002" + tag.slice(1)));

  // urutannya penting: esc() dulu, emphasis setelahnya, potongan hold() ditempel terakhir
  s = s.replace(/\u0000(\d+)\u0000/g, (all, i) => "\u0001" + i + "\u0001");
  s = esc(s);
  s = emphasis(s);
  s = s.replace(/\\([\\`*_{}[\]()#+.\-!>~|])/g, "$1");
  s = s.replace(/ {2,}\n/g, "<br>\n");
  s = s.replace(/\u0002/g, "&lt;");
  return s.replace(/\u0001(\d+)\u0001/g, (all, i) => slots[Number(i)]);
}

const FENCE = /^ {0,3}(`{3,}|~{3,})\s*([^\s`]*)\s*$/;
const HEADING = /^ {0,3}(#{1,6})\s+(.*?)\s*#*\s*$/;
const HR = /^ {0,3}((\*\s*){3,}|(-\s*){3,}|(_\s*){3,})$/;
const QUOTE = /^ {0,3}> ?/;
const BULLET = /^( {0,3})([-*+]) +(.*)$/;
const ORDERED = /^( {0,3})(\d{1,9})[.)] +(.*)$/;

const indentOf = (line) => {
  let n = 0;
  for (const ch of line) {
    if (ch === " ") n++;
    else if (ch === "\t") n += 4;
    else break;
  }
  return n;
};

function tableRow(line) {
  const cells = [];
  let cell = "";
  let code = 0;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === "\\" && line[i + 1] === "|") { cell += "|"; i++; continue; }
    if (ch === "`") code = code ? 0 : 1;
    if (ch === "|" && !code) { cells.push(cell); cell = ""; continue; }
    cell += ch;
  }
  cells.push(cell);
  if (cells.length && !cells[0].trim()) cells.shift();
  if (cells.length && !cells[cells.length - 1].trim()) cells.pop();
  return cells.map((cell) => cell.trim());
}

const SEPARATOR = /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/;

function list(lines, start, ctx) {
  const first = lines[start];
  const ordered = ORDERED.test(first);
  const match = (ordered ? ORDERED : BULLET).exec(first);
  const baseIndent = indentOf(first);
  const items = [];
  let i = start;
  let loose = false;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) {

      const next = lines[i + 1];
      if (next && (ordered ? ORDERED.test(next) : BULLET.test(next)) && indentOf(next) <= baseIndent + 1) {
        loose = true;
        i++;
        continue;
      }
      break;
    }
    const head = (ordered ? ORDERED : BULLET).exec(line);
    const indent = indentOf(line);
    if (head && indent <= baseIndent + 1) {
      let body = head[3];
      let task = "";
      const check = /^\[([ xX])\] +(.*)$/.exec(body);
      if (check) {
        task = check[1] === " " ? '<input type="checkbox" disabled>' : '<input type="checkbox" disabled checked>';
        body = check[2];
      }
      items.push({ body, task, rest: [] });
      i++;
      continue;
    }
    if (!items.length || indent <= baseIndent) break;

    const cut = Math.min(indent, baseIndent + 2);
    items.at(-1).rest.push(line.slice(cut));
    i++;
  }
  const tag = ordered ? "ol" : "ul";
  const attrs = ordered && match[2] !== "1" ? ' start="' + match[2] + '"' : "";
  const out = items.map((item) => {
    const inner = item.rest.length ? item.rest.join("\n") : "";
    const body = inline(item.body, ctx) + (inner ? blocks(inner, ctx) : "");
    return "<li>" + item.task + body + "</li>";
  });
  return { html: "<" + tag + attrs + (loose ? ' class="loose"' : "") + ">\n" + out.join("\n") + "\n</" + tag + ">", next: i };
}

function table(lines, start, ctx) {
  const head = tableRow(lines[start]);
  const align = tableRow(lines[start + 1]).map((cell) => {
    const left = cell.startsWith(":");
    const right = cell.endsWith(":");
    return right && left ? "center" : right ? "right" : left ? "left" : "";
  });
  const rows = [];
  let i = start + 2;
  while (i < lines.length && lines[i].trim() && lines[i].includes("|")) {
    rows.push(tableRow(lines[i]));
    i++;
  }
  const cell = (tag, text, index) =>
    "<" + tag + (align[index] ? ' style="text-align:' + align[index] + '"' : "") + ">" + inline(text, ctx) + "</" + tag + ">";
  const thead = "<thead>\n<tr>" + head.map((c, n) => cell("th", c, n)).join("") + "</tr>\n</thead>";
  const tbody = rows.length
    ? "\n<tbody>\n" + rows.map((row) => "<tr>" + head.map((c, n) => cell("td", row[n] || "", n)).join("") + "</tr>").join("\n") + "\n</tbody>"
    : "";
  return { html: "<table>\n" + thead + tbody + "\n</table>", next: i };
}

function blocks(src, ctx) {
  const lines = String(src).replace(/\r\n?/g, "\n").split("\n");
  const out = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i++; continue; }

    if (FENCE.test(line)) {
      const mark = FENCE.exec(line);
      const fence = mark[1];
      const lang = mark[2];
      const body = [];
      i++;
      while (i < lines.length && !new RegExp("^ {0,3}" + fence[0] + "{" + fence.length + ",}\\s*$").test(lines[i])) {
        body.push(lines[i]);
        i++;
      }
      i++;
      out.push("<pre><code" + (lang ? ' class="language-' + esc(lang) + '"' : "") + ">" + esc(body.join("\n")) + "</code></pre>");
      continue;
    }

    if (HEADING.test(line)) {
      const mark = HEADING.exec(line);
      out.push(heading(ctx, mark[1].length, inline(mark[2], ctx)));
      i++;
      continue;
    }

    if (i + 1 < lines.length && line.trim() && /^ {0,3}(=+|-+)\s*$/.test(lines[i + 1]) && !BULLET.test(line)) {
      const level = lines[i + 1].trim()[0] === "=" ? 1 : 2;
      out.push(heading(ctx, level, inline(line.trim(), ctx)));
      i += 2;
      continue;
    }

    if (HR.test(line)) { out.push("<hr>"); i++; continue; }

    if (QUOTE.test(line)) {
      const body = [];
      while (i < lines.length && (QUOTE.test(lines[i]) || (lines[i].trim() && body.length))) {
        body.push(lines[i].replace(QUOTE, ""));
        i++;
      }
      out.push("<blockquote>\n" + blocks(body.join("\n"), ctx) + "\n</blockquote>");
      continue;
    }

    if (line.includes("|") && i + 1 < lines.length && SEPARATOR.test(lines[i + 1])) {
      const made = table(lines, i, ctx);
      out.push(made.html);
      i = made.next;
      continue;
    }

    if (BULLET.test(line) || ORDERED.test(line)) {
      const made = list(lines, i, ctx);
      out.push(made.html);
      i = made.next;
      continue;
    }

    const para = [];
    while (i < lines.length && lines[i].trim()) {
      const next = lines[i + 1];
      if (para.length && (FENCE.test(lines[i]) || HEADING.test(lines[i]) || HR.test(lines[i]) ||
        BULLET.test(lines[i]) || ORDERED.test(lines[i]) || QUOTE.test(lines[i]))) break;
      if (para.length && next && SEPARATOR.test(next) && lines[i].includes("|")) break;
      para.push(lines[i]);
      i++;
    }
    const text = para.map((p) => p.replace(/^\s+/, "")).join("\n");
    out.push("<p>" + inline(text, ctx) + "</p>");
  }
  return out.join("\n");
}

export function text(markdown) {
  return render(markdown || "")
    .replace(/<br\s*\/?>/g, "\n")
    .replace(/<\/(p|h[1-6]|li|pre|blockquote|div)>/g, "\n")
    .replace(/<li[^>]*>/g, "- ")
    .replace(/<h[1-6][^>]*>/g, "")
    .replace(/<[^>]+>/g, "")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}

export function render(markdown) {
  const ctx = { ids: new Map(), links: new Map() };
  const text = String(markdown || "");

  const body = text.replace(/^ {0,3}\[([^\]]+)\]:\s*(\S+)(?:\s+"([^"]*)")?\s*$/gm, (all, id, href, title) => {
    ctx.links.set(id.toLowerCase(), { href, title });
    return "";
  });
  return blocks(body, ctx);
}

