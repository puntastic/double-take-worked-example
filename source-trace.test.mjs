// SPDX-FileCopyrightText: 2026 Kestrel
// SPDX-License-Identifier: MIT
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { inspectSourceTrace, renderSourceTraceReport } from './verify-source-trace.mjs';

const entry = fileURLToPath(new URL('./verify-source-trace.mjs', import.meta.url));
const baseline = JSON.parse(readFileSync(new URL('./source-trace.json', import.meta.url), 'utf8'));

function run({ fixture, raw, missing = false, extraArgs = [] } = {}) {
  const temporary = mkdtempSync(join(tmpdir(), 'double-take-source-test-'));
  try {
    const args = [entry];
    if (fixture !== undefined || raw !== undefined || missing) {
      const path = join(temporary, 'trace.json');
      if (!missing) writeFileSync(path, raw ?? JSON.stringify(fixture));
      args.push(path);
    }
    args.push(...extraArgs);
    const result = spawnSync(process.execPath, args, {
      cwd: temporary,
      encoding: 'utf8',
      timeout: 5000,
      env: { PATH: process.env.PATH ?? '', HOME: temporary, TMPDIR: temporary, NO_COLOR: '1' },
    });
    assert.equal(result.error, undefined, result.error?.message);
    assert.equal(result.signal, null, 'the check must complete without a signal');
    return result;
  } finally {
    rmSync(temporary, { recursive: true, force: true });
  }
}

function failure(result, message) {
  assert.equal(result.status, 1);
  assert.equal(result.stdout, '', 'a failed run must not print a passing report');
  assert.match(result.stderr, message);
}

function rejects(mutate, message) {
  const fixture = structuredClone(baseline);
  mutate(fixture);
  failure(run({ fixture }), message);
}

test('baseline: the actual CLI and exported functions agree and state the evidence limits', () => {
  const result = run();
  assert.equal(result.status, 0);
  assert.equal(result.stderr, '');
  assert.equal(result.stdout, `${renderSourceTraceReport(inspectSourceTrace(baseline))}\n`);
  assert.match(result.stdout, /PASS: captured trace relationships and literal content diff are consistent/);
  assert.match(result.stdout, /Source revisions: 1 -> 2/);
  assert.match(result.stdout, /changed-source contexts: 0 -> 1/);
  assert.match(result.stdout, /2 records, 3 revisions; authored synthetic source and finding; no model calls/);
  assert.match(result.stdout, /not authenticity, source truth, private-core execution, automatic review or the grant product/);
  assert.match(result.stdout, /does not compare the meaning or number in the finding text with the source passage/);
  assert.match(result.stdout, /digests are compared, not recomputed.*not cryptographic proof/);
  assert.match(result.stdout, /No private core, model or external service is invoked/);
});

test('JSON object key order does not change the result through the optional file path', () => {
  function reverseKeys(value) {
    if (Array.isArray(value)) return value.map(reverseKeys);
    if (value !== null && typeof value === 'object') {
      return Object.fromEntries(Object.entries(value).reverse().map(([key, item]) => [key, reverseKeys(item)]));
    }
    return value;
  }
  const result = run({ fixture: reverseKeys(baseline) });
  assert.equal(result.status, 0);
  assert.equal(result.stderr, '');
  assert.equal(result.stdout, run().stdout);
});

test('structural consistency does not establish semantic agreement with the source', () => {
  const fixture = structuredClone(baseline);
  for (const side of ['before', 'after']) {
    fixture.finding[side].record.content = fixture.finding[side].record.content.replace('12', '999');
  }
  // The citation/history structure still agrees. This is deliberately not
  // another capture or a semantic review of the altered finding.
  const result = run({ fixture });
  assert.equal(result.status, 0);
  assert.equal(result.stderr, '');
  assert.match(result.stdout, /does not compare the meaning or number/);
});

test('malformed, missing and malformed-shape inputs fail without exposing input text', () => {
  const privateMarker = 'arbitrary-input-that-must-not-be-echoed';
  const malformed = run({ raw: `{"${privateMarker}":` });
  failure(malformed, /^FAIL: input JSON: malformed\n$/);
  assert.equal(malformed.stderr.includes(privateMarker), false);
  failure(run({ missing: true }), /^FAIL: input file: could not read JSON\n$/);
  failure(run({ fixture: null }), /^FAIL: trace: must be an object\n$/);
  failure(run({ fixture: {} }), /^FAIL: trace fields:/);
  failure(run({ fixture: baseline, extraArgs: [privateMarker] }), /^FAIL: Usage: node verify-source-trace.mjs \[source-trace.json\]\n$/);
});

test('preserved source history and finding must remain exactly unchanged', () => {
  rejects(trace => { trace.source.historical_after.record.content = 'corrupted historical content'; }, /FAIL: source\.historical_after:/);
  rejects(trace => { trace.source.historical_after.handle.digest = '0'.repeat(64); }, /FAIL: source\.historical_after:/);
  rejects(trace => { trace.finding.after.record.content = 'a silently updated finding'; }, /FAIL: finding\.after:/);
  rejects(trace => { trace.finding.after.handle.revision = 2; }, /FAIL: finding\.after:/);
});

