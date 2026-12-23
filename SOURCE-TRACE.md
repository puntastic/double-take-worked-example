# A source changes. The finding keeps its history.

A source can change without rewriting what an earlier finding relied on.
This small trace shows that behavior in the existing Athenaeum evidence-library
core, using two newly authored, entirely synthetic records.

The source first says:

> The sample contained 12 blue tokens.

A finding records 12 and cites **source revision 1**. We then deliberately
revise the invented source:

> After recounting, the sample contained 10 blue tokens.

There was no physical token-counting experiment. Both passages and the finding
were authored for this demonstration, not produced by an automated research review.
The storage, revision and change-notice operations were real local core calls.

## What the captured run shows

| Object | Before the source revision | After the source revision |
| --- | --- | --- |
| Current source | Revision 1: 12 blue tokens. | Revision 2: 10 blue tokens. |
| Historical source | Revision 1 is readable. | The same revision 1 remains readable, unchanged. |
| Finding | Says 12; its citation is pinned to source revision 1. | The same finding and citation remain unchanged. |
| Changed-source notice | No changed pinned source. | One changed pinned source; separate handles lead to the cited revision and the new revision. |

**The notice tells us where to look, not what to believe.** It does not declare
the new source true, the finding false, or the review complete. It makes the
change visible while preserving the original basis for inspection.

Here, “notice” means a changed-source item returned by a review-context query.
This capture does not demonstrate a pushed notification, a user-interface alert
or automatic delivery without that query.

## Inspect the evidence

The selected response fields are in [source-trace.json](source-trace.json).
The fresh synthetic record IDs and digests are retained, so these relationships
can be checked rather than inferred from the prose:

1. `source.before` and `source.historical_after` match exactly.
2. `finding.before` and `finding.after` match, including the relation to source
   revision 1.
3. `review_context.after.items[0]` identifies that relation. Its `follow` handle
   still points to revision 1; `current_read` points to revision 2.
4. `changes` identifies the same two source revisions and carries the literal
   content difference, including the unchanged trailing text.

The change count is one **changed pinned-link occurrence** in this example,
not a claim about a whole library or independent corroborating sources.

## Check the captured trace

From the repository directory, using Node.js:

```sh
node verify-source-trace.mjs
node --test source-trace.test.mjs
```

The first command reports the source change, retained citation and notice. It
exits 0 when the fixed trace's recorded relationships and expectations agree.
A mismatch prints `FAIL:`, names the property and exits 1. The tests include
broken links, altered history, missing evidence and inconsistent differences.

An optional path checks another copy with the same fixed trace shape:

```sh
node verify-source-trace.mjs path/to/source-trace-copy.json
```

This is not a general Ath importer. A structurally coherent edited trace can pass
without being the original capture, even if its finding text disagrees with the
source. The checker does not compare the meaning or number in the finding text
with the source passage. The verifier compares recorded digests
for agreement; it cannot recompute the core's record digests from these partial
projections. The file manifest separately checks the published file bytes.
Neither check authenticates who produced a capture or protects against someone
replacing both data and checks.

## What was captured, and what was not

On 23 December 2026, the existing local Ath core was run on Linux with Python
3.14.4, an empty inherited environment and a newly initialized SQLite workspace.
The workspace began empty and ended with **two records and three revisions**.
Only ordinary contribute, revise, open, context, change and statistics operations
were used. No existing project database, model or project service was used.
This was not a clean operating-system installation or a network-isolation test.

The public JSON is an allowlisted projection of those responses, not a complete
database export. Workspace identifiers, timestamps, host paths and request
receipts are omitted. No private implementation, credentials, real research
records or skill packages are included.

Running the published verifier **does not rerun Ath**. It checks consistency
inside this captured example. This repository does not yet distribute the core
needed to reproduce the original storage run; that limits independent
reproduction of the capture. The trace is an inspectable readiness example,
not evidence that the proposed Double Take interface, file ingestion, model
review, editor or cross-machine handoff is already built.

Code is MIT-licensed, this explanation is CC BY 4.0, and the original synthetic
trace data is CC0 1.0. See [LICENSE.md](LICENSE.md) for the file-level terms.
