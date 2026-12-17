import { addDays, today } from './dates';

export type Role = 'super_admin' | 'owner' | 'staff' | 'member';
export type PayMethod = 'UPI AutoPay' | 'UPI' | 'Card' | 'Cash';

export interface GymRecord {
  id: number;
  name: string;
  city: string;
  branch: string;
  country: 'India' | 'UAE';
  currency: 'INR' | 'AED';
  plan: 'Starter' | 'Growth' | 'Pro';
  status: 'Active' | 'Trial' | 'Past due' | 'Suspended';
  addons: string[];
  mrr: number;
  whatsappCredit: number;
  whatsappUsed: number;
  instagramHandle: string | null;
  createdAt: string;
}

export interface UserRecord {
  id: number;
  phone: string;
  name: string;
  role: Role;
  gymId: number | null;
}

export interface PlanRecord {
  id: number;
  gymId: number;
  name: string;
  price: number;
  durationDays: number;
  durationLabel: string;
  popular: boolean;
  active: boolean;
}

export interface MemberRecord {
  id: number;
  gymId: number;
  name: string;
  phone: string;
  planId: number;
  joinedAt: string;
  expiresAt: string;
  frozen: boolean;
  autopay: boolean;
  trainer: string;
  goal: string;
}

export interface PaymentRecord {
  id: number;
  gymId: number;
  memberId: number;
  planId: number | null;
  amount: number;
  method: PayMethod;
  status: 'Paid' | 'Failed' | 'Pending';
  paidAt: string;
}

export interface CheckinRecord {
  id: number;
  gymId: number;
  memberId: number;
  at: string;
}

export interface WeightLogRecord {
  id: number;
  gymId: number;
  memberId: number;
  weightKg: number;
  loggedAt: string;
}

export interface ExpenseRecord {
  id: number;
  gymId: number;
  label: string;
  amount: number;
  month: string;
}

export interface AutomationRecord {
  id: number;
  gymId: number;
  key: string;
  title: string;
  trigger: string;
  channel: string;
  tone: 'lime' | 'violet' | 'blue' | 'amber' | 'green' | 'red';
  enabled: boolean;
  sentThisMonth: number;
}

export interface ProductRecord {
  id: number;
  gymId: number;
  name: string;
  category: string;
  price: number;
  stock: number;
  sold: number;
  color: string;
  active: boolean;
}

export interface OtpRecord {
  id: number;
  phone: string;
  codeHash: string;
  expiresAt: number;
  attempts: number;
  usedAt: number | null;
}

export interface Store {
  gyms: GymRecord[];
  users: UserRecord[];
  plans: PlanRecord[];
  members: MemberRecord[];
  payments: PaymentRecord[];
  checkins: CheckinRecord[];
  weightLogs: WeightLogRecord[];
  expenses: ExpenseRecord[];
  automations: AutomationRecord[];
  products: ProductRecord[];
  otpCodes: OtpRecord[];
  nextId: {
    gyms: number;
    users: number;
    plans: number;
    members: number;
    payments: number;
    checkins: number;
    weightLogs: number;
    expenses: number;
    automations: number;
    products: number;
    otpCodes: number;
  };
}

const FIRST_IN = [
  'Aarav', 'Vivaan', 'Aditya', 'Vihaan', 'Arjun', 'Sai', 'Reyansh', 'Ayaan', 'Krishna', 'Ishaan',
  'Ananya', 'Diya', 'Aadhya', 'Saanvi', 'Pari', 'Anika', 'Navya', 'Myra', 'Riya', 'Kavya',
  'Rohit', 'Neha', 'Karan', 'Pooja', 'Varun', 'Simran', 'Yash', 'Tanvi', 'Nikhil', 'Shreya',
];
const LAST_IN = [
  'Sharma', 'Verma', 'Patel', 'Iyer', 'Nair', 'Khan', 'Gupta', 'Desai', 'Joshi', 'Reddy',
  'Mehta', 'Kapoor', 'Singh', 'Rao', 'Malhotra', 'Shah', 'Bose', 'Pillai', 'Chopra', 'Agarwal',
];
const FIRST_AE = [
  'Omar', 'Layla', 'Ahmed', 'Fatima', 'Yousef', 'Mariam', 'Khalid', 'Noor', 'Hassan', 'Sara',
  'Ali', 'Aisha', 'James', 'Emily', 'Ravi', 'Priya', 'Daniel', 'Hana', 'Zayed', 'Reem',
];
const LAST_AE = ['Haddad', 'Al Mansoori', 'Rahman', 'Khoury', 'Saleh', 'Nasser', 'Farouk', 'Smith', 'Menon', 'Hamdan', 'Aziz', 'Qasim'];
const TRAINERS = ['Vikram', 'Sana', 'Arjun', 'Meera'];
const GOALS = ['Fat loss', 'Muscle gain', 'Strength', 'General fitness', 'Toning'];

