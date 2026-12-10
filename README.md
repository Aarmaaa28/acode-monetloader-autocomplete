# Monetloader AutoComplete

Plugin Acode buat nulis skrip Lua MonetLoader di GTA SA-MP. Isinya autocomplete,
tooltip, penanda salah tulis, dan panel dokumentasi. Semua datanya diambil dari source
[xefinity/MonetLoaderOSS](https://github.com/xefinity/MonetLoaderOSS) 3.8.0 dan library Lua yang ada
di dalamnya.

## Apa yang didapat

- Saran waktu ngetik: opcode, fungsi `samp*`, anggota `imgui.` dan `mimgui`, `sampfuncs.`, `sampev.`,
  nama modul di `require("...")`, sampai kunci tabel lokal di file yang lagi dibuka.
- Tooltip berisi signature, keterangan, opcode, dan file asal.
- Nama yang salah tulis ditandai, ada tombol "Ganti ke ..." buat langsung benerin.
- Tombol "Dokumentasi" di sisi kanan editor.
- Panel dokumentasi 14 tab, dari Indeks, Mulai dari nol, dan Galat sampai Font Awesome. Tab Opcode
  dan Panduan punya sub-tab sendiri. Panelnya bisa digeser ke samping buat pindah tab.

## Isi datanya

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

Totalnya 3.646 entri, 27 halaman panduan, 37 kategori opcode, dan 16 pesan galat. Keterangan opcode
pakai bahasa Indonesia.

## Kontributor

Mau bantu? Fork repo ini, bikin branch, lalu kirim pull request. Ngobrol di Discord:
**https://discord.gg/bZmNuJFT2c**

## Lisensi

Plugin ini MIT, teksnya ada di [LICENSE](LICENSE). Datanya diambil dari MonetLoaderOSS yang GPL-3.0,
ikonnya dari Font Awesome 6 Free (CC BY 4.0).
