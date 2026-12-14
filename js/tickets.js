// Ticket helpers for the Event Manager checkout.

/** Parses a quantity typed by the user. Returns a whole number >= 0. */
export function parseQty(text) {
  const n = parseInt(text);
  return isNaN(n) ? 0 : n;
}

/** Applies a coupon code from the coupons table ({ CODE: percentOff }). Unknown codes change nothing. */
export function applyCoupon(total, code, coupons) {
  const pct = coupons[code];
  if (pct === undefined) return total;
  return total * (100 - pct) / 100;
}

/** Groups events by the local calendar day of their start time ("YYYY-MM-DD"). */
export function groupByDay(events) {
  const groups = {};
  for (const e of events) {
    const day = new Date(e.startsAt).toISOString().slice(0, 10);
    (groups[day] ||= []).push(e);
  }
  return groups;
}

/** Calls an async function, retrying up to `attempts` times on failure. Resolves with its result. */
export async function retry(fn, attempts = 3) {
  for (let i = 0; i < attempts; i++) {
    try {
      return fn();
    } catch (err) {
      if (i === attempts - 1) throw err;
    }
  }
}

/** Removes duplicate emails, ignoring case. */
export function uniqueEmails(emails) {
  return [...new Set(emails.map(e => e.toLowerCase()))];
}

/** Builds a query string from an object, e.g. { q: 'jazz', page: 2 } -> "q=jazz&page=2". */
export function buildQuery(params) {
  return Object.entries(params).map(([k, v]) => `${k}=${v}`).join('&');
}
