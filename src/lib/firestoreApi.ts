import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '@/firebase';
import { addDays, monthLabel, monthStart, nowTs, prettyDate, today, ymd } from './dates';
import {
  buildAccountsSummary,
  buildDashboardSummary,
  buildMembersCsv,
  calcGymHealth,
  computeStreaks,
  enrichMembers,
  expenseInputSchema,
  gymOnboardingSchema,
  memberInputSchema,
  nextRenewalExpiry,
  PLAN_CATALOG,
  planInputSchema,
  productInputSchema,
  socialPostInputSchema,
  toMemberCard,
  weightInputSchema,
} from './gymMath';
import type {
  Accounts,
  Automation,
  CheckinRecord,
  Dashboard,
  ExpenseRecord,
  Gym,
  Language,
  Me,
  MemberDetail,
  MemberRecord,
  MemberStatus,
  Overview,
  PayMethod,
  PaymentRecord,
  PaymentsPage,
  Plan,
  PlanRecord,
  PlatformConfig,
  Product,
  Role,
  SocialPost,
  StaffMember,
  StoreOrder,
  StorePage,
  TenantDetail,
  TenantGym,
  WeightLogRecord,
} from './types';

const ADMIN_EMAIL = 'biswajitdas03068@gmail.com';
const PRODUCT_COLORS = ['#7C5CFF', '#3B82F6', '#F97316', '#10B981', '#EC4899', '#0EA5E9'];

function tsToYmd(val: unknown): string {
  if (val instanceof Timestamp) return ymd(val.toDate());
  if (typeof val === 'string' && val.length >= 10) return val.slice(0, 10);
  return today();
}

function mapGym(id: string, d: DocumentData): Gym {
  return {
    id,
    ownerUid: String(d.ownerUid ?? ''),
    ownerName: String(d.ownerName ?? ''),
    name: String(d.name ?? ''),
    city: String(d.city ?? ''),
    branch: String(d.branch ?? ''),
    gstin: typeof d.gstin === 'string' ? d.gstin : '',
    country: d.country === 'UAE' ? 'UAE' : 'India',
    currency: d.currency === 'AED' ? 'AED' : 'INR',
    plan: d.plan === 'Growth' || d.plan === 'Pro' ? d.plan : 'Starter',
    status: d.status === 'Active' || d.status === 'Past due' || d.status === 'Suspended' ? d.status : 'Trial',
    addons: Array.isArray(d.addons) ? d.addons.map(String) : [],
    mrr: Number(d.mrr ?? 0),
    whatsappCredit: Number(d.whatsappCredit ?? 150),
    whatsappUsed: Number(d.whatsappUsed ?? 0),
    instagramHandle: typeof d.instagramHandle === 'string' ? d.instagramHandle : null,
    language: d.language === 'العربية' || d.language === 'हिंदी' ? d.language : 'English',
    createdAt: tsToYmd(d.createdAt),
  };
}

function mapPlan(id: string, d: DocumentData): PlanRecord {
  return {
    id,
    gymId: String(d.gymId ?? ''),
    name: String(d.name ?? ''),
    price: Number(d.price ?? 0),
    durationDays: Number(d.durationDays ?? 30),
    durationLabel: String(d.durationLabel ?? ''),
    popular: Boolean(d.popular),
    active: d.active !== false,
  };
}

function mapMember(id: string, d: DocumentData): MemberRecord {
  return {
    id,
    gymId: String(d.gymId ?? ''),
    name: String(d.name ?? ''),
    phone: String(d.phone ?? ''),
    planId: String(d.planId ?? ''),
    joinedAt: String(d.joinedAt ?? today()),
    expiresAt: String(d.expiresAt ?? today()),
    frozen: Boolean(d.frozen),
    autopay: Boolean(d.autopay),
    trainer: String(d.trainer ?? ''),
    goal: String(d.goal ?? ''),
  };
}

function mapPayment(id: string, d: DocumentData): PaymentRecord {
  return {
    id,
    gymId: String(d.gymId ?? ''),
    memberId: String(d.memberId ?? ''),
    memberName: String(d.memberName ?? 'Member'),
    planId: typeof d.planId === 'string' ? d.planId : null,
    planName: String(d.planName ?? '—'),
    amount: Number(d.amount ?? 0),
    method: d.method as PayMethod,
    status: d.status as 'Paid' | 'Failed' | 'Pending',
    paidAt: String(d.paidAt ?? nowTs()),
  };
}

function mapCheckin(id: string, d: DocumentData): CheckinRecord {
  return {
    id,
    gymId: String(d.gymId ?? ''),
    memberId: String(d.memberId ?? ''),
    memberName: String(d.memberName ?? 'Member'),
    at: String(d.at ?? nowTs()),
  };
}

function mapWeightLog(id: string, d: DocumentData): WeightLogRecord {
  return {
    id,
    gymId: String(d.gymId ?? ''),
    memberId: String(d.memberId ?? ''),
    weightKg: Number(d.weightKg ?? 0),
    loggedAt: String(d.loggedAt ?? today()),
  };
}

function mapExpense(id: string, d: DocumentData): ExpenseRecord {
  return {
    id,
    gymId: String(d.gymId ?? ''),
    label: String(d.label ?? ''),
    amount: Number(d.amount ?? 0),
    month: String(d.month ?? today().slice(0, 7)),
  };
}

function mapAutomation(id: string, d: DocumentData): Automation {
  return {
    id,
    gymId: String(d.gymId ?? ''),
    key: String(d.key ?? ''),
    title: String(d.title ?? ''),
    trigger: String(d.trigger ?? ''),
    channel: String(d.channel ?? ''),
    tone: d.tone as Automation['tone'],
    enabled: Boolean(d.enabled),
    sentThisMonth: Number(d.sentThisMonth ?? 0),
  };
}

