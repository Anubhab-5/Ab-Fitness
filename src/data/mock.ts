export const statusTone = {
  Active: 'green',
  'Due soon': 'amber',
  Overdue: 'red',
  Expired: 'neutral',
  Frozen: 'blue',
} as const;

export type Post = {
  id: string;
  title: string;
  type: 'Reel' | 'Post' | 'Story';
  date: string;
  status: 'Scheduled' | 'Needs approval' | 'Editing' | 'Posted';
  views?: number;
};

export const posts: Post[] = [
  { id: 's1', title: 'Leg day transformation — Kabir', type: 'Reel', date: 'Today, 7:00 PM', status: 'Scheduled' },
  { id: 's2', title: 'New year offer: 3 + 1 months', type: 'Post', date: 'Sat, 6:30 PM', status: 'Needs approval' },
  { id: 's3', title: 'Trainer tips: deadlift form', type: 'Reel', date: 'Mon, 7:00 PM', status: 'Editing' },
  { id: 's4', title: 'Morning batch energy', type: 'Reel', date: 'Tue', status: 'Posted', views: 18400 },
  { id: 's5', title: 'Member of the month', type: 'Post', date: 'Sun', status: 'Posted', views: 6200 },
];

export const socialStats = { followers: 8420, followersDelta: 4.8, reach: 61200, reachDelta: 22.5, reelsThisMonth: 9, reelsQuota: 12 };

export const platform = {
  mrr: 1842000,
  mrrDelta: 14.2,
  gyms: 214,
  gymsDelta: 9.1,
  membersManaged: 58210,
  gmv: 1260000,
  churn: 0.021,
  trials: 17,
  pastDue: 6,
  arpa: 8607,
};

export const platformMrrTrend = [6.1, 7.4, 8.9, 10.2, 11.8, 13.1, 14.6, 16.1, 18.42];
export const platformMonths = ['Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const revenueMix = [
  { label: 'Subscriptions', value: 812000, color: '#C8FF3D' },
  { label: 'Social service', value: 604000, color: '#7C5CFF' },
  { label: 'Uplift Pay fees', value: 188000, color: '#3B82F6' },
  { label: 'Marketplace commission', value: 142000, color: '#F97316' },
  { label: 'WhatsApp top-ups', value: 96000, color: '#25D366' },
];

export const planMix = [
  { plan: 'Starter', gyms: 104 },
  { plan: 'Growth', gyms: 82 },
  { plan: 'Pro', gyms: 28 },
];

export const editorQueue = [
  { id: 'e1', gym: 'Burn Box Studio', title: 'HIIT class montage', due: 'Today 5 PM', editor: 'Ayesha', stage: 'Editing' },
  { id: 'e2', gym: 'CrossCore Box', title: 'Member PR compilation', due: 'Today 8 PM', editor: 'AI', stage: 'AI draft ready' },
  { id: 'e3', gym: 'Iron Pulse Fitness', title: 'New year offer', due: 'Sat', editor: 'Ravi', stage: 'Awaiting gym' },
  { id: 'e4', gym: 'FitHer Ladies Gym', title: 'Ladies batch intro (Arabic captions)', due: 'Sun', editor: 'Ayesha', stage: 'Raw uploaded' },
];

export const systemHealth = [
  { label: 'API uptime (30d)', value: '99.97%', ok: true },
  { label: 'WhatsApp delivery rate', value: '98.4%', ok: true },
  { label: 'Automation jobs today', value: '41,280', ok: true },
  { label: 'Failed jobs', value: '37', ok: false },
  { label: 'Instagram posts today', value: '96 / 97', ok: true },
];

export const whatsappUsage = { messages: 412800, metaCost: 152000, billedToGyms: 214000 };
