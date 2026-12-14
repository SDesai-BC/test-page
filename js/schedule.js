// Helpers for the Event Manager page: dates, paging, pricing and attendee rendering.

// Event dates are calendar days ("YYYY-MM-DD") in the viewer's local time. `new Date("YYYY-MM-DD")`
// would read them as UTC midnight, which is the previous evening west of UTC.
function parseEventDate(isoDate) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(isoDate));
  const d = m && new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  if (!d || d.getFullYear() !== Number(m[1]) || d.getMonth() !== Number(m[2]) - 1 || d.getDate() !== Number(m[3])) {
    throw new RangeError(`not a calendar date in YYYY-MM-DD form: ${isoDate}`);
  }
  return d;
}

/** Formats an event date given as "YYYY-MM-DD" for display, e.g. "Mon, Dec 14". */
export function formatEventDate(isoDate) {
  return parseEventDate(isoDate).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

/** Returns the items on a 1-based page. */
export function paginate(items, page, pageSize) {
  if (!Number.isInteger(page) || page < 1) throw new RangeError(`paginate: page must be an integer >= 1, got ${page}`);
  if (!Number.isInteger(pageSize) || pageSize < 1) throw new RangeError(`paginate: pageSize must be an integer >= 1, got ${pageSize}`);
  const start = (page - 1) * pageSize;
  return items.slice(start, start + pageSize); // slice's end is exclusive and clamps to length
}

/** Total in dollars for ticket lines [{price, qty}], after a percentage discount, rounded to cents. */
export function totalPrice(lines, discountPct = 0) {
  if (!(discountPct >= 0 && discountPct <= 100)) throw new RangeError(`totalPrice: discountPct must be 0-100, got ${discountPct}`);
  // Work in whole cents: dollar floats like 1.15 * 0.9 land just under .xx5 and round down.
  let subtotalCents = 0;
  for (const line of lines) subtotalCents += Math.round(line.price * 100) * line.qty;
  return Math.round(subtotalCents * (100 - discountPct) / 100) / 100;
}

/** Registration is open until the end of the closing day (inclusive). */
export function isRegistrationOpen(event, now = new Date()) {
  const closingDay = parseEventDate(event.closesOn);
  const dayAfter = new Date(closingDay.getFullYear(), closingDay.getMonth(), closingDay.getDate() + 1);
  return now < dayAfter;
}

/** Largest events first. */
export function sortByCapacity(events) {
  return [...events].sort((a, b) => b.capacity - a.capacity);
}

/** Shows the attendee's name in the given element, always as text (names are user input). */
export function renderAttendee(el, attendee) {
  const span = el.ownerDocument.createElement('span');
  span.className = 'attendee';
  span.textContent = attendee.name;
  el.replaceChildren(span);
}

/** Number of seats left; never negative. */
export function seatsLeft(event, registrations) {
  const taken = registrations.filter(r => r.eventId === event.id).length;
  return Math.max(0, event.capacity - taken);
}
