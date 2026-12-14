import { test } from 'node:test';
import assert from 'node:assert/strict';
import { paginate, totalPrice, sortByCapacity, seatsLeft } from '../js/schedule.js';

test('paginate returns the first page', () => {
  assert.deepEqual(paginate([1, 2, 3, 4, 5, 6], 1, 2), [1, 2]);
});

test('totalPrice applies the discount', () => {
  assert.equal(totalPrice([{ price: 10, qty: 2 }], 50), 10);
});

test('sortByCapacity puts the larger event first', () => {
  assert.deepEqual(sortByCapacity([{ capacity: 50 }, { capacity: 80 }]).map(e => e.capacity), [80, 50]);
});

test('seatsLeft counts registrations for the event', () => {
  assert.equal(seatsLeft({ id: 1, capacity: 3 }, [{ eventId: 1 }, { eventId: 2 }]), 2);
});
