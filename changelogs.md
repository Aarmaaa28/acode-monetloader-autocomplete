# Changelogs

## 1.1.1

Fixed suggestions not showing up. Acode swaps in a fresh editor state when a
file loads, and the plugin's hooks were attached to the old one, so typing
gave nothing. The hooks now re-attach whenever the state changes. Also works
on Acode 1.12 (970) and up, not just the newest builds.

Saran yang tidak muncul sudah diperbaiki. Acode mengganti state editor waktu
file selesai dimuat, dan hook plugin menempel di state lama, jadi mengetik
tidak memunculkan apa-apa. Sekarang hook-nya menempel ulang setiap state
berubah. Juga jalan di Acode 1.12 (970) ke atas, tidak hanya build terbaru.

## 1.1.0

English and Indonesian, English first. The whole plugin now speaks both:
the UI, all 27 guide pages, every entry description, RPC notes, and error
messages. English is the default; switch with the EN/ID buttons in the docs
panel or in the plugin settings.

Bahasa Inggris dan Indonesia, Inggris dulu. Sekarang seluruh plugin bisa dua
bahasa: UI, 27 halaman panduan, semua keterangan entri, catatan RPC, dan pesan
galat. Bawaannya bahasa Inggris; ganti lewat tombol EN/ID di panel dokumentasi
atau di pengaturan plugin.

## 1.0.0

First release.

Rilis pertama.
