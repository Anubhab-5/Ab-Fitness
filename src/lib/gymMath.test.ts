import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { addDays, daysBetween, monthStart, prettyDate } from './dates';
import {
  buildAccountsSummary,
  buildDashboardSummary,
  buildMembersCsv,
  buildWhatsappReminderUrl,
  calcGymHealth,
  computeMemberStatus,
  computeStreaks,
  nextRenewalExpiry,
  normalizePhone,
  parseCsvMembers,
} from './gymMath';
import type { Automation, CheckinRecord, ExpenseRecord, Gym, MemberRecord, PaymentRecord, PlanRecord, Product, StoreOrder } from './types';

describe('dates & member status', () => {
  it('computes active, due soon, overdue, expired, and frozen statuses accurately', () => {
    const now = '2026-12-17';
    assert.equal(computeMemberStatus({ expiresAt: '2027-01-10', frozen: false }, 1800, now).status, 'Active');
    assert.equal(computeMemberStatus({ expiresAt: '2026-12-24', frozen: false }, 1800, now).status, 'Due soon');
    assert.equal(computeMemberStatus({ expiresAt: '2026-12-24', frozen: false }, 1800, now).due, 1800);
    assert.equal(computeMemberStatus({ expiresAt: '2026-12-10', frozen: false }, 1800, now).status, 'Overdue');
    assert.equal(computeMemberStatus({ expiresAt: '2026-12-10', frozen: false }, 1800, now).due, 1800);
    assert.equal(computeMemberStatus({ expiresAt: '2026-10-01', frozen: false }, 1800, now).status, 'Expired');
    assert.equal(computeMemberStatus({ expiresAt: '2026-10-01', frozen: false }, 1800, now).due, 0);
    assert.equal(computeMemberStatus({ expiresAt: '2026-12-10', frozen: true }, 1800, now).status, 'Frozen');
    assert.equal(computeMemberStatus({ expiresAt: '2026-12-10', frozen: true }, 1800, now).due, 0);
  });

  it('extends renewal from future expiry or today when already lapsed', () => {
    assert.equal(nextRenewalExpiry('2026-12-25', 30, '2026-12-17'), addDays('2026-12-25', 30));
    assert.equal(nextRenewalExpiry('2026-12-01', 30, '2026-12-17'), addDays('2026-12-17', 30));
    assert.equal(daysBetween('2026-12-01', '2026-12-17'), 16);
    assert.equal(prettyDate('2026-12-17'), '17 Dec 2026');
  });
});

describe('streaks & phone normalization', () => {
  it('calculates consecutive check-in streaks up to today or yesterday', () => {
    const now = '2026-12-17';
    const checkins: CheckinRecord[] = [
      { id: 'c1', gymId: 'g1', memberId: 'm1', memberName: 'A', at: '2026-12-17 07:00:00' },
      { id: 'c2', gymId: 'g1', memberId: 'm1', memberName: 'A', at: '2026-12-16 07:00:00' },
      { id: 'c3', gymId: 'g1', memberId: 'm1', memberName: 'A', at: '2026-12-15 07:00:00' },
      { id: 'c4', gymId: 'g1', memberId: 'm1', memberName: 'A', at: '2026-12-12 07:00:00' },
      { id: 'c5', gymId: 'g1', memberId: 'm2', memberName: 'B', at: '2026-12-14 08:00:00' },
    ];
    const map = computeStreaks(checkins, ['m1', 'm2'], now);
    assert.equal(map.get('m1'), 3);
    assert.equal(map.get('m2'), 0);
  });

  it('normalizes India and UAE phone numbers cleanly', () => {
    assert.equal(normalizePhone('98765 43210', 'India'), '+919876543210');
    assert.equal(normalizePhone('050 123 4567', 'UAE'), '+971501234567');
    assert.equal(normalizePhone('+91 98765-43210', 'India'), '+919876543210');
  });
});

