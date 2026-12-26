import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
  readFileSync, writeFileSync, mkdirSync, mkdtempSync, rmSync, lstatSync
} from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import { cuts, edit } from "../src/edits.mjs";
import base from "../examples/pour.json" with {type: "json"};

export const root = fileURLToPath(new URL("../", import.meta.url));
export const read = path => JSON.parse(readFileSync(path, "utf8"));
export const write = (path, obj) => writeFileSync(path, JSON.stringify(obj, null, 2) + "\n");
export const digest = bytes => createHash("sha256").update(bytes).digest("hex");
export const source = id => readFileSync(join(root, "cards", id, "SKILL.md"), "utf8").trim();
export const queries = {
  trap: "incompatible relays", trailer: "flashback timing", headset: "uncertain blocking",
  backup: "alternate routes", open: "prior closeup", split: "joint possibilities"
};

export function decode(text, id) {
  assert.ok(cuts.includes(id));
  const card = source(id);
  assert.ok(text.trim().endsWith(card), "Wrong edition or incomplete card: " + id);
  const markers = card.match(/^Edition: .+$/gm);
  assert.deepEqual(markers, ["Edition: " + id]);
  const sheet = JSON.parse(text.split("\nFixture: ").at(-1).trim());
  assert.deepEqual(sheet, edit(base, id), "Card does not describe the requested edit");
  return sheet;
}

export async function lab(run) {
  const temp = mkdtempSync(join(tmpdir(), "reveal-order-"));
  try {
    // Do not inherit any agent settings. Use a fresh empty home and only
    // the six named, validated text files. Do not scan the checkout.
    const env = {
      HOME: temp, USERPROFILE: temp, GROK_HOME: temp,
      TMP: temp, TEMP: temp, TMPDIR: temp, NO_COLOR: "1"
    };
    for (const k of ["SystemRoot", "WINDIR", "SystemDrive", "ComSpec", "PATH"]) {
      if (process.env[k]) env[k] = process.env[k];
    }
    const options = {cwd: temp, env};
    const bin = id => join(root, "node_modules", "@knolo", id, "bin",
      id === "cli" ? "knolo.mjs" : "knolo-" + id + ".mjs");
    const invoke = (id, args) => execFileSync(process.execPath, [bin(id), ...args], {
      ...options, encoding: "utf8", windowsHide: true, timeout: 20000, stdio: ["ignore", "pipe", "pipe"]
    }).trim();
    const cli = (...args) => invoke("cli", args);
    const cards = join(temp, "cards"), output = join(temp, "pub");
    const config = join(temp, "box.json"), mcp = join(temp, "mcp.json");
    for (const id of cuts) {
      for (const parts of [[], [id], [id, "SKILL.md"]]) {
        assert.ok(!lstatSync(resolve(root, "cards", ...parts)).isSymbolicLink(), "Unexpected link");
      }
      const text = source(id);
      decode(text, id);
      mkdirSync(join(cards, id), {recursive: true});
      writeFileSync(join(cards, id, "SKILL.md"), text + "\n");
    }
    write(config, {
      output, grokHome: temp, agents: ["reader"], agentId: "reader",
      scopes: {skills: {roots: [cards]}, files: {roots: []}, memory: {roots: []}, transcripts: {roots: []}}
    });
    invoke("box", ["build", "--config", config]);
    const pins = read(join(output, "pins.json"));
    assert.deepEqual(Object.keys(pins.scopes), ["skills"]);
    assert.equal(pins.skipped.length, 0);
    const {sha256, stateRoot} = pins.scopes.skills;
    const pin = {sha256, stateRoot};
    const policy = join(output, "policy.json");
    const share = join(temp, "share"), image = join(share, "skills.v5");
    invoke("box", ["export", "--config", config, "--out", share, "--license", "Apache-2.0"]);
    assert.equal(digest(readFileSync(image)), sha256);
    assert.deepEqual(readFileSync(image), readFileSync(join(output, "skills.v5")));
    cli("verify", image);
    cli("mount", "add", "sha256:" + sha256, "--path", image, "--policy", policy, "--config", mcp,
      "--id", "skills", "--agent", "reader", "--audit-dir", join(temp, "audit"));
    return await run({temp, cli, mcp, pin, policy, image, options, server: bin("mcp")});
  } finally {
    assert.equal(dirname(resolve(temp)), resolve(tmpdir()));
    assert.match(basename(temp), /^reveal-order-[A-Za-z0-9_-]{6}$/u);
    rmSync(temp, {recursive: true, force: true, maxRetries: 3, retryDelay: 100});
  }
}
