import { z } from 'zod';
import { addDays, daysBetween, monthKey, monthLabel, monthStart, prettyDate, today } from './dates';
import type {
  Automation,
  CheckinRecord,
  ExpenseRecord,
  Gym,
  MemberCard,
  MemberRecord,
  MemberStatus,
  PaymentRecord,
  PlanRecord,
  Product,
  StoreOrder,
} from './types';

export const statusTone = {
  Active: 'green',
  'Due soon': 'amber',
  Overdue: 'red',
  Expired: 'neutral',
  Frozen: 'blue',
} as const;

export const PLAN_CATALOG = {
  INR: {
    Starter: { price: 999, whatsappCredit: 150, limit: 150, commission: 0.06 },
    Growth: { price: 2499, whatsappCredit: 500, limit: 600, commission: 0.06 },
    Pro: { price: 4999, whatsappCredit: 1200, limit: 0, commission: 0.03 },
  },
  AED: {
    Starter: { price: 199, whatsappCredit: 150, limit: 150, commission: 0.06 },
    Growth: { price: 449, whatsappCredit: 500, limit: 600, commission: 0.06 },
    Pro: { price: 899, whatsappCredit: 1200, limit: 0, commission: 0.03 },
  },
} as const;

// Validation synchronicity with firebase-blueprint.json
export const phoneSchema = z
  .string()
  .trim()
  .transform((s) => s.replace(/[\s-]/g, ''))
  .pipe(z.string().min(8).max(20).regex(/^\+(91\d{10}|971\d{8,9})$/, 'Enter a valid Indian (+91) or UAE (+971) mobile number'));

export const gymOnboardingSchema = z.object({
  gymName: z.string().trim().min(2, 'Gym name must be at least 2 characters').max(120),
  ownerName: z.string().trim().min(2, 'Your name must be at least 2 characters').max(120),
  city: z.string().trim().min(2, 'City must be at least 2 characters').max(80),
  country: z.enum(['India', 'UAE']),
});

export const memberInputSchema = z.object({
  name: z.string().trim().min(2, 'Full name must be at least 2 characters').max(120),
  phone: phoneSchema,
  planId: z.string().min(1).max(128),
  autopay: z.boolean().default(false),
  method: z.enum(['UPI AutoPay', 'UPI', 'Card', 'Cash']).default('Cash'),
  trainer: z.string().trim().max(80).default(''),
  goal: z.string().trim().max(80).default(''),
});

export const planInputSchema = z.object({
  name: z.string().trim().min(2, 'Plan name must be at least 2 characters').max(80),
  price: z.number().int().positive('Price must be greater than 0').max(10000000),
  durationDays: z.number().int().min(1, 'Duration must be at least 1 day').max(730),
  durationLabel: z.string().trim().min(1, 'Enter duration label').max(40),
});

export const productInputSchema = z.object({
  name: z.string().trim().min(2, 'Product name must be at least 2 characters').max(120),
  category: z.string().trim().min(2, 'Category must be at least 2 characters').max(40),
  price: z.number().int().positive('Price must be greater than 0').max(10000000),
  stock: z.number().int().min(0, 'Stock cannot be negative').max(1000000),
});

export const expenseInputSchema = z.object({
  label: z.string().trim().min(2, 'Description must be at least 2 characters').max(80),
  amount: z.number().int().positive('Amount must be greater than 0').max(100000000),
});

export const socialPostInputSchema = z.object({
  title: z.string().trim().min(2, 'Title must be at least 2 characters').max(140),
  caption: z.string().trim().max(500).default(''),
  type: z.enum(['Reel', 'Post', 'Story']),
  scheduledDate: z.string().trim().min(1, 'Scheduled date is required').max(40),
});

export const weightInputSchema = z.number().min(20, 'Weight must be between 20 and 400 kg').max(400, 'Weight must be between 20 and 400 kg');

export function normalizePhone(raw: string, country: 'India' | 'UAE'): string {
  const cleaned = raw.replace(/[\s-]/g, '');
  if (!cleaned) return '';
  if (cleaned.startsWith('+')) return cleaned;
  return (country === 'UAE' ? '+971' : '+91') + cleaned.replace(/^0+/, '');
}

