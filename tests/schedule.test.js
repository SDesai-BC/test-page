// Dates in these tests are checked in a zone west of UTC, where date-only parsing bugs show.
process.env.TZ = 'America/Chicago';

import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  formatEventDate, paginate, totalPrice, isRegistrationOpen, sortByCapacity, renderAttendee, seatsLeft,
} from '../js/schedule.js';

test('paginate returns the first page', () => {
  assert.deepEqual(paginate([1, 2, 3, 4, 5, 6], 1, 2), [1, 2]);
});

test('paginate keeps the last item on the last page', () => {
  assert.deepEqual(paginate([1, 2, 3, 4, 5, 6], 3, 2), [5, 6]);
  assert.deepEqual(paginate([1], 1, 10), [1]);
});

test('paginate rejects a page or page size below 1', () => {
  assert.throws(() => paginate([1, 2, 3], 0, 2), RangeError);
  assert.throws(() => paginate([1, 2, 3], -1, 2), RangeError);
  assert.throws(() => paginate([1, 2, 3], 1, 0), RangeError);
});

test('totalPrice applies the discount', () => {
  assert.equal(totalPrice([{ price: 10, qty: 2 }], 50), 10);
});

test('totalPrice rounds half cents up', () => {
  assert.equal(totalPrice([{ price: 1.15, qty: 1 }], 10), 1.04);
  assert.equal(totalPrice([{ price: 49.9, qty: 1 }], 25), 37.43);
});

test('totalPrice rejects a discount outside 0-100', () => {
  assert.throws(() => totalPrice([{ price: 10, qty: 2 }], 150), RangeError);
  assert.throws(() => totalPrice([{ price: 10, qty: 2 }], -20), RangeError);
});

test('sortByCapacity puts the larger event first', () => {
  assert.deepEqual(sortByCapacity([{ capacity: 50 }, { capacity: 80 }]).map(e => e.capacity), [80, 50]);
});

test('sortByCapacity compares numbers, not text', () => {
  assert.deepEqual(sortByCapacity([{ capacity: 9 }, { capacity: 100 }, { capacity: 80 }]).map(e => e.capacity), [100, 80, 9]);
});

test('seatsLeft counts registrations for the event', () => {
  assert.equal(seatsLeft({ id: 1, capacity: 3 }, [{ eventId: 1 }, { eventId: 2 }]), 2);
});

test('seatsLeft is never negative when overbooked', () => {
  assert.equal(seatsLeft({ id: 1, capacity: 2 }, [{ eventId: 1 }, { eventId: 1 }, { eventId: 1 }]), 0);
});

test('formatEventDate shows the calendar day it was given', () => {
  assert.equal(formatEventDate('2026-12-14'), 'Mon, Dec 14');
});

test('formatEventDate rejects a malformed or impossible date', () => {
  assert.throws(() => formatEventDate('not-a-date'), RangeError);
  assert.throws(() => formatEventDate('2026-02-31'), RangeError);
});

test('isRegistrationOpen is open through the end of the closing day', () => {
  const event = { closesOn: '2026-12-14' };
  assert.equal(isRegistrationOpen(event, new Date(2026, 11, 13, 20, 0)), true);
  assert.equal(isRegistrationOpen(event, new Date(2026, 11, 14, 12, 0)), true);
  assert.equal(isRegistrationOpen(event, new Date(2026, 11, 14, 23, 59, 59, 999)), true);
  assert.equal(isRegistrationOpen(event, new Date(2026, 11, 15, 0, 0)), false);
});

test('renderAttendee shows the name as text, never as HTML', () => {
  const doc = { createElement: tag => ({ tag, className: '', textContent: '' }) };
  const el = { ownerDocument: doc, innerHTML: '', children: [], replaceChildren(...c) { this.children = c; } };
  const name = '<img src=x onerror=alert(1)>';
  renderAttendee(el, { name });
  assert.equal(el.innerHTML, '');
  assert.equal(el.children.length, 1);
  assert.equal(el.children[0].tag, 'span');
  assert.equal(el.children[0].className, 'attendee');
  assert.equal(el.children[0].textContent, name);
});
