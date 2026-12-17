import express, { type NextFunction, type Request, type Response } from 'express';
import { createHash, createHmac, randomInt, timingSafeEqual } from 'node:crypto';
import { z } from 'zod';
import { addDays, memberStatus, monthKey, monthLabel, monthStart, nowTs, prettyDate, today, type MemberStatus } from './dates';
import { dbStore, type GymRecord, type PayMethod, type Role, type UserRecord } from './store';

const SECRET = process.env.JWT_SECRET || 'uplift-dev-secret-change-in-prod';
const OTP_TTL_MS = 5 * 60 * 1000;
const MAX_ATTEMPTS = 5;

const hashCode = (code: string) => createHash('sha256').update(code).digest('hex');

function signToken(userId: number) {
  const payload = Buffer.from(JSON.stringify({ sub: userId, exp: Date.now() + 7 * 86400_000 })).toString('base64url');
  const sig = createHmac('sha256', SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyToken(token: string): number | null {
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return null;
  const expected = createHmac('sha256', SECRET).update(payload).digest('base64url');
  if (sig.length !== expected.length || !timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as { sub?: number; exp?: number };
    if (!parsed.sub || !parsed.exp || parsed.exp < Date.now()) return null;
    return parsed.sub;
  } catch {
    return null;
  }
}

interface AuthedReq extends Request {
  user?: UserRecord;
  gymId?: number;
}

class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

function parseBody<T extends z.ZodTypeAny>(schema: T, body: unknown): z.infer<T> {
  const res = schema.safeParse(body);
  if (!res.success) {
    const msgs = res.error.issues.map((i) => i.message);
    throw new HttpError(400, msgs.join('\n'));
  }
  return res.data;
}

function requireAuth(req: AuthedReq, _res: Response, next: NextFunction) {
  const auth = req.headers.authorization;
  if (!auth?.startsWith('Bearer ')) return next(new HttpError(401, 'Unauthorized'));
  const userId = verifyToken(auth.slice(7));
  if (!userId) return next(new HttpError(401, 'Unauthorized'));
  const user = dbStore.users.find((u) => u.id === userId);
  if (!user) return next(new HttpError(401, 'Unauthorized'));
  req.user = user;
  next();
}

function requireRoles(...roles: Role[]) {
  return (req: AuthedReq, _res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role)) return next(new HttpError(403, 'Forbidden'));
    next();
  };
}

function resolveGymId(req: AuthedReq): number {
  const u = req.user!;
  if (u.role === 'super_admin') {
    const headerId = Number(req.headers['x-gym-id']);
    if (Number.isInteger(headerId) && headerId > 0) return headerId;
  }
  if (!u.gymId) throw new HttpError(403, 'No gym assigned');
  return u.gymId;
}

function profileFor(userId: number) {
  const u = dbStore.users.find((x) => x.id === userId);
  if (!u) throw new HttpError(401, 'Unauthorized');
  const gym = u.gymId ? dbStore.gyms.find((g) => g.id === u.gymId) ?? null : null;
  return { id: u.id, name: u.name, phone: u.phone, role: u.role, gym, needsGym: u.role === 'owner' && !u.gymId };
}

function planMap(gymId: number) {
  return new Map(dbStore.plans.filter((p) => p.gymId === gymId).map((p) => [p.id, p]));
}

function allMembers(gymId: number) {
  const pm = planMap(gymId);
  const now = today();
  return dbStore.members
    .filter((m) => m.gymId === gymId)
    .map((m) => {
      const plan = pm.get(m.planId);
      const st = memberStatus(m, plan?.price ?? 0, now);
      return { ...m, planName: plan?.name ?? '—', planPrice: plan?.price ?? 0, ...st, expiresLabel: prettyDate(m.expiresAt) };
    });
}

function memberCard(m: ReturnType<typeof allMembers>[number]) {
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
  };
}

function sumPaid(gymId: number, from: string, to: string) {
  const fromTs = `${from} 00:00:00`;
  const toTs = `${to} 00:00:00`;
  return dbStore.payments
    .filter((p) => p.gymId === gymId && p.status === 'Paid' && p.paidAt >= fromTs && p.paidAt < toTs)
    .reduce((acc, p) => acc + p.amount, 0);
}

