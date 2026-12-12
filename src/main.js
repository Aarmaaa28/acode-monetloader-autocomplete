import css from "./style.css";
import { DATA, cfg, complete, decorate, describe, known, lookup, quoted, typo, el } from "./core.js";
import { mountPanel, resetPanel, unloadFaces } from "./docs.js";
import { lang, savedLang, setLang, t } from "./i18n.js";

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
// acode.require throws for missing modules (e.g. sideButton on old Acode)
const need = (name) => {
  try {
    return api().require(name);
  } catch {
    return null; // module not in this Acode version yet
  }
};

// one <style> for panel and tooltip; the id stops double injection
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
          // touch screens never send mouseleave, so close it from global events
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
          message: t("typoMessage", { name: f.name, fix: f.fix }),
          actions: [{
            name: t("typoFix", { fix: f.fix }),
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

// host can be the editor view or a tooltip view; a failed dispatch means the editor is gone
function closeTip(host) {
  const target = host || view;
  const close = cfg.cm && cfg.cm.view && cfg.cm.view.closeHoverTooltips;
  if (!close || !target) return;
  try {
    target.dispatch({ effects: close });
  } catch (err) {
    // drop the view so attach() sets it up again
    console.warn("Monetloader: tooltip failed to close.", err);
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
    panel = mountPanel((code) => {
      persistLang(code);
      panel = null;
      refreshSide();
      showPanel();
    });
    panel.holder = el("div");
    panel.holder.appendChild(panel.root);
  }
  const host = page.body || page;
  host.innerHTML = "";
  host.appendChild(panel.holder);
  style();
  if (typeof page.show === "function") page.show();
}

function langToggle(onPick) {
  const bar = el("div");
  bar.style.cssText = "display:flex;gap:6px;margin:10px 0";
  bar.setAttribute("role", "group");
  bar.setAttribute("aria-label", "Language / Bahasa");
  for (const [code, label] of [["en", "English"], ["id", "Indonesia"]]) {
    const button = el("button", "open", label);
    button.type = "button";
    button.setAttribute("aria-pressed", lang() === code ? "true" : "false");
    if (lang() === code) button.style.fontWeight = "700";
    button.addEventListener("click", () => {
      if (lang() === code) return;
      setLang(code);
      resetPanel();
      panel = null;
      persistLang(code);
      refreshSide();
      onPick();
    });
    bar.appendChild(button);
  }
  return bar;
}

function home() {
  if (!page) return;
  const host = page.body || page;
  const wrap = el("div", "home");
  const title = el("p");
  title.appendChild(el("b", null, "Monetloader AutoComplete"));
  title.appendChild(document.createTextNode(t("homeIntro", { n: DATA.length })));
  const list = el("ul");
  for (const line of [t("homeLine1"), t("homeLine2"), t("homeLine3")]) {
    list.appendChild(el("li", null, line));
  }
  const action = el("button", "open", t("openDocs"));
  action.type = "button";
  action.addEventListener("click", showPanel);
  wrap.append(title, list, langToggle(home), action, el("p", "fine", t("homeFine")));
  host.innerHTML = "";
  const sheet = el("style");
  sheet.textContent = homeCss;
  host.append(sheet, wrap);
}

// Settings labels are static in Acode, so they carry both languages,
// English first.
const settings = [
  { key: "lang", text: "Language / Bahasa (en/id)", prompt: "en", value: "en" },
  { key: "enabled", text: "Suggestions while typing / Saran saat ngetik", checkbox: true, value: true },
  { key: "minChars", text: "Minimum letters before suggestions / Huruf minimal sebelum saran muncul", prompt: "2", promptType: "number", value: 2 },
  { key: "maxShown", text: "Max suggestions shown / Saran maksimal yang ditampilkan", prompt: "60", promptType: "number", value: 60 },
];

function persistLang(code) {
  const store = need("settings");
  if (!store) return;
  const saved = store.value[PLUGIN_ID] || {};
  store.value[PLUGIN_ID] = {
    enabled: cfg.enabled, minChars: cfg.minChars, maxShown: cfg.maxShown,
    ...saved, lang: code,
  };
  if (typeof store.update === "function") store.update();
}

function refreshSide() {
  if (!side) return;
  try {
    side.hide();
  } catch {
    // already gone; sideButton() below recreates it
  }
  side = null;
  sideButton();
}

function save(key, value) {
  if (key === "lang") {
    setLang(String(value || "en").trim().toLowerCase());
    resetPanel();
    panel = null;
    refreshSide();
    home();
  } else if (key === "enabled") cfg.enabled = !!value;
  else {
    // upper bound so the suggestion list stays light on a phone
    const number = parseInt(value, 10);
    if (number > 0) cfg[key] = Math.min(number, key === "maxShown" ? 200 : 6);
  }
  const store = need("settings");
  if (!store) return;
  store.value[PLUGIN_ID] = {
    enabled: cfg.enabled, minChars: cfg.minChars, maxShown: cfg.maxShown, lang: lang(),
  };
  if (typeof store.update === "function") store.update();
}

function load() {
  const store = need("settings");
  const saved = store && store.value && store.value[PLUGIN_ID];
  setLang(saved && saved.lang ? saved.lang : savedLang());
  if (!saved) return;
  if (typeof saved.enabled === "boolean") cfg.enabled = saved.enabled;
  if (saved.minChars > 0) cfg.minChars = saved.minChars;
  if (saved.maxShown > 0) cfg.maxShown = saved.maxShown;
}

// detach() closes the tooltip, attach() sets up again on the new view
const switchFile = () => {
  detach();
  attach();
};

// the editor can show up late: retry six times, then a MutationObserver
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

// sideButton only exists in Acode v316+, so the side button is a bonus
function sideButton() {
  if (side) {
    side.show();
    return;
  }
  const make = need("sideButton");
  if (typeof make !== "function") return;
  if (api() && typeof api().addIcon === "function") api().addIcon("monet-docs", SIDE_ICON, { monochrome: true });
  side = make({
    text: t("docs"),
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
      console.warn("Monetloader: side button failed to detach.", err);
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
