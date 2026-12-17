// SPDX-FileCopyrightText: 2026 Kestrel
// SPDX-License-Identifier: MIT
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const directory = fileURLToPath(new URL('.', import.meta.url));
const entry = fileURLToPath(new URL('./verify.mjs', import.meta.url));
const baseline = JSON.parse(readFileSync(new URL('./cases.json', import.meta.url), 'utf8'));

function run(fixture) {
  const temporary = mkdtempSync(join(tmpdir(), 'double-take-test-'));
  try {
    const args = [entry];
    if (fixture !== undefined) {
      const path = join(temporary, 'case.json');
      writeFileSync(path, JSON.stringify(fixture));
      args.push(path);
    }
    const result = spawnSync(process.execPath, args, {
      cwd: directory,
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

function rejects(name, mutate, message) {
  test(name, () => {
    const fixture = structuredClone(baseline);
    mutate(fixture);
    const result = run(fixture);
    assert.equal(result.status, 1);
    assert.equal(result.stdout, '', 'a failed run must not print a passing report');
    assert.match(result.stderr, message);
  });
}

test('baseline: the actual CLI completes both pre-existing examples and reports limits', () => {
  const result = run();
  assert.equal(result.status, 0);
  assert.equal(result.stderr, '');
  assert.match(result.stdout, /PASS: pre-existing assertion excerpts and fixed-fixture expectations agree/);
  assert.match(result.stdout, /Monday 7 mm; Tuesday 9 mm; total 16 mm; qualifying days 2/);
  assert.match(result.stdout, /reported sources B to C/);
  assert.match(result.stdout, /UNVERIFIED/);
  assert.match(result.stdout, /No AI review, source retrieval, editor, notebook import or internal-provenance check ran/);
});

test('JSON object key order does not change the result', () => {
  const fixture = structuredClone(baseline);
  for (const name of ['rain', 'identity']) {
    fixture[name].expected = Object.fromEntries(Object.entries(fixture[name].expected).reverse());
  }
  const result = run(fixture);
  assert.equal(result.status, 0);
  assert.equal(result.stderr, '');
  assert.match(result.stdout, /PASS:/);
});

rejects('wrong expected rain count fails visibly', fixture => {
  fixture.rain.expected.changed_end_strict[3] = 1;
}, /FAIL: rain\.expected\.changed_end_strict: expected \[7,9,16,1\]; got \[7,9,16,2\]/);

rejects('wrong expected matched identity fails visibly even with unchanged values', fixture => {
  fixture.identity.expected.matched_source_ids[1] = 'C';
}, /FAIL: identity\.expected\.matched_source_ids: expected \["B","C"\]; got \["B","B"\]/);

rejects('wrong input is rejected rather than silently ignored by the fixed specimen', fixture => {
  fixture.rain.input.changed_middle_midnight_mm = 4;
}, /FAIL: rain\.input:/);

rejects('a source-rule change cannot silently retain the old result', fixture => {
  fixture.rain.source_rule.timestamp_marks = 'beginning_of_hour';
}, /FAIL: rain\.source_rule:/);

rejects('a missing expected identity is not treated as a pass', fixture => {
  fixture.identity.expected.matched_source_ids[1] = null;
}, /FAIL: identity\.expected\.matched_source_ids:/);