function streaks(gymId: number, ids: number[]) {
  const out = new Map<number, number>();
  if (!ids.length) return out;
  const idSet = new Set(ids);
  const since = `${addDays(today(), -30)} 00:00:00`;
  const byMember = new Map<number, Set<string>>();
  for (const c of dbStore.checkins) {
    if (c.gymId === gymId && idSet.has(c.memberId) && c.at >= since) {
      if (!byMember.has(c.memberId)) byMember.set(c.memberId, new Set());
      byMember.get(c.memberId)!.add(c.at.slice(0, 10));
    }
  }
  for (const [id, days] of byMember) {
    let d = days.has(today()) ? today() : addDays(today(), -1);
    let n = 0;
    while (days.has(d)) {
      n++;
      d = addDays(d, -1);
    }
    out.set(id, n);
  }
  return out;
}

function getGymDetail(gymId: number) {
  const g = dbStore.gyms.find((x) => x.id === gymId);
  if (!g) throw new HttpError(404, 'Gym not found');
  const owner = dbStore.users.find((u) => u.gymId === gymId && u.role === 'owner');
  return { ...g, ownerName: owner?.name ?? '' };
}

function getDashboard(gymId: number) {
  const now = today();
  const thisMonth = monthStart(0);
  const nextMonth = monthStart(1);
  const lastMonth = monthStart(-1);
  const dayOfMonth = Number(now.slice(8, 10));

  const gym = getGymDetail(gymId);
  const list = allMembers(gymId);
  const collected = sumPaid(gymId, thisMonth, nextMonth);
  const lastMonthSameDays = sumPaid(gymId, lastMonth, addDays(lastMonth, dayOfMonth));

  const valid = list.filter((m) => m.status === 'Active' || m.status === 'Due soon');
  const attention = list
    .filter((m) => m.status === 'Overdue' || m.status === 'Due soon')
    .sort((a, b) => a.daysLeft - b.daysLeft)
    .slice(0, 6);
  const dueThisWeek = list.filter((m) => m.status === 'Due soon' || m.status === 'Overdue');

  const weekStart = addDays(now, -6);
  const ciMap = new Map<string, number>();
  for (const c of dbStore.checkins) {
    if (c.gymId === gymId && c.at >= `${weekStart} 00:00:00`) {
      const day = c.at.slice(0, 10);
      ciMap.set(day, (ciMap.get(day) ?? 0) + 1);
    }
  }
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = addDays(weekStart, i);
    return { day: d, label: 'SMTWTFS'[new Date(d + 'T00:00:00').getDay()], count: ciMap.get(d) ?? 0 };
  });

  const revStart = `${monthStart(-6)} 00:00:00`;
  const revMap = new Map<string, number>();
  for (const p of dbStore.payments) {
    if (p.gymId === gymId && p.status === 'Paid' && p.paidAt >= revStart) {
      const m = p.paidAt.slice(0, 7);
      revMap.set(m, (revMap.get(m) ?? 0) + p.amount);
    }
  }
  const revenue = Array.from({ length: 7 }, (_, i) => {
    const key = monthKey(monthStart(i - 6));
    return { month: key, label: monthLabel(key), total: revMap.get(key) ?? 0 };
  });

  const ended = list.filter((m) => m.daysLeft < 0 && m.daysLeft >= -90).length;
  const renewedRecently = list.filter((m) => m.daysLeft >= 0 && m.daysLeft <= 90).length;
  const renewalRate = renewedRecently + ended ? renewedRecently / (renewedRecently + ended) : 0;
  const joinedThisMonth = list.filter((m) => m.joinedAt >= thisMonth).length;
  const autos = dbStore.automations.filter((a) => a.gymId === gymId);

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
    attention: attention.map(memberCard),
    automationsOn: autos.filter((a) => a.enabled).length,
    whatsapp: { used: gym.whatsappUsed, credit: gym.whatsappCredit, messages: autos.reduce((a, x) => a + x.sentThisMonth, 0) },
  };
}

