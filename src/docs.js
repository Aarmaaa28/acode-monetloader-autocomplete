import { CATS, DATA, DOCS, ERRORS, FADATA, FAFONT, desc, el, esc, lang, pick, setLang, t } from "./core.js";
import { render, text as plain } from "./markdown.js";

const GROUPS = [
  { id: "opcode", abbr: "OP", mods: ["opcode"],
    title: { en: "Game opcodes", id: "Opcode game" },
    sub: { en: "One SCM opcode per function", id: "Pembungkus satu opcode SCM" },
    intro: {
      en: "Every function wraps one SCM opcode from `cpp/script/opcodes.cpp`. The number is in the Opcode column in hex, and the argument order follows the original opcode, so the Sanny Builder docs work with the same function names. Arguments marked `int` in the signature still take plain decimal numbers.",
      id: "Setiap fungsi membungkus satu opcode SCM dari `cpp/script/opcodes.cpp`. Nomornya ada di kolom Opcode dalam heksadesimal, dan urutan argumennya mengikuti opcode asli, jadi dokumentasi Sanny Builder bisa dipakai dengan nama fungsi yang sama. Argumen bertanda `int` di signature tetap menerima angka desimal biasa.",
    } },
  { id: "sampapi", abbr: "SA", mods: ["samp", "raknet"],
    title: { en: "SA-MP functions", id: "Fungsi SA-MP" },
    sub: { en: "samp*, raknet*, and sampfuncs constants", id: "samp*, raknet*, dan konstanta sampfuncs" },
    intro: {
      en: "The `samp*` functions are registered straight from `cpp/script/luafuncs.cpp` and `cpp/script/script_manager.cpp`, no SAMPFUNCS involved, and `raknet*` wraps RakNet bitstreams. This group has no opcode numbers, and none of it works until `isSampAvailable()` returns true.",
      id: "Fungsi `samp*` didaftarkan langsung dari `cpp/script/luafuncs.cpp` dan `cpp/script/script_manager.cpp`, tanpa SAMPFUNCS, dan `raknet*` membungkus bitstream RakNet. Tidak ada nomor opcode untuk kelompok ini, dan semuanya hanya hidup setelah `isSampAvailable()` bernilai benar.",
    } },
  { id: "imguiapi", abbr: "IM", mods: ["mimgui"],
    title: { en: "mimgui interface", id: "Antarmuka mimgui" },
    sub: { en: "Members of the imgui module", id: "Anggota modul imgui" },
    intro: {
      en: "Members of the `imgui` module from `dist/lib/mimgui/`, built on Dear ImGui 1.72. That version has no `BeginTable`, `BeginDisabled`, or `TableSetupColumn` yet; layouts are done with `Columns` or `SameLine`. Sizes are always multiplied by `MONET_DPI_SCALE`.",
      id: "Anggota modul `imgui` dari `dist/lib/mimgui/`, dibangun di atas Dear ImGui 1.72. Versi itu belum punya `BeginTable`, `BeginDisabled`, dan `TableSetupColumn`; tata letak dibuat dengan `Columns` atau `SameLine`. Ukuran selalu dikalikan `MONET_DPI_SCALE`.",
    } },
  { id: "libapi", abbr: "LB", mods: ["lib", "module"],
    title: { en: "dist/lib libraries", id: "Pustaka dist/lib" },
    sub: { en: "Modules and their members", id: "Modul dan anggotanya" },
    intro: {
      en: "Modules you can load with `require` from the `lib` folder, plus each module's members: `requests`, `socket`, `copas`, `ltn12`, `memory`, `encoding`, `inicfg`, `cjson`, and the rest. Dotted names like `socket.http` are called as one piece.",
      id: "Modul yang bisa dimuat dengan `require` dari folder `lib`, dan anggota tiap modul: `requests`, `socket`, `copas`, `ltn12`, `memory`, `encoding`, `inicfg`, `cjson`, dan sisanya. Nama bertitik seperti `socket.http` dipanggil utuh.",
    } },
  { id: "widgetapi", abbr: "WG", mods: ["widget"],
    title: { en: "Widgets and touch", id: "Widget dan sentuhan" },
    sub: { en: "WIDGET_ constants from widgets.lua", id: "Konstanta WIDGET_ dari widgets.lua" },
    intro: {
      en: "The `WIDGET_*` constants from `dist/lib/widgets.lua`, for the game's built-in touch buttons. Use them with `isWidgetPressed` and `isWidgetPressedEx`. A widget that isn't on screen always returns false.",
      id: "Konstanta `WIDGET_*` dari `dist/lib/widgets.lua` untuk tombol sentuh bawaan game. Dipakai bersama `isWidgetPressed` dan `isWidgetPressedEx`; widget yang tidak sedang tampil selalu mengembalikan nilai salah.",
    } },
  { id: "eventapi", abbr: "EV", mods: ["samp.events"],
    title: { en: "samp.events events", id: "Event samp.events" },
    sub: { en: "SAMP.Lua hooks", id: "Hook SAMP.Lua" },
    intro: {
      en: "Fields of the `samp.events` table from `dist/lib/samp/events.lua`. Each event gets arguments matching the typed list below. Return a table with new values to change the data, or `false` to block the packet.",
      id: "Field tabel `samp.events` dari `dist/lib/samp/events.lua`. Tiap event menerima argumen sesuai daftar bertipe di bawah. Kembalikan tabel berisi nilai baru untuk mengubah data, atau `false` untuk memblokir paket.",
    } },
  { id: "nativeapi", abbr: "NV", mods: ["native", "global", "audio", "render", "loader", "lua", "keyword"],
    title: { en: "Natives and constants", id: "Native dan konstanta" },
    sub: { en: "loader, globals, audio, rendering, lua", id: "loader, global, audio, render, lua" },
    intro: {
      en: "Functions the loader registers itself: files and memory, audio, 2D rendering, global constants, script directives, and the Lua 5.1 functions available in LuaJIT. Names here come from neither opcodes nor Lua libraries.",
      id: "Fungsi yang didaftarkan loader sendiri: file dan memori, audio, render 2D, konstanta global, direktif skrip, dan fungsi Lua 5.1 yang tersedia di LuaJIT. Nama di sini tidak berasal dari opcode maupun pustaka Lua.",
    } },
];

