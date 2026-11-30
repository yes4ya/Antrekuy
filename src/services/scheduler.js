// Pure helpers for the queue: no localStorage, no BroadcastChannel.
// Kept separate so they can be tested with `npm test` (node --test).

export const PRIORITY_BURST = 2; // 2:1 → at most 2 Prioritas, then 1 Normal

// Number of Prioritas tickets called in a row (newest first) for one service,
// counted back to the most recent Normal call.
export function priorityStreak(tickets, serviceType) {
  const called = tickets
    .filter(t => t.layanan === serviceType && t.calledAt)
    .sort((a, b) => {
      const byTime = new Date(b.calledAt) - new Date(a.calledAt);
      // Same millisecond: fall back to call order, then ticket order.
      if (byTime !== 0) return byTime;
      return (b.callSeq || 0) - (a.callSeq || 0);
    });

  let streak = 0;
  for (const t of called) {
    if (t.prioritas !== 'Prioritas') break;
    streak++;
  }
  return streak;
}

// 2:1 priority scheduler. Waiting tickets are served FIFO inside each category.
// Prioritas goes first, but after PRIORITY_BURST Prioritas calls in a row a
// waiting Normal ticket is called, so Normal tickets never starve.
// Returns the ticket to call, or null when nobody is waiting.
export function pickNextTicket(tickets, serviceType, waitingStatus) {
  const waiting = tickets.filter(t => t.status === waitingStatus && t.layanan === serviceType);
  if (waiting.length === 0) return null;

  const nextPriority = waiting.find(t => t.prioritas === 'Prioritas');
  const nextNormal = waiting.find(t => t.prioritas !== 'Prioritas');

  if (nextNormal && priorityStreak(tickets, serviceType) >= PRIORITY_BURST) {
    return nextNormal;
  }
  return nextPriority || nextNormal;
}

// Normalise what a customer types into a ticket number: "a1", "A 1", "a-001" → "A-001".
export function normalizeTicketNumber(input) {
  const raw = String(input || '').trim().toUpperCase();
  const match = raw.match(/^([A-Z])\s*-?\s*(\d{1,4})$/);
  if (!match) return raw;
  return `${match[1]}-${match[2].padStart(3, '0')}`;
}

// Mask a customer's name for public screens: "Budi Santoso" → "B*** S***".
// The suffix added to forwarded tickets, " (Lanjutan)", is kept readable.
export function maskName(name) {
  const text = String(name || '').trim();
  if (!text) return '';
  const suffixMatch = text.match(/\s*\(Lanjutan\)$/);
  const base = suffixMatch ? text.slice(0, suffixMatch.index) : text;
  const masked = base
    .split(/\s+/)
    .filter(Boolean)
    .map(word => word.charAt(0).toUpperCase() + '***')
    .join(' ');
  return suffixMatch ? `${masked} (Lanjutan)` : masked;
}

// Escape one CSV cell. Values starting with = + - @ (or tab / CR) are prefixed
// with ' so spreadsheet apps do not run them as formulas (CSV injection).
// A lone "-" (used for empty fields) is left as is.
export function csvCell(value) {
  let text = value === null || value === undefined ? '' : String(value);
  if (text.length > 1 && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}