export function computeMemberStatus(
  m: { expiresAt: string; frozen: boolean },
  planPrice: number,
  now = today(),
): { status: MemberStatus; due: number; daysLeft: number } {
  const daysLeft = daysBetween(now, m.expiresAt);
  if (m.frozen) return { status: 'Frozen', due: 0, daysLeft };
  if (daysLeft < -30) return { status: 'Expired', due: 0, daysLeft };
  if (daysLeft < 0) return { status: 'Overdue', due: planPrice, daysLeft };
  if (daysLeft <= 7) return { status: 'Due soon', due: planPrice, daysLeft };
  return { status: 'Active', due: 0, daysLeft };
}

export function enrichMembers(members: MemberRecord[], plans: PlanRecord[], now = today()) {
  const pm = new Map(plans.map((p) => [p.id, p]));
  return members.map((m) => {
    const plan = pm.get(m.planId);
    const st = computeMemberStatus(m, plan?.price ?? 0, now);
    return {
      ...m,
      planName: plan?.name ?? '—',
      planPrice: plan?.price ?? 0,
      ...st,
      expiresLabel: prettyDate(m.expiresAt),
    };
  });
}

export function computeStreaks(checkins: CheckinRecord[], memberIds: string[], now = today()): Map<string, number> {
  const out = new Map<string, number>();
  if (!memberIds.length) return out;
  const idSet = new Set(memberIds);
  const since = `${addDays(now, -30)} 00:00:00`;
  const byMember = new Map<string, Set<string>>();
  for (const c of checkins) {
    if (idSet.has(c.memberId) && c.at >= since) {
      if (!byMember.has(c.memberId)) byMember.set(c.memberId, new Set());
      byMember.get(c.memberId)!.add(c.at.slice(0, 10));
    }
  }
  for (const [id, days] of byMember) {
    let d = days.has(now) ? now : addDays(now, -1);
    let n = 0;
    while (days.has(d)) {
      n++;
      d = addDays(d, -1);
    }
    out.set(id, n);
  }
  return out;
}

export function toMemberCard(m: ReturnType<typeof enrichMembers>[number], streak?: number): MemberCard {
  return {
    id: m.id,
    name: m.name,
    phone: m.phone,
    plan: m.planName,
    status: m.status,
    due: m.due,
    daysLeft: m.daysLeft,
    expires: m.expiresLabel,
    autopay: m.autopay,
    trainer: m.trainer,
    goal: m.goal,
    streak,
  };
}

export function sumPaidBetween(payments: PaymentRecord[], from: string, to: string): number {
  const fromTs = `${from} 00:00:00`;
  const toTs = `${to} 00:00:00`;
  return payments
    .filter((p) => p.status === 'Paid' && p.paidAt >= fromTs && p.paidAt < toTs)
    .reduce((acc, p) => acc + p.amount, 0);
}

