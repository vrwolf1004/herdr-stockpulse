// Pure logic of the stockpulse mod: text parsing and the saved-code list. No herdr-app or drawing calls.
// main.js does the drawing, the herdr-app calls and the exec() of stockpulse.py, and uses these.

// The quote block and the footer paragraph of `stockpulse.py quote` output (quotes first, then one footer paragraph).
export function splitQuoteOutput(stdout) {
  const parts = (stdout ?? "").replace(/\r\n/g, "\n").trim().split("\n\n");
  const footer = parts.length > 1 ? parts.pop() : "";
  return { text: parts.join("\n\n"), footer };
}

// The trend a quote line shows: "up" for ▲, "down" for ▼, "" for neither.
export function trendOf(line) {
  if (line.includes("▲")) return "up";
  if (line.includes("▼")) return "down";
  return "";
}

// The code as it is saved: trimmed and upper case.
export function normalizeCode(raw) {
  return raw.trim().toUpperCase();
}

// The saved codes with `code` added at the end, unless it is already there.
export function withCode(codes, code) {
  return codes.includes(code) ? codes : [...codes, code];
}

// The saved codes without `code`.
export function withoutCode(codes, code) {
  return codes.filter((x) => x !== code);
}