function mapProduct(id: string, d: DocumentData): Product {
  return {
    id,
    gymId: String(d.gymId ?? ''),
    name: String(d.name ?? ''),
    category: String(d.category ?? ''),
    price: Number(d.price ?? 0),
    stock: Number(d.stock ?? 0),
    sold: Number(d.sold ?? 0),
    color: String(d.color ?? '#7C5CFF'),
    active: d.active !== false,
  };
}

function mapStoreOrder(id: string, d: DocumentData): StoreOrder {
  return {
    id,
    gymId: String(d.gymId ?? ''),
    productId: String(d.productId ?? ''),
    productName: String(d.productName ?? ''),
    quantity: Number(d.quantity ?? 1),
    unitPrice: Number(d.unitPrice ?? 0),
    totalAmount: Number(d.totalAmount ?? 0),
    soldAt: String(d.soldAt ?? nowTs()),
  };
}

function mapSocialPost(id: string, d: DocumentData): SocialPost {
  return {
    id,
    gymId: String(d.gymId ?? ''),
    gymName: String(d.gymName ?? ''),
    title: String(d.title ?? ''),
    caption: String(d.caption ?? ''),
    type: d.type === 'Post' || d.type === 'Story' ? d.type : 'Reel',
    scheduledDate: String(d.scheduledDate ?? ''),
    status: d.status as SocialPost['status'],
    views: Number(d.views ?? 0),
  };
}

function mapStaff(id: string, d: DocumentData): StaffMember {
  return {
    id,
    gymId: String(d.gymId ?? ''),
    name: String(d.name ?? ''),
    roleTitle: d.roleTitle === 'Manager' || d.roleTitle === 'Trainer' ? d.roleTitle : 'Front desk',
    email: String(d.email ?? ''),
    active: d.active !== false,
  };
}