test('a citation cannot move to the current revision or another record', () => {
  rejects(trace => {
    for (const side of ['before', 'after']) trace.finding[side].record.relations[0].revision = 2;
  }, /FAIL: finding\.before\.record\.relations\[0\]\.revision:/);
  rejects(trace => {
    for (const side of ['before', 'after']) trace.finding[side].record.relations[0].target = trace.finding.before.handle.id;
  }, /FAIL: finding\.before\.record\.relations\[0\]\.target:/);
  rejects(trace => { trace.review_context.after.items[0].relation_ref.ordinal = 1; }, /FAIL: review_context\.after\.items\[0\]\.relation_ref:/);
});

test('counts and review contexts must describe the same fixed capture', () => {
  rejects(trace => { trace.capture.record_count = 3; }, /FAIL: capture\.record_count:/);
  rejects(trace => { trace.capture.revision_count = 4; }, /FAIL: capture\.revision_count:/);
  rejects(trace => { trace.review_context.before.changed_source_count = 1; }, /FAIL: review_context\.before\.changed_source_count:/);
  rejects(trace => { trace.review_context.after.changed_source_count = 0; }, /FAIL: review_context\.after\.changed_source_count:/);
  rejects(trace => { trace.review_context.after.seed = trace.source.before.handle; }, /FAIL: review_context\.after\.seed:/);
  rejects(trace => { trace.review_context.after.observed_head = trace.source.current_after.handle; }, /FAIL: review_context\.after\.observed_head:/);
});

test('follow, current read and changes request retain the correct identity, revision and recorded digest', () => {
  rejects(trace => { trace.review_context.after.items[0].follow.revision = 2; }, /FAIL: review_context\.after\.items\[0\]\.follow:/);
  rejects(trace => { trace.review_context.after.items[0].current_read.id = trace.finding.before.handle.id; }, /FAIL: review_context\.after\.items\[0\]\.current_read:/);
  rejects(trace => { trace.review_context.after.items[0].current_read.digest = trace.source.before.handle.digest; }, /FAIL: review_context\.after\.items\[0\]\.current_read:/);
  rejects(trace => { trace.review_context.after.items[0].changes_request.id = trace.finding.before.handle.id; }, /FAIL: review_context\.after\.items\[0\]\.changes_request:/);
  rejects(trace => { trace.review_context.after.items[0].changes_request.since_revision = 2; }, /FAIL: review_context\.after\.items\[0\]\.changes_request:/);
  rejects(trace => { trace.changes.after = trace.source.before.handle; }, /FAIL: changes\.after:/);
});

test('truncated or dishonest literal diffs cannot claim a complete change', () => {
  rejects(trace => { trace.changes.content_change.before.text = 'not the captured passage'; }, /FAIL: changes\.content_change\.before\.text:/);
  rejects(trace => { trace.changes.content_change.after.shown_end -= 1; }, /FAIL: changes\.content_change\.after\.shown_end:/);
  rejects(trace => { trace.changes.content_change.after.end = 1000; }, /FAIL: changes\.content_change\.after\.offsets:/);
  rejects(trace => { trace.changes.content_change.trailing_context = ''; }, /FAIL: changes\.content_change\.before\.trailing_context:/);
  rejects(trace => {
    trace.source.current_after.record.content += ' Omitted extra change.';
  }, /FAIL: changes\.content_change\.after\.trailing_context:/);
});

test('missing evidence, model calls and partial capture fail rather than passing quietly', () => {
  rejects(trace => { delete trace.source.historical_after; }, /FAIL: source fields:/);
  rejects(trace => { delete trace.changes; }, /FAIL: trace fields:/);
  rejects(trace => { trace.review_context.after.items = []; }, /FAIL: review_context\.after\.items\.length:/);
  rejects(trace => { trace.capture.model_calls = true; }, /FAIL: capture\.model_calls:/);
  rejects(trace => { trace.review_context.before.complete = false; }, /FAIL: review_context\.before\.complete:/);
  rejects(trace => { trace.review_context.after.complete = false; }, /FAIL: review_context\.after\.complete:/);
  rejects(trace => { trace.changes.content_change.before.complete = false; }, /FAIL: changes\.content_change\.before\.complete:/);
  rejects(trace => { trace.changes.content_change.after.complete = false; }, /FAIL: changes\.content_change\.after\.complete:/);
  rejects(trace => { trace.changes.content_change.complete_change = false; }, /FAIL: changes\.content_change\.complete_change:/);
});

test('literal windows use Unicode code points, not UTF-16 code units', () => {
  const fixture = structuredClone(baseline);
  const prefix = '🔵 ';
  for (const side of ['before', 'historical_after', 'current_after']) {
    fixture.source[side].record.content = prefix + fixture.source[side].record.content;
  }
  const change = fixture.changes.content_change;
  change.leading_context = prefix;
  for (const side of ['before', 'after']) {
    change[side].start += 2;
    change[side].end += 2;
    change[side].shown_end += 2;
  }
  // This is a consistency-only perturbation, not another claimed core capture;
  // the retained digest fields cannot authenticate the altered projections.
  const result = run({ fixture });
  assert.equal(result.status, 0);
  assert.equal(result.stderr, '');
  change.after.end += 1;
  change.after.shown_end += 1;
  failure(run({ fixture }), /FAIL: changes\.content_change\.after\.text:/);
});