const gtext = (group, field) => pick(group[field].en, group[field].id);

const count = (group) => DATA.filter((entry) => group.mods.indexOf(entry.m) >= 0).length;

const cut = (text, limit) => {
  if (text.length <= limit) return text;
  const at = text.lastIndexOf(" ", limit);
  return text.slice(0, at > 40 ? at : limit).replace(/[.,;:]$/, "") + " ...";
};

const rows = (list, shape) => list.map((entry) => {
  const cell = (shape(entry) || []).filter(([, value]) => value !== undefined && value !== null && String(value) !== "")
    .map(([label, value]) => [label, plain(value)]);
  const head = "### " + entry.l + "\n";
  if (!cell.length) return head;
  return head + "\n" + cell.map(([label, value]) => "- **" + label + ":** " + value).join("\n");
}).join("\n\n");

function listing(items, title, intro, opcodeOnly) {
  if (!items.length) return [{ title, md: t("emptyPage") }];
  const sorted = items.slice().sort((left, right) => (left.l < right.l ? -1 : left.l > right.l ? 1 : 0));
  // backticks are stripped: the signature column already renders as code
  const body = rows(sorted, (entry) => opcodeOnly
    ? [[t("signature"), String(entry.s || entry.l).replace(/`/g, "")], ["Opcode", entry.o || ""],
       [t("description"), cut(String(desc(entry) || "").split("\n")[0], 170)]]
    : [[t("signature"), String(entry.s || (entry.v !== undefined ? entry.l + " = " + entry.v : entry.l)).replace(/`/g, "")],
       ["Opcode", entry.o ? "`" + entry.o + "`" : ""],
       [t("description"), cut(String(desc(entry) || "").split("\n")[0], 170)],
       [t("file"), entry.d ? "`" + entry.d + "`" : ""]]);
  return [{ title, md: intro }, { title: t("fullList"), md: body, rows: true }];
}

function rpcPage() {
  const nums = DATA.filter((entry) => entry.m === "rpcnum").sort((left, right) => left.v - right.v);
  const packets = DATA.filter((entry) => entry.m === "packetnum").sort((left, right) => left.v - right.v);
  const card = (entry, labels) => "### " + esc(entry.v + " \u00b7 " + entry.l) + "\n\n" +
    labels.filter(([, value]) => value).map(([label, value]) => "- **" + label + ":** " + value).join("\n");
  const direction = pick("Direction", "Arah");
  const args = pick("Arguments", "Argumen");
  const rpc = nums.map((entry) => card(entry, [
    [direction, pick(entry.dire, entry.dir)],
    [args, entry.p],
    [pick("Reply arguments", "Argumen balasan"), entry.p2],
    [pick("SAMP.Lua event", "Event SAMP.Lua"), entry.ev ? "`" + entry.ev + "`" : ""],
    [t("description"), desc(entry)],
  ])).join("\n\n");
  const packet = packets.map((entry) => card(entry, [
    [direction, pick(entry.dire, entry.dir)],
    [pick("Packet contents", "Isi paket"), entry.p],
    [t("description"), desc(entry)],
  ])).join("\n\n");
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
    { title: pick("RPC numbers", "Nomor RPC"), md: rpc, rows: true },
    { title: pick("Packet numbers", "Nomor paket"), md: packet, rows: true },
  ];
}

// external links go through Acode's openUrl; without it, links stay dead
function openLink(href) {
  try {
    const box = typeof window === "undefined" ? null : window.acode;
    const link = box && typeof box.require === "function" ? box.require("openUrl") : null;
    if (typeof link === "function") link(href);
  } catch (err) {
    console.warn("Monetloader: openUrl is not available, external link skipped.", err);
  }
}

function indexPage(pages) {
  const grid = pages.map((page) =>
    "- [" + esc(page.title) + "](#" + esc(page.id) + ")" + (page.mods ? " (" + t("entries", { n: count(page) }) + ")" : "")).join("\n");
  const quick = lang() === "id" ? [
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
  ];
  const stats = (mod) => DATA.filter((entry) => entry.m === mod).length;
  return [
    {
      title: pick("What's in the docs", "Isi dokumentasi"),
      md: pick(
        "Each tab is the API list for one group. The guides are in the next tab. The search box at the top searches every page, not just the open tab.\n\n",
        "Tiap tab isinya daftar API satu kelompok. Panduan ada di tab berikutnya. Kotak pencarian di atas nyari ke semua halaman, bukan cuma tab yang lagi kebuka.\n\n") + grid,
    },
    {
      title: pick("Quick lookup", "Cari cepat"),
      md: pick(
        "The calls people look up most. Every function name here is in the data.\n\n",
        "Pemanggilan yang paling sering dicari, semua nama fungsinya ada di data.\n\n") +
        quick.map(([need, call]) => "- **" + need + ":** `" + call + "`").join("\n"),
    },
    {
      title: pick("Database numbers", "Angka basis data"),
      md: pick(
        "`" + DATA.length + " entries`, `" + stats("opcode") + " opcodes`, `" + stats("samp.events") + " samp.events events`, `" +
          (stats("rpcnum") + stats("packetnum")) + " RPC and packet numbers`.\n\nTaken from the MonetLoaderOSS 3.8.0 source (GPL-3.0).",
        "`" + DATA.length + " entri`, `" + stats("opcode") + " opcode`, `" + stats("samp.events") + " event samp.events`, `" +
          (stats("rpcnum") + stats("packetnum")) + " nomor RPC dan paket`.\n\nDiambil dari source MonetLoaderOSS 3.8.0 (GPL-3.0)."),
    },
  ];
}