export function buildDashboardSummary(params: {
  gym: Gym;
  members: MemberRecord[];
  plans: PlanRecord[];
  payments: PaymentRecord[];
  checkins: CheckinRecord[];
  automations: Automation[];
  baseDate?: Date;
}) {
  const { gym, members, plans, payments, checkins, automations, baseDate = new Date() } = params;
  const now = `${baseDate.getFullYear()}-${String(baseDate.getMonth() + 1).padStart(2, '0')}-${String(baseDate.getDate()).padStart(2, '0')}`;
  const thisMonth = monthStart(0, baseDate);
  const nextMonth = monthStart(1, baseDate);
  const lastMonth = monthStart(-1, baseDate);
  const dayOfMonth = Number(now.slice(8, 10));

  const enriched = enrichMembers(members, plans, now);
  const collected = sumPaidBetween(payments, thisMonth, nextMonth);
  const lastMonthSameDays = sumPaidBetween(payments, lastMonth, addDays(lastMonth, dayOfMonth));

  const valid = enriched.filter((m) => m.status === 'Active' || m.status === 'Due soon');
  const attention = enriched
    .filter((m) => m.status === 'Overdue' || m.status === 'Due soon')
    .sort((a, b) => a.daysLeft - b.daysLeft)
    .slice(0, 6);
  const dueThisWeek = enriched.filter((m) => m.status === 'Due soon' || m.status === 'Overdue');

  const weekStart = addDays(now, -6);
  const ciMap = new Map<string, number>();
  for (const c of checkins) {
    if (c.at >= `${weekStart} 00:00:00` && c.at.slice(0, 10) <= now) {
      const day = c.at.slice(0, 10);
      ciMap.set(day, (ciMap.get(day) ?? 0) + 1);
    }
  }
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = addDays(weekStart, i);
    return { day: d, label: 'SMTWTFS'[new Date(d + 'T00:00:00').getDay()], count: ciMap.get(d) ?? 0 };
  });

  const revStart = `${monthStart(-6, baseDate)} 00:00:00`;
  const revMap = new Map<string, number>();
  for (const p of payments) {
    if (p.status === 'Paid' && p.paidAt >= revStart) {
      const m = p.paidAt.slice(0, 7);
      revMap.set(m, (revMap.get(m) ?? 0) + p.amount);
    }
  }
  const revenue = Array.from({ length: 7 }, (_, i) => {
    const key = monthKey(monthStart(i - 6, baseDate));
    return { month: key, label: monthLabel(key), total: revMap.get(key) ?? 0 };
  });

  const ended = enriched.filter((m) => m.daysLeft < 0 && m.daysLeft >= -90).length;
  const renewedRecently = enriched.filter((m) => m.daysLeft >= 0 && m.daysLeft <= 90).length;
  const renewalRate = renewedRecently + ended ? renewedRecently / (renewedRecently + ended) : 0;
  const joinedThisMonth = enriched.filter((m) => m.joinedAt >= thisMonth).length;

  return {
    gym,
    collectedThisMonth: collected,
    collectedDelta: lastMonthSameDays ? Math.round(((collected - lastMonthSameDays) / lastMonthSameDays) * 1000) / 10 : 0,
    activeMembers: valid.length,
    dueThisWeek: dueThisWeek.reduce((a, m) => a + m.due, 0),
    dueCount: dueThisWeek.length,
    checkInsToday: week[6].count,
    checkInsDelta: week[5].count ? Math.round(((week[6].count - week[5].count) / week[5].count) * 1000) / 10 : 0,
    newJoins: joinedThisMonth,
    renewalRate,
    week,
    revenue,
    attention: attention.map((m) => toMemberCard(m)),
    automationsOn: automations.filter((a) => a.enabled).length,
    whatsapp: {
      used: gym.whatsappUsed,
      credit: gym.whatsappCredit,
      messages: automations.reduce((a, x) => a + x.sentThisMonth, 0),
    },
  };
}

export function buildAccountsSummary(params: {
  gym: Gym;
  payments: PaymentRecord[];
  expenses: ExpenseRecord[];
  products: Product[];
  storeOrders: StoreOrder[];
  baseDate?: Date;
}) {
  const { gym, payments, expenses, products, storeOrders, baseDate = new Date() } = params;
  const thisMonthStart = monthStart(0, baseDate);
  const nextMonthStart = monthStart(1, baseDate);
  const month = thisMonthStart.slice(0, 7);

  const membershipIncome = sumPaidBetween(payments, thisMonthStart, nextMonthStart);
  const monthExpenses = expenses.filter((e) => e.month === month);
  const totalExpenses = monthExpenses.reduce((a, e) => a + e.amount, 0);

  const commission = PLAN_CATALOG[gym.currency][gym.plan].commission;
  const monthOrders = storeOrders.filter((o) => o.soldAt.slice(0, 7) === month);
  const storeGrossThisMonth = monthOrders.length
    ? monthOrders.reduce((a, o) => a + o.totalAmount, 0)
    : products.reduce((a, p) => a + p.price * p.sold, 0);
  const storeIncome = Math.round(storeGrossThisMonth * (1 - commission));
  const income = membershipIncome + storeIncome;

  const revStart = `${monthStart(-6, baseDate)} 00:00:00`;
  const revMap = new Map<string, number>();
  for (const p of payments) {
    if (p.status === 'Paid' && p.paidAt >= revStart) {
      const m = p.paidAt.slice(0, 7);
      revMap.set(m, (revMap.get(m) ?? 0) + p.amount);
    }
  }
  const revenue = Array.from({ length: 7 }, (_, i) => {
    const key = monthKey(monthStart(i - 6, baseDate));
    return { month: key, label: monthLabel(key), total: revMap.get(key) ?? 0 };
  });

  return {
    month,
    income,
    membershipIncome,
    storeIncome,
    expenses: monthExpenses,
    totalExpenses,
    profit: income - totalExpenses,
    revenue,
  };
}

