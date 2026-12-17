export type Role = 'super_admin' | 'owner' | 'staff' | 'member';
export type MemberStatus = 'Active' | 'Due soon' | 'Overdue' | 'Expired' | 'Frozen';

export type Gym = {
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
  ownerName?: string;
};

export type Me = { id: number; name: string; phone: string; role: Role; gym: Gym | null; needsGym: boolean };

export type MemberCard = {
  id: number;
  name: string;
  phone: string;
  plan: string;
  status: MemberStatus;
  due: number;
  daysLeft: number;
  expires: string;
  autopay: boolean;
  trainer: string;
  goal: string;
  streak?: number;
};

export type MemberDetail = MemberCard & {
  joined: string;
  frozen: boolean;
  planId: number;
  planPrice: number;
  visitsThisMonth: number;
  streak: number;
  weights: number[];
  payments: { id: number; amount: number; method: string; status: 'Paid' | 'Failed' | 'Pending'; date: string }[];
};

export type Dashboard = {
  gym: Gym;
  collectedThisMonth: number;
  collectedDelta: number;
  activeMembers: number;
  dueThisWeek: number;
  dueCount: number;
  checkInsToday: number;
  checkInsDelta: number;
  newJoins: number;
  renewalRate: number;
  week: { day: string; label: string; count: number }[];
  revenue: { month: string; label: string; total: number }[];
  attention: MemberCard[];
  automationsOn: number;
  whatsapp: { used: number; credit: number; messages: number };
};

export type Plan = { id: number; name: string; price: number; durationDays: number; durationLabel: string; popular: boolean; members: number };

export type Payment = {
  id: number;
  amount: number;
  method: 'UPI AutoPay' | 'UPI' | 'Card' | 'Cash';
  status: 'Paid' | 'Failed' | 'Pending';
  member: string;
  memberId: number;
  plan: string;
  date: string;
};

export type PaymentsPage = { collectedThisMonth: number; pendingThisMonth: number; autopayShare: number; autopayMissing: number; payments: Payment[] };

export type Accounts = {
  month: string;
  income: number;
  membershipIncome: number;
  storeIncome: number;
  expenses: { id: number; label: string; amount: number }[];
  totalExpenses: number;
  profit: number;
  revenue: { label: string; total: number }[];
};

export type Automation = {
  id: number;
  key: string;
  title: string;
  trigger: string;
  channel: string;
  tone: 'lime' | 'violet' | 'blue' | 'amber' | 'green' | 'red';
  enabled: boolean;
  sentThisMonth: number;
};

export type Product = { id: number; name: string; category: string; price: number; stock: number; sold: number; color: string };
export type StorePage = { sales: number; orders: number; commission: number; products: Product[] };

export type TenantGym = Gym & { owner: string; ownerPhone: string; members: number; totalMembers: number; health: number; joined: string };
export type TenantDetail = TenantGym & { memberLimit: number; usage: { checkinsThisMonth: number; whatsappThisMonth: number; duesCollected: number } };

export type Overview = {
  mrr: number;
  arr: number;
  arpa: number;
  gyms: number;
  trials: number;
  pastDue: number;
  suspended: number;
  membersManaged: number;
  storeGmv: number;
  whatsappMessages: number;
  duesCollectedThisMonth: number;
  markets: { country: 'India' | 'UAE'; gyms: number; mrr: number }[];
  planMix: { plan: string; gyms: number }[];
  topGyms: TenantGym[];
  atRisk: TenantGym[];
};
