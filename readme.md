# Monetloader AutoComplete

Acode plugin for writing MonetLoader Lua scripts (GTA SA-MP). You get autocomplete, tooltips,
typo checking, and a docs panel. The data is pulled from
[xefinity/MonetLoaderOSS](https://github.com/xefinity/MonetLoaderOSS) 3.8.0 and the Lua libs
that ship with it.

English is the default language. Indonesian is there too — switch with the EN/ID buttons in
the docs panel, on the plugin's home page, or in the plugin settings.

## What it does

- Completions while you type: opcodes, `samp*` functions, members of `imgui.` and `mimgui`,
  `sampfuncs.`, `sampev.`, module names in `require("...")`, even keys from local tables in the
  open file.
  For these to pop up on their own, Acode's own **Live autocompletion** and
  **Language completion** editor settings have to be on.
- Tooltips show the signature, what the thing does, its opcode, and where it came from.
- Typos get marked. Tap "Change to ..." and it swaps in the right name.
- There's a "Documentation" button on the right side of the editor. That opens the docs.
- The docs panel has 14 tabs: Index, Starting from scratch, Errors, Font Awesome, and the rest.
  Opcode and Guides have sub-tabs of their own. Swipe sideways to move between tabs.

## Data

| Section | Count | Source |
| --- | --- | --- |
| Game opcodes | 1,483 | `cpp/script/opcodes.cpp` + Sanny Builder Library |
| mimgui | 798 | `dist/lib/mimgui/` |
| SA-MP and RakNet functions | 388 | `cpp/script/luafuncs.cpp`, `dist/lib/sampfuncs.lua` |
| `dist/lib` libs | 349 | `requests`, `socket`, `copas`, `ltn12`, `memory`, and more |
| `samp.events` events | 199 | `dist/lib/samp/events.lua` |
| `widgets.lua` constants | 189 | `dist/lib/widgets.lua` |
| Natives, audio, rendering, globals | 151 | `cpp/script/`, `cpp/game/` |
| Lua 5.1 and keywords | 82 | Lua 5.1 manual |
| Modules and script lifecycle events | 32 | `script_manager.cpp` |
| RPC and packet numbers | 138 + 51 | `sampfuncs.lua`, RPC List samp-packet-list |

3,646 entries in total, plus 27 guide pages, 37 opcode categories, and 16 error messages.
Descriptions and guides are in English and Indonesian.

## Contributing

PRs welcome. Fork it, make a branch, send a pull request. Or come chat on Discord:
**https://discord.gg/bZmNuJFT2c**

## License

MIT, see [LICENSE](LICENSE). Data is from MonetLoaderOSS (GPL-3.0), icons are from Font
Awesome 6 Free (CC BY 4.0).

---

## Bahasa Indonesia

Plugin Acode buat nulis skrip Lua MonetLoader di GTA SA-MP. Isinya autocomplete, tooltip,
penanda salah tulis, dan panel dokumentasi. Semua datanya diambil dari source
[xefinity/MonetLoaderOSS](https://github.com/xefinity/MonetLoaderOSS) 3.8.0 dan library Lua
yang ada di dalamnya.

Bahasa bawaannya Inggris. Bahasa Indonesia juga ada — ganti lewat tombol EN/ID di panel
dokumentasi, di halaman plugin, atau di pengaturan plugin.

### Apa yang didapat

- Saran waktu ngetik: opcode, fungsi `samp*`, anggota `imgui.` dan `mimgui`, `sampfuncs.`,
  `sampev.`, nama modul di `require("...")`, sampai kunci tabel lokal di file yang lagi dibuka.
  Biar saran ini muncul sendiri, pengaturan editor Acode **Live autocompletion**
  dan **Language completion** harus menyala.
- Tooltip berisi signature, keterangan, opcode, dan file asal.
- Nama yang salah tulis ditandai, ada tombol "Ganti ke ..." buat langsung benerin.
- Tombol "Dokumentasi" di sisi kanan editor.
- Panel dokumentasi 14 tab, dari Indeks, Mulai dari nol, dan Galat sampai Font Awesome. Tab
  Opcode dan Panduan punya sub-tab sendiri. Panelnya bisa digeser ke samping buat pindah tab.

### Isi datanya

| Bagian | Jumlah | Sumber |
| --- | --- | --- |
| Opcode game | 1.483 | `cpp/script/opcodes.cpp` + Sanny Builder Library |
| mimgui | 798 | `dist/lib/mimgui/` |
| Fungsi SA-MP dan RakNet | 388 | `cpp/script/luafuncs.cpp`, `dist/lib/sampfuncs.lua` |
| Library `dist/lib` | 349 | `requests`, `socket`, `copas`, `ltn12`, `memory`, dan lain-lain |
| Event `samp.events` | 199 | `dist/lib/samp/events.lua` |
| Konstanta `widgets.lua` | 189 | `dist/lib/widgets.lua` |
| Native, audio, render, global | 151 | `cpp/script/`, `cpp/game/` |
| Lua 5.1 dan kata kunci | 82 | manual Lua 5.1 |
| Modul dan event siklus skrip | 32 | `script_manager.cpp` |
| Nomor RPC dan paket | 138 + 51 | `sampfuncs.lua`, RPC List samp-packet-list |

Totalnya 3.646 entri, 27 halaman panduan, 37 kategori opcode, dan 16 pesan galat. Keterangan
dan panduannya ada dalam bahasa Inggris dan Indonesia.

### Kontributor

Mau bantu? Fork repo ini, bikin branch, lalu kirim pull request. Ngobrol di Discord:
**https://discord.gg/bZmNuJFT2c**

### Lisensi

Plugin ini MIT, teksnya ada di [LICENSE](LICENSE). Datanya diambil dari MonetLoaderOSS yang
GPL-3.0, ikonnya dari Font Awesome 6 Free (CC BY 4.0).
