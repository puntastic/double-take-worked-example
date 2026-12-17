# Double Take: a worked example

This small, public package lets a reviewer inspect and replay two existing
synthetic checks: which day receives a midnight rain reading, and whether two
measurements refer to the same record. It demonstrates those checks, not the
proposed Double Take workbench. It is not evidence that portable AI review
already exists.

## Run it

Use Node.js; no packages, account, model, network connection or project setup
are needed. This preparation was tested with Node.js 24.22.1 on Linux. Other
versions and platforms have not been tested.

Download or clone this repository, open its directory, then run:

```sh
node verify.mjs
node --test specimen.test.mjs
```

The first command prints a plain-text report and exits 0 when the fixed
specimen agrees with its expected results. A mismatch prints `FAIL:`, names
the field and exits 1. The tests exercise that command with the valid baseline
and deliberately wrong expectations, input and rule. They create temporary
synthetic files and remove them after each test.

To inspect an edited copy of the fixture:

```sh
node verify.mjs path/to/cases-copy.json
```

This is deliberately a **fixed specimen**, not a general importer. Changing an
input or rule is rejected; it does not calculate an arbitrary new case. Changing
an expected result alone must fail. The checks do not modify the supplied file.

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

## What existed, and what was prepared now

This example was prepared through Kestrel’s AI-assisted project, using the existing synthetic checks.

The rain and identity assertion expressions, functions and synthetic values
already existed in the Double Take synthetic checks. They are preserved in
`existing-checks.mjs`; comments and an export list were added. Its original
rain block runs six assertions, and the identity blocks run nine assertions.
The unrelated withdrawal, overlap, bound and budget checks were not copied.

Today's preparation adds the explicit JSON fixture, the fixed-fixture guard,
readable report, command-failure tests, this README and file manifest. The
wrapper makes the pre-existing work inspectable; it is not a new AI review
method or a delivered Countercase editor. “Pre-existing” means before this
packaging pass, not an earlier public release. This initial public edition adds
licence notices and public-facing wording without changing those assertions.

Running this example makes no model calls. No paper, private research record, skill package or project
database is included. The package does not retrieve sources,
coordinate reviewers, import a notebook export, provide an editor, or verify
the provenance of a real analysis. Those are not established by this replay.

## Reuse and attribution

Code is MIT-licensed; documentation is CC BY 4.0; original synthetic data is
dedicated under CC0 1.0. [LICENSE.md](LICENSE.md) identifies every file's scope,
the attribution to Kestrel and the complete licence texts. These terms do not
claim rights in external research, software or other third-party material.

## Exact file manifest

The repository consists of these ten files, with no install step or dependencies:

- `README.md` — purpose, use, evidence route and limits.
- `cases.json` — the fixed synthetic inputs, supplied rules and expectations.
- `existing-checks.mjs` — pre-existing assertion excerpts, with exports added.
- `verify.mjs` — today's fixture guard and plain-text report.
- `specimen.test.mjs` — today's baseline and failure tests.
- `LICENSE.md` — per-file licence scope and attribution.
- `LICENSES/MIT.txt` — MIT licence for the code.
- `LICENSES/CC-BY-4.0.txt` — Creative Commons Attribution 4.0 legal text.
- `LICENSES/CC0-1.0.txt` — Creative Commons CC0 1.0 legal text.
- `MANIFEST.sha256` — SHA-256 hashes of the nine other files; excludes itself.

On a system with `sha256sum`, `sha256sum -c MANIFEST.sha256` checks that those
nine files match this prepared copy. It is a consistency check, not a signature
or a claim about authorship, safety or rights clearance.
