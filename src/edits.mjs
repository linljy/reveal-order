// All six editions are derived from one rehearsal. None changes the line.
export const cuts = ["trap", "trailer", "headset", "backup", "open", "split"];

export function edit(base, id) {
  if (!cuts.includes(id)) throw new Error("Unknown edition");
  const draft = structuredClone(base);
  const {cues} = draft;
  const lift = cues.find(c => c.id === "lift");
  if (["trailer", "open"].includes(id)) lift.cut = 10;
  if (!["trap", "trailer"].includes(id)) cues.find(c => c.id === "relay").when = "green";
  if (["backup", "open"].includes(id)) {
    cues.push({id: "slate", at: 35, fact: "ring", from: "Ari", to: "Cal", when: "!green"});
  }
  if (id === "split") {
    delete lift.cut;
    cues.push({id: "insert", at: 35, fact: "ring", cut: 10, when: "!green"});
  }
  return draft;
}
