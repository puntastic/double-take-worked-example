// SPDX-FileCopyrightText: 2026 Kestrel
// SPDX-License-Identifier: MIT
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { weather, A, B, C, link, last, rowLabelOnly } from './existing-checks.mjs';

const defaultFixture = new URL('./cases.json', import.meta.url);

function object(value, label) {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error(`${label}: must be an object`);
  }
}

function equal(actual, expected, label) {
  try {
    assert.deepEqual(actual, expected);
  } catch (error) {
    if (error.code !== 'ERR_ASSERTION') throw error;
    throw new Error(`${label}: expected ${JSON.stringify(expected)}; got ${JSON.stringify(actual)}`);
  }
}

export function inspectFixture(fixture) {
  // This is a fixed specimen, not an arbitrary-input importer. These checks
  // tie the readable fixture to the constants in the pre-existing assertions.
  object(fixture, 'fixture');
  for (const name of ['rain', 'identity']) {
    object(fixture[name], name);
    object(fixture[name].expected, `${name}.expected`);
  }
  equal(fixture.rain.source_rule, {
    status: 'supplied synthetic example rule',
    timestamp_marks: 'end_of_hour',
    qualifying_day: 'strictly_more_than_6_mm',
  }, 'rain.source_rule');
  equal(fixture.rain.input, {
    non_midnight_totals_mm: [4, 7],
    midnight_readings_mm: [2, 2, 2],
    changed_middle_midnight_mm: 3,
  }, 'rain.input');
  equal(fixture.identity.source_rule, {
    status: 'supplied synthetic example rule',
    pairing: 'same_record_id_observed_at_both_visits',
    missing_measurement_id: 'unverified',
  }, 'identity.source_rule');
  equal(fixture.identity.input, {
    columns: ['record_id', 'first_mm', 'second_mm'],
    rows: [A, B, C],
    reordered_ids: ['A', 'C', 'B'],
    changed_c_second_mm: 24,
  }, 'identity.input');

  const middle = fixture.rain.input.midnight_readings_mm[1];
  const changedMiddle = fixture.rain.input.changed_middle_midnight_mm;
  const rain = {
    baseline_end_strict: weather(middle, true, false),
    baseline_beginning_strict: weather(middle, false, false),
    changed_end_strict: weather(changedMiddle, true, false),
    changed_beginning_inclusive: weather(changedMiddle, false, true),
    changed_beginning_strict: weather(changedMiddle, false, false),
    baseline_beginning_inclusive_count: weather(middle, false, true)[3],
  };
  equal(Object.keys(fixture.rain.expected).sort(), Object.keys(rain).sort(), 'rain.expected fields');
  for (const [name, result] of Object.entries(rain)) {
    equal(result, fixture.rain.expected[name], `rain.expected.${name}`);
  }

  const rows = fixture.identity.input.rows;
  const reordered = fixture.identity.input.reordered_ids.map(id => rows.find(row => row[0] === id));
  const changed = rows.map(row => row[0] === 'C'
    ? [row[0], row[1], fixture.identity.input.changed_c_second_mm]
    : row);
  const matched = link(rows);
  const first = changed.filter(row => row[1] != null).at(-1);
  const second = changed.filter(row => row[2] != null).at(-1);
  const identity = {
    linked_rows: matched,
    matched_source_ids: [matched[0][0], matched[0][0]],
    last_values: last(rows),
    reordered_last_values: last(reordered),
    changed_last_values: [first[1], second[2]],
    changed_last_source_ids: [first[0], second[0]],
    row_label_only: ('first_source_id' in rowLabelOnly && 'second_source_id' in rowLabelOnly)
      ? 'reported' : 'unverified',
  };
  equal(Object.keys(fixture.identity.expected).sort(), Object.keys(identity).sort(), 'identity.expected fields');
  for (const [name, result] of Object.entries(identity)) {
    equal(result, fixture.identity.expected[name], `identity.expected.${name}`);
  }
  return { rain, identity };
}

function rainLine(result) {
  return `Monday ${result[0]} mm; Tuesday ${result[1]} mm; total ${result[2]} mm; qualifying days ${result[3]}`;
}

export function renderReport({ rain, identity }) {
  return [
    'Double Take: a public worked example',
    'PASS: pre-existing assertion excerpts and fixed-fixture expectations agree.',
    '',
    'RAIN',
    'Input: non-midnight totals Monday 4 mm, Tuesday 7 mm; midnight readings Monday/Tuesday/Wednesday 2/2/2 mm.',
    'Supplied example rule: the timestamp ends the hour; count days with strictly more than 6 mm.',
    `Baseline, end-of-hour: ${rainLine(rain.baseline_end_strict)}.`,
    `Baseline, beginning-of-hour: ${rainLine(rain.baseline_beginning_strict)}.`,
    'Change only Tuesday 00:00 from 2 mm to 3 mm:',
    `  End-of-hour, strict rule: ${rainLine(rain.changed_end_strict)}.`,
    `  Beginning-of-hour, strict rule: ${rainLine(rain.changed_beginning_strict)}.`,
    `  Beginning-of-hour, wrong inclusive rule: ${rainLine(rain.changed_beginning_inclusive)}.`,
    `Review result: both mistakes can pass a total-and-count check; the unchanged baseline exposes the inclusive rule (${rain.baseline_beginning_inclusive_count} days instead of 1).`,
    '',
    'IDENTITY',
    'Input: A 18/null mm, B 30/24 mm, C null/30 mm; null means not observed.',
    'Supplied example rule: pair the same record observed at both visits.',
    `Expected pair: ${identity.matched_source_ids.join(' to ')}; ${identity.linked_rows[0][1]} to ${identity.linked_rows[0][2]} mm.`,
    `Last populated value in each column: ${identity.last_values.join(' to ')} mm; after row reordering: ${identity.reordered_last_values.join(' to ')} mm.`,
    `Change only C's second value to 24 mm: last-column values ${identity.changed_last_values.join(' to ')} mm; reported sources ${identity.changed_last_source_ids.join(' to ')}.`,
    'Review result: the values now match the expected pair, but the reported identities do not.',
    `Single row label B, without per-measurement identifiers: ${identity.row_label_only.toUpperCase()}.`,
    '',
    'Check route: cases.json -> existing-checks.mjs -> verify.mjs -> this report.',
    'This pass verifies the specimen replay, not either faulty candidate or an entire analysis.',
    'No AI review, source retrieval, editor, notebook import or internal-provenance check ran.',
  ].join('\n');
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    if (process.argv.length > 3) throw new Error('Usage: node verify.mjs [fixture.json]');
    let input;
    try {
      input = readFileSync(process.argv[2] ?? defaultFixture, 'utf8');
    } catch {
      throw new Error('input file: could not read JSON');
    }
    let fixture;
    try {
      fixture = JSON.parse(input);
    } catch {
      throw new Error('input JSON: malformed');
    }
    process.stdout.write(`${renderReport(inspectFixture(fixture))}\n`);
  } catch (error) {
    process.stderr.write(`FAIL: ${error.message}\n`);
    process.exitCode = 1;
  }
}