async function listSub<T>(path: string, mapper: (id: string, data: DocumentData) => T, maxRows = 300): Promise<T[]> {
  try {
    const snap = await getDocs(query(collection(db, path), limit(maxRows)));
    return snap.docs.map((d) => mapper(d.id, d.data()));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fetchGymById(gymId: string): Promise<Gym | null> {
  const path = `gyms/${gymId}`;
  try {
    const snap = await getDoc(doc(db, 'gyms', gymId));
    return snap.exists() ? mapGym(snap.id, snap.data()) : null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

const profileInFlight = new Map<string, Promise<Me>>();

export function ensureUserProfile(user: User): Promise<Me> {
  const existing = profileInFlight.get(user.uid);
  if (existing) return existing;
  const promise = ensureUserProfileInternal(user).finally(() => {
    profileInFlight.delete(user.uid);
  });
  profileInFlight.set(user.uid, promise);
  return promise;
}

async function ensureUserProfileInternal(user: User): Promise<Me> {
  const userPath = `users/${user.uid}`;
  const privatePath = `users/${user.uid}/private/info`;
  const isSuperEmail = user.email?.toLowerCase() === ADMIN_EMAIL && user.emailVerified;

  try {
    const userRef = doc(db, 'users', user.uid);
    const privRef = doc(db, 'users', user.uid, 'private', 'info');
    const [userSnap, privSnap] = await Promise.all([getDoc(userRef), getDoc(privRef)]);

    let name = user.displayName?.trim() || user.email?.split('@')[0] || 'Gym Owner';
    let role: Role = isSuperEmail ? 'super_admin' : 'owner';
    let gymId: string | null = null;

    if (!userSnap.exists()) {
      const batch = writeBatch(db);
      batch.set(userRef, {
        uid: user.uid,
        name: name.slice(0, 120),
        role,
        gymId: null,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.set(privRef, {
        uid: user.uid,
        email: (user.email || 'user@uplift.app').slice(0, 160),
        phone: (user.phoneNumber || '').slice(0, 24),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
    } else {
      const data = userSnap.data();
      name = String(data.name ?? name);
      role = isSuperEmail ? 'super_admin' : ((data.role as Role) ?? 'owner');
      gymId = typeof data.gymId === 'string' && data.gymId ? data.gymId : null;

      if (!privSnap.exists()) {
        await setDoc(privRef, {
          uid: user.uid,
          email: (user.email || 'user@uplift.app').slice(0, 160),
          phone: (user.phoneNumber || '').slice(0, 24),
          updatedAt: serverTimestamp(),
        });
      }
    }

    let gym: Gym | null = gymId ? await fetchGymById(gymId) : null;
    if (!gym) {
      const ownedSnap = await getDocs(query(collection(db, 'gyms'), where('ownerUid', '==', user.uid), limit(1)));
      if (!ownedSnap.empty) {
        gym = mapGym(ownedSnap.docs[0].id, ownedSnap.docs[0].data());
      }
    }

    return {
      id: user.uid,
      name,
      email: user.email || '',
      phone: privSnap.exists() ? String(privSnap.data().phone ?? '') : '',
      role,
      gym,
      needsGym: role === 'owner' && !gym,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, userPath || privatePath);
  }
}

export async function createGymOnboarding(
  uid: string,
  rawInput: { gymName: string; ownerName: string; city: string; country: 'India' | 'UAE' },
): Promise<Gym> {
  const input = gymOnboardingSchema.parse(rawInput);
  const uae = input.country === 'UAE';
  const currency = uae ? 'AED' : 'INR';
  const gymRef = doc(collection(db, 'gyms'));
  const gymId = gymRef.id;

  const batch = writeBatch(db);
  batch.set(gymRef, {
    ownerUid: uid,
    ownerName: input.ownerName,
    name: input.gymName,
    city: input.city,
    branch: '',
    gstin: '',
    country: input.country,
    currency,
    plan: 'Starter',
    status: 'Trial',
    addons: [],
    mrr: 0,
    whatsappCredit: PLAN_CATALOG[currency].Starter.whatsappCredit,
    whatsappUsed: 0,
    instagramHandle: null,
    language: 'English',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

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
    const pRef = doc(collection(db, 'gyms', gymId, 'plans'));
    batch.set(pRef, {
      gymId,
      ...p,
      active: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  const starterAutos = [
    { key: 'renewal', title: 'Renewal reminders', trigger: '7, 3 and 1 day before expiry', channel: 'WhatsApp + Push', tone: 'amber' },
    { key: 'autocharge', title: 'Auto-charge on due date', trigger: uae ? 'Saved card' : 'UPI AutoPay / saved card', channel: 'WhatsApp', tone: 'green' },
    { key: 'failed', title: 'Failed payment retry', trigger: 'Retries for 3 days, then alerts you', channel: 'WhatsApp', tone: 'red' },
    { key: 'welcome', title: 'Welcome new member', trigger: 'When a member is added', channel: 'WhatsApp + Push', tone: 'lime' },
    { key: 'missyou', title: 'We miss you', trigger: 'No check-in for 7 days', channel: 'WhatsApp', tone: 'violet' },
    { key: 'summary', title: 'Nightly owner summary', trigger: 'Every day at 9:00 PM', channel: 'WhatsApp', tone: 'lime' },
  ] as const;

  for (const a of starterAutos) {
    const aRef = doc(collection(db, 'gyms', gymId, 'automations'));
    batch.set(aRef, {
      gymId,
      ...a,
      enabled: true,
      sentThisMonth: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  const userRef = doc(db, 'users', uid);
  const userSnap = await getDoc(userRef);
  if (userSnap.exists()) {
    batch.update(userRef, {
      name: input.ownerName,
      gymId,
      updatedAt: serverTimestamp(),
    });
  } else {
    batch.set(userRef, {
      uid,
      name: input.ownerName,
      role: 'owner',
      gymId,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
    const created = await fetchGymById(gymId);
    if (!created) throw new Error('Gym creation did not persist');
    return created;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `gyms/${gymId}`);
  }
}

export async function updateGymProfile(
  gymId: string,
  patch: Partial<Pick<Gym, 'name' | 'city' | 'branch' | 'gstin' | 'ownerName' | 'instagramHandle' | 'language'>>,
): Promise<Gym> {
  const path = `gyms/${gymId}`;
  try {
    await updateDoc(doc(db, 'gyms', gymId), {
      ...patch,
      updatedAt: serverTimestamp(),
    });
    const fresh = await fetchGymById(gymId);
    if (!fresh) throw new Error('Gym not found');
    return fresh;
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function switchGymPlan(
  gymId: string,
  currency: 'INR' | 'AED',
  plan: 'Starter' | 'Growth' | 'Pro',
): Promise<Gym> {
  const path = `gyms/${gymId}`;
  const spec = PLAN_CATALOG[currency][plan];
  try {
    await updateDoc(doc(db, 'gyms', gymId), {
      plan,
      status: 'Active',
      mrr: spec.price,
      whatsappCredit: spec.whatsappCredit,
      addons: plan === 'Starter' ? [] : plan === 'Growth' ? ['Store', 'Social'] : ['Social', 'Store', 'Pay'],
      updatedAt: serverTimestamp(),
    });
    const fresh = await fetchGymById(gymId);
    if (!fresh) throw new Error('Gym not found');
    return fresh;
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function fetchDashboardData(gym: Gym): Promise<Dashboard> {
  const [members, plans, payments, checkins, automations] = await Promise.all([
    listSub(`gyms/${gym.id}/members`, mapMember, 300),
    listSub(`gyms/${gym.id}/plans`, mapPlan, 50),
    listSub(`gyms/${gym.id}/payments`, mapPayment, 400),
    listSub(`gyms/${gym.id}/checkins`, mapCheckin, 500),
    listSub(`gyms/${gym.id}/automations`, mapAutomation, 30),
  ]);
  return buildDashboardSummary({ gym, members, plans, payments, checkins, automations });
}

export async function fetchMembersPage(
  gymId: string,
  opts: { q?: string; status?: MemberStatus | 'All' } = {},
) {
  const [rawMembers, plans, checkins] = await Promise.all([
    listSub(`gyms/${gymId}/members`, mapMember, 300),
    listSub(`gyms/${gymId}/plans`, mapPlan, 50),
    listSub(`gyms/${gymId}/checkins`, mapCheckin, 500),
  ]);
  let list = enrichMembers(rawMembers, plans);
  const needle = opts.q?.trim().toLowerCase() ?? '';
  if (needle) {
    list = list.filter((m) => m.name.toLowerCase().includes(needle) || m.phone.includes(opts.q!.trim()));
  }
  const counts: Record<MemberStatus, number> = { Active: 0, 'Due soon': 0, Overdue: 0, Expired: 0, Frozen: 0 };
  for (const m of list) counts[m.status]++;
  if (opts.status && opts.status !== 'All') {
    list = list.filter((m) => m.status === opts.status);
  }
  const page = list.sort((a, b) => a.name.localeCompare(b.name)).slice(0, 200);
  const st = computeStreaks(checkins, page.map((m) => m.id));
  return {
    counts,
    total: list.length,
    members: page.map((m) => toMemberCard(m, st.get(m.id) ?? 0)),
  };
}

export async function searchMembers(gymId: string, term: string) {
  const clean = term.trim().toLowerCase();
  if (!clean) return [];
  const members = await listSub(`gyms/${gymId}/members`, mapMember, 300);
  return members
    .filter((m) => m.name.toLowerCase().includes(clean) || m.phone.includes(term.trim()))
    .slice(0, 8)
    .map((m) => ({ id: m.id, name: m.name, phone: m.phone }));
}

export async function fetchMemberDetail(gymId: string, memberId: string): Promise<MemberDetail> {
  const path = `gyms/${gymId}/members/${memberId}`;
  try {
    const [mSnap, plans, paymentsSnap, checkinsSnap, weightSnap] = await Promise.all([
      getDoc(doc(db, 'gyms', gymId, 'members', memberId)),
      listSub(`gyms/${gymId}/plans`, mapPlan, 50),
      getDocs(query(collection(db, 'gyms', gymId, 'payments'), where('memberId', '==', memberId), limit(50))),
      getDocs(query(collection(db, 'gyms', gymId, 'checkins'), where('memberId', '==', memberId), limit(150))),
      getDocs(query(collection(db, 'gyms', gymId, 'weightLogs'), where('memberId', '==', memberId), limit(50))),
    ]);
    if (!mSnap.exists()) throw new Error('Member not found');
    const [enriched] = enrichMembers([mapMember(mSnap.id, mSnap.data())], plans);
    const checkins = checkinsSnap.docs.map((d) => mapCheckin(d.id, d.data()));
    const payments = paymentsSnap.docs
      .map((d) => mapPayment(d.id, d.data()))
      .sort((a, b) => b.paidAt.localeCompare(a.paidAt))
      .slice(0, 15)
      .map((p) => ({ id: p.id, amount: p.amount, method: p.method, status: p.status, date: prettyDate(p.paidAt) }));
    const weights = weightSnap.docs
      .map((d) => mapWeightLog(d.id, d.data()))
      .sort((a, b) => a.loggedAt.localeCompare(b.loggedAt));

    const mStart = `${monthStart(0)} 00:00:00`;
    const visitsThisMonth = checkins.filter((c) => c.at >= mStart).length;
    const streak = computeStreaks(checkins, [memberId]).get(memberId) ?? 0;

    return {
      ...toMemberCard(enriched, streak),
      joined: prettyDate(enriched.joinedAt),
      frozen: enriched.frozen,
      planId: enriched.planId,
      planPrice: enriched.planPrice,
      visitsThisMonth,
      streak,
      weights,
      payments,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function createMemberWithPayment(
  gymId: string,
  rawInput: {
    name: string;
    phone: string;
    planId: string;
    autopay: boolean;
    method: PayMethod;
    trainer?: string;
    goal?: string;
    sendWelcome?: boolean;
  },
): Promise<MemberDetail> {
  const input = memberInputSchema.parse(rawInput);
  const [plans, existingMembers, automations] = await Promise.all([
    listSub(`gyms/${gymId}/plans`, mapPlan, 50),
    listSub(`gyms/${gymId}/members`, mapMember, 500),
    listSub(`gyms/${gymId}/automations`, mapAutomation, 30),
  ]);
  const plan = plans.find((p) => p.id === input.planId);
  if (!plan) throw new Error('Choose a valid membership plan');
  if (existingMembers.some((m) => m.phone === input.phone)) {
    throw new Error('A member with this WhatsApp number already exists');
  }

  const now = today();
  const ts = nowTs();
  const memberRef = doc(collection(db, 'gyms', gymId, 'members'));
  const payRef = doc(collection(db, 'gyms', gymId, 'payments'));

  const batch = writeBatch(db);
  batch.set(memberRef, {
    gymId,
    name: input.name,
    phone: input.phone,
    planId: plan.id,
    joinedAt: now,
    expiresAt: addDays(now, plan.durationDays),
    frozen: false,
    autopay: input.autopay,
    trainer: input.trainer,
    goal: input.goal,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  batch.set(payRef, {
    gymId,
    memberId: memberRef.id,
    memberName: input.name,
    planId: plan.id,
    planName: plan.name,
    amount: plan.price,
    method: input.method,
    status: 'Paid',
    paidAt: ts,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  if (rawInput.sendWelcome !== false) {
    const welcome = automations.find((a) => a.key === 'welcome' && a.enabled);
    if (welcome) {
      batch.update(doc(db, 'gyms', gymId, 'automations', welcome.id), {
        sentThisMonth: increment(1),
        updatedAt: serverTimestamp(),
      });
    }
  }

  try {
    await batch.commit();
    return await fetchMemberDetail(gymId, memberRef.id);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `gyms/${gymId}/members/${memberRef.id}`);
  }
}

export async function bulkImportMembers(
  gymId: string,
  rows: { name: string; phone: string; trainer: string; goal: string }[],
  planId: string,
): Promise<{ created: number; skipped: number }> {
  const [plans, existing] = await Promise.all([
    listSub(`gyms/${gymId}/plans`, mapPlan, 50),
    listSub(`gyms/${gymId}/members`, mapMember, 500),
  ]);
  const plan = plans.find((p) => p.id === planId);
  if (!plan) throw new Error('Select a valid plan before importing');
  const existingPhones = new Set(existing.map((m) => m.phone));

  const now = today();
  const ts = nowTs();
  const batch = writeBatch(db);
  let created = 0;
  let skipped = 0;

  for (const row of rows.slice(0, 100)) {
    if (existingPhones.has(row.phone)) {
      skipped++;
      continue;
    }
    existingPhones.add(row.phone);
    const mRef = doc(collection(db, 'gyms', gymId, 'members'));
    const pRef = doc(collection(db, 'gyms', gymId, 'payments'));
    batch.set(mRef, {
      gymId,
      name: row.name,
      phone: row.phone,
      planId: plan.id,
      joinedAt: now,
      expiresAt: addDays(now, plan.durationDays),
      frozen: false,
      autopay: false,
      trainer: row.trainer,
      goal: row.goal,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(pRef, {
      gymId,
      memberId: mRef.id,
      memberName: row.name,
      planId: plan.id,
      planName: plan.name,
      amount: plan.price,
      method: 'Cash',
      status: 'Paid',
      paidAt: ts,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    created++;
  }

  if (created > 0) {
    try {
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `gyms/${gymId}/members`);
    }
  }
  return { created, skipped };
}

export async function updateMember(
  gymId: string,
  memberId: string,
  patch: Partial<Pick<MemberRecord, 'frozen' | 'autopay' | 'trainer' | 'goal' | 'planId' | 'name' | 'phone'>>,
): Promise<MemberDetail> {
  const path = `gyms/${gymId}/members/${memberId}`;
  try {
    await updateDoc(doc(db, 'gyms', gymId, 'members', memberId), {
      ...patch,
      updatedAt: serverTimestamp(),
    });
    return await fetchMemberDetail(gymId, memberId);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function renewMember(gymId: string, memberId: string, method: PayMethod): Promise<MemberDetail> {
  const path = `gyms/${gymId}/members/${memberId}`;
  try {
    const mSnap = await getDoc(doc(db, 'gyms', gymId, 'members', memberId));
    if (!mSnap.exists()) throw new Error('Member not found');
    const m = mapMember(mSnap.id, mSnap.data());
    const pSnap = await getDoc(doc(db, 'gyms', gymId, 'plans', m.planId));
    if (!pSnap.exists()) throw new Error('This member has no valid plan');
    const plan = mapPlan(pSnap.id, pSnap.data());

    const newExpires = nextRenewalExpiry(m.expiresAt, plan.durationDays);
    const payRef = doc(collection(db, 'gyms', gymId, 'payments'));
    const batch = writeBatch(db);
    batch.update(doc(db, 'gyms', gymId, 'members', memberId), {
      expiresAt: newExpires,
      frozen: false,
      updatedAt: serverTimestamp(),
    });
    batch.set(payRef, {
      gymId,
      memberId,
      memberName: m.name,
      planId: plan.id,
      planName: plan.name,
      amount: plan.price,
      method,
      status: 'Paid',
      paidAt: nowTs(),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return await fetchMemberDetail(gymId, memberId);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteMember(gymId: string, memberId: string): Promise<void> {
  const path = `gyms/${gymId}/members/${memberId}`;
  try {
    await deleteDoc(doc(db, 'gyms', gymId, 'members', memberId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function logMemberWeight(gymId: string, memberId: string, weightKg: number): Promise<MemberDetail> {
  const kg = weightInputSchema.parse(weightKg);
  const wRef = doc(collection(db, 'gyms', gymId, 'weightLogs'));
  try {
    await setDoc(wRef, {
      gymId,
      memberId,
      weightKg: Math.round(kg * 10) / 10,
      loggedAt: today(),
      createdAt: serverTimestamp(),
    });
    return await fetchMemberDetail(gymId, memberId);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `gyms/${gymId}/weightLogs/${wRef.id}`);
  }
}

export async function recordCheckIn(gymId: string, memberId: string): Promise<{ ok: true; name: string }> {
  const path = `gyms/${gymId}/checkins`;
  try {
    const [mSnap, plans] = await Promise.all([
      getDoc(doc(db, 'gyms', gymId, 'members', memberId)),
      listSub(`gyms/${gymId}/plans`, mapPlan, 50),
    ]);
    if (!mSnap.exists()) throw new Error('Member not found');
    const [enriched] = enrichMembers([mapMember(mSnap.id, mSnap.data())], plans);
    if (enriched.status === 'Expired' || enriched.status === 'Overdue') {
      throw new Error(`${enriched.name}'s membership has ended. Renew to check in.`);
    }
    if (enriched.status === 'Frozen') {
      throw new Error(`${enriched.name}'s membership is frozen.`);
    }
    const cRef = doc(collection(db, 'gyms', gymId, 'checkins'));
    await setDoc(cRef, {
      gymId,
      memberId,
      memberName: enriched.name,
      at: nowTs(),
      createdAt: serverTimestamp(),
    });
    return { ok: true, name: enriched.name };
  } catch (err) {
    if (err instanceof Error && (err.message.includes('membership') || err.message.includes('Member not found'))) {
      throw err;
    }
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function fetchTodayCheckIns(gymId: string) {
  const start = `${today()} 00:00:00`;
  const rows = await listSub(`gyms/${gymId}/checkins`, mapCheckin, 250);
  return rows
    .filter((c) => c.at >= start)
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 12)
    .map((c) => ({ id: c.id, at: c.at, name: c.memberName, memberId: c.memberId, time: c.at.slice(11, 16) }));
}

export async function fetchPlans(gymId: string): Promise<Plan[]> {
  const [plans, members] = await Promise.all([
    listSub(`gyms/${gymId}/plans`, mapPlan, 100),
    listSub(`gyms/${gymId}/members`, mapMember, 500),
  ]);
  const now = today();
  const counts = new Map<string, number>();
  for (const m of members) {
    if (m.expiresAt >= now) counts.set(m.planId, (counts.get(m.planId) ?? 0) + 1);
  }
  return plans
    .filter((p) => p.active)
    .sort((a, b) => a.price - b.price)
    .map((p) => ({ ...p, members: counts.get(p.id) ?? 0 }));
}

export async function createPlan(
  gymId: string,
  rawInput: { name: string; price: number; durationDays: number; durationLabel: string },
): Promise<Plan[]> {
  const input = planInputSchema.parse(rawInput);
  const pRef = doc(collection(db, 'gyms', gymId, 'plans'));
  try {
    await setDoc(pRef, {
      gymId,
      ...input,
      popular: false,
      active: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return await fetchPlans(gymId);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `gyms/${gymId}/plans/${pRef.id}`);
  }
}

export async function setPopularPlan(gymId: string, planId: string): Promise<Plan[]> {
  const plans = await listSub(`gyms/${gymId}/plans`, mapPlan, 100);
  const batch = writeBatch(db);
  for (const p of plans) {
    const nextPop = p.id === planId;
    if (p.popular !== nextPop) {
      batch.update(doc(db, 'gyms', gymId, 'plans', p.id), { popular: nextPop, updatedAt: serverTimestamp() });
    }
  }
  try {
    await batch.commit();
    return await fetchPlans(gymId);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `gyms/${gymId}/plans/${planId}`);
  }
}

export async function deletePlan(gymId: string, planId: string): Promise<Plan[]> {
  const members = await listSub(`gyms/${gymId}/members`, mapMember, 500);
  if (members.some((m) => m.planId === planId)) {
    throw new Error('This plan has members assigned to it. Reassign them before removing it.');
  }
  try {
    await deleteDoc(doc(db, 'gyms', gymId, 'plans', planId));
    return await fetchPlans(gymId);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `gyms/${gymId}/plans/${planId}`);
  }
}

export async function fetchPaymentsPage(gymId: string): Promise<PaymentsPage> {
  const [payments, members] = await Promise.all([
    listSub(`gyms/${gymId}/payments`, mapPayment, 300),
    listSub(`gyms/${gymId}/members`, mapMember, 500),
  ]);
  const thisMonth = monthStart(0);
  const monthStartTs = `${thisMonth} 00:00:00`;
  const nextMonthTs = `${monthStart(1)} 00:00:00`;
  const collected = payments
    .filter((p) => p.status === 'Paid' && p.paidAt >= monthStartTs && p.paidAt < nextMonthTs)
    .reduce((acc, p) => acc + p.amount, 0);
  const pending = payments
    .filter((p) => (p.status === 'Pending' || p.status === 'Failed') && p.paidAt >= monthStartTs)
    .reduce((acc, p) => acc + p.amount, 0);
  const validMems = members.filter((m) => m.expiresAt >= today());
  const autopayOn = validMems.filter((m) => m.autopay).length;
  const rows = [...payments].sort((a, b) => b.paidAt.localeCompare(a.paidAt)).slice(0, 40);

  return {
    collectedThisMonth: collected,
    pendingThisMonth: pending,
    autopayShare: validMems.length ? autopayOn / validMems.length : 0,
    autopayMissing: validMems.length - autopayOn,
    payments: rows.map((p) => ({
      id: p.id,
      amount: p.amount,
      method: p.method,
      status: p.status,
      member: p.memberName,
      memberId: p.memberId,
      plan: p.planName,
      date: `${prettyDate(p.paidAt)} · ${p.paidAt.slice(11, 16)}`,
    })),
  };
}

export async function markPaymentPaid(gymId: string, paymentId: string, method: PayMethod): Promise<PaymentsPage> {
  try {
    await updateDoc(doc(db, 'gyms', gymId, 'payments', paymentId), {
      status: 'Paid',
      method,
      paidAt: nowTs(),
      updatedAt: serverTimestamp(),
    });
    return await fetchPaymentsPage(gymId);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `gyms/${gymId}/payments/${paymentId}`);
  }
}

export async function fetchAccounts(gym: Gym): Promise<Accounts> {
  const [payments, expenses, products, storeOrders] = await Promise.all([
    listSub(`gyms/${gym.id}/payments`, mapPayment, 400),
    listSub(`gyms/${gym.id}/expenses`, mapExpense, 200),
    listSub(`gyms/${gym.id}/products`, mapProduct, 100),
    listSub(`gyms/${gym.id}/storeOrders`, mapStoreOrder, 200),
  ]);
  return buildAccountsSummary({ gym, payments, expenses, products, storeOrders });
}

export async function createExpense(gym: Gym, rawInput: { label: string; amount: number }): Promise<Accounts> {
  const input = expenseInputSchema.parse(rawInput);
  const eRef = doc(collection(db, 'gyms', gym.id, 'expenses'));
  try {
    await setDoc(eRef, {
      gymId: gym.id,
      ...input,
      month: today().slice(0, 7),
      createdAt: serverTimestamp(),
    });
    return await fetchAccounts(gym);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `gyms/${gym.id}/expenses/${eRef.id}`);
  }
}

export async function removeExpense(gym: Gym, expenseId: string): Promise<Accounts> {
  try {
    await deleteDoc(doc(db, 'gyms', gym.id, 'expenses', expenseId));
    return await fetchAccounts(gym);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `gyms/${gym.id}/expenses/${expenseId}`);
  }
}

export async function fetchAutomations(gymId: string): Promise<Automation[]> {
  const list = await listSub(`gyms/${gymId}/automations`, mapAutomation, 30);
  return list.sort((a, b) => a.title.localeCompare(b.title));
}

export async function toggleAutomation(gymId: string, automationId: string, enabled: boolean): Promise<Automation[]> {
  try {
    await updateDoc(doc(db, 'gyms', gymId, 'automations', automationId), {
      enabled,
      updatedAt: serverTimestamp(),
    });
    return await fetchAutomations(gymId);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `gyms/${gymId}/automations/${automationId}`);
  }
}

export async function logAutomationDispatch(gymId: string, automationId: string, sentCount = 1): Promise<Automation[]> {
  const batch = writeBatch(db);
  batch.update(doc(db, 'gyms', gymId, 'automations', automationId), {
    sentThisMonth: increment(sentCount),
    updatedAt: serverTimestamp(),
  });
  batch.update(doc(db, 'gyms', gymId), {
    whatsappUsed: increment(sentCount),
    updatedAt: serverTimestamp(),
  });
  try {
    await batch.commit();
    return await fetchAutomations(gymId);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `gyms/${gymId}/automations/${automationId}`);
  }
}

export async function fetchStorePage(gym: Gym): Promise<StorePage> {
  const [products, orders] = await Promise.all([
    listSub(`gyms/${gym.id}/products`, mapProduct, 100),
    listSub(`gyms/${gym.id}/storeOrders`, mapStoreOrder, 100),
  ]);
  const active = products.filter((p) => p.active).sort((a, b) => a.name.localeCompare(b.name));
  const sales = active.reduce((a, p) => a + p.price * p.sold, 0);
  const totalOrders = active.reduce((a, p) => a + p.sold, 0);
  const commission = PLAN_CATALOG[gym.currency][gym.plan].commission;
  const recentOrders = [...orders].sort((a, b) => b.soldAt.localeCompare(a.soldAt)).slice(0, 15);
  return { sales, orders: totalOrders, commission, products: active, recentOrders };
}

export async function createProduct(
  gym: Gym,
  rawInput: { name: string; category: string; price: number; stock: number },
): Promise<StorePage> {
  const input = productInputSchema.parse(rawInput);
  const pRef = doc(collection(db, 'gyms', gym.id, 'products'));
  const color = PRODUCT_COLORS[input.name.length % PRODUCT_COLORS.length];
  try {
    await setDoc(pRef, {
      gymId: gym.id,
      ...input,
      sold: 0,
      color,
      active: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return await fetchStorePage(gym);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `gyms/${gym.id}/products/${pRef.id}`);
  }
}

export async function updateProductStock(gym: Gym, productId: string, stock: number): Promise<StorePage> {
  try {
    await updateDoc(doc(db, 'gyms', gym.id, 'products', productId), {
      stock: Math.max(0, Math.min(1000000, Math.round(stock))),
      updatedAt: serverTimestamp(),
    });
    return await fetchStorePage(gym);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `gyms/${gym.id}/products/${productId}`);
  }
}

export async function recordProductSale(gym: Gym, productId: string, quantity = 1): Promise<StorePage> {
  const pSnap = await getDoc(doc(db, 'gyms', gym.id, 'products', productId));
  if (!pSnap.exists()) throw new Error('Product not found');
  const product = mapProduct(pSnap.id, pSnap.data());
  if (product.stock < quantity) throw new Error(`Only ${product.stock} left in stock`);

  const orderRef = doc(collection(db, 'gyms', gym.id, 'storeOrders'));
  const batch = writeBatch(db);
  batch.update(doc(db, 'gyms', gym.id, 'products', productId), {
    stock: product.stock - quantity,
    sold: product.sold + quantity,
    updatedAt: serverTimestamp(),
  });
  batch.set(orderRef, {
    gymId: gym.id,
    productId,
    productName: product.name,
    quantity,
    unitPrice: product.price,
    totalAmount: product.price * quantity,
    soldAt: nowTs(),
    createdAt: serverTimestamp(),
  });
  try {
    await batch.commit();
    return await fetchStorePage(gym);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `gyms/${gym.id}/storeOrders/${orderRef.id}`);
  }
}

export async function deleteProduct(gym: Gym, productId: string): Promise<StorePage> {
  try {
    await deleteDoc(doc(db, 'gyms', gym.id, 'products', productId));
    return await fetchStorePage(gym);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `gyms/${gym.id}/products/${productId}`);
  }
}

export async function fetchSocialPosts(gymId: string): Promise<SocialPost[]> {
  const posts = await listSub(`gyms/${gymId}/socialPosts`, mapSocialPost, 100);
  return posts.sort((a, b) => b.id.localeCompare(a.id));
}

export async function createSocialPost(
  gym: Gym,
  rawInput: { title: string; caption: string; type: 'Reel' | 'Post' | 'Story'; scheduledDate: string; status?: SocialPost['status'] },
): Promise<SocialPost[]> {
  const input = socialPostInputSchema.parse(rawInput);
  const sRef = doc(collection(db, 'gyms', gym.id, 'socialPosts'));
  try {
    await setDoc(sRef, {
      gymId: gym.id,
      gymName: gym.name,
      title: input.title,
      caption: input.caption,
      type: input.type,
      scheduledDate: input.scheduledDate,
      status: rawInput.status ?? 'Needs approval',
      views: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return await fetchSocialPosts(gym.id);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `gyms/${gym.id}/socialPosts/${sRef.id}`);
  }
}

export async function updateSocialPost(
  gymId: string,
  postId: string,
  patch: Partial<Pick<SocialPost, 'status' | 'views' | 'title' | 'caption' | 'scheduledDate'>>,
): Promise<SocialPost[]> {
  try {
    await updateDoc(doc(db, 'gyms', gymId, 'socialPosts', postId), {
      ...patch,
      updatedAt: serverTimestamp(),
    });
    return await fetchSocialPosts(gymId);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `gyms/${gymId}/socialPosts/${postId}`);
  }
}

export async function deleteSocialPost(gymId: string, postId: string): Promise<SocialPost[]> {
  try {
    await deleteDoc(doc(db, 'gyms', gymId, 'socialPosts', postId));
    return await fetchSocialPosts(gymId);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `gyms/${gymId}/socialPosts/${postId}`);
  }
}

export async function fetchStaff(gymId: string): Promise<StaffMember[]> {
  const staff = await listSub(`gyms/${gymId}/staff`, mapStaff, 50);
  return staff.sort((a, b) => a.name.localeCompare(b.name));
}

export async function createStaffMember(
  gymId: string,
  input: { name: string; roleTitle: StaffMember['roleTitle']; email: string },
): Promise<StaffMember[]> {
  const name = input.name.trim();
  if (name.length < 2) throw new Error('Staff name must be at least 2 characters');
  const sRef = doc(collection(db, 'gyms', gymId, 'staff'));
  try {
    await setDoc(sRef, {
      gymId,
      name: name.slice(0, 120),
      roleTitle: input.roleTitle,
      email: input.email.trim().slice(0, 160),
      active: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return await fetchStaff(gymId);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `gyms/${gymId}/staff/${sRef.id}`);
  }
}

export async function deleteStaffMember(gymId: string, staffId: string): Promise<StaffMember[]> {
  try {
    await deleteDoc(doc(db, 'gyms', gymId, 'staff', staffId));
    return await fetchStaff(gymId);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `gyms/${gymId}/staff/${staffId}`);
  }
}

export async function exportGymCsv(gymId: string): Promise<string> {
  const page = await fetchMembersPage(gymId, {});
  return buildMembersCsv(page.members);
}

// Super admin queries across all real Firestore gyms
export async function fetchSuperGyms(): Promise<TenantGym[]> {
  try {
    const snap = await getDocs(query(collection(db, 'gyms'), orderBy('createdAt', 'desc'), limit(100)));
    const gyms = snap.docs.map((d) => mapGym(d.id, d.data()));
    const now = today();
    const weekSince = `${addDays(now, -6)} 00:00:00`;

    const enriched = await Promise.all(
      gyms.map(async (g) => {
        const [members, checkins] = await Promise.all([
          listSub(`gyms/${g.id}/members`, mapMember, 300),
          listSub(`gyms/${g.id}/checkins`, mapCheckin, 300),
        ]);
        const valid = members.filter((m) => m.expiresAt >= now).length;
        const ciWeek = checkins.filter((c) => c.at >= weekSince).length;
        return {
          ...g,
          owner: g.ownerName,
          members: valid,
          totalMembers: members.length,
          health: calcGymHealth(g, valid, members.length, ciWeek),
          joined: g.createdAt.slice(0, 7),
        };
      }),
    );
    return enriched.sort((a, b) => b.mrr - a.mrr);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'gyms');
  }
}

export async function fetchSuperGymDetail(gymId: string): Promise<TenantDetail> {
  const gyms = await fetchSuperGyms();
  const g = gyms.find((x) => x.id === gymId);
  if (!g) throw new Error('Gym not found');
  const mStart = `${monthStart(0)} 00:00:00`;
  const [checkins, autos, payments] = await Promise.all([
    listSub(`gyms/${gymId}/checkins`, mapCheckin, 300),
    listSub(`gyms/${gymId}/automations`, mapAutomation, 30),
    listSub(`gyms/${gymId}/payments`, mapPayment, 300),
  ]);
  const checkinsThisMonth = checkins.filter((c) => c.at >= mStart).length;
  const whatsappThisMonth = autos.reduce((a, x) => a + x.sentThisMonth, 0);
  const duesCollected = payments.filter((p) => p.status === 'Paid' && p.paidAt >= mStart).reduce((a, p) => a + p.amount, 0);
  const memberLimit = PLAN_CATALOG[g.currency][g.plan].limit;
  return {
    ...g,
    memberLimit,
    usage: { checkinsThisMonth, whatsappThisMonth, duesCollected },
  };
}

export async function updateGymStatus(gymId: string, status: Gym['status']): Promise<TenantDetail> {
  try {
    await updateDoc(doc(db, 'gyms', gymId), { status, updatedAt: serverTimestamp() });
    return await fetchSuperGymDetail(gymId);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `gyms/${gymId}`);
  }
}

export async function fetchSuperOverview(): Promise<Overview> {
  const gyms = await fetchSuperGyms();
  const paying = gyms.filter((g) => g.status === 'Active' || g.status === 'Past due');
  const mrr = paying.reduce((a, g) => a + g.mrr, 0);
  const mStart = `${monthStart(0)} 00:00:00`;

  let storeGmv = 0;
  let whatsappMessages = 0;
  let duesCollectedThisMonth = 0;

  await Promise.all(
    gyms.map(async (g) => {
      const [products, autos, payments] = await Promise.all([
        listSub(`gyms/${g.id}/products`, mapProduct, 100),
        listSub(`gyms/${g.id}/automations`, mapAutomation, 30),
        listSub(`gyms/${g.id}/payments`, mapPayment, 300),
      ]);
      storeGmv += products.reduce((a, p) => a + p.price * p.sold, 0);
      whatsappMessages += autos.reduce((a, x) => a + x.sentThisMonth, 0);
      duesCollectedThisMonth += payments.filter((p) => p.status === 'Paid' && p.paidAt >= mStart).reduce((a, p) => a + p.amount, 0);
    }),
  );

  const market = (country: 'India' | 'UAE') => {
    const gs = gyms.filter((g) => g.country === country);
    return {
      country,
      gyms: gs.length,
      mrr: gs.filter((g) => g.status !== 'Trial' && g.status !== 'Suspended').reduce((a, g) => a + g.mrr, 0),
    };
  };

  const planMix = (['Starter', 'Growth', 'Pro'] as const).map((plan) => ({
    plan,
    gyms: gyms.filter((g) => g.plan === plan).length,
  }));

  const mrrTrend = Array.from({ length: 6 }, (_, i) => {
    const key = monthStart(i - 5).slice(0, 7);
    const total = gyms
      .filter((g) => g.createdAt.slice(0, 7) <= key && g.status !== 'Suspended')
      .reduce((a, g) => a + g.mrr, 0);
    return { label: monthLabel(key), total };
  });

  const subMrr = paying.reduce((a, g) => a + g.mrr, 0);
  const storeCommRev = Math.round(storeGmv * 0.06);
  const revenueMix = [
    { label: 'Subscriptions', value: subMrr, color: '#C8FF3D' },
    { label: 'Store commission', value: storeCommRev, color: '#F97316' },
  ];

  return {
    mrr,
    arr: mrr * 12,
    arpa: paying.length ? Math.round(mrr / paying.length) : 0,
    gyms: gyms.length,
    trials: gyms.filter((g) => g.status === 'Trial').length,
    pastDue: gyms.filter((g) => g.status === 'Past due').length,
    suspended: gyms.filter((g) => g.status === 'Suspended').length,
    membersManaged: gyms.reduce((a, g) => a + g.members, 0),
    storeGmv,
    whatsappMessages,
    duesCollectedThisMonth,
    markets: [market('India'), market('UAE')],
    planMix,
    mrrTrend,
    revenueMix,
    topGyms: gyms.slice(0, 3),
    atRisk: gyms.filter((g) => g.health < 0.5).slice(0, 5),
  };
}

export async function fetchSuperSocialQueue(): Promise<SocialPost[]> {
  const gyms = await fetchSuperGyms();
  const batches = await Promise.all(gyms.map((g) => listSub(`gyms/${g.id}/socialPosts`, mapSocialPost, 50)));
  return batches.flat().sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate));
}

export async function fetchPlatformConfig(): Promise<PlatformConfig> {
  const path = 'platformConfig/settings';
  try {
    const snap = await getDoc(doc(db, 'platformConfig', 'settings'));
    if (!snap.exists()) {
      return { socialAuto: true, arabic: true, marketplace: true, whiteLabel: false };
    }
    const d = snap.data();
    return {
      socialAuto: Boolean(d.socialAuto),
      arabic: Boolean(d.arabic),
      marketplace: Boolean(d.marketplace),
      whiteLabel: Boolean(d.whiteLabel),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function updatePlatformConfig(cfg: PlatformConfig): Promise<PlatformConfig> {
  const path = 'platformConfig/settings';
  try {
    await setDoc(doc(db, 'platformConfig', 'settings'), {
      ...cfg,
      updatedAt: serverTimestamp(),
    });
    return cfg;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}
