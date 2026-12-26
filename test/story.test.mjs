import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { check } from "../src/continuity.mjs";
import { edit, cuts } from "../src/edits.mjs";
import base from "../examples/pour.json" with { type: "json" };

const expected = [
  ["trap", "gap", "held", null, null],
  ["trailer", "gap", "early", null, null],
  ["headset", "open", "held", null, ["lift", "whisper", "relay"]],
  ["backup", "grounded", "held", ["lift", "slate"], ["lift", "whisper", "relay"]],
  ["open", "grounded", "early", ["lift", "slate"], ["lift", "whisper", "relay"]],
  ["split", "open", "variable", null, ["lift", "whisper", "relay"]]
];

test("a new cut cannot put a fact in Cal's head", () => {
  assert.deepEqual(cuts, expected.map(row => row[0]));
  for (const [id, speaker, audience, amber, green] of expected) {
    const sheet = edit(base, id);
    const result = check(sheet);
    assert.deepEqual([result.speaker, result.audience], [speaker, audience], id);
    assert.deepEqual(result.worlds.map(w => w.speakerPath), [amber, green]);
    assert.deepEqual(check({...sheet, cues: sheet.cues.toReversed()}), result);
  }
  const result = check(edit(base, "trap"));
  assert.deepEqual(result.worlds[0].trace.map(t => t.reason),
    ["before", "inactive", "unfounded", "late"]);
  assert.deepEqual(result.worlds[1].trace.map(t => t.reason),
    ["before", "before", "inactive", "late"]);
});

test("individual possibilities cannot be combined across takes", () => {
  const {counts, pivots} = check(edit(base, "split"));
  assert.deepEqual(counts, {both: 0, speakerOnly: 1, audienceOnly: 1, neither: 0});
  assert.deepEqual(pivots, ["speaker", "audience"].map(changes =>
    ({name: "green", changes, off: 0, on: 1})));
  assert.deepEqual(check(edit(base, "backup")).pivots, []);
});

test("an unreliable relay, another fact and a flash-forward", () => {
  const sheet = {
    ...base, switches: [], cues: [
      {id: "lie", at: 1, fact: "ring", from: "Bea", to: "Cal", cut: 2},
      {id: "see", at: 2, fact: "receipt", to: "Cal", cut: 1},
      {id: "learn", at: 41, fact: "ring", to: "Bea"},
      {id: "future", at: 42, fact: "ring", from: "Bea", to: "Cal", cut: 4},
      {id: "closeup", at: 43, fact: "ring", cut: 3}
    ]
  };
  const result = check(sheet);
  assert.equal(result.speaker, "gap");
  assert.equal(result.audience, "early");
  assert.deepEqual(result.worlds[0].reveal, {id: "closeup", cut: 3, path: ["closeup"]});
  sheet.cues.pop();
  assert.deepEqual(check(sheet).worlds[0].reveal.path, ["learn", "future"]);
  assert.equal(check({...sheet, cues: []}).worlds[0].speakerPath, null);
});

test("first trace, identifier safety, two relevant switches and one irrelevant switch", () => {
  const sheet = {
    ...base, title: "场记", switches: ["constructor", "门", "unused"],
    line: {...base.line, speaker: "toString"},
    cues: [
      {id: "甲", at: 1, fact: "ring", to: "A", when: "constructor"},
      {id: "乙", at: 2, fact: "ring", from: "A", to: "toString", when: "门"},
      {id: "丙", at: 3, fact: "ring", to: "toString", when: "!门"}
    ]
  };
  const res = check(sheet);
  assert.equal(res.worlds.length, 8);
  assert.equal(res.counts.speakerOnly, 6);
  assert.equal(res.counts.neither, 2);
  assert.deepEqual(res.pivots.map(p => p.name), ["constructor", "门"]);
  for (const p of res.pivots) {
    const a = res.worlds[p.off], b = res.worlds[p.on];
    assert.deepEqual({...a.values, [p.name]: true}, b.values);
    assert.notEqual(Boolean(a.speakerPath), Boolean(b.speakerPath));
  }
});

test("reject ambiguous order and malformed sheets before reasoning", () => {
  for (const damage of [
    x => {x.line.cut = 30;}, x => {x.cues[0].at = 40;}, x => {x.cues[0].at = 1.5;},
    x => {x.line.cut = 0;}, x => {x.cues[1].id = "lift";},
    x => {x.cues[1].when = "!";}, x => {x.cues[1].when = "Green";},
    x => {x.cues[1].from = "Bea";}, x => {delete x.cues[2].to;},
    x => {x.cues[1].whem = "green";}, x => {x.cues[0].fact = "";},
    x => {x.cues[0].when = null;}, x => {x.cues[0] = [];}, x => {x.line.at = "10";},
    x => {x.cues[0] = {id: "empty", at: 1, fact: "ring"};},
    x => {x.switches.push("green");}, x => {x.switches = Array(9).fill("ok");},
    x => {x.cues = Array(65).fill(x.cues[0]);}, x => {x.line.words = " ";}
  ]) {
    const draft = structuredClone(base);
    damage(draft);
    assert.throws(() => check(draft), TypeError);
  }
});

test("stdin checker distinguishes a review flag from invalid input", () => {
  const file = fileURLToPath(new URL("../scripts/check.mjs", import.meta.url));
  for (const [input, status] of [[edit(base, "backup"), 0], [base, 1], [{}, 2]]) {
    const p = spawnSync(process.execPath, [file, "-", "--trace"],
      {input: JSON.stringify(input), encoding: "utf8", windowsHide: true});
    assert.equal(p.status, status, p.stderr);
    if (status !== 2) assert.deepEqual(JSON.parse(p.stdout), check(input));
  }
});
