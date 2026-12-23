# Double Take: worked examples

This small, public package makes three pieces of existing work inspectable:
two runnable synthetic checks and one captured evidence-library trace. It is
not the proposed Double Take workbench or evidence that portable AI review
already exists.

| What would you like to inspect? | Start here | What you get |
| --- | --- | --- |
| A correct rain total hiding the wrong day | [Rain and identity checks](#follow-the-evidence) | Replay the fixed examples and their deliberately faulty alternatives. |
| Correct values attached to the wrong record | [Identity example](#identity-correct-values-can-hide-the-wrong-record) | See why values and a single row label do not establish matching. |
| A finding whose source has changed | [Source-linked finding trace](SOURCE-TRACE.md) | Inspect a captured core run that preserves the old citation and flags the new source revision. |

## Run it

Use Node.js; no packages, account, model, network connection or project setup
are needed for these public commands. They were tested with Node.js 24.22.1
on Linux. Other versions and platforms have not been tested.

Download or clone this repository, open its directory, then run:

```sh
node verify.mjs
node verify-source-trace.mjs
node --test specimen.test.mjs source-trace.test.mjs
```

The first command replays the rain and identity checks. The second checks the
recorded relationships in the source trace; it does not rerun the private core.
Each prints a plain-text report and exits 0 when its example agrees with the
checked properties. A mismatch prints `FAIL:`, names the property and exits 1.
The tests exercise the actual commands with valid and deliberately corrupted
copies. They create temporary synthetic files and remove them after each test.

To inspect an edited copy of the rain/identity fixture:

```sh
node verify.mjs path/to/cases-copy.json
```

That replay remains a **fixed specimen**, not a general importer. Changing an
input or rule is rejected; it does not calculate an arbitrary new case. Changing
an expected result alone must fail. The checks do not modify the supplied file.
Unused outer or section metadata is ignored; the rules, inputs and expected
results used by the replay remain fixed.

The [source-trace checker](SOURCE-TRACE.md#check-the-captured-trace) has a different
boundary: it checks a fixed trace shape and its internal relationships.
A structurally coherent edited trace can pass without being the original recorded
capture, even when the finding text disagrees with its source. The checker does
not compare their meaning.
The file manifest checks exact published bytes separately; neither check
authenticates the private core run.

## Follow the evidence

| Step | Where to inspect it | What it contains |
| --- | --- | --- |
| Input | `cases.json`, each `input` | Invented rain readings and three invented record rows. |
| Source rule | `cases.json`, each `source_rule` | The rule supplied for the example, not a document retrieved or independently verified by this package. |
| Expected result | `cases.json`, each `expected` | Explicit results against which the replay is checked. |
| Existing check | `existing-checks.mjs` | The original rain and identity functions and assertion expressions. |
| Review result | `node verify.mjs` | A readable explanation of the contrasts, plus the outcome of checking this fixture. |
| Failure check | `specimen.test.mjs` | Tests of the command's successful baseline and visible nonzero failure. |

### Rain: a correct total can hide the wrong day

The two non-midnight totals are Monday 4 mm and Tuesday 7 mm. Monday, Tuesday
and Wednesday each begin with a 2 mm reading. The supplied fictional gauge
rule assigns a midnight reading to the hour just ended. Count days with
**more than** 6 mm, not at least 6 mm.

Both timestamp conventions initially produce 6 mm and 9 mm: one qualifying
day. Change only Tuesday's midnight reading to 3 mm. The supplied end-of-hour
rule gives 7 mm and 9 mm, or two qualifying days. Assigning the reading to the
hour beginning gives 6 mm and 10 mm, or one qualifying day. Both totals are
16 mm. Adding the wrong inclusive threshold makes the latter report two days
again: two mistakes mask each other in a total-and-count check.

The rain result arrays are `[Monday mm, Tuesday mm, total mm, qualifying days]`.
The three midnight readings are ordered Monday, Tuesday, Wednesday. These are
compact synthetic totals, not an hourly-data ingestion implementation.

### Identity: correct values can hide the wrong record

The rows are A: 18/null mm, B: 30/24 mm and C: null/30 mm; `null` means not
observed. Only B is present at both visits. Taking the last populated value
from each column instead pairs B with C, producing 30/30 mm. Reordering the
same rows changes that faulty result to 30/24 mm without changing the correct
B-to-B pair.

Now change C's second measurement to 24 mm. The faulty B-to-C result has the
correct **values**, 30/24 mm. Its reported source identities still disagree
with the expected B-to-B pair. A single row label B does not supply a separate
identifier for each measurement; that label-only record remains **unverified**.
Even reported per-measurement identifiers would not prove a notebook's internal
provenance.

## What existed, and what was prepared

This package was prepared through Kestrel's AI-assisted project.

The rain and identity assertion expressions, functions and synthetic values
already existed before the initial packaging pass. They are preserved in
`existing-checks.mjs`; comments and an export list were added. Its original
rain block runs six assertions, and the identity blocks run nine assertions.
The unrelated withdrawal, overlap, bound and budget checks were not copied.

The initial package added the explicit JSON fixture, fixed-fixture guard,
readable report, command-failure tests, README and manifest. That made the
pre-existing work inspectable; it was not a new AI review method or a delivered
Countercase editor.

The later [source trace](SOURCE-TRACE.md) captures a separate use of the existing
Ath core. An authored finding stays pinned to its original source while a
changed-source notice makes the newer revision visible. Both the source and
finding were invented for the demonstration. The published checker verifies
relationships inside the capture, not its authenticity or a new execution of
Ath. The two original replay cases are unchanged.

Running the published commands makes no model calls. No paper, private research
record, skill package, database file or private implementation is included.
The public package does not retrieve external sources, coordinate reviewers,
import a notebook export, provide an editor, or verify the provenance of a real
analysis. The captured trace is not a shipped evidence-library implementation.

## Reuse and attribution

Code is MIT-licensed; documentation is CC BY 4.0; original synthetic data is
dedicated under CC0 1.0. [LICENSE.md](LICENSE.md) identifies every file's scope,
the attribution to Kestrel and the complete licence texts. These terms do not
claim rights in external research, software or other third-party material.

## Exact file manifest

The repository consists of these fourteen files, with no install step or dependencies:

- `README.md` — purpose, use, evidence routes and limits.
- `cases.json` — the fixed synthetic rain/identity inputs, rules and expectations.
- `existing-checks.mjs` — pre-existing assertion excerpts, with exports added.
- `verify.mjs` — the fixed-fixture guard and rain/identity report.
- `specimen.test.mjs` — baseline and failure tests for the original replays.
- `SOURCE-TRACE.md` — the source/finding/revision walkthrough and capture limits.
- `source-trace.json` — selected fields from the actual synthetic-only core run.
- `verify-source-trace.mjs` — consistency checks and readable trace report.
- `source-trace.test.mjs` — actual-command baseline and corrupted-trace tests.
- `LICENSE.md` — per-file licence scope and attribution.
- `LICENSES/MIT.txt` — MIT licence for the code.
- `LICENSES/CC-BY-4.0.txt` — Creative Commons Attribution 4.0 legal text.
- `LICENSES/CC0-1.0.txt` — Creative Commons CC0 1.0 legal text.
- `MANIFEST.sha256` — SHA-256 hashes of the thirteen other files; excludes itself.

On a system with `sha256sum`, `sha256sum -c MANIFEST.sha256` checks that those
thirteen files match this prepared copy. It is a consistency check, not a
signature or a claim about authorship, safety or rights clearance.