function getMemberDetail(gymId: number, id: number) {
  const m = allMembers(gymId).find((x) => x.id === id);
  if (!m) throw new HttpError(404, 'Member not found');
  const weights = dbStore.weightLogs
    .filter((w) => w.gymId === gymId && w.memberId === id)
    .sort((a, b) => a.loggedAt.localeCompare(b.loggedAt))
    .map((w) => w.weightKg);
  const history = dbStore.payments
    .filter((p) => p.gymId === gymId && p.memberId === id)
    .sort((a, b) => b.paidAt.localeCompare(a.paidAt))
    .slice(0, 10)
    .map((p) => ({ id: p.id, amount: p.amount, method: p.method, status: p.status, date: prettyDate(p.paidAt) }));
  const mStart = `${monthStart(0)} 00:00:00`;
  const visitsThisMonth = dbStore.checkins.filter((c) => c.gymId === gymId && c.memberId === id && c.at >= mStart).length;
  const st = streaks(gymId, [id]);
  return {
    ...memberCard(m),
    joined: prettyDate(m.joinedAt),
    frozen: m.frozen,
    planId: m.planId,
    planPrice: m.planPrice,
    visitsThisMonth,
    streak: st.get(id) ?? 0,
    weights,
    payments: history,
  };
}

function listPlans(gymId: number) {
  const now = today();
  const cm = new Map<number, number>();
  for (const m of dbStore.members) {
    if (m.gymId === gymId && m.expiresAt >= now) {
      cm.set(m.planId, (cm.get(m.planId) ?? 0) + 1);
    }
  }
  return dbStore.plans
    .filter((p) => p.gymId === gymId && p.active)
    .sort((a, b) => a.price - b.price)
    .map((p) => ({ ...p, members: cm.get(p.id) ?? 0 }));
}

function getAccounts(gymId: number) {
  const month = today().slice(0, 7);
  const income = sumPaid(gymId, monthStart(0), monthStart(1));
  const exp = dbStore.expenses.filter((e) => e.gymId === gymId && e.month === month);
  const revenue = getDashboard(gymId).revenue;
  const storeGross = dbStore.products.filter((p) => p.gymId === gymId).reduce((a, p) => a + p.price * p.sold, 0);
  const totalExp = exp.reduce((a, e) => a + e.amount, 0);
  const storeNet = Math.round(storeGross * 0.94);
  const totalIncome = income + storeNet;
  return { month, income: totalIncome, membershipIncome: income, storeIncome: storeNet, expenses: exp, totalExpenses: totalExp, profit: totalIncome - totalExp, revenue };
}

function listProducts(gymId: number) {
  const rows = dbStore.products.filter((p) => p.gymId === gymId && p.active).sort((a, b) => a.id - b.id);
  const sales = rows.reduce((a, p) => a + p.price * p.sold, 0);
  const orders = rows.reduce((a, p) => a + p.sold, 0);
  return { sales, orders, commission: 0.06, products: rows };
}

function calcHealth(g: GymRecord, valid: number, total: number, weekCheckins: number) {
  if (g.status === 'Suspended') return 0.1;
  const retention = total ? valid / total : 0;
  const usage = valid ? Math.min(1, weekCheckins / (valid * 2)) : 0;
  const billing = g.status === 'Past due' ? 0.3 : g.status === 'Trial' ? 0.7 : 1;
  return Math.round((retention * 0.4 + usage * 0.35 + billing * 0.25) * 100) / 100;
}

function listSuperGyms() {
  const now = today();
  const weekSince = `${addDays(now, -6)} 00:00:00`;
  return [...dbStore.gyms]
    .sort((a, b) => b.mrr - a.mrr)
    .map((g) => {
      const mems = dbStore.members.filter((m) => m.gymId === g.id);
      const total = mems.length;
      const valid = mems.filter((m) => m.expiresAt >= now).length;
      const ci = dbStore.checkins.filter((c) => c.gymId === g.id && c.at >= weekSince).length;
      const owner = dbStore.users.find((u) => u.gymId === g.id && u.role === 'owner');
      return {
        ...g,
        owner: owner?.name ?? '',
        ownerPhone: owner?.phone ?? '',
        members: valid,
        totalMembers: total,
        health: calcHealth(g, valid, total, ci),
        joined: g.createdAt.slice(0, 7),
      };
    });
}