const abbr = (title) => {
  const words = String(title).split(/\s+/).filter(Boolean);
  return ((words[0] || "?")[0] + (words[1] || words[0] || "?")[1] || "").toUpperCase();
};

const hex = (code) => "0x" + code.toString(16).toUpperCase();

const slug = (text) =>
  String(text).toLowerCase().replace(/[^\w\s-]/g, "").trim().replace(/[\s_]+/g, "-").replace(/-+/g, "-").slice(0, 60) || "bagian";

let faSources = null;

function faEntries() {
  if (!FADATA) return null;
  const onlySolid = new Set(FADATA.onlySolid);
  const pro = new Map(FADATA.pro);
  const solid = new Map(FADATA.solid);
  return {
    solid: FADATA.solid.map(([name, code]) => ({
      name, code, style: "solid", pair: pro.has(name) ? pro.get(name) : null,
      note: onlySolid.has(name) ? t("solidOnly") : "",
    })),
    regular: FADATA.pro.map(([name, code]) => {
      const alt = solid.get(name);
      return { name, code, style: "regular", pair: null, note: alt === undefined ? "" : alt === code ? t("sameInSolid") : "solid 0x" + alt.toString(16).toUpperCase() };
    }),
  };
}

function faIntro(entries) {
  if (!FADATA || !entries) return pick(
    "Icon data isn't in `src/data/fa_font.json` yet.",
    "Data ikon belum ada di `src/data/fa_font.json`.");
  const kilobytes = (part) => (FAFONT && FAFONT[part] ? Math.round((FAFONT[part].length * 3) / 4 / 1024) : 0);
  if (lang() === "id") {
    return [
      entries.regular.length + " nama di `fAwesome6.lua` (gaya regular) dan " + entries.solid.length +
        " nama di `fAwesome6_solid.lua` (gaya solid). Glif di bawah diambil dari font base85 di dalam kedua file itu, " +
        "lalu disubset ke kode yang dipakai: " + kilobytes("solid") + " KB untuk solid dan " + kilobytes("regular") +
        " KB untuk regular setelah dikemas woff2. Font hanya dimuat saat tab ini dibuka.",
      "Angka kecil di bawah glif adalah kode U+ dari file asalnya. Nama yang memakai kode berbeda di kedua file diberi " +
        "keterangan kode pasangannya, dan ikon Pro yang belum pernah dirilis Font Awesome Free tetap digambar dengan gaya " +
        "regular karena bentuk solidnya tidak ada.",
      "Kotak pencarian mencari nama dan kode di seluruh " + (entries.solid.length + entries.regular.length) +
        " ikon, bukan cuma yang sedang tampil. Tiap petak itu tombol: sekali ketuk langsung menyalin `fa(\"NAMA\")`. " +
        "Blok kode di halaman lain punya tombol Salin sendiri, dan semua teks di panel ini bisa diseleksi.",
    ].join("\n\n");
  }
  return [
    entries.regular.length + " names in `fAwesome6.lua` (regular) and " + entries.solid.length +
      " names in `fAwesome6_solid.lua` (solid). The glyphs below come from the base85 fonts inside those two files, " +
      "subset down to the codes in use: " + kilobytes("solid") + " KB for solid and " + kilobytes("regular") +
      " KB for regular once packed as woff2. The font only loads when you open this tab.",
    "The small number under a glyph is its U+ code from the source file. Names that use different codes in the two files " +
      "show the matching code, and Pro icons that Font Awesome Free never released are still drawn in regular " +
      "because there's no solid shape for them.",
    "The search box searches names and codes across all " + (entries.solid.length + entries.regular.length) +
      " icons, not just the ones on screen. Every tile is a button: one tap copies `fa(\"NAME\")`. " +
      "Code blocks on other pages have their own Copy button, and all the text in this panel can be selected.",
  ].join("\n\n");
}

function rowCard(part) {
  const box = el("section");
  box.appendChild(el("h3", "", part.title));
  for (const chunk of String(part.md).split(/\n{2,}/)) {
    const lines = chunk.split("\n").filter((line) => line.trim());
    if (!lines.length) continue;
    for (const line of lines) {
      const heading = /^###\s+(.*)$/.exec(line.trim());
      if (heading) {
        box.appendChild(el("h3", "key", heading[1]));
        continue;
      }

      const field = /^-\s+\*\*([^*]+):\*\*\s*([\s\S]*)$/.exec(line.trim());
      if (field) {
        const para = el("p");
        // the label is already esc()'d, the body is HTML from our own renderer
        para.innerHTML = "<strong>" + esc(field[1]) + ":</strong> " + render(field[2]).replace(/^<p>|<\/p>$/g, "");
        box.appendChild(para);
        continue;
      }
      const para = el("p");
      para.innerHTML = render(line.trim()).replace(/^<p>|<\/p>$/g, ""); // guide content from db.json, already through the renderer
      box.appendChild(para);
    }
  }
  const more = pacedRows(box);
  return more ? [box, more] : [box];
}

const PAGE_SIZE = 120;
const ICON_PAGE = 400;

let faces = null;

function loadFaces(font) {
  if (faces || !font) return faces;
  const sheet = el("style");
  sheet.id = "monet-fa-face";
  for (const style of ["solid", "regular"]) {
    if (!font[style]) continue;
    sheet.textContent += "@font-face{font-family:monet-fa-" + style + ";src:url(data:font/woff2;base64," + font[style] + ") format(\"woff2\");font-display:block}";
  }
  (document.head || document.documentElement).appendChild(sheet);
  faces = sheet;
  return sheet;
}

