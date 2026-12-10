import { CATS, DATA, DOCS, ERRORS, FADATA, FAFONT, el, esc } from "./core.js";
import { render, text as plain } from "./markdown.js";

const GROUPS = [
  { id: "opcode", abbr: "OP", title: "Opcode game", sub: "Pembungkus satu opcode SCM", mods: ["opcode"], intro: "Setiap fungsi membungkus satu opcode SCM dari `cpp/script/opcodes.cpp`. Nomornya ada di kolom Opcode dalam heksadesimal, dan urutan argumennya mengikuti opcode asli, jadi dokumentasi Sanny Builder bisa dipakai dengan nama fungsi yang sama. Argumen bertanda `int` di signature tetap menerima angka desimal biasa." },
  { id: "sampapi", abbr: "SA", title: "Fungsi SA-MP", sub: "samp*, raknet*, dan konstanta sampfuncs", mods: ["samp", "raknet"], intro: "Fungsi `samp*` didaftarkan langsung dari `cpp/script/luafuncs.cpp` dan `cpp/script/script_manager.cpp`, tanpa SAMPFUNCS, dan `raknet*` membungkus bitstream RakNet. Tidak ada nomor opcode untuk kelompok ini, dan semuanya hanya hidup setelah `isSampAvailable()` bernilai benar." },
  { id: "imguiapi", abbr: "IM", title: "Antarmuka mimgui", sub: "Anggota modul imgui", mods: ["mimgui"], intro: "Anggota modul `imgui` dari `dist/lib/mimgui/`, dibangun di atas Dear ImGui 1.72. Versi itu belum punya `BeginTable`, `BeginDisabled`, dan `TableSetupColumn`; tata letak dibuat dengan `Columns` atau `SameLine`. Ukuran selalu dikalikan `MONET_DPI_SCALE`." },
  { id: "libapi", abbr: "LB", title: "Pustaka dist/lib", sub: "Modul dan anggotanya", mods: ["lib", "module"], intro: "Modul yang bisa dimuat dengan `require` dari folder `lib`, dan anggota tiap modul: `requests`, `socket`, `copas`, `ltn12`, `memory`, `encoding`, `inicfg`, `cjson`, dan sisanya. Nama bertitik seperti `socket.http` dipanggil utuh." },
  { id: "widgetapi", abbr: "WG", title: "Widget dan sentuhan", sub: "Konstanta WIDGET_ dari widgets.lua", mods: ["widget"], intro: "Konstanta `WIDGET_*` dari `dist/lib/widgets.lua` untuk tombol sentuh bawaan game. Dipakai bersama `isWidgetPressed` dan `isWidgetPressedEx`; widget yang tidak sedang tampil selalu mengembalikan nilai salah." },
  { id: "eventapi", abbr: "EV", title: "Event samp.events", sub: "Hook SAMP.Lua", mods: ["samp.events"], intro: "Field tabel `samp.events` dari `dist/lib/samp/events.lua`. Tiap event menerima argumen sesuai daftar bertipe di bawah. Kembalikan tabel berisi nilai baru untuk mengubah data, atau `false` untuk memblokir paket." },
  { id: "nativeapi", abbr: "NV", title: "Native dan konstanta", sub: "loader, global, audio, render, lua", mods: ["native", "global", "audio", "render", "loader", "lua", "keyword"], intro: "Fungsi yang didaftarkan loader sendiri: file dan memori, audio, render 2D, konstanta global, direktif skrip, dan fungsi Lua 5.1 yang tersedia di LuaJIT. Nama di sini tidak berasal dari opcode maupun pustaka Lua." },
];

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
  if (!items.length) return [{ title, md: "Halaman ini kosong di database." }];
  const sorted = items.slice().sort((left, right) => (left.l < right.l ? -1 : left.l > right.l ? 1 : 0));
  // backtick dibuang: kolom "Tanda panggil" sudah tampil sebagai kode
  const body = rows(sorted, (entry) => opcodeOnly
    ? [["Tanda panggil", String(entry.s || entry.l).replace(/`/g, "")], ["Opcode", entry.o || ""],
       ["Keterangan", cut(String(entry.x || "").split("\n")[0], 170)]]
    : [["Tanda panggil", String(entry.s || (entry.v !== undefined ? entry.l + " = " + entry.v : entry.l)).replace(/`/g, "")],
       ["Opcode", entry.o ? "`" + entry.o + "`" : ""],
       ["Keterangan", cut(String(entry.x || "").split("\n")[0], 170)],
       ["File", entry.d ? "`" + entry.d + "`" : ""]]);
  return [{ title, md: intro }, { title: "Daftar lengkap", md: body, rows: true }];
}

