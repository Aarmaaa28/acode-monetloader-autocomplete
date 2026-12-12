// English first, Indonesian second. Every user-facing string lives here or
// in the data files (xe/titleEn/mdEn/... for English, x/title/md/... for
// Indonesian). pick() falls back to whichever language exists.

export const state = { lang: "en" };
export const lang = () => state.lang;

export function setLang(lang) {
  state.lang = lang === "id" ? "id" : "en";
  try {
    localStorage.setItem("monet-lang", state.lang);
  } catch {
    // storage can be refused; the setting still applies for this session
  }
  return state.lang;
}

export function savedLang() {
  try {
    const lang = localStorage.getItem("monet-lang");
    if (lang === "en" || lang === "id") return lang;
  } catch {
    // ignore, English is the default anyway
  }
  return "en";
}

export const pick = (en, id) =>
  state.lang === "id" ? id || en || "" : en || id || "";

const STR = {
  docs: { en: "Documentation", id: "Dokumentasi" },
  entries: { en: "{n} entries", id: "{n} entri" },
  pages: { en: "{n} pages", id: "{n} halaman" },
  messages: { en: "{n} messages", id: "{n} pesan" },
  all: { en: "All", id: "Semua" },
  allSections: { en: "All sections", id: "Semua bagian" },
  guides: { en: "Guides", id: "Panduan" },
  group: { en: "Group", id: "Kelompok" },
  page: { en: "Page", id: "Halaman" },
  searchPlaceholder: {
    en: "Search cards and rows on this page",
    id: "Cari kartu dan baris di halaman ini",
  },
  searchLabel: { en: "Search the docs", id: "Cari dokumentasi" },
  noMatch: {
    en: "No cards match. Clear the search box or tap All.",
    id: "Tidak ada kartu yang cocok. Hapus kata di kotak pencarian atau tekan Semua.",
  },
  emptyPage: { en: "This page is empty in the database.", id: "Halaman ini kosong di database." },
  emptyHere: { en: "Nothing here yet.", id: "Halaman ini belum ada isinya." },
  fullList: { en: "Full list", id: "Daftar lengkap" },
  signature: { en: "Signature", id: "Tanda panggil" },
  description: { en: "Description", id: "Keterangan" },
  file: { en: "File", id: "File" },
  returns: { en: "returns: ", id: "hasil: " },
  snippet: { en: "snippet", id: "kerangka" },
  memberOf: { en: "member of", id: "anggota" },
  tableKey: {
    en: "`{root}.{key}`, a key of the `{root}` table in this file.",
    id: "`{root}.{key}`, kunci tabel `{root}` di file ini.",
  },
  typoMessage: {
    en: "{name} isn't in the MonetLoader data. Did you mean {fix}?",
    id: "{name} tidak ada di data Monetloader. Mungkin {fix}?",
  },
  typoFix: { en: "Change to {fix}", id: "Ganti ke {fix}" },
  copied: { en: "{what} copied", id: "{what} tersalin" },
  copyFailed: {
    en: "Copy failed. Select the text and copy it by hand.",
    id: "Gagal menyalin. Pilih teksnya lalu salin manual.",
  },
  code: { en: "code", id: "kode" },
  copy: { en: "Copy", id: "Salin" },
  copyCode: { en: "Copy the code example", id: "Salin contoh kode" },
  codeExample: { en: "Code example", id: "Contoh kode" },
  copyCall: { en: "Copy {call}", id: "Salin {call}" },
  iconList: {
    en: "Icon list, tap to copy the call",
    id: "Daftar ikon, ketuk untuk menyalin pemanggilannya",
  },
  loadMoreIcons: { en: "Load {n} more icons ({shown}/{total})", id: "Muat {n} ikon lagi ({shown}/{total})" },
  loadMoreEntries: { en: "Load {n} more entries ({shown}/{total})", id: "Muat {n} entri lagi ({shown}/{total})" },
  icons: { en: "{n} icons", id: "{n} ikon" },
  rows: { en: "{n} rows", id: "{n} baris" },
  cards: { en: "{shown}/{total} cards", id: "{shown}/{total} kartu" },
  onThisPage: { en: "On this page", id: "Di halaman ini" },
  tocLabel: { en: "Page contents", id: "Daftar isi halaman" },
  solidOnly: { en: "solid only", id: "hanya solid" },
  sameInSolid: { en: "same in solid", id: "sama di solid" },
  credit: {
    en: "{total} entries ({fromSource} from the MonetLoaderOSS 3.8.0 source, {rpc} RPC and packet numbers). Font Awesome 6 Free icons (OFL 1.1). Glyphs come from fAwesome6.lua.",
    id: "{total} entri ({fromSource} dari source MonetLoaderOSS 3.8.0, {rpc} nomor RPC dan paket). Ikon Font Awesome 6 Free (OFL 1.1). Glif diambil dari fAwesome6.lua.",
  },
  homeIntro: {
    en: ". {n} entries from the MonetLoaderOSS 3.8.0 source, and the guides are written from that same source.",
    id: ". {n} entri dari source MonetLoaderOSS 3.8.0, dan panduannya ditulis dari source yang sama.",
  },
  homeLine1: {
    en: "Completions while you type: opcode functions, samp* functions, members of imgui., sampfuncs., sampev., and library names inside require(\"...\").",
    id: "Saran saat ngetik: fungsi opcode, fungsi samp*, anggota imgui., sampfuncs., sampev., dan nama pustaka di dalam require(\"...\").",
  },
  homeLine2: {
    en: "Tooltips when you hold a name, plus markers for names that aren't in the data.",
    id: "Tooltip waktu nama ditahan, plus penanda buat nama yang nggak ada di data.",
  },
  homeLine3: {
    en: "The API index by group, RPC numbers, and guides by topic are in the docs panel.",
    id: "Indeks API per kelompok, nomor RPC, dan panduan per topik ada di panel dokumentasi.",
  },
  openDocs: { en: "Open the docs", id: "Buka dokumentasi" },
  homeFine: {
    en: "Data from the GPL-3.0 source (MonetLoaderOSS).",
    id: "Data dari source GPL-3.0 (MonetLoaderOSS).",
  },
};

export function t(key, vars) {
  const entry = STR[key];
  let text = entry ? pick(entry.en, entry.id) : key;
  if (vars) {
    for (const name of Object.keys(vars)) {
      text = text.split("{" + name + "}").join(String(vars[name]));
    }
  }
  return text;
}