export function unloadFaces() {
  if (faces && faces.parentNode) faces.parentNode.removeChild(faces);
  faces = null;
}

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
    } catch (err) {
      // some WebViews refuse setSelectionRange; select() already selected everything
      console.warn("Monetloader: setSelectionRange was refused.", err);
    }
    let done = false;
    try {
      done = document.execCommand("copy");
    } catch {
      done = false;
    }
    field.remove();
    if (previous && typeof previous.focus === "function") previous.focus({ preventScroll: true });
    return done;
  };
  const api = typeof navigator !== "undefined" ? navigator.clipboard : null;
  if (api && typeof api.writeText === "function") {
    return api.writeText(text).then(() => true, () => legacy());
  }
  return Promise.resolve(legacy());
}

function copied(root, message, done) {
  const toast = root.querySelector(".toast");
  const live = root.querySelector(".sr");
  const line = done ? t("copied", { what: message }) : t("copyFailed");
  if (toast) {
    toast.textContent = line;
    toast.classList.toggle("on", !done);
  }
  if (live) live.textContent = line;
}

function codeCopy(pre) {
  if (pre.parentNode && pre.parentNode.classList && pre.parentNode.classList.contains("code")) return;
  const wrap = el("div", "code");
  const top = el("div", "cph");
  top.appendChild(el("span", null, t("code")));
  const button = el("button", "copy-button", t("copy"));
  button.type = "button";
  button.setAttribute("aria-label", t("copyCode"));
  top.appendChild(button);
  pre.parentNode.insertBefore(wrap, pre);
  wrap.append(top, pre);
}