describe('dashboard & accounts aggregation', () => {
  const baseDate = new Date('2026-12-17T10:00:00');
  const gym: Gym = {
    id: 'g1',
    ownerUid: 'u1',
    ownerName: 'Rahul',
    name: 'Apex Barbell',
    city: 'Mumbai',
    branch: 'Bandra',
    country: 'India',
    currency: 'INR',
    plan: 'Pro',
    status: 'Active',
    addons: ['Store'],
    mrr: 4999,
    whatsappCredit: 1200,
    whatsappUsed: 20,
    instagramHandle: 'apexbarbell',
    language: 'English',
    createdAt: '2026-06-01',
  };
  const plans: PlanRecord[] = [
    { id: 'p1', gymId: 'g1', name: 'Monthly', price: 2000, durationDays: 30, durationLabel: '1 month', popular: true, active: true },
  ];
  const members: MemberRecord[] = [
    { id: 'm1', gymId: 'g1', name: 'Aarav', phone: '+919876543210', planId: 'p1', joinedAt: '2026-12-05', expiresAt: '2027-01-05', frozen: false, autopay: true, trainer: 'Vikram', goal: 'Strength' },
    { id: 'm2', gymId: 'g1', name: 'Diya', phone: '+919876543211', planId: 'p1', joinedAt: '2026-11-01', expiresAt: '2026-12-15', frozen: false, autopay: false, trainer: '', goal: 'Fat loss' },
  ];
  const payments: PaymentRecord[] = [
    { id: 'pay1', gymId: 'g1', memberId: 'm1', memberName: 'Aarav', planId: 'p1', planName: 'Monthly', amount: 2000, method: 'UPI AutoPay', status: 'Paid', paidAt: '2026-12-05 09:00:00' },
    { id: 'pay2', gymId: 'g1', memberId: 'm2', memberName: 'Diya', planId: 'p1', planName: 'Monthly', amount: 2000, method: 'UPI', status: 'Paid', paidAt: '2026-11-05 09:00:00' },
  ];
  const checkins: CheckinRecord[] = [
    { id: 'c1', gymId: 'g1', memberId: 'm1', memberName: 'Aarav', at: '2026-12-17 08:30:00' },
  ];
  const automations: Automation[] = [
    { id: 'a1', gymId: 'g1', key: 'renewal', title: 'Renewal', trigger: '7d', channel: 'WhatsApp', tone: 'amber', enabled: true, sentThisMonth: 12 },
  ];
  const expenses: ExpenseRecord[] = [
    { id: 'e1', gymId: 'g1', label: 'Rent', amount: 1500, month: monthStart(0, baseDate).slice(0, 7) },
  ];
  const products: Product[] = [
    { id: 'pr1', gymId: 'g1', name: 'Whey', category: 'Supplements', price: 1000, stock: 5, sold: 2, color: '#7C5CFF', active: true },
  ];
  const storeOrders: StoreOrder[] = [
    { id: 'so1', gymId: 'g1', productId: 'pr1', productName: 'Whey', quantity: 2, unitPrice: 1000, totalAmount: 2000, soldAt: '2026-12-17 09:00:00' },
  ];

  it('computes accurate real dashboard KPIs without fake data', () => {
    const dash = buildDashboardSummary({ gym, members, plans, payments, checkins, automations, baseDate });
    assert.equal(dash.collectedThisMonth, 2000);
    assert.equal(dash.collectedDelta, 0);
    assert.equal(dash.activeMembers, 1);
    assert.equal(dash.dueThisWeek, 2000);
    assert.equal(dash.dueCount, 1);
    assert.equal(dash.checkInsToday, 1);
    assert.equal(dash.newJoins, 1);
    assert.equal(dash.whatsapp.messages, 12);
  });

  it('computes net store profit after 3% Pro commission and total profit', () => {
    const acc = buildAccountsSummary({ gym, payments, expenses, products, storeOrders, baseDate });
    assert.equal(acc.membershipIncome, 2000);
    assert.equal(acc.storeIncome, 1940);
    assert.equal(acc.totalExpenses, 1500);
    assert.equal(acc.profit, 2440);
  });

  it('calculates gym health accurately', () => {
    assert.equal(calcGymHealth({ status: 'Suspended' }, 10, 10, 20), 0.1);
    assert.equal(calcGymHealth({ status: 'Active' }, 10, 10, 20), 1);
  });
});

describe('CSV import/export & WhatsApp URL', () => {
  it('parses valid CSV member rows and flags invalid phones', () => {
    const csv = `name,phone,trainer,goal\nAarav Sharma,9876543210,Vikram,Strength\nBad Phone,123,Sana,Fat loss`;
    const parsed = parseCsvMembers(csv, 'India');
    assert.equal(parsed.valid.length, 1);
    assert.equal(parsed.valid[0].phone, '+919876543210');
    assert.equal(parsed.errors.length, 1);
  });

  it('escapes exported CSV and builds valid WhatsApp reminder link', () => {
    const csv = buildMembersCsv([
      { id: '1', name: 'Aarav, Jr', phone: '+919876543210', plan: 'Monthly', status: 'Due soon', due: 1800, daysLeft: 2, expires: '19 Dec 2026', autopay: false, trainer: 'Vikram', goal: 'Strength' },
    ]);
    assert.ok(csv.includes('"Aarav, Jr"'));
    const url = buildWhatsappReminderUrl('+919876543210', 'Aarav', 'Apex', 1800, 'INR');
    assert.ok(url.startsWith('https://wa.me/919876543210?text='));
  });
});
