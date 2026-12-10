import css from "./style.css";
import { DATA, cfg, complete, decorate, describe, known, lookup, quoted, typo, el } from "./core.js";
import { mountPanel, unloadFaces } from "./docs.js";

const PLUGIN_ID = "com.monetloader.autocomplete";

const RETRY_DELAYS = [250, 600, 1400, 3000, 6000, 12000];
const SIDE_ICON = "data:image/svg+xml," + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#fff" ' +
  'stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H11v16H5.5A1.5 ' +
  '1.5 0 0 1 4 18.5Z"/><path d="M11 4h7.5A1.5 1.5 0 0 1 20 5.5v13a1.5 1.5 0 0 1-1.5 1.5H11"/><path d="M14.5 9h2.5"/>' +
  '<path d="M14.5 12h2.5"/><path d="M14.5 15h2.5"/></svg>');
let side = null;
const SESSION = {};
const mine = () => window.__monetOwner === SESSION;
const homeCss = ".home{padding:16px 16px 20px;font-size:14.5px;line-height:1.62}" +
  ".home p{margin:9px 0;max-width:68ch}.home ul{margin:8px 0;padding-left:20px;max-width:68ch}.home li{margin:0 0 5px}" +
  ".home .open{min-height:44px;margin:6px 0 10px;padding:9px 16px;border:1px solid rgba(127,127,127,.4);" +
  "border-radius:6px;background:none;color:inherit;font:inherit;font-weight:600;cursor:pointer}" +
  ".home .open:hover{border-color:var(--link-text-color,#6ea8d8)}.home .fine{font-size:12px;opacity:.55}";

const api = () => window.acode;
const manager = () => window.editorManager;
// acode.require melempar untuk modul yang tidak ada (mis. sideButton di Acode lama)
const need = (name) => {
  try {
    return api().require(name);
  } catch {
    return null; // modul belum ada di versi Acode ini
  }
};

// satu <style> untuk panel dan tooltip; id-nya mencegah suntik ganda
function style() {
  const host = document.head || document.documentElement;
  const old = host.querySelector("#monet-css");
  if (old) return old;
  const node = document.createElement("style");
  node.id = "monet-css";
  node.textContent = css;
  host.appendChild(node);
  return node;
}

function audit(text) {
  const found = [];
  const lines = text.split("\n");
  for (let i = 0; i < lines.length && found.length < 20; i++) {
    const line = lines[i];
    if (line.length < 6 || /^\s*--/.test(line)) continue;
    let at = 0;
    for (const name of line.match(/[A-Za-z_]\w*(?:\.[A-Za-z_]\w*)*/g) || []) {
      at = line.indexOf(name, at);
      const skip = name.length < 6 && name.indexOf(".") < 0;
      if (!skip && !known(name) && !quoted(line, at)) {
        const fix = typo(name);
        if (fix) found.push({ line: i, at, name, fix });
      }
      at += name.length;
    }
  }
  return found;
}

let view = null;
let marked = null;
let page = null;
let panel = null;
let watcher = null;
let timer = null;

