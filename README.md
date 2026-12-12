# Monetloader AutoComplete

An Acode plugin for writing MonetLoader Lua scripts for GTA SA-MP. It gives you autocomplete,
tooltips, typo markers, and a docs panel. All the data comes from the
[xefinity/MonetLoaderOSS](https://github.com/xefinity/MonetLoaderOSS) 3.8.0 source and the Lua
libraries bundled with it.

## What you get

- Suggestions as you type: opcodes, `samp*` functions, `imgui.` and `mimgui` members,
  `sampfuncs.`, `sampev.`, module names inside `require("...")`, and even keys from local tables
  in the file you're editing.
- Tooltips with the signature, a description, the opcode, and which file it came from.
- Misspelled names get flagged, with a "Ganti ke ..." ("Change to ...") button to fix them on
  the spot.
- A "Dokumentasi" (Documentation) button on the right side of the editor.
- A docs panel with 14 tabs, from Indeks (Index), Mulai dari nol (Starting from scratch), and
  Galat (Errors) to Font Awesome. The Opcode and Panduan (Guides) tabs have sub-tabs of their
  own. You can swipe the panel sideways to switch tabs.

## What's in the data

| Section | Count | Source |
| --- | --- | --- |
| Game opcodes | 1,483 | `cpp/script/opcodes.cpp` + Sanny Builder Library |
| mimgui | 798 | `dist/lib/mimgui/` |
| SA-MP and RakNet functions | 388 | `cpp/script/luafuncs.cpp`, `dist/lib/sampfuncs.lua` |
| `dist/lib` libraries | 349 | `requests`, `socket`, `copas`, `ltn12`, `memory`, and others |
| `samp.events` events | 199 | `dist/lib/samp/events.lua` |
| `widgets.lua` constants | 189 | `dist/lib/widgets.lua` |
| Natives, audio, rendering, globals | 151 | `cpp/script/`, `cpp/game/` |
| Lua 5.1 and keywords | 82 | Lua 5.1 manual |
| Modules and script lifecycle events | 32 | `script_manager.cpp` |
| RPC and packet numbers | 138 + 51 | `sampfuncs.lua`, RPC List samp-packet-list |

In total there are 3,646 entries, 27 guide pages, 37 opcode categories, and 16 error messages.
The opcode descriptions are in Indonesian.

## Contributing

Want to help? Fork this repo, make a branch, and send a pull request. Chat on Discord:
**https://discord.gg/bZmNuJFT2c**

## License

This plugin is MIT-licensed; see [LICENSE](LICENSE) for the full text. The data comes from
MonetLoaderOSS, which is GPL-3.0, and the icons are from Font Awesome 6 Free (CC BY 4.0).