function cards(part) {
  if (part.rows) return rowCard(part);
  const holder = el("div");
  if (part.md) holder.innerHTML = render(part.md); // content from db.json, not user input
  for (const table of holder.querySelectorAll("table")) {
    if (table.parentNode.classList && table.parentNode.classList.contains("scroll")) continue;
    const wrap = el("div", "scroll");
    table.parentNode.insertBefore(wrap, table);
    wrap.appendChild(table);
  }
  for (const pre of holder.querySelectorAll("pre")) codeCopy(pre);
  const out = [];
  let section = null;
  for (const node of Array.from(holder.childNodes)) {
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

function faCard(entry) {
  const call = 'fa("' + entry.name + '")';
  const box = el("button", "ic");
  box.type = "button";
  box.dataset.copy = call;
  box.title = call;
  box.setAttribute("aria-label", t("copyCall", { call }));
  const glyph = el("span", "fg", String.fromCodePoint(entry.code));
  glyph.style.fontFamily = "monet-fa-" + entry.style;
  glyph.setAttribute("aria-hidden", "true");
  box.appendChild(glyph);
  box.appendChild(el("span", "ic-name", entry.name));
  box.appendChild(el("code", "ic-code", hex(entry.code)));
  if (entry.pair !== null) {
    const row = el("small", "ic-pair");
    const twin = el("span", "fg", String.fromCodePoint(entry.pair));
    twin.style.fontFamily = "monet-fa-regular";
    twin.setAttribute("aria-hidden", "true");
    row.appendChild(twin);
    row.appendChild(document.createTextNode("regular " + hex(entry.pair)));
    box.appendChild(row);
  }
  if (entry.note) box.appendChild(el("small", null, entry.note));
  return box;
}

function faGrid(entries, needle, shown) {
  const list = needle
    ? entries.filter((entry) => entry.name.toLowerCase().includes(needle) || hex(entry.code).toLowerCase().includes(needle))
    : entries;
  const holder = el("div", "icons");
  holder.setAttribute("aria-label", t("iconList"));
  const slice = list.slice(0, shown);
  for (const entry of slice) holder.appendChild(faCard(entry));
  if (list.length > slice.length) {
    const more = el("button", "more");
    more.type = "button";
    more.textContent = t("loadMoreIcons", { n: Math.min(ICON_PAGE, list.length - slice.length), shown: slice.length, total: list.length });
    holder.appendChild(more);
  }
  holder.dataset.hits = String(list.length);
  holder.dataset.needle = needle;
  return holder;
}

function faSection(title, key, entries) {
  const box = el("section");
  box.dataset.fa = key;
  box.appendChild(el("h3", "", title));
  box.appendChild(faGrid(entries, "", ICON_PAGE));
  return box;
}

function pacedRows(box, size = PAGE_SIZE) {
  const rows_ = Array.from(box.children).filter((node) =>
    node.tagName === "H3" && node.classList.contains("key"));
  if (rows_.length <= size) return null;
  const group = (node) => {
    const out = [node];
    for (let next = node.nextElementSibling; next && !next.classList.contains("key"); next = next.nextElementSibling) {
      out.push(next);
    }
    return out;
  };
  const more = el("button", "more");
  more.type = "button";
  let shown = size;
  const paint = () => {
    rows_.forEach((row, i) => {
      const hide = i >= shown;
      for (const node of group(row)) {
        node.hidden = hide;
        if (hide) node.dataset.paced = "1";
        else delete node.dataset.paced;
      }
    });
    more.textContent = t("loadMoreEntries", { n: Math.min(size, rows_.length - shown), shown, total: rows_.length });
    more.hidden = shown >= rows_.length;
  };
  more.addEventListener("click", () => {
    shown = Math.min(rows_.length, shown + size);
    paint();
  });
  paint();
  return more;
}

function outline(markdown) {
  const heads = [];
  const deeper = [];
  for (const line of String(markdown || "").split("\n")) {
    const hit = /^ {0,3}(#{2,3})\s+(.*?)\s*#*\s*$/.exec(line);
    if (!hit) continue;
    (hit[1].length === 2 ? heads : deeper).push(hit[2]);
  }
  if (heads.length < 4) {
    heads.length = 0;
    heads.push(...deeper);
  }
  if (heads.length < 4) return null;
  const list = heads.slice(0, 40).map((text) => {
    const label = text.replace(/[*_`~]/g, "");
    return { text: label, id: slug(label) };
  });
  const nav = el("nav", "toc");
  nav.setAttribute("aria-label", t("tocLabel"));
  nav.appendChild(el("p", "toc-h", t("onThisPage")));
  const ul = el("ul");
  for (const node of list) {
    const li = el("li");
    const link = el("span", "jump", node.text);
    link.setAttribute("data-href", "#" + node.id);
    link.setAttribute("role", "link");
    link.tabIndex = 0;
    li.appendChild(link);
    ul.appendChild(li);
  }
  nav.appendChild(ul);
  return nav;
}

function opcodeCats() {
  const tally = new Map();
  for (const e of DATA) if (e.m === "opcode" && e.c) tally.set(e.c, (tally.get(e.c) || 0) + 1);
  return Array.from(tally.entries())
    .filter(([key]) => CATS[key])
    .sort((left, right) => right[1] - left[1])
    .map(([key, n]) => ({ key, n, name: pick(CATS[key].nEn, CATS[key].n), abbr: CATS[key].abbr }));
}

function errorPage() {
  const rows_ = ERRORS.map((error) => {
    const text = lang() === "id" ? error.id : error.en;
    return "### " + esc(text.name) + "\n\n- **" + pick("Log message", "Pesan di log") + ":** " + esc(error.log) +
      "\n- **" + pick("Cause", "Sebab") + ":** " + esc(text.cause) + "\n" +
      "- **" + pick("Fix", "Perbaikan") + ":** " + text.steps.map((step) => esc(step)).join(" ") +
      (error.code ? "\n- **" + pick("Example", "Contoh") + ":**\n\n```lua\n" + error.code + "\n```" : "");
  }).join("\n\n");
  return [
    {
      title: pick("Common errors", "Galat yang sering muncul"),
      md: pick(
        "The messages below are written exactly as they appear in `moonloader.log`, so the search box can find them. " +
          "They're ordered by how often they show up: most dead scripts stop at one of the first four.",
        "Pesan di bawah ditulis apa adanya seperti di `moonloader.log`, jadi bisa dicari dengan kotak pencarian. " +
          "Urutannya dari yang paling sering: sebagian besar skrip yang mati berhenti di empat pesan pertama."),
    },
    { title: pick("Error list", "Daftar galat"), md: rows_, rows: true },
  ];
}

const START_KEY = "monet-start-done";

function startPage() {
  const steps = lang() === "id" ? [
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
      return JSON.parse(localStorage.getItem(START_KEY) || "[]");
    } catch (err) {
      console.warn("Monetloader: start progress is corrupt, treating it as empty.", err);
      return [];
    }
  };
  const card = el("section", "start");
  card.appendChild(el("h3", "", pick("Seven steps", "Tujuh langkah")));
  const list = el("ol", "steps");
  const state = done();
  steps.forEach(([title, text], i) => {
    const item = el("li");
    const check = el("button", "tick", String(i + 1));
    check.type = "button";
    check.setAttribute("aria-pressed", state.indexOf(i) >= 0 ? "true" : "false");
    if (state.indexOf(i) >= 0) item.classList.add("done");
    check.addEventListener("click", () => {
      const on = !item.classList.contains("done");
      item.classList.toggle("done", on);
      check.setAttribute("aria-pressed", on ? "true" : "false");
      const now = done().filter((n) => n !== i);
      if (on) now.push(i);
      try {
        localStorage.setItem(START_KEY, JSON.stringify(now));
      } catch (err) {
        // storage can be refused; the tick still works for this session
        console.warn("Monetloader: start progress was not saved.", err);
      }
    });
    const head = el("p", "step-h");
    head.append(check, el("strong", "", title));
    item.append(head, el("p", "", text));
    list.appendChild(item);
  });
  card.appendChild(list);
  const intro = cards({ md: pick(
    "This order follows how scripts run on Android: one file, `main` as the entry point, and SA-MP not necessarily ready when the script loads. You can mark each step done; the marks are saved in the browser, not in the script file.",
    "Urutan ini mengikuti cara skrip dijalankan di Android: satu file, `main` sebagai titik masuk, dan SA-MP yang belum tentu siap saat skrip dimuat. Setiap langkah bisa ditandai selesai; tandanya disimpan di browser, bukan di file skrip.") });
  return intro.concat([card]);
}

let pages = null;
let subs = new Map();

function pageList() {
  if (pages) return pages;
  const api = GROUPS.map((group) => ({
    id: group.id, abbr: group.abbr, title: gtext(group, "title"),
    sub: gtext(group, "sub") + " \u00b7 " + t("entries", { n: count(group) }), mods: group.mods,
    build: () => listing(
      DATA.filter((entry) => group.mods.indexOf(entry.m) >= 0),
      gtext(group, "title"), gtext(group, "intro")).flatMap(cards),
  }));
  const opcodePage = api.find((page) => page.id === "opcode");
  opcodePage.parent = "opcode";
  const docs = DOCS.map((entry) => {
    const title = pick(entry.titleEn, entry.title);
    const md = pick(entry.mdEn, entry.md);
    return {
      id: entry.id, abbr: abbr(title), title, md,
      group: pick(entry.groupEn, entry.group) || pick("Basics", "Dasar"),
      parent: "panduan",
      build: () => cards({ title, md }),
    };
  });
  const docGroups = [];
  for (const page of docs) {
    let group = docGroups.find((item) => item.name === page.group);
    if (!group) docGroups.push((group = { name: page.group, pages: [] }));
    group.pages.push(page);
  }
  const cats = opcodeCats().map((cat) => ({
    id: "op-" + cat.key, abbr: cat.abbr, title: cat.name, sub: cat.n + " opcodes",
    parent: "opcode",
    build: () => {
      const items = DATA.filter((entry) => entry.m === "opcode" && entry.c === cat.key);
      return listing(items, cat.name, pick(
        items.length + " opcodes that work on " + cat.key +
          " objects, per the Sanny Builder Library. The opcode numbers and argument order match what's written there.",
        items.length + " opcode yang bekerja pada objek " + cat.key +
          " menurut Sanny Builder Library. Nomor opcode dan urutan argumennya sama dengan yang tertulis di sana."), true).flatMap(cards);
    },
  }));
  subs = new Map([
    ["opcode", { kind: "one", pages: [opcodePage].concat(cats) }],
    ["panduan", { kind: "groups", groups: docGroups }],
  ]);
  pages = [{
    id: "indeks", abbr: "IX", title: pick("Documentation index", "Indeks dokumentasi"), sub: t("entries", { n: DATA.length }),
    build: () => indexPage(api).flatMap(cards),
  }, {
    id: "brangkas", abbr: "MU", title: pick("Starting from scratch", "Mulai dari nol"), sub: pick("Seven steps", "Tujuh langkah"),
    build: () => startPage(),
  }, {
    id: "galat", abbr: "GA", title: pick("Errors and what causes them", "Galat dan penyebabnya"), sub: t("messages", { n: ERRORS.length }),
    build: () => errorPage().flatMap(cards),
  }];

  return pages.concat(api, [
    { id: "panduan", abbr: "PD", title: t("guides"), sub: t("pages", { n: docs.length }), guide: docs[0] },
    { id: "rpcapi", abbr: "RP", title: pick("Network events and RPC", "Event jaringan dan RPC"), build: () => rpcPage().flatMap(cards) },
    {
      id: "fa", abbr: "FA", title: "Font Awesome",
      sub: FADATA ? FADATA.pro.length + " regular, " + FADATA.solid.length + " solid" : "",
      build: () => {
        const list = faEntries();
        const out = cards({ md: faIntro(list) });
        if (!list) return out;
        return out.concat([
          faSection(pick("Solid from fAwesome6_solid.lua (", "Solid dari fAwesome6_solid.lua (") + list.solid.length + ")", "solid", list.solid),
          faSection(pick("Regular from fAwesome6.lua (", "Regular dari fAwesome6.lua (") + list.regular.length + ")", "regular", list.regular),
        ]);
      },
    },
  ]);
}

const cache = new Map();
const content = (entry) => {
  const real = entry.guide || entry;
  const key = lang() + ":" + real.id;
  let list = cache.get(key);
  if (!list) cache.set(key, (list = real.build()));
  return list;
};

// Page titles and intros are baked in when the list is built, so a language
// switch drops the list and the cached cards.
export function resetPanel() {
  pages = null;
  subs = new Map();
  cache.clear();
  faSources = null;
}

const allOf = (group) => {
  const spec = subs.get(group);
  if (!spec) return [];
  return spec.kind === "one" ? spec.pages : spec.groups.reduce((out, chapter) => out.concat(chapter.pages), []);
};

const allPages = (pages) => {
  const out = [];
  for (const entry of pages) {
    if (subs.has(entry.id)) {
      out.push(...allOf(entry.id).filter((page) => page !== entry));
      continue;
    }
    if (typeof entry.build === "function") out.push(entry);
  }
  return out;
};

export function mountPanel(onLang) {
  const root = el("div");
  root.id = "monet";

  const bar = el("div", "bar");
  bar.setAttribute("role", "tablist");
  const find = el("div", "find");
  const box = el("input");
  box.type = "search";
  box.placeholder = t("searchPlaceholder");
  box.setAttribute("aria-label", t("searchLabel"));
  const tally = el("span", "count");
  find.append(box, tally);

  const head = el("div", "head");
  const body = el("div", "body");
  const empty = el("p", "empty", t("noMatch"));
  empty.hidden = true;
  const toast = el("div", "toast");
  toast.setAttribute("role", "status");
  toast.setAttribute("aria-live", "polite");
  const live = el("span", "sr");
  live.setAttribute("role", "status");
  live.setAttribute("aria-live", "polite");
  root.append(bar, find, head, body, toast, live);
  const fromSource = DATA.filter((entry) => entry.m !== "rpcnum" && entry.m !== "packetnum").length;
  root.appendChild(el("p", "credit", t("credit", {
    total: DATA.length, fromSource, rpc: DATA.length - fromSource,
  })));

  // English first, Indonesian second.
  const langBar = el("div", "lang");
  langBar.setAttribute("role", "group");
  langBar.setAttribute("aria-label", "Language / Bahasa");
  for (const [code, label] of [["en", "EN"], ["id", "ID"]]) {
    const button = el("button", lang() === code ? "on" : "", label);
    button.type = "button";
    button.setAttribute("aria-pressed", lang() === code ? "true" : "false");
    button.addEventListener("click", () => {
      if (lang() === code) return;
      setLang(code);
      resetPanel();
      if (typeof onLang === "function") onLang(code);
    });
    langBar.appendChild(button);
  }
  find.appendChild(langBar);

  const list = pageList();

  const filter = (text) => {
    const needle = (text || "").trim().toLowerCase();
    let shownCards = 0;
    let shownRows = 0;
    let icons = 0;
    for (const card of body.querySelectorAll("section")) {

      if (card.dataset.fa && faSources) {
        const source = faSources[card.dataset.fa];
        const old = card.querySelector(".icons");
        if (old && old.dataset.needle !== needle) old.replaceWith(faGrid(source, needle, ICON_PAGE));
        const grid = card.querySelector(".icons");
        const hits = grid ? Number(grid.dataset.hits) : 0;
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
        const para = [];
        for (let next = key.nextElementSibling; next && !next.classList.contains("key"); next = next.nextElementSibling) {
          para.push(next);
        }
        const block = [key].concat(para);
        const blockHit = needle && block.some((node) => node.textContent.toLowerCase().includes(needle));
        const pacedHide = !needle && key.dataset.paced === "1";
        for (const node of block) node.hidden = needle ? !blockHit : pacedHide;
        if (needle ? blockHit : !pacedHide) shownRows++;
      }
      for (const more of card.querySelectorAll(".more")) more.hidden = !!needle;
    }
    for (const more of body.querySelectorAll(".more")) {

      if (!more.closest("section")) more.hidden = !!needle;
    }

    for (const group of body.querySelectorAll(":scope > div")) {
      group.hidden = needle ? !Array.from(group.querySelectorAll("section")).some((card) => !card.hidden) : false;
    }
    const total = body.querySelectorAll("section").length;
    const extra = icons ? t("icons", { n: icons }) : shownRows ? t("rows", { n: shownRows }) : "";
    tally.textContent = !total ? "" : needle
      ? t("cards", { shown: shownCards, total }) + (extra ? ", " + extra : "")
      : t("cards", { shown: shownCards, total });
    empty.hidden = shownCards > 0 || !total;
  };

  const pageOf = (id) => list.find((page) => page.id === id) || allOf("panduan").find((page) => page.id === id) || null;
  const parentOf = (page) => (page && page.parent ? page.parent : page && page.id);

  let swipeTab = null;

  const select = (id) => {
    const found = pageOf(id);
    const parent = found ? parentOf(found) : id;
    swipeTab = id;
    for (const button of bar.querySelectorAll("button")) {
      const on = button.dataset.id === parent;
      button.classList.toggle("on", on);
      button.setAttribute("aria-selected", on ? "true" : "false");
    }
    const current = bar.querySelector("button.on");
    if (current && typeof current.scrollIntoView === "function") {
      current.scrollIntoView({ block: "nearest", inline: "nearest" });
    }
  };

  const subbar = el("div", "subbar");
  subbar.setAttribute("role", "tablist");
  subbar.hidden = true;
  root.insertBefore(subbar, head);

  const chip = (page, active) => {
    const button = el("button", page.id === active ? "on" : "");
    button.type = "button";
    button.dataset.id = page.id;
    button.setAttribute("role", "tab");
    button.setAttribute("aria-selected", page.id === active ? "true" : "false");
    button.textContent = page.title;
    button.addEventListener("click", () => {
      const target = page.pages ? page.pages[0] : page;
      show(target);
    });
    return button;
  };

  const rowOf = (label, pages, active) => {
    const row = el("div", "subrow");
    if (label) row.appendChild(el("span", "sub-label", label));
    const rail = el("div", "rail");
    for (const page of pages) rail.appendChild(chip(page, active));
    row.appendChild(rail);
    subbar.appendChild(row);
  };

  const paintSubs = (active) => {
    subbar.innerHTML = "";
    const spec = subs.get(active.parent);
    if (!spec) return;
    if (spec.kind === "one") {
      rowOf("", spec.pages, active.id);
    } else {
      const at = spec.groups.find((group) => group.pages.some((page) => page.id === active.id)) || spec.groups[0];
      const heads = spec.groups.map((group) => ({
        id: "__g-" + group.name, title: group.name, pages: group.pages,
      }));
      rowOf(t("group"), heads, "__g-" + at.name);
      rowOf(t("page"), at.pages, active.id);
    }
    const on = subbar.querySelector("button.on");
    if (on && typeof on.scrollIntoView === "function") on.scrollIntoView({ block: "nearest", inline: "nearest" });
  };

  const title = (text, sub) => {
    head.innerHTML = "";
    const crumb = el("p", "crumb");
    crumb.appendChild(document.createTextNode(t("docs")));
    crumb.appendChild(el("span", "sep", "/"));
    crumb.appendChild(document.createTextNode(text));
    const heading = el("h2", "", text);
    if (sub) heading.appendChild(el("small", "", sub));
    head.append(crumb, heading);
    box.value = "";
    filter("");
    const host = root.parentNode;
    if (host && host.scrollTop) host.scrollTop = 0;
  };

  const show = (entry) => {
    fillToken++;
    if (entry.id === "fa") {
      loadFaces(FAFONT);
      faSources = faEntries();
    }
    const parts = content(entry);
    body.innerHTML = "";
    for (const node of parts) body.appendChild(node);
    if (!parts.length) body.appendChild(el("p", "empty", t("emptyHere")));
    body.appendChild(empty);
    title(entry.title, entry.sub);
    select(entry.id);
    const parent = parentOf(entry);
    subbar.hidden = !subs.has(parent);
    if (!subbar.hidden) paintSubs({ parent, id: entry.id });
    remember();
    const nav = outline(entry.md);
    if (nav) head.appendChild(nav);
  };

  const tab = (entry, label, action) => {
    const button = el("button");
    button.type = "button";
    button.dataset.id = entry.id;
    button.setAttribute("role", "tab");
    button.title = entry.sub ? entry.title + " (" + entry.sub + ")" : entry.title || "";
    button.appendChild(el("span", "abbr", entry.abbr));
    button.appendChild(document.createTextNode(label || entry.title));
    button.addEventListener("click", action || (() => show(entry.guide || entry)));
    bar.appendChild(button);
  };

  let fillToken = 0;
  const showAll = () => {
    loadFaces(FAFONT);
    faSources = faEntries();
    const token = ++fillToken;
    body.innerHTML = "";
    const slots = [];
    for (const entry of allPages(list)) {
      const group = el("div");
      group.appendChild(el("h2", "", entry.title));
      const slot = el("div");
      group.appendChild(slot);
      body.appendChild(group);
      slots.push({ slot, entry });
    }
    body.appendChild(empty);
    title(t("allSections"));
    select("*");
    let at = 0;
    const fill = () => {
      if (token !== fillToken) return;
      const until = Math.min(slots.length, at + 2);
      for (; at < until; at++) {
        const item = slots[at];
        for (const node of content(item.entry)) item.slot.appendChild(node);
      }
      if (box.value.trim()) filter(box.value);
      if (at < slots.length) setTimeout(fill, 0);
      else filter(box.value);
    };
    fill();
  };

  tab({ id: "*", title: t("allSections"), abbr: "ALL" }, t("all"), showAll);

  for (const entry of list) tab(entry);

  const remember = () => {
    try {
      localStorage.setItem("monet-tab", swipeTab || "*");
    } catch (err) {
      console.warn("Monetloader: last tab was not saved.", err);
    }
  };

  const openTab = (entry) => {
    if (entry.id === "*") showAll();
    else show(entry.guide || entry);
    remember();
  };

  // swipe order follows the tab bar; sub-tabbed tabs open on their last page
  const swipes = () => {
    const order = [{ id: "*", title: t("allSections"), abbr: "ALL" }];
    for (const button of bar.querySelectorAll("button")) {
      if (button.dataset.id === "*") continue;
      order.push(pageOf(button.dataset.id) || { id: button.dataset.id, title: button.title, abbr: "" });
    }
    return order;
  };

  const step = (direction) => {
    const order = swipes();
    let at = order.findIndex((entry) => (entry.id === swipeTab || (entry.guide && entry.guide.id === swipeTab)));
    if (at < 0) at = 0;
    const next = order[Math.min(order.length - 1, Math.max(0, at + direction))];
    if (!next) return;
    openTab(next);
  };

  const stage = root;
  let start = null;
  const limit = 70;
  const touch = (list) => {
    const point = list && list[0];
    if (!point) return null;
    return { x: point.clientX, y: point.clientY, at: Date.now() };
  };
  stage.addEventListener("touchstart", (event) => {
    const onRail = event.target.closest ? event.target.closest(".bar, .subbar, .rail, input") : null;
    start = !onRail && event.touches && event.touches.length === 1 ? touch(event.touches) : null;
  }, { passive: true });
  stage.addEventListener("touchend", (event) => {
    if (!event.changedTouches) return;
    if (!start) return;
    const end = touch(event.changedTouches);
    const shiftX = end ? end.x - start.x : 0;
    const shiftY = end ? end.y - start.y : 0;
    const elapsed = end ? end.at - start.at : 0;
    start = null;
    if (!end) return;
    if (Math.abs(shiftX) < limit || Math.abs(shiftX) < Math.abs(shiftY) * 1.4) return;
    if (elapsed > 900) return;
    step(shiftX < 0 ? 1 : -1);
  }, { passive: true });
  stage.addEventListener("touchcancel", () => {
    start = null;
  }, { passive: true });

  stage.addEventListener("keydown", (event) => {
    if (!event.altKey || (event.key !== "ArrowLeft" && event.key !== "ArrowRight")) return;
    event.preventDefault();
    step(event.key === "ArrowRight" ? 1 : -1);
  });

  const follow = (hash) => {
    const id = decodeURIComponent(hash.replace(/^#/, ""));
    if (!id) return false;
    const tabLink = pageOf(id);
    if (tabLink) {
      show(tabLink);
      return true;
    }
    const target = body.querySelector('[id="' + id.replace(/["\\]/g, "") + '"]');
    if (!target) return false;
    if (target.scrollIntoView) target.scrollIntoView({ block: "start" });
    return true;
  };

  body.addEventListener("click", (event) => {
    const target = event.target;
    const jump = target.closest ? target.closest(".jump[data-href^='#']") : null;
    if (jump) {
      follow(jump.getAttribute("data-href"));
      return;
    }
    const out = target.closest ? target.closest(".out[data-href]") : null;
    if (out) {
      openLink(out.getAttribute("data-href"));
      return;
    }
    const more = target.closest ? target.closest(".icons .more") : null;
    if (more) {
      const grid = more.parentNode;
      const holder = grid.closest("section");
      const source = holder && holder.dataset.fa ? faSources[holder.dataset.fa] : null;
      if (!source) return;
      const shown = grid.querySelectorAll(".ic").length;
      grid.replaceWith(faGrid(source, (box.value || "").trim().toLowerCase(), shown + ICON_PAGE));
      return;
    }
    const tile = target.closest ? target.closest(".ic") : null;
    if (tile) {
      copyText(tile.dataset.copy).then((ok) => {
        copied(root, tile.dataset.copy, ok);
        if (!ok) return;
        const code = tile.querySelector(".ic-code");
        if (code) {
          if (!code.dataset.text) code.dataset.text = code.textContent;
          code.textContent = pick("copied", "tersalin");
        }
        tile.classList.add("on");
        clearTimeout(tile.timer);
        tile.timer = setTimeout(() => {
          tile.classList.remove("on");
          if (code && code.dataset.text) code.textContent = code.dataset.text;
        }, 900);
      });
      return;
    }
    const cp = target.closest ? target.closest(".cp") : null;
    if (cp) {
      const wrap = cp.closest(".code") || cp.parentNode;
      const pre = wrap.querySelector("pre") || wrap;
      const code = pre.querySelector("code");
      copyText(((code || pre).textContent || "").replace(/\n+$/, "")).then((ok) => copied(root, t("codeExample"), ok));
    }
  });
  box.addEventListener("input", () => filter(box.value));

  body.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    const jump = event.target.closest ? event.target.closest(".jump[data-href^='#']") : null;
    if (!jump) return;
    event.preventDefault();
    follow(jump.getAttribute("data-href"));
  });

  let restored = false;
  try {
    const saved = localStorage.getItem("monet-tab");
    const entry = saved ? pageOf(saved) : null;
    if (entry && entry.id !== "*") {
      show(entry);
      restored = true;
    } else if (saved === "*") {
      showAll();
      restored = true;
    }
  } catch (err) {
    console.warn("Monetloader: last tab could not be read.", err);
  }

  if (!restored) show(list[0]);
  return {
    root,
    open: (id) => {
      const entry = pageOf(id);
      if (entry) show(entry);
    },
  };
}

