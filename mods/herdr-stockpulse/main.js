// herdr-app view for herdr-stockpulse: live quotes from src/extend/stockpulse.py, refreshed on demand. Nothing is written.

import { View, div, svg } from "gpui-kit";
import { v_flex, h_flex, Input, InputState } from "gpui-base";
import { exec, theme, props, openOverlay } from "herdr";
import { splitQuoteOutput, trendOf, normalizeCode, withCode, withoutCode } from "./core.js";

const ROOT = "C:/work/app/herdr-stockpulse";
const PY = "python";
// Ctrl+Q asks before closing this window; the shipped confirm mod runs the close on Enter.
const askClose = () => openOverlay({ mod: "confirm", kind: "dialog", props: { title: "Close this window?", detail: "Enter closes it. Esc keeps it open.", command: { name: "overlay.close", args: { id: props().overlay } } } });

export default class PluginView extends View {
  init(_props, cx) {
    this.handle = cx.focus_handle();
    this.text = "";
    this.helpOpen = false; // Ctrl+H shows the keys in place of the list; only Esc closes it
    this.footer = ""; // source and update time, drawn under the list box
    this.error = "";
    this.loading = false;
    this.symbols = []; // saved in config.json ("symbols"); empty means no saved codes
    this.code = InputState.new({ placeholder: "Stock code (e.g. AAPL, 005930.KS)" });
    // Enter or leaving the field adds the typed code (either one, so a missed Enter still applies).
    this.code.on("submit", (_e, cx) => this.addCode(cx));
    this.code.on("blur", (_e, cx) => this.addCode(cx));
    this.load(cx);
  }

  // Runs `stockpulse.py quote` once; its stdout is the quote block, stderr the per-symbol error lines.
  // Loads the saved codes from config.json once, then quotes them.
  load(cx) {
    exec(PY, ["-X", "utf8", ROOT + "/src/extend/stockpulse.py", "symbols-get"], { cwd: ROOT, timeout: 30000 })
      .then((r) => { try { this.symbols = JSON.parse(r.stdout); } catch { this.symbols = []; } this.refresh(cx); })
      .catch(() => this.refresh(cx));
  }

  addCode(cx) {
    const v = normalizeCode(this.code.value());
    this.error = "Input: \"" + v + "\" (Enter or focus-out detected)"; // shows whether the event fired and what it read
    if (!v) return cx.notify();
    this.code.set_value("");
    this.symbols = withCode(this.symbols, v);
    this.save(cx);
  }

  // Writes the codes to config.json (symbols-set keeps the other keys), then quotes them.
  save(cx) {
    cx.notify(); // show the new list at once; the file write and quotes follow
    exec(PY, ["-X", "utf8", ROOT + "/src/extend/stockpulse.py", "symbols-set", ...this.symbols], { cwd: ROOT, timeout: 30000 })
      .then((r) => { if (r.code) this.error = (r.stderr || r.stdout || "save failed").trim(); })
      .catch((e) => { this.error = String(e); })
      .finally(() => this.refresh(cx));
  }

  refresh(cx) {
    if (this.loading) return;
    this.loading = true;
    cx.notify();
    cx.spawn(async (cx) => {
      const r = await exec(PY, ["-X", "utf8", ROOT + "/src/extend/stockpulse.py", "--lang", "en", "quote", ...this.symbols], { cwd: ROOT, timeout: 60000 })
        .catch((e) => ({ code: 1, stdout: "", stderr: String(e) }));
      const { text, footer } = splitQuoteOutput(r.stdout); // quotes, then one footer paragraph
      this.footer = footer;
      this.text = text;
      this.error = (r.stderr ?? "").trim();
      this.loading = false;
      cx.notify();
    });
  }

  // Ctrl+H help: the keys, in place of the quote list. English only, like the rest of this window.
  helpView(t) {
    const row = (keys, text) => h_flex().gap(10).items_center()
      .child(div().w(64).font_semibold().text_color(t.foreground).child(keys))
      .child(div().text_color(t.muted).child(text));
    return v_flex().id("herdr-stockpulse-help").flex_1().min_h(0).p(12).gap(10).rounded(10)
      .bg(t.surface).border(1).border_color(t.border)
      .child(row("Ctrl+H", "help (opens this box)"))
      .child(row("Ctrl+Q", "quit, asks for y"))
      .child(row("Esc", "close help"));
  }