function superGymDetail(id: number) {
  const g = listSuperGyms().find((x) => x.id === id);
  if (!g) throw new HttpError(404, 'Gym not found');
  const mStart = `${monthStart(0)} 00:00:00`;
  const checkinsThisMonth = dbStore.checkins.filter((c) => c.gymId === id && c.at >= mStart).length;
  const whatsappThisMonth = dbStore.automations.filter((a) => a.gymId === id).reduce((acc, a) => acc + a.sentThisMonth, 0);
  const duesCollected = dbStore.payments
    .filter((p) => p.gymId === id && p.status === 'Paid' && p.paidAt >= mStart)
    .reduce((acc, p) => acc + p.amount, 0);
  const memberLimit = g.plan === 'Starter' ? 150 : g.plan === 'Growth' ? 600 : 0;
  return {
    ...g,
    memberLimit,
    usage: { checkinsThisMonth, whatsappThisMonth, duesCollected },
  };
}

const phoneSchema = z
  .string()
  .transform((s) => s.replace(/[\s-]/g, ''))
  .pipe(z.string().regex(/^\+(91\d{10}|971\d{8,9})$/, 'Enter a valid Indian (+91) or UAE (+971) mobile number'));

export function createApiRouter() {
  const r = express.Router();

  // Auth
  r.post('/auth/otp/request', (req, res) => {
    const { phone } = parseBody(z.object({ phone: phoneSchema }), req.body);
    const code = String(randomInt(100000, 1000000));
    dbStore.otpCodes.push({
      id: dbStore.nextId.otpCodes++,
      phone,
      codeHash: hashCode(code),
      expiresAt: Date.now() + OTP_TTL_MS,
      attempts: 0,
      usedAt: null,
    });
    res.json({ sent: true, channel: 'whatsapp', devCode: code });
  });

  r.post('/auth/otp/verify', (req, res) => {
    const { phone, code } = parseBody(
      z.object({ phone: phoneSchema, code: z.string().regex(/^\d{6}$/, 'The code has 6 digits') }),
      req.body,
    );
    const now = Date.now();
    const candidates = dbStore.otpCodes.filter((o) => o.phone === phone && o.usedAt === null && o.expiresAt > now);
    const otp = candidates[candidates.length - 1];
    if (!otp || otp.attempts >= MAX_ATTEMPTS) throw new HttpError(401, 'Code expired. Ask for a new one.');
    const ok = timingSafeEqual(Buffer.from(otp.codeHash), Buffer.from(hashCode(code)));
    if (!ok) {
      otp.attempts += 1;
      throw new HttpError(401, 'Wrong code');
    }
    otp.usedAt = now;

    let user = dbStore.users.find((u) => u.phone === phone);
    let isNew = false;
    if (!user) {
      user = { id: dbStore.nextId.users++, phone, name: '', role: 'owner', gymId: null };
      dbStore.users.push(user);
      isNew = true;
    }
    res.json({ token: signToken(user.id), user: profileFor(user.id), isNew });
  });

  r.get('/auth/me', requireAuth, (req: AuthedReq, res) => {
    res.json(profileFor(req.user!.id));
  });

  r.post('/auth/gym', requireAuth, requireRoles('owner'), (req: AuthedReq, res) => {
    const body = parseBody(
      z.object({
        gymName: z.string().trim().min(2).max(120),
        ownerName: z.string().trim().min(2).max(120),
        city: z.string().trim().min(2).max(80),
        country: z.enum(['India', 'UAE']),
      }),
      req.body,
    );
    const u = req.user!;
    if (u.gymId) throw new HttpError(400, 'You already have a gym');
    const uae = body.country === 'UAE';
    const gymId = dbStore.nextId.gyms++;
    dbStore.gyms.push({
      id: gymId,
      name: body.gymName,
      city: body.city,
      branch: '',
      country: body.country,
      currency: uae ? 'AED' : 'INR',
      plan: 'Starter',
      status: 'Trial',
      addons: [],
      mrr: 0,
      whatsappCredit: 150,
      whatsappUsed: 0,
      instagramHandle: null,
      createdAt: today(),
    });
    u.gymId = gymId;
    u.name = body.ownerName;

    const starterPlans = uae
      ? [
          { name: 'Monthly', price: 450, durationDays: 30, durationLabel: '1 month', popular: false },
          { name: 'Quarterly', price: 1200, durationDays: 90, durationLabel: '3 months', popular: true },
          { name: 'Annual', price: 3900, durationDays: 365, durationLabel: '12 months', popular: false },
        ]
      : [
          { name: 'Monthly', price: 1500, durationDays: 30, durationLabel: '1 month', popular: false },
          { name: 'Quarterly', price: 4000, durationDays: 90, durationLabel: '3 months', popular: true },
          { name: 'Annual', price: 12000, durationDays: 365, durationLabel: '12 months', popular: false },
        ];
    for (const p of starterPlans) {
      dbStore.plans.push({ id: dbStore.nextId.plans++, gymId, ...p, active: true });
    }
    const starterAutos = [
      { key: 'renewal', title: 'Renewal reminders', trigger: '7, 3 and 1 day before expiry', channel: 'WhatsApp + Push', tone: 'amber' as const },
      { key: 'autocharge', title: 'Auto-charge on due date', trigger: uae ? 'Saved card' : 'UPI AutoPay / saved card', channel: 'WhatsApp', tone: 'green' as const },
      { key: 'welcome', title: 'Welcome new member', trigger: 'When a member is added', channel: 'WhatsApp + Push', tone: 'lime' as const },
      { key: 'missyou', title: 'We miss you', trigger: 'No check-in for 7 days', channel: 'WhatsApp', tone: 'violet' as const },
      { key: 'summary', title: 'Nightly owner summary', trigger: 'Every day at 9:00 PM', channel: 'WhatsApp', tone: 'lime' as const },
    ];
    for (const a of starterAutos) {
      dbStore.automations.push({ id: dbStore.nextId.automations++, gymId, ...a, enabled: true, sentThisMonth: 0 });
    }
    res.json(profileFor(u.id));
  });

  // Gym routes
  const gymAuth = [requireAuth, requireRoles('owner', 'staff', 'super_admin')];

  r.get('/gym', ...gymAuth, (req: AuthedReq, res) => {
    res.json(getGymDetail(resolveGymId(req)));
  });

  r.get('/gym/dashboard', ...gymAuth, (req: AuthedReq, res) => {
    res.json(getDashboard(resolveGymId(req)));
  });

  r.get('/gym/members', ...gymAuth, (req: AuthedReq, res) => {
    const gymId = resolveGymId(req);
    const { q, status } = parseBody(
      z.object({
        q: z.string().trim().max(60).optional(),
        status: z.enum(['Active', 'Due soon', 'Overdue', 'Expired', 'Frozen']).optional(),
      }),
      req.query,
    );
    let list = allMembers(gymId);
    if (q) {
      const needle = q.toLowerCase();
      list = list.filter((m) => m.name.toLowerCase().includes(needle) || m.phone.includes(q));
    }
    const counts: Record<MemberStatus, number> = { Active: 0, 'Due soon': 0, Overdue: 0, Expired: 0, Frozen: 0 };
    for (const m of list) counts[m.status]++;
    if (status) list = list.filter((m) => m.status === status);
    const page = list.sort((a, b) => a.name.localeCompare(b.name)).slice(0, 200);
    const st = streaks(gymId, page.map((m) => m.id));
    res.json({ counts, total: list.length, members: page.map((m) => ({ ...memberCard(m), streak: st.get(m.id) ?? 0 })) });
  });

  r.get('/gym/members/search', ...gymAuth, (req: AuthedReq, res) => {
    const gymId = resolveGymId(req);
    const q = String(req.query.q ?? '').trim();
    if (!q) return res.json([]);
    const needle = q.toLowerCase();
    const hits = dbStore.members
      .filter((m) => m.gymId === gymId && (m.name.toLowerCase().includes(needle) || m.phone.includes(q)))
      .slice(0, 8)
      .map((m) => ({ id: m.id, name: m.name, phone: m.phone }));
    res.json(hits);
  });

  r.get('/gym/members/:id', ...gymAuth, (req: AuthedReq, res) => {
    const gymId = resolveGymId(req);
    const memberId = Number(req.params.id);
    res.json(getMemberDetail(gymId, memberId));
  });

  r.post('/gym/members', ...gymAuth, (req: AuthedReq, res) => {
    const gymId = resolveGymId(req);
    const method = z.enum(['UPI AutoPay', 'UPI', 'Card', 'Cash']);
    const input = parseBody(
      z.object({
        name: z.string().trim().min(2).max(120),
        phone: phoneSchema,
        planId: z.number().int().positive(),
        autopay: z.boolean().default(false),
        method: method.default('Cash'),
        trainer: z.string().trim().max(80).optional(),
        goal: z.string().trim().max(80).optional(),
      }),
      req.body,
    );
    const plan = planMap(gymId).get(input.planId);
    if (!plan) throw new HttpError(400, 'Choose one of your plans');
    if (dbStore.members.some((m) => m.gymId === gymId && m.phone === input.phone)) {
      throw new HttpError(409, 'A member with this number already exists');
    }
    const now = today();
    const id = dbStore.nextId.members++;
    dbStore.members.push({
      id,
      gymId,
      name: input.name,
      phone: input.phone,
      planId: plan.id,
      joinedAt: now,
      expiresAt: addDays(now, plan.durationDays),
      frozen: false,
      autopay: input.autopay,
      trainer: input.trainer ?? '',
      goal: input.goal ?? '',
    });
    dbStore.payments.push({
      id: dbStore.nextId.payments++,
      gymId,
      memberId: id,
      planId: plan.id,
      amount: plan.price,
      method: input.method as PayMethod,
      status: 'Paid',
      paidAt: nowTs(),
    });
    const welcomeAuto = dbStore.automations.find((a) => a.gymId === gymId && a.key === 'welcome' && a.enabled);
    if (welcomeAuto) welcomeAuto.sentThisMonth += 1;
    res.status(201).json(getMemberDetail(gymId, id));
  });

  r.patch('/gym/members/:id', ...gymAuth, (req: AuthedReq, res) => {
    const gymId = resolveGymId(req);
    const id = Number(req.params.id);
    const patch = parseBody(
      z.object({
        frozen: z.boolean().optional(),
        autopay: z.boolean().optional(),
        trainer: z.string().trim().max(80).optional(),
        goal: z.string().trim().max(80).optional(),
        planId: z.number().int().positive().optional(),
      }),
      req.body,
    );
    if (patch.planId && !planMap(gymId).has(patch.planId)) throw new HttpError(400, 'Choose one of your plans');
    const m = dbStore.members.find((x) => x.gymId === gymId && x.id === id);
    if (!m) throw new HttpError(404, 'Member not found');
    Object.assign(m, patch);
    res.json(getMemberDetail(gymId, id));
  });

  r.post('/gym/members/:id/renew', ...gymAuth, (req: AuthedReq, res) => {
    const gymId = resolveGymId(req);
    const id = Number(req.params.id);
    const { method } = parseBody(z.object({ method: z.enum(['UPI AutoPay', 'UPI', 'Card', 'Cash']).default('Cash') }), req.body);
    const m = dbStore.members.find((x) => x.gymId === gymId && x.id === id);
    if (!m) throw new HttpError(404, 'Member not found');
    const plan = planMap(gymId).get(m.planId);
    if (!plan) throw new HttpError(400, 'This member has no valid plan');
    const from = m.expiresAt > today() ? m.expiresAt : today();
    m.expiresAt = addDays(from, plan.durationDays);
    m.frozen = false;
    dbStore.payments.push({
      id: dbStore.nextId.payments++,
      gymId,
      memberId: id,
      planId: plan.id,
      amount: plan.price,
      method,
      status: 'Paid',
      paidAt: nowTs(),
    });
    res.json(getMemberDetail(gymId, id));
  });

  r.post('/gym/checkins', ...gymAuth, (req: AuthedReq, res) => {
    const gymId = resolveGymId(req);
    const { memberId } = parseBody(z.object({ memberId: z.number().int().positive() }), req.body);
    const m = allMembers(gymId).find((x) => x.id === memberId);
    if (!m) throw new HttpError(404, 'Member not found');
    if (m.status === 'Expired' || m.status === 'Overdue') throw new HttpError(400, `${m.name}'s membership has ended. Renew to check in.`);
    if (m.status === 'Frozen') throw new HttpError(400, `${m.name}'s membership is frozen`);
    dbStore.checkins.push({ id: dbStore.nextId.checkins++, gymId, memberId, at: nowTs() });
    res.status(201).json({ ok: true, name: m.name });
  });

  r.get('/gym/checkins/today', ...gymAuth, (req: AuthedReq, res) => {
    const gymId = resolveGymId(req);
    const start = `${today()} 00:00:00`;
    const memberById = new Map(dbStore.members.filter((m) => m.gymId === gymId).map((m) => [m.id, m.name]));
    const rows = dbStore.checkins
      .filter((c) => c.gymId === gymId && c.at >= start)
      .sort((a, b) => b.at.localeCompare(a.at))
      .slice(0, 8)
      .map((c) => ({ id: c.id, at: c.at, name: memberById.get(c.memberId) ?? 'Member', memberId: c.memberId, time: c.at.slice(11, 16) }));
    res.json(rows);
  });

  r.get('/gym/plans', ...gymAuth, (req: AuthedReq, res) => {
    res.json(listPlans(resolveGymId(req)));
  });

  r.post('/gym/plans', requireAuth, requireRoles('owner', 'super_admin'), (req: AuthedReq, res) => {
    const gymId = resolveGymId(req);
    const body = parseBody(
      z.object({
        name: z.string().trim().min(2).max(80),
        price: z.number().int().positive(),
        durationDays: z.number().int().min(1).max(730),
        durationLabel: z.string().trim().min(1).max(40),
      }),
      req.body,
    );
    dbStore.plans.push({ id: dbStore.nextId.plans++, gymId, ...body, popular: false, active: true });
    res.status(201).json(listPlans(gymId));
  });

  r.get('/gym/payments', ...gymAuth, (req: AuthedReq, res) => {
    const gymId = resolveGymId(req);
    const memberById = new Map(dbStore.members.filter((m) => m.gymId === gymId).map((m) => [m.id, m.name]));
    const pm = planMap(gymId);
    const rows = dbStore.payments
      .filter((p) => p.gymId === gymId)
      .sort((a, b) => b.paidAt.localeCompare(a.paidAt))
      .slice(0, 30);
    const thisMonth = monthStart(0);
    const collected = sumPaid(gymId, thisMonth, monthStart(1));
    const pending = dbStore.payments
      .filter((p) => p.gymId === gymId && (p.status === 'Pending' || p.status === 'Failed') && p.paidAt >= `${thisMonth} 00:00:00`)
      .reduce((acc, p) => acc + p.amount, 0);
    const validMems = dbStore.members.filter((m) => m.gymId === gymId && m.expiresAt >= today());
    const autopayOn = validMems.filter((m) => m.autopay).length;
    res.json({
      collectedThisMonth: collected,
      pendingThisMonth: pending,
      autopayShare: validMems.length ? autopayOn / validMems.length : 0,
      autopayMissing: validMems.length - autopayOn,
      payments: rows.map((p) => ({
        id: p.id,
        amount: p.amount,
        method: p.method,
        status: p.status,
        member: memberById.get(p.memberId) ?? 'Member',
        memberId: p.memberId,
        plan: (p.planId ? pm.get(p.planId)?.name : null) ?? '—',
        date: `${prettyDate(p.paidAt)} · ${p.paidAt.slice(11, 16)}`,
      })),
    });
  });

  r.get('/gym/accounts', requireAuth, requireRoles('owner', 'super_admin'), (req: AuthedReq, res) => {
    res.json(getAccounts(resolveGymId(req)));
  });

  r.post('/gym/expenses', requireAuth, requireRoles('owner', 'super_admin'), (req: AuthedReq, res) => {
    const gymId = resolveGymId(req);
    const body = parseBody(z.object({ label: z.string().trim().min(2).max(80), amount: z.number().int().positive() }), req.body);
    dbStore.expenses.push({ id: dbStore.nextId.expenses++, gymId, ...body, month: today().slice(0, 7) });
    res.status(201).json(getAccounts(gymId));
  });

  r.get('/gym/automations', ...gymAuth, (req: AuthedReq, res) => {
    const gymId = resolveGymId(req);
    res.json(dbStore.automations.filter((a) => a.gymId === gymId).sort((a, b) => a.id - b.id));
  });

  r.patch('/gym/automations/:id', requireAuth, requireRoles('owner', 'super_admin'), (req: AuthedReq, res) => {
    const gymId = resolveGymId(req);
    const id = Number(req.params.id);
    const { enabled } = parseBody(z.object({ enabled: z.boolean() }), req.body);
    const auto = dbStore.automations.find((a) => a.gymId === gymId && a.id === id);
    if (!auto) throw new HttpError(404, 'Automation not found');
    auto.enabled = enabled;
    res.json(dbStore.automations.filter((a) => a.gymId === gymId).sort((a, b) => a.id - b.id));
  });

  r.get('/gym/products', ...gymAuth, (req: AuthedReq, res) => {
    res.json(listProducts(resolveGymId(req)));
  });

  r.post('/gym/products', requireAuth, requireRoles('owner', 'super_admin'), (req: AuthedReq, res) => {
    const gymId = resolveGymId(req);
    const body = parseBody(
      z.object({
        name: z.string().trim().min(2).max(120),
        category: z.string().trim().min(2).max(40),
        price: z.number().int().positive(),
        stock: z.number().int().min(0),
      }),
      req.body,
    );
    const palette = ['#7C5CFF', '#3B82F6', '#F97316', '#10B981', '#EC4899', '#0EA5E9'];
    dbStore.products.push({
      id: dbStore.nextId.products++,
      gymId,
      ...body,
      sold: 0,
      color: palette[Math.floor(Math.random() * palette.length)],
      active: true,
    });
    res.status(201).json(listProducts(gymId));
  });

  // Super admin routes
  const superAuth = [requireAuth, requireRoles('super_admin')];

  r.get('/super/overview', ...superAuth, (_req, res) => {
    const list = listSuperGyms();
    const paying = list.filter((g) => g.status === 'Active' || g.status === 'Past due');
    const mrr = paying.reduce((a, g) => a + g.mrr, 0);
    const storeGmv = dbStore.products.reduce((a, p) => a + p.price * p.sold, 0);
    const whatsappMessages = dbStore.automations.reduce((a, x) => a + x.sentThisMonth, 0);
    const mStart = `${monthStart(0)} 00:00:00`;
    const duesCollectedThisMonth = dbStore.payments
      .filter((p) => p.status === 'Paid' && p.paidAt >= mStart)
      .reduce((a, p) => a + p.amount, 0);

    const market = (c: 'India' | 'UAE') => {
      const gs = list.filter((g) => g.country === c);
      return { country: c, gyms: gs.length, mrr: gs.filter((g) => g.status !== 'Trial' && g.status !== 'Suspended').reduce((a, g) => a + g.mrr, 0) };
    };
    const planMix = (['Starter', 'Growth', 'Pro'] as const).map((p) => ({ plan: p, gyms: list.filter((g) => g.plan === p).length }));

    res.json({
      mrr,
      arr: mrr * 12,
      arpa: paying.length ? Math.round(mrr / paying.length) : 0,
      gyms: list.length,
      trials: list.filter((g) => g.status === 'Trial').length,
      pastDue: list.filter((g) => g.status === 'Past due').length,
      suspended: list.filter((g) => g.status === 'Suspended').length,
      membersManaged: list.reduce((a, g) => a + g.members, 0),
      storeGmv,
      whatsappMessages,
      duesCollectedThisMonth,
      markets: [market('India'), market('UAE')],
      planMix,
      topGyms: list.slice(0, 3),
      atRisk: list.filter((g) => g.health < 0.5).slice(0, 5),
    });
  });

  r.get('/super/gyms', ...superAuth, (_req, res) => {
    res.json(listSuperGyms());
  });

  r.get('/super/gyms/:id', ...superAuth, (req, res) => {
    res.json(superGymDetail(Number(req.params.id)));
  });

  r.patch('/super/gyms/:id', ...superAuth, (req, res) => {
    const id = Number(req.params.id);
    const { status } = parseBody(z.object({ status: z.enum(['Active', 'Trial', 'Past due', 'Suspended']) }), req.body);
    const g = dbStore.gyms.find((x) => x.id === id);
    if (!g) throw new HttpError(404, 'Gym not found');
    g.status = status;
    res.json(superGymDetail(id));
  });

  r.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof HttpError) {
      return res.status(err.status).json({ message: err.message });
    }
    console.error(err);
    return res.status(500).json({ message: 'Internal server error' });
  });

  return r;
}
