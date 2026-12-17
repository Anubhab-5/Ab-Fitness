import { useNavigate } from 'react-router-dom';
import { Bell, CalendarClock, MessageCircle, QrCode, Receipt, Send, TrendingUp, UserPlus, Users, Zap } from 'lucide-react';
import { colors, compactMoney, MAX_WIDTH, money, radius, space } from '@/theme';
import {
  AreaChart,
  Avatar,
  Badge,
  BarChart,
  Button,
  Card,
  Delta,
  ErrorState,
  IconBtn,
  IconTile,
  ListRow,
  Loading,
  Progress,
  Ring,
  RowView,
  SectionTitle,
  StatCard,
  T,
} from '@/components/ui';
import { fetchDashboardData } from '@/lib/firestoreApi';
import { statusTone } from '@/lib/gymMath';
import { useSession } from '@/lib/session';
import type { Dashboard as DashboardData } from '@/lib/types';
import { useQuery } from '@/lib/useQuery';

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning,' : h < 17 ? 'Good afternoon,' : 'Good evening,';
}

export default function Dashboard() {
  const navigate = useNavigate();
  const { me } = useSession();
  const gym = me?.gym ?? null;
  const { data: d, error, loading, reload } = useQuery<DashboardData>(gym ? () => fetchDashboardData(gym) : null, [gym?.id, gym?.whatsappUsed, gym?.plan]);

  if (!d && loading) return <Loading />;
  if (!d) return <ErrorState message={error ?? 'Could not load dashboard'} onRetry={() => void reload()} />;

  const cur = d.gym.currency;
  const firstName = (me?.role === 'super_admin' ? d.gym.ownerName : me?.name)?.split(' ')[0] || 'there';
  const monthName = MONTH_NAMES[new Date().getMonth()];

  return (
    <div style={{ minHeight: '100vh', backgroundColor: colors.bg, paddingBottom: 120 }}>
      <div
        style={{
          width: '100%',
          maxWidth: MAX_WIDTH,
          margin: '0 auto',
          paddingLeft: space.xl,
          paddingRight: space.xl,
          paddingTop: space.lg,
          display: 'flex',
          flexDirection: 'column',
          gap: space.lg,
        }}
      >
        {/* Greeting */}
        <RowView style={{ justifyContent: 'space-between' }}>
          <RowView gap={12}>
            <Avatar name={me?.name || d.gym.name} size={46} ring={colors.lime} />
            <div>
              <T size={13} color={colors.muted}>
                {greeting()}
              </T>
              <T size={20} weight="extrabold">
                {firstName}
              </T>
            </div>
          </RowView>
          <IconBtn icon={Bell} ariaLabel="Open automations" badge={d.attention.length > 0} onPress={() => navigate('/admin/automations')} />
        </RowView>

        {d.gym.status === 'Trial' || d.gym.status === 'Past due' ? (
          <Card
            onPress={() => navigate('/admin/settings')}
            style={{ backgroundColor: d.gym.status === 'Trial' ? colors.violetSoft : colors.amberSoft, flexDirection: 'row', alignItems: 'center', gap: 10 }}
          >
            <Zap size={18} color={d.gym.status === 'Trial' ? colors.violet : '#B45309'} />
            <T size={13} weight="semibold" color={d.gym.status === 'Trial' ? colors.violet : '#B45309'} style={{ flex: 1 }}>
              {d.gym.status === 'Trial' ? 'You’re on the free trial. Pick a plan anytime in Settings.' : 'Your Uplift payment is overdue. Update billing in Settings.'}
            </T>
          </Card>
        ) : null}

        {/* Hero */}
        <div
          style={{
            borderRadius: radius.xl,
            overflow: 'hidden',
            backgroundColor: colors.ink,
            backgroundImage: 'linear-gradient(225deg, rgba(200,255,61,0.22) 0%, rgba(124,92,255,0.12) 45%, rgba(11,13,18,0) 100%)',
          }}
        >
          <div style={{ padding: space.xl, display: 'flex', flexDirection: 'column', gap: space.md }}>
            <div>
              <T size={13} weight="medium" color={colors.faint}>
                {d.gym.name} · Collected in {monthName}
              </T>
              <RowView gap={10} style={{ marginTop: 4 }} wrap>
                <T size={34} weight="extrabold" color={colors.white} style={{ letterSpacing: -1, lineHeight: '40px' }}>
                  {money(d.collectedThisMonth, cur)}
                </T>
                <Delta value={d.collectedDelta} dark />
              </RowView>
              <T size={11} color={colors.faint}>
                vs the same days last month
              </T>
            </div>
            <AreaChart data={d.revenue.slice(0, -1).map((r) => r.total)} height={96} id="hero" />
            <T size={11} color={colors.faint}>
              Last {d.revenue.length - 1} full months
            </T>
            <RowView gap={12}>
              <div style={{ flex: 1, backgroundColor: 'rgba(255,255,255,0.06)', borderRadius: radius.md, padding: 12, display: 'flex', flexDirection: 'column', gap: 2 }}>
                <T size={12} color={colors.faint}>
                  Due & overdue
                </T>
                <T size={17} weight="extrabold" color={colors.white}>
                  {compactMoney(d.dueThisWeek, cur)}
                </T>
                <T size={11} color={colors.lime} weight="semibold">
                  {d.dueCount} members · reminders on
                </T>
              </div>
              <div style={{ flex: 1, backgroundColor: 'rgba(255,255,255,0.06)', borderRadius: radius.md, padding: 12, display: 'flex', flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Ring value={d.renewalRate} size={52} stroke={7}>
                  <T size={12} weight="extrabold" color={colors.white}>
                    {Math.round(d.renewalRate * 100)}%
                  </T>
                </Ring>
                <div style={{ flex: 1 }}>
                  <T size={12} color={colors.faint}>
                    Renewal rate
                  </T>
                  <T size={11} color={colors.white} weight="semibold">
                    Last 90 days
                  </T>
                </div>
              </div>
            </RowView>
          </div>
        </div>

        {/* Quick actions */}
        <RowView style={{ justifyContent: 'space-between' }}>
          {[
            { icon: UserPlus, label: 'Add member', href: '/admin/add-member' },
            { icon: QrCode, label: 'Check-in', href: '/admin/checkin' },
            { icon: Receipt, label: 'Payments', href: '/admin/payments' },
            { icon: Send, label: 'Automate', href: '/admin/automations' },
          ].map(({ icon: Icon, label, href }) => (
            <button
              key={label}
              type="button"
              onClick={() => navigate(href)}
              className="cursor-pointer bg-transparent border-none flex flex-col items-center gap-1.5 flex-1 hover:opacity-80"
            >
              <div
                style={{
                  width: 58,
                  height: 58,
                  borderRadius: 20,
                  backgroundColor: colors.card,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  border: `1px solid ${colors.line}`,
                }}
              >
                <Icon size={24} color={colors.ink} strokeWidth={2.2} />
              </div>
              <T size={12} weight="semibold">
                {label}
              </T>
            </button>
          ))}
        </RowView>

        {/* KPIs */}
        <RowView gap={12} wrap>
          <StatCard label="Active members" value={String(d.activeMembers)} icon={Users} tone="violet" />
          <StatCard label="Check-ins today" value={String(d.checkInsToday)} delta={d.checkInsDelta} icon={CalendarClock} tone="blue" />
        </RowView>
        <RowView gap={12} wrap>
          <StatCard label="New joins this month" value={String(d.newJoins)} icon={TrendingUp} tone="lime" />
          <StatCard label="WhatsApp sent this month" value={d.whatsapp.messages.toLocaleString('en-IN')} icon={MessageCircle} tone="green" />
        </RowView>

        {/* Check-ins chart */}
        <Card style={{ gap: space.md }}>
          <RowView style={{ justifyContent: 'space-between' }}>
            <T size={16} weight="extrabold">
              Check-ins, last 7 days
            </T>
            <Badge label={`${d.week.reduce((a, w) => a + w.count, 0)} total`} tone="lime" />
          </RowView>
          <BarChart data={d.week.map((w) => w.count)} labels={d.week.map((w) => w.label)} />
        </Card>

        {/* Needs attention */}
        <SectionTitle title="Needs attention" action="See all" onAction={() => navigate('/admin/members')} />
        <Card padded={false} style={{ paddingLeft: space.lg, paddingRight: space.lg, paddingTop: 4, paddingBottom: 4 }}>
          {d.attention.length === 0 ? (
            <T color={colors.muted} style={{ paddingTop: 16, paddingBottom: 16 }} align="center">
              Nobody is due right now.
            </T>
          ) : (
            d.attention.map((m, i) => (
              <ListRow
                key={m.id}
                last={i === d.attention.length - 1}
                left={<Avatar name={m.name} size={40} />}
                title={m.name}
                subtitle={`${m.plan} · ${m.daysLeft < 0 ? 'expired' : 'expires'} ${m.expires}`}
                onPress={() => navigate(`/admin/member/${m.id}`)}
                right={
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4 }}>
                    <T size={14} weight="extrabold">
                      {money(m.due, cur)}
                    </T>
                    <Badge label={m.status} tone={statusTone[m.status]} small />
                  </div>
                }
              />
            ))
          )}
        </Card>

        {/* Autopilot */}
        <Card dark style={{ gap: space.md }}>
          <RowView gap={12}>
            <IconTile icon={Zap} tone="lime" />
            <div style={{ flex: 1 }}>
              <T size={16} weight="extrabold" color={colors.white}>
                Autopilot is running
              </T>
              <T size={12} color={colors.faint}>
                {d.automationsOn} automations active
              </T>
            </div>
          </RowView>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <RowView style={{ justifyContent: 'space-between' }}>
              <T size={12} color={colors.faint}>
                WhatsApp credit used
              </T>
              <T size={12} weight="bold" color={colors.white}>
                {money(d.whatsapp.used, 'INR')} / {money(d.whatsapp.credit, 'INR')}
              </T>
            </RowView>
            <Progress value={d.whatsapp.credit ? d.whatsapp.used / d.whatsapp.credit : 0} color={colors.lime} track={colors.ink3} />
          </div>
          <Button label="Manage automations" small onPress={() => navigate('/admin/automations')} />
        </Card>
      </div>
    </div>
  );
}
