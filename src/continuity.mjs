// One assertion, one speaker, two clocks. This model reads annotated beats,
// not dialogue. A cue can teach a character and/or show the audience a fact.
const atom = /^[\p{L}\p{N}][\p{L}\p{N}_-]{0,47}$/u;

function expect(ok, message) {
  if (!ok) throw new TypeError(message);
}

function fields(value, required, optional, name) {
  expect(value && typeof value === "object" && !Array.isArray(value), name + " must be an object");
  for (const key of required) expect(Object.hasOwn(value, key), name + " needs " + key);
  for (const key of Object.keys(value)) {
    expect(required.includes(key) || optional.includes(key), name + " has an unknown field: " + key);
  }
}

function label(value, name) {
  expect(typeof value === "string" && atom.test(value), name + " must be a short identifier");
}

function unique(seen, value, name) {
  expect(!seen.has(value), "Duplicate " + name + ": " + value);
  seen.add(value);
}

function place(timeline, n, name) {
  expect(Number.isSafeInteger(n) && n > 0, name + " must be a positive integer");
  unique(timeline, n, name);
}

function prose(text, name) {
  expect(typeof text === "string" && text.trim() && text.length <= 240, "Check " + name);
}

export function validate(sheet) {
  fields(sheet, ["title", "switches", "line", "cues"], [], "sheet");
  prose(sheet.title, "title");
  expect(Array.isArray(sheet.switches) && sheet.switches.length <= 8, "Use up to 8 switches");
  expect(Array.isArray(sheet.cues) && sheet.cues.length <= 64, "Use up to 64 cues");
  const switches = new Set(), ids = new Set(), times = new Set(), cuts = new Set();
  for (const sw of sheet.switches) {
    label(sw, "switch");
    unique(switches, sw, "switch");
  }
  const l = sheet.line;
  fields(l, ["at", "cut", "fact", "speaker", "words"], [], "line");
  label(l.fact, "line fact");
  label(l.speaker, "speaker");
  prose(l.words, "line");
  place(times, l.at, "story beat");
  place(cuts, l.cut, "edit rank");
  for (const c of sheet.cues) {
    fields(c, ["id", "at", "fact"], ["from", "to", "cut", "when"], "cue");
    label(c.id, "cue id");
    unique(ids, c.id, "cue id");
    label(c.fact, "cue fact");
    place(times, c.at, "story beat");
    const has = k => Object.hasOwn(c, k);
    expect(has("to") || has("cut"), c.id + " needs a recipient or an audience reveal");
    if (has("to")) label(c.to, "recipient");
    if (has("cut")) place(cuts, c.cut, "edit rank");
    if (has("from")) {
      label(c.from, "source");
      expect(has("to") && c.from !== c.to, c.id + " needs two distinct people for a relay");
    }
    if (has("when")) {
      expect(typeof c.when === "string" && switches.has(c.when.replace(/^!/, "")),
        c.id + " has an undeclared switch");
    }
  }
  return sheet;
}

function enabled(c, values) {
  if (c.when === undefined) return true;
  return c.when.startsWith("!") ? !values[c.when.slice(1)] : values[c.when];
}

function play(cues, line, values) {
  // Keep the first evidence path for each person. Frozen facts, no forgetting.
  const seen = new Map();
  let speakerPath = null, reveal = null;
  const trace = [];
  for (const c of cues) {
    const record = {id: c.id};
    trace.push(record);
    if (c.fact !== line.fact) { record.reason = "other-fact"; continue; }
    if (!enabled(c, values)) { record.reason = "inactive"; continue; }
    if (c.from && !seen.has(c.from)) { record.reason = "unfounded"; continue; }
    const path = [...(c.from ? seen.get(c.from) : []), c.id];
    if (c.to && !seen.has(c.to)) {
      seen.set(c.to, path);
      if (c.to === line.speaker && c.at < line.at) speakerPath = path;
    }
    // A later event may appear as a flash-forward. Never use story time here.
    if (c.cut < line.cut && (!reveal || c.cut < reveal.cut)) {
      reveal = {id: c.id, cut: c.cut, path};
    }
    record.reason = c.at < line.at ? "before" : "late";
  }
  return {values, speakerPath, reveal, trace};
}

const labelCount = (n, total, labels) => labels[n === 0 ? 0 : n === total ? 2 : 1];

export function check(sheet) {
  validate(sheet);
  const {switches, line} = sheet;
  const cues = [...sheet.cues].sort((a, b) => a.at - b.at);
  const worlds = [];
  const counts = {both: 0, speakerOnly: 0, audienceOnly: 0, neither: 0};
  for (let i = 0; i < 2 ** switches.length; i++) {
    const values = Object.fromEntries(switches.map((sw, bit) => [sw, Boolean(i & (1 << bit))]));
    const world = play(cues, line, values);
    worlds.push(world);
    const s = !!world.speakerPath, a = !!world.reveal;
    counts[s ? (a ? "both" : "speakerOnly") : (a ? "audienceOnly" : "neither")]++;
  }
  // Cite a pair differing in just this switch, rather than every unresolved note.
  const pivots = [];
  for (const [bit, name] of switches.entries()) {
    for (const field of ["speakerPath", "reveal"]) {
      const pair = worlds.findIndex((w, i) => !(i & (1 << bit)) &&
        !!w[field] !== !!worlds[i | (1 << bit)][field]);
      if (pair >= 0) pivots.push({
        name, changes: field === "speakerPath" ? "speaker" : "audience",
        off: pair, on: pair | (1 << bit)
      });
    }
  }
  return {
    speaker: labelCount(counts.both + counts.speakerOnly, worlds.length, ["gap", "open", "grounded"]),
    audience: labelCount(counts.both + counts.audienceOnly, worlds.length, ["held", "variable", "early"]),
    counts, pivots, worlds
  };
}
