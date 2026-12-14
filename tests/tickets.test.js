import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseQty, applyCoupon, groupByDay, uniqueEmails, buildQuery, retry } from '../js/tickets.js';
import { execFileSync } from 'node:child_process';

test('parseQty reads a number', () => { assert.equal(parseQty('3'), 3); });

test('parseQty trims valid whole numbers and returns 0 for negative, fractional, non-decimal, or unsafe inputs', () => {
  assert.equal(parseQty('  4  '), 4);
  assert.equal(parseQty('0'), 0);
  assert.equal(parseQty('007'), 7);
  assert.equal(parseQty('-3'), 0);
  assert.equal(parseQty('2.9'), 0);
  assert.equal(parseQty('0x1F'), 0);
  assert.equal(parseQty('1e3'), 0);
  assert.equal(parseQty('12abc'), 0);
  assert.equal(parseQty('999999999999999999999'), 0);
  assert.equal(parseQty(''), 0);
  assert.equal(parseQty(null), 0);
  assert.equal(parseQty(undefined), 0);
});
test('applyCoupon applies a known code', () => { assert.equal(applyCoupon(100, 'TEN', { TEN: 10 }), 90); });

test('applyCoupon ignores unknown codes including Object.prototype keys', () => {
  const coupons = { TEN: 10 };
  assert.equal(applyCoupon(100, 'UNKNOWN', coupons), 100);
  assert.equal(applyCoupon(100, 'toString', coupons), 100);
  assert.equal(applyCoupon(100, '__proto__', coupons), 100);
  assert.equal(applyCoupon(100, 'constructor', coupons), 100);
  assert.equal(applyCoupon(100, null, coupons), 100);
});

test('applyCoupon rounds discounted totals to cents', () => {
  assert.equal(applyCoupon(19.99, 'FIFTEEN', { FIFTEEN: 15 }), 16.99);
  assert.equal(applyCoupon(1.1, 'TEN', { TEN: 10 }), 0.99);
  assert.equal(applyCoupon(35.85, 'TEN', { TEN: 10 }), 32.27);
  assert.equal(applyCoupon(100, 'FREE', { FREE: 100 }), 0);
  assert.equal(applyCoupon(100, 'NONE', { NONE: 0 }), 100);
});

test('applyCoupon rejects invalid total, coupons table, or percent range', () => {
  assert.throws(() => applyCoupon(-5, 'TEN', { TEN: 10 }), RangeError);
  assert.throws(() => applyCoupon(NaN, 'TEN', { TEN: 10 }), RangeError);
  assert.throws(() => applyCoupon(100, 'TEN', null), TypeError);
  assert.throws(() => applyCoupon(100, 'TEN', []), TypeError);
  assert.throws(() => applyCoupon(100, 'BIG', { BIG: 150 }), RangeError);
  assert.throws(() => applyCoupon(100, 'NEG', { NEG: -20 }), RangeError);
  assert.throws(() => applyCoupon(100, 'BAD', { BAD: '10' }), RangeError);
});
test('uniqueEmails ignores case', () => { assert.deepEqual(uniqueEmails(['A@x.com', 'a@x.com']), ['a@x.com']); });

test('uniqueEmails trims surrounding whitespace before deduplicating', () => {
  assert.deepEqual(uniqueEmails([' a@x.com', 'A@X.com ', '  b@x.com  ']), ['a@x.com', 'b@x.com']);
});

test('uniqueEmails rejects non-array input and non-string items with index context', () => {
  assert.throws(() => uniqueEmails(null), TypeError);
  assert.throws(
    () => uniqueEmails(['a@x.com', null]),
    (err) => err instanceof TypeError && /index 1/.test(err.message)
  );
});
test('buildQuery joins pairs', () => { assert.equal(buildQuery({ q: 'jazz', page: 2 }), 'q=jazz&page=2'); });

test('buildQuery URL-encodes keys and values and omits nullish entries', () => {
  const qs = buildQuery({
    q: 'rock & roll',
    next: 'a=b',
    tag: '#1',
    'sort by': 'date',
    skipNull: null,
    skipUndef: undefined,
    zero: 0,
    flag: false,
    empty: '',
  });
  assert.deepEqual(Object.fromEntries(new URL(`https://example.test/?${qs}`).searchParams), {
    q: 'rock & roll',
    next: 'a=b',
    tag: '#1',
    'sort by': 'date',
    zero: '0',
    flag: 'false',
    empty: '',
  });
});

test('buildQuery rejects non-object params or non-primitive values', () => {
  assert.throws(() => buildQuery(null), TypeError);
  assert.throws(() => buildQuery(['a=1']), TypeError);
  assert.throws(() => buildQuery({ nested: { a: 1 } }), TypeError);
  assert.throws(() => buildQuery({ page: NaN }), RangeError);
});
test('retry returns the result', async () => { assert.equal(await retry(async () => 5), 5); });

test('retry awaits async failures and succeeds on a later attempt', async () => {
  let calls = 0;
  const result = await retry(async () => {
    calls++;
    if (calls < 3) throw new Error(`transient ${calls}`);
    return 'recovered';
  }, 3);
  assert.equal(result, 'recovered');
  assert.equal(calls, 3);
});

test('retry throws with attempt count and cause after exhausting attempts', async () => {
  const root = new Error('gateway timeout');
  let calls = 0;
  await assert.rejects(
    () => retry(async () => { calls++; throw root; }, 2),
    (err) => {
      assert.match(err.message, /2 attempts/);
      assert.match(err.message, /gateway timeout/);
      assert.equal(err.cause, root);
      return true;
    }
  );
  assert.equal(calls, 2);
});

test('retry rejects invalid attempts or non-function fn up front', async () => {
  await assert.rejects(() => retry(async () => 1, 0), RangeError);
  await assert.rejects(() => retry(async () => 1, -2), RangeError);
  await assert.rejects(() => retry(async () => 1, 1.5), RangeError);
  await assert.rejects(() => retry(async () => 1, 99), RangeError);
  await assert.rejects(() => retry('not-a-fn', 2), TypeError);
});

test('groupByDay groups events by local calendar day, not UTC', () => {
  const morning = { id: 'm', startsAt: '2026-12-14T00:30:00' };
  const night = { id: 'n', startsAt: '2026-12-14T23:30:00' };
  assert.deepEqual(groupByDay([morning, night]), {
    '2026-12-14': [morning, night],
  });

  const probe = (tz, iso) => JSON.parse(
    execFileSync(
      process.execPath,
      ['--input-type=module', '-e', `import { groupByDay } from './js/tickets.js'; console.log(JSON.stringify(Object.keys(groupByDay([{ startsAt: ${JSON.stringify(iso)} }]))));`],
      { env: { ...process.env, TZ: tz }, encoding: 'utf8' }
    )
  );
  assert.deepEqual(probe('America/Chicago', '2026-12-14T20:30:00-06:00'), ['2026-12-14']);
  assert.deepEqual(probe('Asia/Tokyo', '2026-12-15T01:30:00+09:00'), ['2026-12-15']);
});

test('groupByDay rejects invalid events input and bad startsAt with context', () => {
  assert.throws(() => groupByDay(null), TypeError);
  assert.throws(() => groupByDay([{ id: 'evt-null', startsAt: null }]), TypeError);
  assert.throws(
    () => groupByDay([{ id: 'evt-bad', startsAt: 'not-a-date' }]),
    (err) => err instanceof RangeError && /index 0/.test(err.message) && /evt-bad/.test(err.message)
  );
});
