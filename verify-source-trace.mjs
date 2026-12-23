// SPDX-FileCopyrightText: 2026 Kestrel
// SPDX-License-Identifier: MIT
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

const defaultFixture = new URL('./source-trace.json', import.meta.url);

function requireProperty(condition, label, explanation) {
  if (!condition) throw new Error(`${label}: ${explanation}`);
}

function equal(actual, expected, label) {
  requireProperty(isDeepStrictEqual(actual, expected), label, 'does not match the required captured relationship');
}

function fields(value, names, label) {
  requireProperty(value !== null && typeof value === 'object' && !Array.isArray(value), label, 'must be an object');
  equal(Object.keys(value).sort(), [...names].sort(), `${label} fields`);
}

function text(value, label) {
  requireProperty(typeof value === 'string' && value.length > 0, label, 'must be a nonempty string');
}

function handle(value, revision, label) {
  fields(value, ['id', 'revision', 'digest'], label);
  requireProperty(typeof value.id === 'string' && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value.id), `${label}.id`, 'must be a recorded UUID');
  equal(value.revision, revision, `${label}.revision`);
  // These are partial record projections: the recorded digests are compared,
  // not recomputed, and provide no cryptographic proof of the capture.
  requireProperty(typeof value.digest === 'string' && /^[0-9a-f]{64}$/.test(value.digest), `${label}.digest`, 'must be a recorded 64-character hexadecimal digest');
}

function sourceRecord(value, revision, label) {
  fields(value, ['handle', 'record'], label);
  handle(value.handle, revision, `${label}.handle`);
  fields(value.record, ['title', 'content'], `${label}.record`);
  text(value.record.title, `${label}.record.title`);
  text(value.record.content, `${label}.record.content`);
}

function literalChange(change, before, after) {
  const label = 'changes.content_change';
  fields(change, ['before', 'after', 'complete_change', 'kind', 'leading_context', 'method', 'trailing_context', 'unit'], label);
  equal(change.method, 'single_literal_window', `${label}.method`);
  equal(change.kind, 'replace', `${label}.kind`);
  equal(change.unit, 'unicode_code_points', `${label}.unit`);
  equal(change.complete_change, true, `${label}.complete_change`);
  requireProperty(typeof change.leading_context === 'string', `${label}.leading_context`, 'must be a string');
  requireProperty(typeof change.trailing_context === 'string', `${label}.trailing_context`, 'must be a string');

  const unchanged = {};
  for (const [side, content] of [['before', before], ['after', after]]) {
    const window = change[side];
    const path = `${label}.${side}`;
    fields(window, ['start', 'end', 'shown_end', 'text', 'complete'], path);
    equal(window.complete, true, `${path}.complete`);
    requireProperty(typeof window.text === 'string', `${path}.text`, 'must be a string');
    const points = Array.from(content);
    requireProperty(Number.isSafeInteger(window.start) && Number.isSafeInteger(window.end)
      && window.start >= 0 && window.start < window.end && window.end <= points.length,
    `${path}.offsets`, 'must describe a nonempty in-bounds Unicode-code-point window');
    equal(window.shown_end, window.end, `${path}.shown_end`);
    equal(window.text, points.slice(window.start, window.end).join(''), `${path}.text`);
    unchanged[side] = {
      leading: points.slice(0, window.start).join(''),
      trailing: points.slice(window.end).join(''),
    };
    // Both full strings must be accounted for; a truthful excerpt alone does
    // not establish that the remaining changes were included in the capture.
    equal(unchanged[side].leading, change.leading_context, `${path}.leading_context`);
    equal(unchanged[side].trailing, change.trailing_context, `${path}.trailing_context`);
    equal(change.leading_context + window.text + change.trailing_context, content, `${path}.reconstruction`);
  }
  equal(unchanged.before, unchanged.after, `${label}.unchanged_context`);
  requireProperty(change.before.text !== change.after.text, `${label}.replacement`, 'must contain a literal change');
}