function createSeededStore(): Store {
  const now = today();
  let seed = 42;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
  const pick = <T>(arr: readonly T[]) => arr[Math.floor(rnd() * arr.length)];
  const between = (a: number, b: number) => Math.floor(a + rnd() * (b - a + 1));

  const store: Store = {
    gyms: [],
    users: [],
    plans: [],
    members: [],
    payments: [],
    checkins: [],
    weightLogs: [],
    expenses: [],
    automations: [],
    products: [],
    otpCodes: [],
    nextId: {
      gyms: 1,
      users: 1,
      plans: 1,
      members: 1,
      payments: 1,
      checkins: 1,
      weightLogs: 1,
      expenses: 1,
      automations: 1,
      products: 1,
      otpCodes: 1,
    },
  };

  store.users.push({
    id: store.nextId.users++,
    phone: '+910000000001',
    name: 'Uplift Admin',
    role: 'super_admin',
    gymId: null,
  });

  const tenantDefs = [
    { name: 'Iron Pulse Fitness', city: 'Mumbai', branch: 'Andheri West', country: 'India', plan: 'Growth', status: 'Active', addons: ['Social', 'Store', 'Pay'], mrr: 12499, owner: 'Rahul Mehta', members: 390, ig: 'ironpulse.fitness', joinedMonth: '2026-03' },
    { name: 'Burn Box Studio', city: 'Dubai Marina', branch: 'Marina Walk', country: 'UAE', plan: 'Pro', status: 'Active', addons: ['Social', 'Pay'], mrr: 61500, owner: 'Omar Haddad', members: 300, ig: 'burnbox.dxb', joinedMonth: '2026-06' },
    { name: 'Muscle Factory', city: 'Lucknow', branch: 'Gomti Nagar', country: 'India', plan: 'Starter', status: 'Active', addons: [], mrr: 999, owner: 'Imran Siddiqui', members: 132, ig: null, joinedMonth: '2026-08' },
    { name: 'FitHer Ladies Gym', city: 'Sharjah', branch: 'Al Nahda', country: 'UAE', plan: 'Growth', status: 'Trial', addons: ['Social'], mrr: 30800, owner: 'Layla Ahmed', members: 180, ig: 'fither.shj', joinedMonth: '2026-12' },
    { name: 'Anytime Strength', city: 'Pune', branch: 'Baner', country: 'India', plan: 'Growth', status: 'Past due', addons: ['Store'], mrr: 6498, owner: 'Nikhil Patil', members: 240, ig: null, joinedMonth: '2026-05' },
    { name: 'CrossCore Box', city: 'Bengaluru', branch: 'Indiranagar', country: 'India', plan: 'Pro', status: 'Active', addons: ['Social', 'Store', 'Pay'], mrr: 19998, owner: 'Karthik Rao', members: 320, ig: 'crosscore.blr', joinedMonth: '2026-02' },
    { name: 'Desert Athletics', city: 'Abu Dhabi', branch: 'Khalifa City', country: 'UAE', plan: 'Starter', status: 'Active', addons: [], mrr: 4560, owner: 'Faisal Noor', members: 95, ig: null, joinedMonth: '2026-10' },
    { name: 'Gold Line Gym', city: 'Delhi', branch: 'Rohini', country: 'India', plan: 'Starter', status: 'Suspended', addons: [], mrr: 999, owner: 'Sumit Arora', members: 110, ig: null, joinedMonth: '2026-04' },
  ] as const;

  for (const [gi, t] of tenantDefs.entries()) {
    const uae = t.country === 'UAE';
    const gymId = store.nextId.gyms++;
    store.gyms.push({
      id: gymId,
      name: t.name,
      city: t.city,
      branch: t.branch,
      country: t.country,
      currency: uae ? 'AED' : 'INR',
      plan: t.plan,
      status: t.status,
      addons: [...t.addons],
      mrr: t.mrr,
      whatsappCredit: t.plan === 'Starter' ? 150 : t.plan === 'Growth' ? 500 : 1200,
      whatsappUsed: gi === 0 ? 382 : between(40, 400),
      instagramHandle: t.ig,
      createdAt: `${t.joinedMonth}-01`,
    });

    const ownerPhone = `+91900000${String(gi + 1).padStart(4, '0')}`;
    store.users.push({ id: store.nextId.users++, phone: ownerPhone, name: t.owner, role: 'owner', gymId });
    if (gi === 0) {
      store.users.push({ id: store.nextId.users++, phone: '+919000009001', name: 'Front Desk', role: 'staff', gymId });
    }

    const planDefs = uae
      ? [
          { name: 'Monthly', price: 450, durationDays: 30, durationLabel: '1 month', popular: false },
          { name: 'Quarterly', price: 1200, durationDays: 90, durationLabel: '3 months', popular: true },
          { name: 'Annual', price: 3900, durationDays: 365, durationLabel: '12 months', popular: false },
          { name: 'PT 10 sessions', price: 2200, durationDays: 60, durationLabel: '10 sessions', popular: false },
        ]
      : [
          { name: 'Monthly', price: 1800, durationDays: 30, durationLabel: '1 month', popular: false },
          { name: 'Quarterly', price: 4800, durationDays: 90, durationLabel: '3 months', popular: true },
          { name: 'Half-yearly', price: 8500, durationDays: 180, durationLabel: '6 months', popular: false },
          { name: 'Annual', price: 15000, durationDays: 365, durationLabel: '12 months', popular: false },
          { name: 'PT 12 sessions', price: 9000, durationDays: 60, durationLabel: '12 sessions', popular: false },
        ];

    const gymPlans: PlanRecord[] = [];
    for (const p of planDefs) {
      const plan: PlanRecord = { id: store.nextId.plans++, gymId, ...p, active: true };
      store.plans.push(plan);
      gymPlans.push(plan);
    }

    const named =
      gi === 0
        ? [
            { name: 'Aarav Sharma', plan: 'Quarterly', exp: 68, autopay: true, goal: 'Fat loss', trainer: 'Vikram' },
            { name: 'Priya Nair', plan: 'Monthly', exp: 3, autopay: false, goal: 'Strength', trainer: 'Sana' },
            { name: 'Kabir Khan', plan: 'Annual', exp: 21, autopay: true, goal: 'Muscle gain', trainer: 'Vikram' },
            { name: 'Sneha Iyer', plan: 'Monthly', exp: -7, autopay: false, goal: 'General fitness', trainer: 'Sana' },
            { name: 'Rohan Desai', plan: 'PT 12 sessions', exp: 29, autopay: true, goal: 'Fat loss', trainer: 'Arjun' },
            { name: 'Ananya Gupta', plan: 'Quarterly', exp: 7, autopay: false, goal: 'Toning', trainer: 'Sana' },
            { name: 'Mohit Verma', plan: 'Monthly', exp: -45, autopay: false, goal: 'Strength', trainer: 'Arjun' },
            { name: 'Dev Malhotra', plan: 'Monthly', exp: 16, autopay: true, goal: 'Muscle gain', trainer: 'Vikram' },
            { name: 'Meera Joshi', plan: 'Quarterly', exp: -11, autopay: false, goal: 'Fat loss', trainer: 'Arjun' },
          ]
        : [];

    const usedPhones = new Set<string>();
    const phoneFor = () => {
      let p = '';
      do p = uae ? `+97150${between(1000000, 9999999)}` : `+919${between(100000000, 999999999)}`;
      while (usedPhones.has(p));
      usedPhones.add(p);
      return p;
    };

    const gymMembers: MemberRecord[] = [];
    const pushMember = (m: Omit<MemberRecord, 'id'>) => {
      const rec = { id: store.nextId.members++, ...m };
      store.members.push(rec);
      gymMembers.push(rec);
    };

    for (const n of named) {
      const plan = gymPlans.find((p) => p.name === n.plan)!;
      pushMember({
        gymId,
        name: n.name,
        phone: phoneFor(),
        planId: plan.id,
        joinedAt: addDays(now, -between(120, 700)),
        expiresAt: addDays(now, n.exp),
        frozen: false,
        autopay: n.autopay,
        trainer: n.trainer,
        goal: n.goal,
      });
    }

    pushMember({
      gymId,
      name: gi === 0 ? 'Isha Kapoor' : 'Frozen Member',
      phone: phoneFor(),
      planId: gymPlans[gymPlans.length - 2].id,
      joinedAt: addDays(now, -480),
      expiresAt: addDays(now, 240),
      frozen: true,
      autopay: true,
      trainer: 'Sana',
      goal: 'Post-injury rehab',
    });

    const toGenerate = t.members - gymMembers.length;
    for (let i = 0; i < toGenerate; i++) {
      const plan = pick(gymPlans.slice(0, 3));
      const r = rnd();
      const exp = r < 0.07 ? -between(31, 120) : r < 0.12 ? -between(1, 30) : r < 0.2 ? between(0, 7) : between(8, plan.durationDays);
      pushMember({
        gymId,
        name: `${pick(uae ? FIRST_AE : FIRST_IN)} ${pick(uae ? LAST_AE : LAST_IN)}`,
        phone: phoneFor(),
        planId: plan.id,
        joinedAt: addDays(now, -between(10, 720)),
        expiresAt: addDays(now, exp),
        frozen: false,
        autopay: rnd() < 0.6,
        trainer: pick(TRAINERS),
        goal: pick(GOALS),
      });
    }

    for (const m of gymMembers) {
      const plan = gymPlans.find((p) => p.id === m.planId)!;
      let start = addDays(m.expiresAt, -plan.durationDays);
      while (start >= addDays(now, -210) && start >= m.joinedAt) {
        if (start <= now) {
          store.payments.push({
            id: store.nextId.payments++,
            gymId,
            memberId: m.id,
            planId: plan.id,
            amount: plan.price,
            method: m.autopay ? 'UPI AutoPay' : pick(['UPI', 'UPI', 'Card', 'Cash'] as const),
            status: 'Paid',
            paidAt: `${start} ${String(between(6, 21)).padStart(2, '0')}:${String(between(0, 59)).padStart(2, '0')}:00`,
          });
        }
        start = addDays(start, -plan.durationDays);
      }
    }

    if (gi === 0) {
      const sneha = gymMembers.find((m) => m.name === 'Sneha Iyer');
      const priya = gymMembers.find((m) => m.name === 'Priya Nair');
      if (sneha) {
        store.payments.push({
          id: store.nextId.payments++,
          gymId,
          memberId: sneha.id,
          planId: sneha.planId,
          amount: 1800,
          method: 'UPI AutoPay',
          status: 'Failed',
          paidAt: `${addDays(now, -1)} 06:00:00`,
        });
      }
      if (priya) {
        store.payments.push({
          id: store.nextId.payments++,
          gymId,
          memberId: priya.id,
          planId: priya.planId,
          amount: 1800,
          method: 'UPI',
          status: 'Pending',
          paidAt: `${addDays(now, -2)} 18:20:00`,
        });
      }
    }

    const activeIds = gymMembers.filter((m) => m.expiresAt >= now).map((m) => m.id);
    for (let d = 29; d >= 0; d--) {
      const day = addDays(now, -d);
      const dow = new Date(day + 'T00:00:00').getDay();
      const share = dow === 0 ? 0.18 : dow === 6 ? 0.25 : 0.33;
      for (const id of activeIds) {
        if (rnd() < share) {
          const hour = rnd() < 0.5 ? between(6, 9) : between(17, 21);
          store.checkins.push({
            id: store.nextId.checkins++,
            gymId,
            memberId: id,
            at: `${day} ${String(hour).padStart(2, '0')}:${String(between(0, 59)).padStart(2, '0')}:00`,
          });
        }
      }
    }

    for (const m of gymMembers.slice(0, 10)) {
      let w = between(55, 100);
      const dir = rnd() < 0.5 ? -1 : 1;
      for (let k = 5; k >= 0; k--) {
        store.weightLogs.push({
          id: store.nextId.weightLogs++,
          gymId,
          memberId: m.id,
          weightKg: Math.round(w * 10) / 10,
          loggedAt: addDays(now, -k * 30),
        });
        w += dir * (rnd() * 1.6);
      }
    }

    const scale = uae ? 0.25 : t.members / 390;
    for (const month of [now.slice(0, 7), addDays(now.slice(0, 8) + '01', -1).slice(0, 7)]) {
      for (const [label, amount] of [
        ['Rent', 120000],
        ['Salaries', 165000],
        ['Electricity', 28500],
        ['Equipment upkeep', 14000],
        ['Marketing', 9500],
      ] as const) {
        store.expenses.push({
          id: store.nextId.expenses++,
          gymId,
          label,
          amount: Math.round(amount * scale),
          month,
        });
      }
    }

    if ((t.addons as readonly string[]).includes('Store')) {
      store.products.push(
        { id: store.nextId.products++, gymId, name: 'Whey Protein 1kg — Chocolate', category: 'Supplements', price: 2899, stock: 18, sold: 42, color: '#7C5CFF', active: true },
        { id: store.nextId.products++, gymId, name: 'Creatine Monohydrate 250g', category: 'Supplements', price: 1199, stock: 4, sold: 31, color: '#3B82F6', active: true },
        { id: store.nextId.products++, gymId, name: `${t.name.split(' ')[0]} Tee — Black`, category: 'Merch', price: 799, stock: 36, sold: 27, color: '#0B0D12', active: true },
        { id: store.nextId.products++, gymId, name: 'Shaker Bottle 700ml', category: 'Accessories', price: 349, stock: 52, sold: 64, color: '#F97316', active: true },
        { id: store.nextId.products++, gymId, name: '12-week Fat Loss Diet Plan', category: 'Plans', price: 1499, stock: 999, sold: 19, color: '#10B981', active: true },
      );
    }

    const autos: Omit<AutomationRecord, 'id' | 'gymId'>[] = [
      { key: 'renewal', title: 'Renewal reminders', trigger: '7, 3 and 1 day before expiry', channel: 'WhatsApp + Push', tone: 'amber', enabled: true, sentThisMonth: between(100, 320) },
      { key: 'autocharge', title: 'Auto-charge on due date', trigger: uae ? 'Saved card' : 'UPI AutoPay / saved card', channel: 'WhatsApp', tone: 'green', enabled: true, sentThisMonth: between(60, 190) },
      { key: 'failed', title: 'Failed payment retry', trigger: 'Retries for 3 days, then alerts you', channel: 'WhatsApp', tone: 'red', enabled: true, sentThisMonth: between(5, 25) },
      { key: 'welcome', title: 'Welcome new member', trigger: 'When a member is added', channel: 'WhatsApp + Push', tone: 'lime', enabled: true, sentThisMonth: between(5, 30) },
      { key: 'missyou', title: 'We miss you', trigger: 'No check-in for 7 days', channel: 'WhatsApp', tone: 'violet', enabled: true, sentThisMonth: between(10, 50) },
      { key: 'winback', title: 'Win back expired', trigger: 'Day 3, 15 and 30 after expiry', channel: 'WhatsApp', tone: 'blue', enabled: true, sentThisMonth: between(10, 40) },
      { key: 'birthday', title: 'Birthday wishes + offer', trigger: 'On member birthday', channel: 'WhatsApp', tone: 'violet', enabled: false, sentThisMonth: 0 },
      { key: 'summary', title: 'Nightly owner summary', trigger: 'Every day at 9:00 PM', channel: 'WhatsApp', tone: 'lime', enabled: true, sentThisMonth: Number(now.slice(8, 10)) },
    ];
    for (const a of autos) {
      store.automations.push({ id: store.nextId.automations++, gymId, ...a });
    }
  }

  return store;
}

export const dbStore = createSeededStore();
