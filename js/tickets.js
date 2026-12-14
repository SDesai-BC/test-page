// Ticket helpers for the Event Manager checkout.

/** Parses a quantity typed by the user. Returns a whole number >= 0. */
export function parseQty(text) {
  if (typeof text !== 'string') return 0;
  const trimmed = text.trim();
  if (!/^\d+$/.test(trimmed)) return 0;
  const n = Number(trimmed);
  return Number.isSafeInteger(n) ? n : 0;
}

/** Applies a coupon code from the coupons table ({ CODE: percentOff }). Unknown codes change nothing. */
export function applyCoupon(total, code, coupons) {
  if (typeof total !== 'number' || !Number.isFinite(total) || total < 0) {
    throw new RangeError(`applyCoupon: total must be a finite number >= 0, got ${total}`);
  }
  if (coupons === null || typeof coupons !== 'object' || Array.isArray(coupons)) {
    throw new TypeError('applyCoupon: coupons must be a lookup object');
  }
  if (typeof code !== 'string' || !Object.hasOwn(coupons, code)) {
    return total;
  }
  const pct = coupons[code];
  if (typeof pct !== 'number' || !Number.isFinite(pct) || pct < 0 || pct > 100) {
    throw new RangeError(`applyCoupon: coupon "${code}" percentOff must be between 0 and 100, got ${pct}`);
  }
  const discountedCents = Number((total * (100 - pct)).toPrecision(15));
  return Math.round(discountedCents) / 100;
}

/** Groups events by the local calendar day of their start time ("YYYY-MM-DD"). */
export function groupByDay(events) {
  if (!Array.isArray(events)) {
    throw new TypeError('groupByDay: events must be an array');
  }
  const groups = {};
  for (let i = 0; i < events.length; i++) {
    const e = events[i];
    if (e === null || typeof e !== 'object') {
      throw new TypeError(`groupByDay: event at index ${i} must be an object`);
    }
    const label = e.id !== undefined ? ` (id: ${String(e.id)})` : '';
    const raw = e.startsAt;
    if (typeof raw !== 'string' && typeof raw !== 'number' && !(raw instanceof Date)) {
      throw new TypeError(`groupByDay: invalid startsAt at index ${i}${label}`);
    }
    const date = new Date(raw);
    if (Number.isNaN(date.getTime())) {
      throw new RangeError(`groupByDay: invalid startsAt ${JSON.stringify(raw)} at index ${i}${label}`);
    }
    const year = String(date.getFullYear()).padStart(4, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const dayOfMonth = String(date.getDate()).padStart(2, '0');
    const day = `${year}-${month}-${dayOfMonth}`;
    (groups[day] ||= []).push(e);
  }
  return groups;
}

const MAX_RETRY_ATTEMPTS = 10;

/** Calls an async function, retrying up to `attempts` times on failure. Resolves with its result. */
export async function retry(fn, attempts = 3) {
  if (typeof fn !== 'function') {
    throw new TypeError('retry: fn must be a function');
  }
  if (!Number.isInteger(attempts) || attempts < 1 || attempts > MAX_RETRY_ATTEMPTS) {
    throw new RangeError(`retry: attempts must be an integer between 1 and ${MAX_RETRY_ATTEMPTS}, got ${attempts}`);
  }
  for (let i = 0; i < attempts; i++) {
    try {
      return await fn();
    } catch (err) {
      if (i === attempts - 1) {
        const detail = err instanceof Error ? err.message : String(err);
        throw new Error(`retry failed after ${attempts} attempt${attempts === 1 ? '' : 's'}: ${detail}`, { cause: err });
      }
    }
  }
}

/** Removes duplicate emails, ignoring case and surrounding whitespace. */
export function uniqueEmails(emails) {
  if (!Array.isArray(emails)) {
    throw new TypeError('uniqueEmails: emails must be an array');
  }
  const seen = new Set();
  for (let i = 0; i < emails.length; i++) {
    const email = emails[i];
    if (typeof email !== 'string') {
      throw new TypeError(`uniqueEmails: email at index ${i} must be a string, got ${email === null ? 'null' : typeof email}`);
    }
    seen.add(email.trim().toLowerCase());
  }
  return [...seen];
}

/** Builds a query string from an object, e.g. { q: 'jazz', page: 2 } -> "q=jazz&page=2". */
export function buildQuery(params) {
  if (params === null || typeof params !== 'object' || Array.isArray(params)) {
    throw new TypeError('buildQuery: params must be a plain object');
  }
  const search = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null) continue;
    if (typeof v === 'number' && !Number.isFinite(v)) {
      throw new RangeError(`buildQuery: value for "${k}" must be finite, got ${v}`);
    }
    if (typeof v !== 'string' && typeof v !== 'number' && typeof v !== 'boolean') {
      throw new TypeError(`buildQuery: value for "${k}" must be a string, number, or boolean`);
    }
    search.append(k, String(v));
  }
  return search.toString();
}