export function inspectSourceTrace(trace) {
  // Fixed shape: one source revised once and one unchanged finding with one
  // pinned relation. This is not a general importer or an automatic reviewer.
  fields(trace, ['schema', 'capture', 'source', 'finding', 'review_context', 'changes'], 'trace');
  equal(trace.schema, 'double-take-source-trace-v1', 'schema');
  const capture = {
    kind: 'selected fields from an actual local core run',
    material: 'authored synthetic source and finding; no real research records',
    model_calls: false,
    record_count: 2,
    revision_count: 3,
    check_boundary: 'The public verifier checks this captured trace; it does not rerun or authenticate the private core.',
  };
  fields(trace.capture, Object.keys(capture), 'capture');
  for (const [name, expected] of Object.entries(capture)) {
    equal(trace.capture[name], expected, `capture.${name}`);
  }

  fields(trace.source, ['before', 'historical_after', 'current_after'], 'source');
  const oldSource = trace.source.before;
  const newSource = trace.source.current_after;
  sourceRecord(oldSource, 1, 'source.before');
  sourceRecord(newSource, 2, 'source.current_after');
  equal(trace.source.historical_after, oldSource, 'source.historical_after');
  equal(newSource.handle.id, oldSource.handle.id, 'source.current_after.handle.id');
  requireProperty(newSource.handle.digest !== oldSource.handle.digest, 'source.current_after.handle.digest', 'must differ from the recorded prior revision digest');
  equal(newSource.record.title, oldSource.record.title, 'source.current_after.record.title');
  requireProperty(newSource.record.content !== oldSource.record.content, 'source.current_after.record.content', 'must differ from the prior source content');

  fields(trace.finding, ['before', 'after'], 'finding');
  const finding = trace.finding.before;
  fields(finding, ['handle', 'record'], 'finding.before');
  handle(finding.handle, 1, 'finding.before.handle');
  requireProperty(finding.handle.id !== oldSource.handle.id, 'finding.before.handle.id', 'must identify a different record from the source');
  fields(finding.record, ['title', 'content', 'relations'], 'finding.before.record');
  text(finding.record.title, 'finding.before.record.title');
  text(finding.record.content, 'finding.before.record.content');
  requireProperty(Array.isArray(finding.record.relations) && finding.record.relations.length === 1,
    'finding.before.record.relations', 'must contain exactly one pinned relation');
  const relation = finding.record.relations[0];
  fields(relation, ['relation', 'target', 'revision', 'context'], 'finding.before.record.relations[0]');
  equal(relation.relation, 'derived_from', 'finding.before.record.relations[0].relation');
  equal(relation.target, oldSource.handle.id, 'finding.before.record.relations[0].target');
  equal(relation.revision, oldSource.handle.revision, 'finding.before.record.relations[0].revision');
  fields(relation.context, ['reason'], 'finding.before.record.relations[0].context');
  text(relation.context.reason, 'finding.before.record.relations[0].context.reason');
  equal(trace.finding.after, finding, 'finding.after');

  fields(trace.review_context, ['before', 'after'], 'review_context');
  for (const [side, count] of [['before', 0], ['after', 1]]) {
    const context = trace.review_context[side];
    const label = `review_context.${side}`;
    fields(context, ['seed', 'observed_head', 'changed_source_count', 'items', 'complete'], label);
    equal(context.seed, finding.handle, `${label}.seed`);
    equal(context.observed_head, finding.handle, `${label}.observed_head`);
    equal(context.changed_source_count, count, `${label}.changed_source_count`);
    requireProperty(Array.isArray(context.items), `${label}.items`, 'must be an array');
    equal(context.items.length, count, `${label}.items.length`);
    equal(context.complete, true, `${label}.complete`);
  }

  const notice = trace.review_context.after.items[0];
  const noticeLabel = 'review_context.after.items[0]';
  fields(notice, ['role', 'link_mode', 'relation_ref', 'follow', 'observed_head', 'current_read', 'changes_request'], noticeLabel);
  equal(notice.role, 'changed_pinned_source', `${noticeLabel}.role`);
  equal(notice.link_mode, 'pinned', `${noticeLabel}.link_mode`);
  equal(notice.relation_ref, { ordinal: 0, owner: finding.handle }, `${noticeLabel}.relation_ref`);
  equal(notice.follow, { ...oldSource.handle, op: 'open' }, `${noticeLabel}.follow`);
  equal(notice.observed_head, newSource.handle, `${noticeLabel}.observed_head`);
  equal(notice.current_read, { ...newSource.handle, op: 'open' }, `${noticeLabel}.current_read`);
  equal(notice.changes_request, {
    id: oldSource.handle.id,
    op: 'changes',
    since_revision: oldSource.handle.revision,
    to_revision: newSource.handle.revision,
  }, `${noticeLabel}.changes_request`);

  fields(trace.changes, ['before', 'after', 'changed_fields', 'content_change'], 'changes');
  equal(trace.changes.before, oldSource.handle, 'changes.before');
  equal(trace.changes.after, newSource.handle, 'changes.after');
  equal(trace.changes.changed_fields, ['content'], 'changes.changed_fields');
  literalChange(trace.changes.content_change, oldSource.record.content, newSource.record.content);

  return {
    source_revisions: [oldSource.handle.revision, newSource.handle.revision],
    finding_revision: finding.handle.revision,
    changed_source_counts: [trace.review_context.before.changed_source_count, trace.review_context.after.changed_source_count],
    record_count: trace.capture.record_count,
    revision_count: trace.capture.revision_count,
  };
}

export function renderSourceTraceReport(result) {
  return [
    'Double Take: captured synthetic source trace',
    'PASS: captured trace relationships and literal content diff are consistent.',
    `Source revisions: ${result.source_revisions.join(' -> ')}; the captured prior revision is preserved.`,
    `Finding revision ${result.finding_revision}: captured content and citation are unchanged; the citation still pins source revision 1.`,
    `Complete changed-source contexts: ${result.changed_source_counts.join(' -> ')}; the notice separates the pinned source from its current revision.`,
    'Literal diff: both complete source strings reconstruct using Unicode-code-point offsets.',
    `Declared capture: ${result.record_count} records, ${result.revision_count} revisions; authored synthetic source and finding; no model calls.`,
    '',
    'This checks captured consistency, not authenticity, source truth, private-core execution, automatic review or the grant product.',
    'It does not compare the meaning or number in the finding text with the source passage.',
    'Recorded digests are compared, not recomputed from these partial projections; this is not cryptographic proof.',
    'No private core, model or external service is invoked by this checker.',
  ].join('\n');
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    if (process.argv.length > 3) throw new Error('Usage: node verify-source-trace.mjs [source-trace.json]');
    let input;
    try {
      input = readFileSync(process.argv[2] ?? defaultFixture, 'utf8');
    } catch {
      throw new Error('input file: could not read JSON');
    }
    let trace;
    try {
      trace = JSON.parse(input);
    } catch {
      throw new Error('input JSON: malformed');
    }
    process.stdout.write(`${renderSourceTraceReport(inspectSourceTrace(trace))}\n`);
  } catch (error) {
    process.stderr.write(`FAIL: ${error.message}\n`);
    process.exitCode = 1;
  }
}
