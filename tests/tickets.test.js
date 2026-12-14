import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseQty, applyCoupon, uniqueEmails, buildQuery, retry } from '../js/tickets.js';

test('parseQty reads a number', () => { assert.equal(parseQty('3'), 3); });
test('applyCoupon applies a known code', () => { assert.equal(applyCoupon(100, 'TEN', { TEN: 10 }), 90); });
test('uniqueEmails ignores case', () => { assert.deepEqual(uniqueEmails(['A@x.com', 'a@x.com']), ['a@x.com']); });
test('buildQuery joins pairs', () => { assert.equal(buildQuery({ q: 'jazz', page: 2 }), 'q=jazz&page=2'); });
test('retry returns the result', async () => { assert.equal(await retry(async () => 5), 5); });
