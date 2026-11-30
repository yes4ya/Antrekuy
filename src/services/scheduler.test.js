import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  pickNextTicket,
  priorityStreak,
  normalizeTicketNumber,
  maskName,
  csvCell
} from './scheduler.js';

const WAITING = 'Menunggu';
const SERVING = 'Dilayani';

function makeTickets(pattern, layanan = 'Umum') {
  return pattern.split('').map((p, i) => ({
    id: `T${i}`,
    nomor: `A-${String(i + 1).padStart(3, '0')}`,
    seq: i + 1,
    layanan,
    prioritas: p === 'P' ? 'Prioritas' : 'Normal',
    status: WAITING,
    calledAt: null
  }));
}

// Call every waiting ticket and return the order of categories (P / N).
function drain(tickets, layanan = 'Umum') {
  const order = [];
  let clock = Date.parse('2026-11-30T08:00:00Z');
  for (;;) {
    const next = pickNextTicket(tickets, layanan, WAITING);
    if (!next) break;
    next.status = SERVING;
    clock += 1000;
    next.calledAt = new Date(clock).toISOString();
    order.push(next.prioritas === 'Prioritas' ? 'P' : 'N');
  }
  return order.join(' ');
}

test('2:1 — two Prioritas, then one Normal', () => {
  const tickets = makeTickets('PPPPPPNNNN');
  assert.equal(drain(tickets), 'P P N P P N P P N N');
});

test('2:1 — Normal tickets registered first still follow the ratio', () => {
  const tickets = makeTickets('NNNNPPPPPP');
  assert.equal(drain(tickets), 'P P N P P N P P N N');
});

test('only Normal or only Prioritas waiting: served FIFO', () => {
  assert.equal(drain(makeTickets('NNN')), 'N N N');
  assert.equal(drain(makeTickets('PPPP')), 'P P P P');
});

test('a waiting Normal ticket is not starved after a long Prioritas run', () => {
  const tickets = makeTickets('PPPP');
  drain(tickets);
  tickets.push(...makeTickets('PN').map((t, i) => ({ ...t, id: `X${i}`, seq: 10 + i })));
  assert.equal(pickNextTicket(tickets, 'Umum', WAITING).prioritas, 'Normal');
});

test('FIFO inside each category', () => {
  const tickets = makeTickets('PNPN');
  const first = pickNextTicket(tickets, 'Umum', WAITING);
  assert.equal(first.id, 'T0');
});

test('other services do not affect the ratio', () => {
  const tickets = [...makeTickets('PP', 'Keuangan'), ...makeTickets('PN', 'Umum')];
  drain(tickets, 'Keuangan');
  assert.equal(priorityStreak(tickets, 'Umum'), 0);
  assert.equal(pickNextTicket(tickets, 'Umum', WAITING).prioritas, 'Prioritas');
});

test('returns null when nobody is waiting', () => {
  assert.equal(pickNextTicket([], 'Umum', WAITING), null);
});

test('normalizeTicketNumber', () => {
  assert.equal(normalizeTicketNumber('a1'), 'A-001');
  assert.equal(normalizeTicketNumber(' b-12 '), 'B-012');
  assert.equal(normalizeTicketNumber('C 007'), 'C-007');
  assert.equal(normalizeTicketNumber('A-001'), 'A-001');
  assert.equal(normalizeTicketNumber('ticket-1-abc'), 'TICKET-1-ABC');
  assert.equal(normalizeTicketNumber(''), '');
});

test('maskName hides the name on public screens', () => {
  assert.equal(maskName('Budi Santoso'), 'B*** S***');
  assert.equal(maskName('  siti   aminah '), 'S*** A***');
  assert.equal(maskName('Budi Santoso (Lanjutan)'), 'B*** S*** (Lanjutan)');
  assert.equal(maskName(''), '');
});

test('csvCell quotes values and blocks formulas', () => {
  assert.equal(csvCell('Budi'), '"Budi"');
  assert.equal(csvCell('Budi "B"'), '"Budi ""B"""');
  assert.equal(csvCell('=HYPERLINK("x")'), `"'=HYPERLINK(""x"")"`);
  assert.equal(csvCell('+62812'), `"'+62812"`);
  assert.equal(csvCell('-'), '"-"');
  assert.equal(csvCell(null), '""');
});