function extensions() {
  const cm = cfg.cm;
  const out = [];
  if (cm.view && cm.view.hoverTooltip) {
    out.push(cm.view.hoverTooltip((target, pos, side) => {
      if (!mine()) return null;
      const word = target.state.wordAt(pos);
      if (!word || (word.from === pos && side < 0) || (word.to === pos && side > 0)) return null;
      if (quoted(target.state.doc.toString(), word.from)) return null;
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
          // layar sentuh tak pernah kirim mouseleave, jadi ditutup dari event global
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
    out.push(cm.lint.linter((self) => {
      if (!mine() || self.state.doc.length > 60000) return [];
      const doc = self.state.doc;
      return audit(doc.toString()).map((f) => {
        const from = doc.line(f.line + 1).from + f.at;
        return {
          from,
          to: from + f.name.length,
          severity: "warning",
          message: f.name + " tidak ada di data Monetloader. Mungkin " + f.fix + "?",
          actions: [{
            name: "Ganti ke " + f.fix,
            apply(target, a, b) {
              target.dispatch({ changes: { from: a, to: b, insert: f.fix } });
            },
          }],
        };
      });
    }));
  }
  return out;
}

function attach() {
  if (view) return;
  const live = manager() && manager().editor;
  if (!live || !live.state || !manager().isCodeMirror) return;
  if (!cfg.cm) cfg.cm = need("codemirror");
  if (!cfg.cm || !cfg.cm.state || !cfg.cm.lint) {
    setTimeout(attach, 1200);
    return;
  }
  view = live;
  cfg.cm.view = live;
  const { EditorState, StateEffect, StateField } = cfg.cm.state;
  if (!marked) marked = StateField.define({ create: () => 1, update: (value) => value });

  if (live.state.field(marked, false)) return;
  style();
  const source = (context) => {
    if (!mine()) return null;
    closeTip();
    const result = complete(context.state.doc.toString(), context.pos, context.explicit);
    if (!result) return null;
    return { from: result.from, validFor: /^[\w.]*$/, options: decorate(result.options) };
  };
  live.dispatch({
    effects: StateEffect.appendConfig.of([marked, EditorState.languageData.of(() => [{ autocomplete: source }])].concat(extensions())),
  });
}

// host bisa view editor atau view tooltip; dispatch gagal berarti editor sudah mati
function closeTip(host) {
  const target = host || view;
  const close = cfg.cm && cfg.cm.view && cfg.cm.view.closeHoverTooltips;
  if (!close || !target) return;
  try {
    target.dispatch({ effects: close });
  } catch (err) {
    // lepas view supaya attach() memasang ulang
    console.warn("Monetloader: tooltip gagal ditutup.", err);
    if (target === view) view = null;
  }
}

function detach() {
  closeTip();
  view = null;
  if (cfg.cm) cfg.cm.view = null;
}

function showPanel() {
  closeTip();
  if (!page) return;
  if (!panel) {
    panel = mountPanel();
    panel.holder = el("div");
    panel.holder.appendChild(panel.root);
  }
  const host = page.body || page;
  host.innerHTML = "";
  host.appendChild(panel.holder);
  style();
  if (typeof page.show === "function") page.show();
}

function home() {
  if (!page) return;
  const host = page.body || page;
  const wrap = el("div", "home");
  const title = el("p");
  title.appendChild(el("b", null, "Monetloader AutoComplete"));
  title.appendChild(document.createTextNode(". " + DATA.length + " entri dari source MonetLoaderOSS 3.8.0, dan panduannya ditulis dari source yang sama."));
  const list = el("ul");
  for (const line of [
    "Saran saat ngetik: fungsi opcode, fungsi samp*, anggota imgui., sampfuncs., sampev., dan nama pustaka di dalam require(\"...\").",
    "Tooltip waktu nama ditahan, plus penanda buat nama yang nggak ada di data.",
    "Indeks API per kelompok, nomor RPC, dan panduan per topik ada di panel dokumentasi.",
  ]) list.appendChild(el("li", null, line));
  const action = el("button", "open", "Buka dokumentasi");
  action.type = "button";
  action.addEventListener("click", showPanel);
  wrap.append(title, list, action, el("p", "fine", "Data dari source GPL-3.0 (MonetLoaderOSS)."));
  host.innerHTML = "";
  const sheet = el("style");
  sheet.textContent = homeCss;
  host.append(sheet, wrap);
}

const settings = [
  { key: "enabled", text: "Saran muncul saat ngetik", checkbox: true, value: true },
  { key: "minChars", text: "Huruf minimal sebelum saran muncul", prompt: "2", promptType: "number", value: 2 },
  { key: "maxShown", text: "Saran maksimal yang ditampilkan", prompt: "60", promptType: "number", value: 60 },
];

function save(key, value) {
  if (key === "enabled") cfg.enabled = !!value;
  else {
    // batas atas supaya daftar saran tetap ringan di HP
    const number = parseInt(value, 10);
    if (number > 0) cfg[key] = Math.min(number, key === "maxShown" ? 200 : 6);
  }
  const store = need("settings");
  if (!store) return;
  store.value[PLUGIN_ID] = { enabled: cfg.enabled, minChars: cfg.minChars, maxShown: cfg.maxShown };
  if (typeof store.update === "function") store.update();
}

function load() {
  const store = need("settings");
  const saved = store && store.value && store.value[PLUGIN_ID];
  if (!saved) return;
  if (typeof saved.enabled === "boolean") cfg.enabled = saved.enabled;
  if (saved.minChars > 0) cfg.minChars = saved.minChars;
  if (saved.maxShown > 0) cfg.maxShown = saved.maxShown;
}

// detach() menutup tooltip, attach() memasang ulang di view baru
const switchFile = () => {
  detach();
  attach();
};

// editor bisa muncul belakangan: coba ulang enam kali, lalu MutationObserver
function keepTrying() {
  if (timer) return;
  const again = () => {
    if (!timer) return;
    detach();
    attach();
  };
  for (const ms of RETRY_DELAYS) setTimeout(again, ms);
  if (!watcher && typeof MutationObserver === "function") {
    watcher = new MutationObserver(() => {
      const live = manager() && manager().editor;
      if (!view && live && live.state) keepTrying();
    });
    watcher.observe(document.body || document.documentElement, { childList: true, subtree: true });
  }
  timer = setTimeout(() => {
    timer = null;
    if (watcher) watcher.disconnect();
    watcher = null;
  }, RETRY_DELAYS[RETRY_DELAYS.length - 1] + 500);
}

// sideButton baru ada di Acode v316+, jadi tombol samping cuma bonus
function sideButton() {
  if (side) {
    side.show();
    return;
  }
  const make = need("sideButton");
  if (typeof make !== "function") return;
  if (api() && typeof api().addIcon === "function") api().addIcon("monet-docs", SIDE_ICON, { monochrome: true });
  side = make({
    text: "Dokumentasi",
    icon: "monet-docs",
    onclick: () => showPanel(),
  });
  side.show();
}

export function start(host) {
  page = host || null;
  window.__monetOwner = SESSION;
  load();
  attach();
  keepTrying();
  sideButton();
  if (manager() && typeof manager().on === "function") {
    manager().on("switch-file", switchFile);
    manager().on("file-loaded", () => closeTip());
  }

  if (!view) window.addEventListener("load", switchFile);
  home();
}

export function stop() {
  if (window.__monetOwner === SESSION) window.__monetOwner = null;
  if (side) {
    try {
      side.hide();
    } catch (err) {
      console.warn("Monetloader: tombol samping gagal dilepas.", err);
    }
    side = null;
  }
  window.removeEventListener("load", switchFile);
  if (watcher) watcher.disconnect();
  watcher = null;
  if (timer) clearTimeout(timer);
  timer = null;
  if (manager() && typeof manager().off === "function") {
    manager().off("switch-file", switchFile);
    manager().off("file-loaded", () => closeTip());
  }
  detach();

  const host = page && (page.body || page);
  if (host) host.innerHTML = "";
  if (panel && panel.root && typeof panel.root.remove === "function") panel.root.remove();
  unloadFaces();
  const sheet = document.getElementById("monet-css");
  if (sheet) sheet.remove();
  page = null;
  panel = null;
}

if (window.acode) {
  window.acode.setPluginInit(PLUGIN_ID, (baseUrl, $page) => start($page), { list: settings, cb: save });
  window.acode.setPluginUnmount(PLUGIN_ID, stop);
}
