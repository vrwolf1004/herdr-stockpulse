# herdr-stockpulse

Open the palette and run `herdr-stockpulse: open` to see live quotes for the stock codes you saved: the price, the change from the previous close, and the source. Codes are added and removed in the window; nothing is refreshed in the background.

## What you see

A window, 420 px wide and 360 px high. It opens centered over the herdr window and can be moved by dragging.

- **Title bar card** (top): the mod icon and the name `herdr-stockpulse` on the left, a `refresh` button on the right. While quotes load, the button reads `loading…`.
- **Code row**: a text field with the placeholder `Stock code (e.g. AAPL, 005930.KS)`, and an `init` button on the right.
- **Saved codes**: one chip per code, each with a `✕` that removes it.
- **Quote list**: the quotes, one line per symbol. Lines with `▲` are drawn in the success color, lines with `▼` in the destructive color. A symbol that has no quote yet shows `fetching quotes…` or `no quotes`.
- **Footer** (under the list): the quote source and the update time.
- **Error line** (bottom): the first line of the last error, if any.
- **Help box**: `Ctrl+H` replaces the quote list with the key list.

## How it behaves

- **Opening**: the window loads the saved codes and quotes them once.
- **Adding a code**: type a code and press Enter, or move focus out of the field. The code is upper-cased, added once, saved, and quoted again.
- **Removing a code**: click the `✕` on its chip. The list is saved and quoted again.
- **init**: asks `Delete all saved stock codes?` with Yes and No. Yes removes every saved code.
- **Refresh**: the `refresh` button or the `r` key quotes the saved codes again. There is no timer.
- **Ctrl+H**: opens the help box (`Ctrl+H help`, `Ctrl+Q quit, asks for y`, `Esc close help`). While the help is open, other keys do nothing. Esc closes it.
- **Ctrl+Q**: asks `Close this window?`. Enter closes the window; Esc keeps it open.
- **✕ of the window** (the herdr window's close button) is drawn by herdr, not by this mod, so it does not show this question.

## Built from

- **mod.json**: `place: "none"`, `overlay: { kind: "window", key: "herdr-stockpulse", width: 420, height: 360 }`, one palette entry `herdr-stockpulse: open` (command `mod.open`).
- **main.js** imports `View` and `div`, `svg` from `gpui-kit`; `v_flex`, `h_flex`, `Input`, `InputState` from `gpui-base`; `exec`, `theme`, `props`, `openOverlay` from `herdr`. The pure list helpers (`splitQuoteOutput`, `trendOf`, `normalizeCode`, `withCode`, `withoutCode`) are in `./core.js`.
- **Data**: `exec` runs the plugin's `src/extend/stockpulse.py` with `symbols-get`, `symbols-set` and `quote --lang en`. The saved codes are kept in `config.json`.
- **Plugin folder**: `ROOT` in `main.js` is the plugin repository, `C:/work/app/herdr-stockpulse`. It is hard-coded, so this copy of the mod works only from that folder.

## Install and check

1. Install this repository as a local herdr plugin (`herdr plugin link <path to herdr-stockpulse>`).
   herdr-app finds the mod in `~/.config/herdr-app/mods/herdr-stockpulse`; that folder must link to `mods/herdr-stockpulse` in this repository.
2. Open the palette and run `herdr-stockpulse: open`.
3. Check: the window opens, the saved codes load (or `no quotes` when none are saved), a code can be added with Enter and removed with `✕`, `Ctrl+H` opens the help box and only Esc closes it, `Ctrl+Q` asks before closing.
4. Mod check (no window needed): `herdr-app check mods/herdr-stockpulse` from the repository root.

![herdr-stockpulse](preview.png)
