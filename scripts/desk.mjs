import assert from "node:assert/strict";
import { join } from "node:path";
import { readFileSync, writeFileSync } from "node:fs";
import { root } from "./lab.mjs";

// A single document opens from file:// with no server and no network.
const text = path => readFileSync(join(root, path), "utf8").replace(/\r\n/g, "\n").trim();
const data = path => JSON.stringify(JSON.parse(text(path))).replaceAll("<", "\\u003C");
const code = path => text(path).replace(/^export /gm, "");
const body = [
  "const base = " + data("examples/pour.json") + ";",
  "const receipts = " + data("proof/verify-cite.json") + ";",
  code("src/edits.mjs"), code("src/continuity.mjs"), text("view/desk.js")
].join("\n\n");
assert.doesNotMatch(body, /<\/script\b/i);
const html = text("view/layout.html")
  .replace("/* STYLE */", () => text("view/style.css"))
  .replace("/* APP */", () => body);
if (process.argv[2] === "write") writeFileSync(join(root, "index.html"), html + "\n");
else assert.ok(text("index.html") === html, "Stale offline desk. Run npm run desk");
console.log("Offline desk matches the fixtures and checker.");
