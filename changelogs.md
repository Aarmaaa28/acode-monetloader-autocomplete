# Changelogs

## 1.1.0

English and Indonesian, English first. The whole plugin now speaks both:
the UI, all 27 guide pages, every entry description, RPC notes, and error
messages. English is the default; switch with the EN/ID buttons in the docs
panel or in the plugin settings.

Suggestions while typing work now. The completion source was being recreated
on every editor state change, and CodeMirror tells sources apart by identity,
so each query looked like a new source and never finished. It is one stable
function now, the hooks re-attach when Acode swaps the editor state, and the
plugin asks for the popup itself instead of depending on Acode's Live
autocompletion setting. Works on Acode 1.12 (970) and up.

The docs panel uses Acode's own theme colors, so it matches the app instead
of looking like a web page dropped into it. Tabs look like Acode's file tabs,
code blocks and tables use the header color, and the pill buttons, dashed
outlines, and tiny uppercase labels are gone.

Bahasa Inggris dan Indonesia, Inggris dulu. Sekarang seluruh plugin bisa dua
bahasa: UI, 27 halaman panduan, semua keterangan entri, catatan RPC, dan pesan
galat. Bawaannya bahasa Inggris; ganti lewat tombol EN/ID di panel dokumentasi
atau di pengaturan plugin.

Saran waktu ngetik sekarang jalan. Sumber sarannya dulu dibuat ulang setiap
state editor berubah, padahal CodeMirror membedakan sumber dari identitas
fungsinya, jadi tiap query dianggap sumber baru dan tidak pernah selesai.
Sekarang fungsinya satu dan tetap, hook-nya menempel ulang waktu Acode
mengganti state editor, dan plugin meminta popup-nya sendiri, tidak
bergantung pada pengaturan Live autocompletion Acode. Jalan di Acode 1.12
(970) ke atas.

Panel dokumentasi memakai warna tema Acode sendiri, jadi nyambung dengan
aplikasinya, bukan seperti halaman web yang ditempel. Tab-nya seperti tab
file Acode, blok kode dan tabel memakai warna header, dan tombol pil, garis
putus-putus, serta label huruf kapital kecil-kecil sudah dibuang.

## 1.0.0

First release.

Rilis pertama.
