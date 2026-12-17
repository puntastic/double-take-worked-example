// SPDX-FileCopyrightText: 2026 Kestrel
// SPDX-License-Identifier: MIT
import assert from "node:assert/strict";

// Rain and identity excerpts from the pre-existing Double Take synthetic checks.
// The assertion expressions and the functions they exercise are unchanged.
// Packaging comments and the export list are new. No AI review runs here.
const weather = (middle, end, inclusive) => {
  const d = [4+(end?middle:2),7+(end?2:middle)];
  return [...d, d[0]+d[1], d.filter(x=>inclusive?x>=6:x>6).length];
};
assert.deepEqual(weather(2,true,false),[6,9,15,1]);
assert.deepEqual(weather(2,false,false),[6,9,15,1]);
assert.deepEqual(weather(3,true,false),[7,9,16,2]);
assert.deepEqual(weather(3,false,true),[6,10,16,2]);
assert.deepEqual(weather(3,false,false),[6,10,16,1]);
assert.equal(weather(2,false,true)[3],2);
const A=['A',18,null], B=['B',30,24], C=['C',null,30];
const link=rows=>rows.filter(r=>r[1]!=null && r[2]!=null);
const last=rows=>[1,2].map(n=>rows.filter(r=>r[n]!=null).at(-1)[n]);
for(const rows of [[A,B,C],[A,C,B]]) assert.deepEqual(link(rows),[B]);
assert.deepEqual(last([A,B,C]),[30,30]);
assert.deepEqual(last([A,C,B]),[30,24]);

// This checks reported identities, not the internal provenance of a notebook.
const changedRows = [A, B, ['C', null, 24]];
const reportedFirst = changedRows.filter(r => r[1] != null).at(-1);
const reportedSecond = changedRows.filter(r => r[2] != null).at(-1);
assert.deepEqual([reportedFirst[1], reportedSecond[2]], [30, 24]);
assert.deepEqual([reportedFirst[0], reportedSecond[0]], ['B', 'C']);
assert.notDeepEqual([reportedFirst[0], reportedSecond[0]], ['B', 'B']);
const rowLabelOnly = {id: 'B', first: 30, second: 24};
assert.equal('first_source_id' in rowLabelOnly, false);
assert.equal('second_source_id' in rowLabelOnly, false);

export { weather, A, B, C, link, last, changedRows, rowLabelOnly };