export function calcGymHealth(gym: Pick<Gym, 'status'>, validMembers: number, totalMembers: number, weekCheckins: number): number {
  if (gym.status === 'Suspended') return 0.1;
  const retention = totalMembers ? validMembers / totalMembers : 0;
  const usage = validMembers ? Math.min(1, weekCheckins / (validMembers * 2)) : 0;
  const billing = gym.status === 'Past due' ? 0.3 : gym.status === 'Trial' ? 0.7 : 1;
  return Math.round((retention * 0.4 + usage * 0.35 + billing * 0.25) * 100) / 100;
}

export function nextRenewalExpiry(currentExpiresAt: string, durationDays: number, now = today()): string {
  const from = currentExpiresAt > now ? currentExpiresAt : now;
  return addDays(from, durationDays);
}

export function parseCsvMembers(
  csvText: string,
  country: 'India' | 'UAE',
): { valid: { name: string; phone: string; trainer: string; goal: string }[]; errors: string[] } {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) return { valid: [], errors: ['CSV is empty'] };

  const firstLower = lines[0].toLowerCase();
  const hasHeader = firstLower.includes('name') && firstLower.includes('phone');
  const rows = hasHeader ? lines.slice(1) : lines;

  const valid: { name: string; phone: string; trainer: string; goal: string }[] = [];
  const errors: string[] = [];

  rows.forEach((line, idx) => {
    const parts = line.split(',').map((p) => p.trim().replace(/^"|"$/g, ''));
    const [rawName = '', rawPhone = '', trainer = '', goal = ''] = parts;
    const normPhone = normalizePhone(rawPhone, country);
    const parsedPhone = phoneSchema.safeParse(normPhone);
    if (rawName.length < 2) {
      errors.push(`Row ${idx + 1}: Name too short`);
      return;
    }
    if (!parsedPhone.success) {
      errors.push(`Row ${idx + 1} (${rawName}): Invalid phone ${rawPhone}`);
      return;
    }
    valid.push({ name: rawName.slice(0, 120), phone: parsedPhone.data, trainer: trainer.slice(0, 80), goal: goal.slice(0, 80) });
  });

  return { valid, errors };
}

export function buildMembersCsv(members: MemberCard[]): string {
  const escape = (v: string | number | boolean) => `"${String(v).replace(/"/g, '""')}"`;
  const header = ['Name', 'Phone', 'Plan', 'Status', 'Expires', 'AutoPay', 'Due', 'Trainer', 'Goal'].join(',');
  const rows = members.map((m) =>
    [m.name, m.phone, m.plan, m.status, m.expires, m.autopay ? 'Yes' : 'No', m.due, m.trainer, m.goal].map(escape).join(','),
  );
  return [header, ...rows].join('\n');
}

export function buildWhatsappReminderUrl(memberPhone: string, memberName: string, gymName: string, dueAmount: number, currency: 'INR' | 'AED'): string {
  const digits = memberPhone.replace(/\D/g, '');
  const formattedDue = currency === 'AED' ? `AED ${dueAmount.toLocaleString('en-US')}` : `₹${dueAmount.toLocaleString('en-IN')}`;
  const text =
    dueAmount > 0
      ? `Hi ${memberName}, quick reminder from ${gymName}: your membership renewal (${formattedDue}) is due. Reply or visit the front desk to renew!`
      : `Hi ${memberName}, checking in from ${gymName}! Hope to see you for a workout soon.`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}