function rpcPage() {
  const nums = DATA.filter((entry) => entry.m === "rpcnum").sort((left, right) => left.v - right.v);
  const packets = DATA.filter((entry) => entry.m === "packetnum").sort((left, right) => left.v - right.v);
  const card = (entry, labels) => "### " + esc(entry.v + " · " + entry.l) + "\n\n" +
    labels.filter(([, value]) => value).map(([label, value]) => "- **" + label + ":** " + value).join("\n");
  const rpc = nums.map((entry) => card(entry, [
    ["Arah", entry.dir],
    ["Argumen", entry.p],
    ["Argumen balasan", entry.p2],
    ["Event SAMP.Lua", entry.ev ? "`" + entry.ev + "`" : ""],
    ["Keterangan", entry.x],
  ])).join("\n\n");
  const packet = packets.map((entry) => card(entry, [
    ["Arah", entry.dir],
    ["Isi paket", entry.p],
    ["Keterangan", entry.x],
  ])).join("\n\n");
  return [
    {
      title: "Cara membaca halaman ini",
      md: "Nomor RPC dipakai `raknetSendRpc`, `raknetSendRpcEx`, `onReceiveRpc`, dan `onSendRpc`. " +
        "Nomor paket dipakai `raknetSendBitStream` dan `onReceivePacket`.\n\n" +
        "Arah ditulis dari sudut pandang klien: **server ke klien** untuk RPC yang mengubah apa yang " +
        "tampil di game, **klien ke server** untuk laporan tindakan pemain, dan **dua arah** untuk nomor " +
        "yang dipakai kedua pihak. Kolom argumen berisi tipe dan nama field sesuai urutan bitstream. " +
        "`string8` berarti satu byte panjang diikuti isinya, sedangkan `2 bit` dan `6 bit` adalah bagian " +
        "dari satu byte yang dipakai bersama field lain. Nama event menyebut fungsi di " +
        "`dist/lib/samp/events.lua` yang dipanggil untuk RPC itu.\n\n" +
        "`" + nums.length + " nomor RPC` dan `" + packets.length + " nomor paket`. Urutan argumen harus " +
        "dibaca persis seperti tertulis: bitstream tidak menyimpan nama field, jadi satu tipe yang salah " +
        "membuat sisa isi paket ikut salah dibaca.",
    },
    { title: "Nomor RPC", md: rpc, rows: true },
    { title: "Nomor paket", md: packet, rows: true },
  ];
}

// link luar lewat openUrl Acode; kalau tidak ada, link dibiarkan mati
function openLink(href) {
  try {
    const box = typeof window === "undefined" ? null : window.acode;
    const link = box && typeof box.require === "function" ? box.require("openUrl") : null;
    if (typeof link === "function") link(href);
  } catch (err) {
    console.warn("Monetloader: openUrl tidak tersedia, link luar dilewati.", err);
  }
}

function indexPage(pages) {
  const grid = pages.map((page) =>
    "- [" + esc(page.title) + "](#" + esc(page.id) + ")" + (page.mods ? " (" + count(page) + " entri)" : "")).join("\n");
  const quick = [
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
  ];
  const stats = (mod) => DATA.filter((entry) => entry.m === mod).length;
  return [
    { title: "Isi dokumentasi", md: "Tiap tab isinya daftar API satu kelompok. Panduan ada di tab berikutnya. Kotak pencarian di atas nyari ke semua halaman, bukan cuma tab yang lagi kebuka.\n\n" + grid },
    { title: "Cari cepat", md: "Pemanggilan yang paling sering dicari, semua nama fungsinya ada di data.\n\n" + quick.map(([need, call]) => "- **" + need + ":** `" + call + "`").join("\n") },
    {
      title: "Angka basis data",
      md: "`" + DATA.length + " entri`, `" + stats("opcode") + " opcode`, `" + stats("samp.events") + " event samp.events`, `" +
        stats("rpc") + " RPC`.\n\nDiambil dari source MonetLoaderOSS 3.8.0 (GPL-3.0).",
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
      note: onlySolid.has(name) ? "hanya solid" : "",
    })),
    regular: FADATA.pro.map(([name, code]) => {
      const alt = solid.get(name);
      return { name, code, style: "regular", pair: null, note: alt === undefined ? "" : alt === code ? "sama di solid" : "solid 0x" + alt.toString(16).toUpperCase() };
    }),
  };
}

