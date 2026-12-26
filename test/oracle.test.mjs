import { test } from "node:test";
import assert from "node:assert/strict";
import { check } from "../src/continuity.mjs";

// Separate backwards proof search. Never sorts events, never accumulates
// character state. Asking about an earlier source strictly decreases time.
function oracle(cues, green) {
  function possible(cue) {
    if (cue.when === "green" && !green) return false;
    if (cue.when === "!green" && green) return false;
    return !cue.from || knows(cue.from, cue.at);
  }
  function knows(person, before) {
    return cues.some(c => c.to === person && c.at < before && possible(c));
  }
  return [knows("B", 4), cues.some(c => c.cut < 4 && possible(c))];
}

test("all 20,736 four-cue scripts agree with backwards proof search in both light states", () => {
  const vocabulary = [];
  for (const route of [{to: "A"}, {to: "B"}, {from: "A", to: "B"}, {from: "B", to: "A"}]) {
    for (const guard of [{}, {when: "green"}, {when: "!green"}]) {
      vocabulary.push({...route, ...guard});
    }
  }
  const slots = [[5, 2], [2, 5], [1, 1], [3, 3]];
  const line = {at: 4, cut: 4, speaker: "B", fact: "x", words: "X."};
  let n = 0;
  for (let i = 0; i < vocabulary.length ** slots.length; i++) {
    const cues = slots.map(([at, cut], j) => ({
      id: "b" + at, at, cut, fact: "x",
      ...vocabulary[Math.floor(i / (12 ** j)) % 12]
    }));
    const result = check({title: "toy", switches: ["green"], cues, line});
    for (const w of result.worlds) {
      assert.deepEqual([!!w.speakerPath, !!w.reveal], oracle(cues, w.values.green), "fixture " + i);
      n++;
    }
  }
  assert.equal(n, 41472);
});
