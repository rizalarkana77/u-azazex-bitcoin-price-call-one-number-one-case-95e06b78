import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// Forecast breakdown (one number, one case):
// - Number: $54,200 at 21:00 WIB Dec 5 — just under the $55k breakdown
//   retest, so the call is a stall, not a breakout.
// - Levels: the $50,820 flush held the round $50k support, and price
//   reclaimed realized price near $52,850 — both treated as a base.
// - Path: a grind higher from the base toward $55k resistance, losing
//   momentum right below it and settling near $54,200 at the deadline.
// - Risk / invalidation: a volume break below $50k breaks the base and
//   proves the call wrong; no volume, no invalidation.
const ENTRY = "BTC $54,200 at 21:00 WIB Dec 5: the $50,820 flush held $50k support and reclaimed realized price near $52,850, so the grind back toward the $55k breakdown retest stalls just under it. A volume break below $50k proves this call wrong.";

function validate(text: string): void {
  if (text.length < 1 || text.length > 280) {
    throw new Error(`Length ${text.length} outside 1-280`);
  }
  if (text.includes("\n") || text.includes("\r")) {
    throw new Error("Must be a single line without \\n or \\r");
  }
  for (const ch of text) {
    const code = ch.codePointAt(0) ?? 0;
    if (code < 32 || code > 126) {
      throw new Error(`Non printable-ASCII char U+${code.toString(16)}`);
    }
  }
  if (text.trim().length === 0) {
    throw new Error("Must not be only whitespace");
  }
  if (text !== text.trim()) {
    throw new Error("Must not have leading/trailing whitespace");
  }
  // Anchor check: the one-number call must name its price, deadline, and
  // invalidation level, otherwise it is not the intended forecast.
  for (const anchor of ["$54,200", "21:00 WIB Dec 5", "$50k"]) {
    if (!text.includes(anchor)) {
      throw new Error(`Missing forecast anchor: ${anchor}`);
    }
  }
}

validate(ENTRY);

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const outPath = join(outDir, "entry.txt");
const buf = Buffer.from(ENTRY, "utf8");
writeFileSync(outPath, buf);

const back = readFileSync(outPath);
if (back.length !== buf.length) {
  throw new Error(`Byte length mismatch: wrote ${buf.length}, read ${back.length}`);
}
for (let i = 0; i < buf.length; i++) {
  if (back[i] !== buf[i]) {
    throw new Error(`Byte mismatch at offset ${i}`);
  }
}

const sha = createHash("sha256").update(back).digest("hex");
console.log(`sha256: ${sha}`);
console.log(`chars: ${ENTRY.length}`);
console.log(`bytes: ${back.length}`);
console.log(`path: ${outPath}`);