function faIntro(entries) {
  if (!FADATA || !entries) return "Data ikon belum ada di `src/data/fa_font.json`.";
  const kilobytes = (part) => (FAFONT && FAFONT[part] ? Math.round((FAFONT[part].length * 3) / 4 / 1024) : 0);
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
        // label sudah esc(), isinya HTML dari renderer sendiri
        para.innerHTML = "<strong>" + esc(field[1]) + ":</strong> " + render(field[2]).replace(/^<p>|<\/p>$/g, "");
        box.appendChild(para);
        continue;
      }
      const para = el("p");
      para.innerHTML = render(line.trim()).replace(/^<p>|<\/p>$/g, ""); // isi panduan dari db.json, sudah lewat renderer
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
      // sebagian WebView menolak setSelectionRange; select() sudah memilih semua
      console.warn("Monetloader: setSelectionRange ditolak.", err);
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
  const line = done ? message + " tersalin" : "Gagal menyalin. Pilih teksnya lalu salin manual.";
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
  top.appendChild(el("span", null, "kode"));
  const button = el("button", "copy-button", "Salin");
  button.type = "button";
  button.setAttribute("aria-label", "Salin contoh kode");
  top.appendChild(button);
  pre.parentNode.insertBefore(wrap, pre);
  wrap.append(top, pre);
}

function cards(part) {
  if (part.rows) return rowCard(part);
  const holder = el("div");
  if (part.md) holder.innerHTML = render(part.md); // konten dari db.json, bukan masukan pengguna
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
  box.setAttribute("aria-label", "Salin " + call);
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
  holder.setAttribute("aria-label", "Daftar ikon, ketuk untuk menyalin pemanggilannya");
  const slice = list.slice(0, shown);
  for (const entry of slice) holder.appendChild(faCard(entry));
  if (list.length > slice.length) {
    const more = el("button", "more");
    more.type = "button";
    more.textContent = "Muat " + Math.min(ICON_PAGE, list.length - slice.length) + " ikon lagi (" + slice.length + "/" + list.length + ")";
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
    more.textContent = "Muat " + Math.min(size, rows_.length - shown) + " entri lagi (" + shown + "/" + rows_.length + ")";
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
  nav.setAttribute("aria-label", "Daftar isi halaman");
  nav.appendChild(el("p", "toc-h", "Di halaman ini"));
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
    .map(([key, n]) => ({ key, n, name: CATS[key].n, abbr: CATS[key].abbr }));
}

function errorPage() {
  const rows_ = ERRORS.map(([needle, name, cause, steps, code]) =>
    "### " + esc(name) + "\n\n- **Pesan di log:** " + esc(needle) + "\n- **Sebab:** " + esc(cause) + "\n" +
    "- **Perbaikan:** " + steps.map((s) => esc(s)).join(" ") +
    (code ? "\n- **Contoh:**\n\n```lua\n" + code + "\n```" : "")).join("\n\n");
  return [
    {
      title: "Galat yang sering muncul",
      md: "Pesan di bawah ditulis apa adanya seperti di `moonloader.log`, jadi bisa dicari dengan kotak pencarian. " +
        "Urutannya dari yang paling sering: sebagian besar skrip yang mati berhenti di empat pesan pertama.",
    },
    { title: "Daftar galat", md: rows_, rows: true },
  ];
}

const START_KEY = "monet-start-done";

function startPage() {
  const steps = [
    ["Siapkan game", "Pasang GTA SA-MP, MonetLoader, lalu klien SA-MP-nya di Android. Skrip ditaruh di folder `monetloader` pada penyimpanan bersama."],
    ["Tulis kerangka", "File `.lua` baru: direktif nama, `require`, lalu `main`. Tanpa `main` skrip tetap hidup hanya bila punya event."],
    ["Tunggu SA-MP", "`while not isSampAvailable() do wait(100) end` sebelum memakai fungsi `samp*`."],
    ["Pasang perintah", "`sampRegisterChatCommand('kerja', fungsi)` mendaftarkan perintah chat; argumennya masuk sebagai teks kedua."],
    ["Beri kabar", "`sampAddChatMessage` untuk pesan di chat, `printStringNow` untuk teks singkat di layar."],
    ["Uji di game", "Masuk server, ketik perintahnya, lihat `moonloader.log` bila tidak ada reaksi."],
    ["Rawat", "Pisahkan pekerjaan berjeda ke `lua_thread.create`, dan simpan pengaturan dengan `inicfg`."],
  ];
  const done = () => {
    try {
      return JSON.parse(localStorage.getItem(START_KEY) || "[]");
    } catch (err) {
      console.warn("Monetloader: progres mulai rusak, dianggap kosong.", err);
      return [];
    }
  };
  const card = el("section", "start");
  card.appendChild(el("h3", "", "Tujuh langkah"));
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
        // penyimpanan bisa ditolak, centang tetap jalan untuk sesi ini
        console.warn("Monetloader: progres mulai tidak tersimpan.", err);
      }
    });
    const head = el("p", "step-h");
    head.append(check, el("strong", "", title));
    item.append(head, el("p", "", text));
    list.appendChild(item);
  });
  card.appendChild(list);
  const intro = cards({ md: "Urutan ini mengikuti cara skrip dijalankan di Android: satu file, `main` sebagai titik masuk, dan SA-MP yang belum tentu siap saat skrip dimuat. Setiap langkah bisa ditandai selesai; tandanya disimpan di browser, bukan di file skrip." });
  return intro.concat([card]);
}

