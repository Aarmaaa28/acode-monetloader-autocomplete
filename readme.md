# Monetloader AutoComplete

Acode plugin for writing MonetLoader Lua scripts (GTA SA-MP). You get autocomplete, tooltips,
typo checking, and a docs panel. The data is pulled from
[xefinity/MonetLoaderOSS](https://github.com/xefinity/MonetLoaderOSS) 3.8.0 and the Lua libs
that ship with it.

## What it does

- Completions while you type: opcodes, `samp*` functions, members of `imgui.` and `mimgui`,
  `sampfuncs.`, `sampev.`, module names in `require("...")`, even keys from local tables in the
  open file.
- Tooltips show the signature, what the thing does, its opcode, and where it came from.
- Typos get marked. Tap "Ganti ke ..." and it swaps in the right name.
- There's a "Dokumentasi" button on the right side of the editor. That opens the docs.
- The docs panel has 14 tabs: Indeks, Mulai dari nol, Galat, Font Awesome, and the rest. Opcode
  and Panduan have sub-tabs of their own. Swipe sideways to move between tabs.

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

3,646 entries in total, plus 27 guide pages, 37 opcode categories, and 16 error messages. The
opcode descriptions are still in Indonesian.

## Contributing

PRs welcome. Fork it, make a branch, send a pull request. Or come chat on Discord:
**https://discord.gg/bZmNuJFT2c**

## License

MIT, see [LICENSE](LICENSE). Data is from MonetLoaderOSS (GPL-3.0), icons are from Font
Awesome 6 Free (CC BY 4.0).
