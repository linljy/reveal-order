import assert from "node:assert/strict";
import { join } from "node:path";
import { readFileSync, mkdirSync, copyFileSync } from "node:fs";
import { check } from "../src/continuity.mjs";
import { cuts } from "../src/edits.mjs";
import { lab, read, write, root, queries, digest, decode } from "./lab.mjs";
import { withServer } from "./mcp.mjs";

const build = process.argv[2] === "build";
assert.ok(build || process.argv[2] === "check", "Specify build or check");
const dir = join(root, "proof");

// Expected decisions are intentional assertions, outside the retrieved prose.
const expected = {
  trap: "gap/held", trailer: "gap/early", headset: "open/held",
  backup: "grounded/held", open: "grounded/early", split: "open/variable"
};

function focused(hits) {
  assert.equal(hits.length, 1, "Choose one edition; the question is ambiguous");
  return hits[0];
}

function bind(bundle, hit, id) {
  const {receipt} = bundle;
  assert.equal(receipt.query, queries[id], "Receipt is for another edit");
  assert.equal(receipt.hitCount, 1);
  assert.equal(receipt.authorization.decision, "allow");
  assert.equal(receipt.imageId, hit.imageId);
  assert.equal(receipt.queryResult.planRoot, hit.planRoot);
  assert.equal(receipt.queryResult.resultRoot, hit.resultRoot);
  assert.equal(focused(receipt.queryResult.hits).objectId, hit.objectId);
  assert.deepEqual(receipt.returned, [{objectId: hit.objectId, start: hit.start, end: hit.end}]);
}

function replay(cli, file, image, pin) {
  const verify = JSON.parse(cli("receipt", "verify", file, "--pack", image));
  const cite = JSON.parse(cli("receipt", "cite", file, "--pack", image));
  assert.equal(verify.ok, true);
  assert.equal(verify.integrity, "record-and-replay");
  assert.equal(verify.decision, "allow");
  assert.equal(verify.stateRoot, pin.stateRoot);
  assert.equal(verify.byteSha256, pin.sha256);
  assert.equal(verify.receiptId, read(file).receipt.receiptId);
  assert.deepEqual(cite.pack, {byteSha256: pin.sha256, stateRoot: pin.stateRoot});
  assert.equal(cite.bundleSha256, "sha256-" + digest(readFileSync(file)));
  return {verify, cite};
}

await lab(async ({temp, cli, mcp, pin, image, policy, options, server}) => {
  console.log("Image", pin.sha256, "\nState", pin.stateRoot);
  const proofImage = build ? image : join(dir, "skills.v5");
  if (!build) {
    assert.deepEqual(read(join(dir, "pin.json")), pin);
    assert.deepEqual(read(join(dir, "policy.json")), read(policy));
    assert.deepEqual(readFileSync(proofImage), readFileSync(image), "Rebuild differs from committed image");
  }
  const outputs = {}, files = {}, hits = {};
  await withServer(server, mcp, options, async tool => {
    const verified = focused((await tool("knolo_verify")).results);
    assert.equal(verified.valid, true);
    assert.equal(verified.byteSha256, pin.sha256);
    assert.equal(verified.stateRoot, pin.stateRoot);
    assert.equal(focused((await tool("knolo_status")).mounts).status, "ready");

    // A valid broad search retrieves every cut. Refuse to pick one arbitrarily.
    const broad = await tool("knolo_search", {query: "ring", limit: 6});
    assert.equal(broad.hits.length, cuts.length);
    assert.throws(() => focused(broad.hits), /ambiguous/);
    for (const id of cuts) {
      const query = queries[id];
      const result = await tool("knolo_search", {query, limit: 6});
      const hit = hits[id] = focused(result.hits);
      assert.equal(hit.stateRoot, pin.stateRoot);
      const {imageId, objectId, stateRoot} = hit;
      const page = await tool("knolo_get", {imageId, objectId, stateRoot});
      assert.equal(page.objectId, objectId);
      assert.equal(page.stateRoot, stateRoot);
      assert.ok(page.content.startsWith("source: cards/" + id + "/SKILL.md\n"));
      const sheet = decode(page.content, id);
      const {speaker, audience, counts, pivots, worlds} = check(sheet);
      assert.equal(speaker + "/" + audience, expected[id]);
      const freshFile = join(temp, id + ".json");
      cli("receipt", "export", hit.receiptId, "--config", mcp, "--out", freshFile);
      const fresh = read(freshFile);
      assert.equal(fresh.receipt.receiptId, hit.receiptId);
      bind(fresh, hit, id);
      const freshOutput = replay(cli, freshFile, image, pin);

      // IDs, elapsed time and creation timestamps can change on a new run.
      // Match the recorded query, image, result roots and full hit instead.
      const file = files[id] = build ? freshFile : join(dir, id + ".json");
      bind(read(file), hit, id);
      const recorded = build ? freshOutput : replay(cli, file, proofImage, pin);
      outputs[id] = {
        query, objectId, ...recorded,
        application: {
          speaker, audience, counts, pivots,
          witnesses: worlds.map(({values, speakerPath, reveal}) => ({values, speakerPath, reveal}))
        }
      };
      console.log(id.padEnd(9), speaker.padEnd(9), audience.padEnd(9), "verified + cited");
    }
  });

  // All receipts are genuine. A valid citation for another cut still fails this task.
  assert.throws(() => bind(read(files.trailer), hits.trap, "trap"), /another edit/);
  const invalid = join(temp, "wrong-query.json");
  const changed = read(files.trap);
  changed.receipt.query = queries.trailer;
  write(invalid, changed);
  for (const verb of ["verify", "cite"]) {
    assert.throws(() => cli("receipt", verb, invalid, "--pack", proofImage),
      e => e.status === 1 && !!e.stderr && !e.stdout, "Check failure for changed query: " + verb);
  }
  const output = join(dir, "verify-cite.json");
  if (build) {
    mkdirSync(dir, {recursive: true});
    copyFileSync(image, join(dir, "skills.v5"));
    copyFileSync(policy, join(dir, "policy.json"));
    write(join(dir, "pin.json"), pin);
    for (const id of cuts) copyFileSync(files[id], join(dir, id + ".json"));
    write(output, outputs);
  } else {
    assert.deepEqual(outputs, read(output), "Recorded output differs from replay");
  }
  console.log("Rejected an ambiguous query, an authentic wrong edition and an altered record.");
  console.log("Citations check retrieval. The two-clock decisions are application output.");
});