let pages = null;
let subs = new Map();

function pageList() {
  if (pages) return pages;
  const api = GROUPS.map((group) => ({
    id: group.id, abbr: group.abbr, title: group.title,
    sub: count(group) + " entri", mods: group.mods,
    build: () => listing(DATA.filter((entry) => group.mods.indexOf(entry.m) >= 0), group.title).flatMap(cards),
  }));
  const opcodePage = api.find((page) => page.id === "opcode");
  opcodePage.parent = "opcode";
  const docs = DOCS.map((entry) => ({
    id: entry[0], abbr: abbr(entry[1]), title: entry[1], md: entry[2], group: entry[3] || "Dasar",
    parent: "panduan",
    build: () => cards({ title: entry[1], md: entry[2] }),
  }));
  const docGroups = [];
  for (const page of docs) {
    let group = docGroups.find((item) => item.name === page.group);
    if (!group) docGroups.push((group = { name: page.group, pages: [] }));
    group.pages.push(page);
  }
  const cats = opcodeCats().map((cat) => ({
    id: "op-" + cat.key, abbr: cat.abbr, title: cat.name, sub: cat.n + " opcode",
    parent: "opcode",
    build: () => {
      const items = DATA.filter((entry) => entry.m === "opcode" && entry.c === cat.key);
      return listing(items, cat.name, items.length + " opcode yang bekerja pada objek " + cat.key +
        " menurut Sanny Builder Library. Nomor opcode dan urutan argumennya sama dengan yang tertulis di sana.", true).flatMap(cards);
    },
  }));
  subs = new Map([
    ["opcode", { kind: "one", pages: [opcodePage].concat(cats) }],
    ["panduan", { kind: "groups", groups: docGroups }],
  ]);
  pages = [{
    id: "indeks", abbr: "IX", title: "Indeks dokumentasi", sub: DATA.length + " entri",
    build: () => indexPage(api).flatMap(cards),
  }, {
    id: "brangkas", abbr: "MU", title: "Mulai dari nol", sub: "Tujuh langkah",
    build: () => startPage(),
  }, {
    id: "galat", abbr: "GA", title: "Galat dan penyebabnya", sub: ERRORS.length + " pesan",
    build: () => errorPage().flatMap(cards),
  }];

  return pages.concat(api, [
    { id: "panduan", abbr: "PD", title: "Panduan", sub: docs.length + " halaman", guide: docs[0] },
    { id: "rpcapi", abbr: "RP", title: "Event jaringan dan RPC", build: () => rpcPage().flatMap(cards) },
    {
      id: "fa", abbr: "FA", title: "Font Awesome",
      sub: FADATA ? FADATA.pro.length + " regular, " + FADATA.solid.length + " solid" : "",
      build: () => {
        const list = faEntries();
        const out = cards({ md: faIntro(list) });
        if (!list) return out;
        return out.concat([
          faSection("Solid dari fAwesome6_solid.lua (" + list.solid.length + ")", "solid", list.solid),
          faSection("Regular dari fAwesome6.lua (" + list.regular.length + ")", "regular", list.regular),
        ]);
      },
    },
  ]);
}

