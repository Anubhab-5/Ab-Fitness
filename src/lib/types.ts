export type Role = 'super_admin' | 'owner' | 'staff';
export type PayMethod = 'UPI AutoPay' | 'UPI' | 'Card' | 'Cash';
export type MemberStatus = 'Active' | 'Due soon' | 'Overdue' | 'Expired' | 'Frozen';
export type Language = 'English' | 'العربية' | 'हिंदी';

export type Gym = {
  id: string;
  ownerUid: string;
  ownerName: string;
  name: string;
  city: string;
  branch: string;
  gstin?: string;
  country: 'India' | 'UAE';
  currency: 'INR' | 'AED';
  plan: 'Starter' | 'Growth' | 'Pro';
  status: 'Active' | 'Trial' | 'Past due' | 'Suspended';
  addons: string[];
  mrr: number;
  whatsappCredit: number;
  whatsappUsed: number;
  instagramHandle: string | null;
  language: Language;
  createdAt: string;
};

export type Me = {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: Role;
  gym: Gym | null;
  needsGym: boolean;
};

export type PlanRecord = {
  id: string;
  gymId: string;
  name: string;
  price: number;
  durationDays: number;
  durationLabel: string;
  popular: boolean;
  active: boolean;
};

export type Plan = PlanRecord & {
  members: number;
};

export type MemberRecord = {
  id: string;
  gymId: string;
  name: string;
  phone: string;
  planId: string;
  joinedAt: string;
  expiresAt: string;
  frozen: boolean;
  autopay: boolean;
  trainer: string;
  goal: string;
};

export type MemberCard = {
  id: string;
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

export type PaymentRecord = {
  id: string;
  gymId: string;
  memberId: string;
  memberName: string;
  planId: string | null;
  planName: string;
  amount: number;
  method: PayMethod;
  status: 'Paid' | 'Failed' | 'Pending';
  paidAt: string;
};

export type CheckinRecord = {
  id: string;
  gymId: string;
  memberId: string;
  memberName: string;
  at: string;
};

export type WeightLogRecord = {
  id: string;
  gymId: string;
  memberId: string;
  weightKg: number;
  loggedAt: string;
};

export type ExpenseRecord = {
  id: string;
  gymId: string;
  label: string;
  amount: number;
  month: string;
};

export type MemberDetail = MemberCard & {
  joined: string;
  frozen: boolean;
  planId: string;
  planPrice: number;
  visitsThisMonth: number;
  streak: number;
  weights: WeightLogRecord[];
  payments: { id: string; amount: number; method: PayMethod; status: 'Paid' | 'Failed' | 'Pending'; date: string }[];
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

export type Payment = {
  id: string;
  amount: number;
  method: PayMethod;
  status: 'Paid' | 'Failed' | 'Pending';
  member: string;
  memberId: string;
  plan: string;
  date: string;
};

export type PaymentsPage = {
  collectedThisMonth: number;
  pendingThisMonth: number;
  autopayShare: number;
  autopayMissing: number;
  payments: Payment[];
};

export type Accounts = {
  month: string;
  income: number;
  membershipIncome: number;
  storeIncome: number;
  expenses: ExpenseRecord[];
  totalExpenses: number;
  profit: number;
  revenue: { month: string; label: string; total: number }[];
};

export type Automation = {
  id: string;
  gymId: string;
  key: string;
  title: string;
  trigger: string;
  channel: string;
  tone: 'lime' | 'violet' | 'blue' | 'amber' | 'green' | 'red';
  enabled: boolean;
  sentThisMonth: number;
};

export type Product = {
  id: string;
  gymId: string;
  name: string;
  category: string;
  price: number;
  stock: number;
  sold: number;
  color: string;
  active: boolean;
};

export type StoreOrder = {
  id: string;
  gymId: string;
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  totalAmount: number;
  soldAt: string;
};

export type StorePage = {
  sales: number;
  orders: number;
  commission: number;
  products: Product[];
  recentOrders: StoreOrder[];
};

export type SocialPost = {
  id: string;
  gymId: string;
  gymName: string;
  title: string;
  caption: string;
  type: 'Reel' | 'Post' | 'Story';
  scheduledDate: string;
  status: 'Scheduled' | 'Needs approval' | 'Editing' | 'Posted';
  views: number;
};

export type StaffMember = {
  id: string;
  gymId: string;
  name: string;
  roleTitle: 'Manager' | 'Front desk' | 'Trainer';
  email: string;
  active: boolean;
};

export type PlatformConfig = {
  socialAuto: boolean;
  arabic: boolean;
  marketplace: boolean;
  whiteLabel: boolean;
};

export type TenantGym = Gym & {
  owner: string;
  members: number;
  totalMembers: number;
  health: number;
  joined: string;
};

export type TenantDetail = TenantGym & {
  memberLimit: number;
  usage: { checkinsThisMonth: number; whatsappThisMonth: number; duesCollected: number };
};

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
  mrrTrend: { label: string; total: number }[];
  revenueMix: { label: string; value: number; color: string }[];
  topGyms: TenantGym[];
  atRisk: TenantGym[];
};
