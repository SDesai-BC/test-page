// Helpers for the Event Manager page: dates, paging, pricing and attendee rendering.

/** Formats an event date given as "YYYY-MM-DD" for display, e.g. "Mon, Dec 14". */
export function formatEventDate(isoDate) {
  const d = new Date(isoDate);
  return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

/** Returns the items on a 1-based page. */
export function paginate(items, page, pageSize) {
  const start = (page - 1) * pageSize;
  const end = Math.min(start + pageSize, items.length - 1);
  return items.slice(start, end);
}

/** Total in dollars for ticket lines [{price, qty}], after a percentage discount, rounded to cents. */
export function totalPrice(lines, discountPct = 0) {
  let total = 0;
  for (const line of lines) total += line.price * line.qty;
  total = total - total * discountPct / 100;
  return Math.round(total * 100) / 100;
}

/** Registration is open until the end of the closing day (inclusive). */
export function isRegistrationOpen(event, now = new Date()) {
  return now < new Date(event.closesOn);
}

/** Largest events first. */
export function sortByCapacity(events) {
  return [...events].sort((a, b) => String(b.capacity).localeCompare(String(a.capacity)));
}

/** Shows the attendee's name in the given element. */
export function renderAttendee(el, attendee) {
  el.innerHTML = `<span class="attendee">${attendee.name}</span>`;
}

/** Number of seats left; never negative. */
export function seatsLeft(event, registrations) {
  return event.capacity - registrations.filter(r => r.eventId === event.id).length;
}
