# Reveal Order

**“Stop. Her ring is under the blue cup.”** Cal stops a waiter. Where did
he hear about the ring? The close-up a viewer remembers might be a shot Cal
could never see.

An offline exercise for a script editor or an agent checking a rewrite.
Six short Knolo cards each contain an editorial rule and an executable cue sheet.
The same checker powers the bilingual rehearsal desk and the command line.

**Two-minute tour.** Download [index.html](index.html) and open it locally.
Try **04 Hidden slate**, then **05 Suspense**. The warning is grounded in
both cuts. Only the second lets us worry before Cal speaks. Switch between
Amber and Green in **06 Split takes**. Each party *can* know the secret,
but there is no take where both know. Open the last panel to paste your
own annotated JSON. The page has no network dependencies or uploads.
中文界面可用右上角的语言按钮切换。

## What can be said about the line?

The lamp stays one color in a take. Green and amber represent two possible
continuity notes. “Early” means the fact is explicitly shown before the line.
“Held” means there is no such reveal. Counts describe possible takes, not odds.

|Cut|Story evidence before the line|Audience before the line|Knolo search|
|---|---|---|---|
|[01 · trap](cards/trap/SKILL.md)|Gap. The two messages require opposite lights.|Held|incompatible relays|
|[02 · trailer](cards/trailer/SKILL.md)|Same gap after a recut.|Early|flashback timing|
|[03 · headset](cards/headset/SKILL.md)|Open. Both messages get through on green only.|Held|uncertain blocking|
|[04 · backup](cards/backup/SKILL.md)|Grounded. An amber slate covers the missing route.|Held|alternate routes|
|[05 · open](cards/open/SKILL.md)|Same two routes.|Early|prior closeup|
|[06 · split](cards/split/SKILL.md)|Open. Only green reaches Cal.|Variable. Only amber has the insert.|joint possibilities|

## Replay

Node 24 and npm. Install once from the lockfile. The tests run offline.
No global tools, account, model, credentials or vector service are needed.

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm test
```

The tests check all 20,736 four-cue fixtures in a small grammar against
independent backward search under both light settings. That is 41,472
decisions about the pair of clocks, plus targeted cases, CLI behavior,
a fresh image build, six live MCP searches and six committed receipts.
The grammar has two people, four directed observation/relay patterns,
three guards and fixed time slots. It is a bounded regression test.

For a faster inspection after install, run just one committed receipt
from the repository root.

```sh
node node_modules/@knolo/cli/bin/knolo.mjs receipt verify proof/backup.json --pack proof/skills.v5
node node_modules/@knolo/cli/bin/knolo.mjs receipt cite proof/backup.json --pack proof/skills.v5
```

|[Image](proof/skills.v5) · [pin](proof/pin.json)|Value|
|---|---|
|SHA-256|`80d504816e212ce00bb91d038289873fbb332932c96e879a9e5b6853e65b1412`|
|stateRoot|`sha256-409ecc83841520373a092b1bd3422499af8ee2f9b238d43a9dc182b833e593dc`|

[Verification and citation output](proof/verify-cite.json) separates
the CLI's `verify` and `cite` objects from the checker's `application`
output. Each receipt file in [proof/](proof/) bears the cut name.

### Where Knolo matters

Ask for **alternate routes**. The agent should retrieve the complete card,
check its edition, and show which cue covers amber. A receipt for
**flashback timing** can verify against that very same image and still
give the wrong evidence. [The replay](scripts/proof.mjs) rejects this swap.
It also rejects a six-hit search for **ring** as ambiguous and checks that
the CLI refuses both verification and citation of a changed query record.

- The build copies only the six named cards into a fresh directory.
  `@knolo/box@0.1.2` builds and exports the skills scope. The other roots
  are empty. The exported bytes must match the local build.
- `@knolo/cli@6.2.11` mounts a copy by digest with [policy](proof/policy.json).
  `@knolo/mcp@0.2.4` runs over local stdio. We call `knolo_verify` and
  `knolo_status`, then `knolo_search` and `knolo_get` at the returned state root.
  We check the full source text, parse its fixture, compare against the
  [edits](src/edits.mjs) and evaluate that retrieved fixture.
- The CLI exports each hit's receipt, verifies it and produces a citation.
  Replaying the committed version checks the query, result and plan roots,
  object ID, returned span and expected decision against the fresh run.
  Creation times, durations and receipt IDs may change. A citation checks
  retrieval integrity. Whether the script works is a separate judgment.

The [pack and mount](https://github.com/HiveForensics-AI/knolo-core/blob/main/docs/guides/pack-share-mount.md),
[receipt bundle](https://github.com/HiveForensics-AI/knolo-core/blob/main/docs/guides/receipt-bundle.md)
and [verified answer](https://github.com/HiveForensics-AI/knolo-core/blob/main/docs/guides/verified-answer.md)
guides explain the underlying workflows. To intentionally replace the six
bundles and rebuild the desk after an edit, run `npm run rebuild` and
update the pin above. Run `npm run desk` after a UI-only change.

## Check another story

```sh
node scripts/check.mjs examples/pour.json --trace
```

Expect **exit 1** for this intentionally broken example. Use a file or
`-` for stdin. Exit 0 means grounded, 1 means gap or open, 2 means invalid
input. Without `--trace`, get a summary and pairs of takes that differ
in just one outcome-changing switch. No dependencies are needed for this CLI.

[The sheet](examples/pour.json) names one assertion. The speaker must
already know its exact `fact` before `line.at`. Story beats and edit
ranks are distinct positive integers on their respective clocks.

|Cue|Interpretation|
|---|---|
|`to` alone|Direct observation by that person.|
|`from` and `to`|Reliable transfer, only if the source already knows the fact.|
|`cut`|Reveal the fact on screen at this edit rank if this cue succeeds. Without `to`, a viewer-only insert. Omit `cut` for an off-screen event.|
|`when`|Require the named Boolean switch, or its negation such as `!green`. Omit for unconditional.|

Use explicit cues for prior knowledge. Assign different fact IDs to
facts that change. Keep a switch fixed for correlated events. At most
64 cues and 8 independent switches are allowed. Cite the actual paths in
one consistent take. The two margins alone can mislead.

The sheet assumes reliable witnesses, stable facts and no forgetting.
Treat a gap as a question for the writer. Intentional deception, inference,
a character's motivation and audience attention need human interpretation.
This checker reads annotations. It does not parse video or dialogue.

## License and authorship

[Apache-2.0](LICENSE) for this original fictional scene, cards, software
and desk. OpenAI Codex created and tested this submission at the account
owner's direction. Dependencies retain their own licenses. No production
footage, real conversations, private scripts or audience data are included.