const cache = new Map();
const content = (entry) => {
  const real = entry.guide || entry;
  let list = cache.get(real.id);
  if (!list) cache.set(real.id, (list = real.build()));
  return list;
};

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

export function mountPanel() {
  const root = el("div");
  root.id = "monet";

  const bar = el("div", "bar");
  bar.setAttribute("role", "tablist");
  const find = el("div", "find");
  const box = el("input");
  box.type = "search";
  box.placeholder = "Cari kartu dan baris di halaman ini";
  box.setAttribute("aria-label", "Cari dokumentasi");
  const tally = el("span", "count");
  find.append(box, tally);

  const head = el("div", "head");
  const body = el("div", "body");
  const empty = el("p", "empty", "Tidak ada kartu yang cocok. Hapus kata di kotak pencarian atau tekan Semua.");
  empty.hidden = true;
  const toast = el("div", "toast");
  toast.setAttribute("role", "status");
  toast.setAttribute("aria-live", "polite");
  const live = el("span", "sr");
  live.setAttribute("role", "status");
  live.setAttribute("aria-live", "polite");
  root.append(bar, find, head, body, toast, live);
  const fromSource = DATA.filter((entry) => entry.m !== "rpcnum" && entry.m !== "packetnum").length;
  root.appendChild(el("p", "credit",
    DATA.length + " entri (" + fromSource + " dari source MonetLoaderOSS 3.8.0, " +
    (DATA.length - fromSource) + " nomor RPC dan paket). Ikon Font Awesome 6 Free (OFL 1.1). Glif diambil dari fAwesome6.lua."));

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
    const extra = icons ? icons + " ikon" : shownRows ? shownRows + " baris" : "";
    tally.textContent = !total ? "" : needle
      ? shownCards + "/" + total + " kartu" + (extra ? ", " + extra : "")
      : shownCards + "/" + total + " kartu";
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
      rowOf("Kelompok", heads, "__g-" + at.name);
      rowOf("Halaman", at.pages, active.id);
    }
    const on = subbar.querySelector("button.on");
    if (on && typeof on.scrollIntoView === "function") on.scrollIntoView({ block: "nearest", inline: "nearest" });
  };

  const title = (text, sub) => {
    head.innerHTML = "";
    const crumb = el("p", "crumb");
    crumb.appendChild(document.createTextNode("Dokumentasi"));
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
    if (!parts.length) body.appendChild(el("p", "empty", "Halaman ini belum ada isinya."));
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
    title("Semua bagian");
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

  tab({ id: "*", title: "Semua bagian", abbr: "ALL" }, "Semua", showAll);

  for (const entry of list) tab(entry);

  const remember = () => {
    try {
      localStorage.setItem("monet-tab", swipeTab || "*");
    } catch (err) {
      console.warn("Monetloader: tab terakhir tidak tersimpan.", err);
    }
  };

  const openTab = (entry) => {
    if (entry.id === "*") showAll();
    else show(entry.guide || entry);
    remember();
  };

  // urutan geser ikut bilah tab; tab bersub-tab dibuka di halaman terakhir
  const swipes = () => {
    const order = [{ id: "*", title: "Semua bagian", abbr: "ALL" }];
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
          code.textContent = "tersalin";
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
      copyText(((code || pre).textContent || "").replace(/\n+$/, "")).then((ok) => copied(root, "Contoh kode", ok));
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
    console.warn("Monetloader: tab terakhir tidak bisa dibaca.", err);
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