  render(cx) {
    const t = theme();
    const lines = this.text ? this.text.split("\n") : [];
    const rows = lines.map((line, i) => {
      const trend = trendOf(line);
      const c = trend === "up" ? t.success ?? t.accent : trend === "down" ? t.destructive ?? t.muted : t.foreground;
      return div().id("herdr-stockpulse-line-" + i).text_color(c).font_family("JetBrains Mono").child(line || " ");
    });
    return v_flex()
      .id("herdr-stockpulse")
      .track_focus(this.handle)
      .on_key_down((e) => {
        if (e.key === "escape") { this.helpOpen = false; return cx.notify(); }
        if (this.helpOpen) return; // while help is open no other key does anything
        if (e.keystroke === "ctrl-h") { this.helpOpen = true; return cx.notify(); }
        if (e.keystroke === "ctrl-q") return askClose();
        if (e.key === "r") this.refresh(cx);
      })
      .size_full().min_h(0).p(12).gap(10).bg(t.popover).text_size(12)
      // title row (herdr-ai-feedbag's layout): title on the left, ↻ Refresh and ✕ on the right, no bar behind them
      .child(h_flex().gap(10).items_center()
        .child(div().text_size(14).font_semibold().text_color(t.foreground).child("Stockpulse"))
        .child(div().flex_1())
        .child(div().id("herdr-stockpulse-refresh").px(12).h(26).rounded(7).bg(t.raised).border(1).border_color(t.border)
          .flex().items_center().text_color(t.foreground)
          .on_click((_e, cx) => { if (!this.loading) this.refresh(cx); })
          .child(this.loading ? "loading…" : "↻ Refresh"))
        // window close: the same question as Ctrl+Q (askClose); the chip ✕ below removes one code
        .child(div().id("herdr-stockpulse-close").size(26).flex().items_center().justify_center().rounded(7)
          .border(1).border_color(t.border).bg(t.raised).hover((el) => el.bg(t.border)).cursor_pointer()
          .tooltip("Close").on_click((_e, cx) => askClose())
          .child(svg("icons/lucide/x.svg").size(14).text_color(t.foreground))))
      .child(h_flex().gap(8).items_center()
        .child(div().flex_1().min_w(0).child(Input.new(this.code)))
        .child(div().id("herdr-stockpulse-clear").px(10).h(22).rounded(8).flex().items_center().border(1).border_color(t.border)
          .text_color(t.muted).on_click((_e, cx) => { this.confirmInit = true; cx.notify(); }).child("init")))
      // ask before clearing every saved code
      .children(this.confirmInit ? [h_flex().gap(8).items_center().px(10).h(28).rounded(8).bg(t.surface).border(1).border_color(t.border)
        .child(div().flex_1().text_size(11).text_color(t.foreground).child("Delete all saved stock codes?"))
        .child(div().id("herdr-stockpulse-init-yes").px(10).h(22).rounded(7).flex().items_center().bg(t.raised).border(1).border_color(t.border)
          .text_color(t.foreground).on_click((_e, cx) => { this.confirmInit = false; this.symbols = []; this.save(cx); }).child("Yes"))
        .child(div().id("herdr-stockpulse-init-no").px(10).h(22).rounded(7).flex().items_center().text_color(t.muted)
          .on_click((_e, cx) => { this.confirmInit = false; cx.notify(); }).child("No"))] : [])
      // saved codes as chips; ✕ removes one from config.json
      .child(h_flex().gap(6).flex_wrap().children(this.symbols.map((sym) =>
        h_flex().id("herdr-stockpulse-chip-" + sym).gap(6).px(8).h(22).rounded(11).items_center().bg(t.surface).border(1).border_color(t.border)
          .child(div().text_size(11).text_color(t.foreground).child(sym))
          .child(div().id("herdr-stockpulse-del-" + sym).text_color(t.muted).on_click((_e, cx) => {
            this.symbols = withoutCode(this.symbols, sym);
            this.save(cx);
          }).child("✕")))))
      .child(this.helpOpen ? this.helpView(t) : v_flex().id("herdr-stockpulse-quotes").flex_1().min_h(0).overflow_y_scroll().p(10).gap(2).rounded(10)
        .bg(t.surface).border(1).border_color(t.border)
        .children(rows.length ? rows : [div().text_color(t.muted).child(this.loading ? "fetching quotes…" : "no quotes")]))
      .child(div().id("herdr-stockpulse-footer").text_size(11).text_color(t.muted).child(this.footer))
      .child(div().id("herdr-stockpulse-error").text_color(t.destructive ?? t.muted).text_size(11).truncate()
        .child(this.error.split("\n")[0] ?? ""));
  }
}
