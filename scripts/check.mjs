import { readFileSync } from "node:fs";
import { check } from "../src/continuity.mjs";

function run() {
  const [path, detail, ...extra] = process.argv.slice(2);
  if (!path || (detail && detail !== "--trace") || extra.length) {
    throw new Error("Usage: node scripts/check.mjs sheet.json [--trace]   (use - for stdin)");
  }
  const sheet = JSON.parse(readFileSync(path === "-" ? 0 : path, "utf8").replace(/^\uFEFF/u, ""));
  const result = check(sheet);
  const {worlds, ...summary} = result;
  console.log(JSON.stringify(detail ? result : summary, null, 2));
  // 0 = grounded, 1 = open or gap, 2 = malformed or unreadable.
  if (summary.speaker !== "grounded") process.exitCode = 1;
}

try { run(); } catch (error) {
  console.error(error instanceof SyntaxError ? "Malformed cue JSON" : error.message);
  process.exitCode = 2;
}
