import { useNavigate } from 'react-router-dom';
import { Bell, Building2, CheckCircle2, MessageCircle, Plus, ShoppingBag, TriangleAlert, Users } from 'lucide-react';
import { colors, compactInr, radius, space } from '@/theme';
import { AreaChart, Avatar, Button, Card, ErrorState, IconBtn, ListRow, Loading, RowView, Screen, SectionTitle, StatCard, T } from '@/components/ui';
import { Logo } from '@/components/Logo';
import { TenantCard } from '@/components/TenantCard';
import { fetchSuperOverview } from '@/lib/firestoreApi';
import { useSession } from '@/lib/session';
import { useQuery } from '@/lib/useQuery';
import type { Overview } from '@/lib/types';

export default function SuperOverview() {
  const navigate = useNavigate();
  const { me } = useSession();
  const { data: o, error, loading, reload } = useQuery<Overview>(fetchSuperOverview, []);

  if (!o && loading) return <Loading dark />;
  if (!o) return <ErrorState dark message={error ?? 'Could not load overview'} onRetry={() => void reload()} />;

  const trend = o.mrrTrend.map((m) => m.total);

  return (
    <Screen dark>
      <RowView style={{ justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <Logo size={28} />
          <T size={12} color={colors.faint} weight="semibold">
            HQ · Super admin
          </T>
        </div>
        <RowView gap={10}>
          <IconBtn icon={Plus} ariaLabel="Create gym" dark onPress={() => navigate('/onboarding')} />
          <IconBtn icon={Bell} ariaLabel="Open operations queue" dark badge={o.pastDue > 0} onPress={() => navigate('/super/ops')} />
          <Avatar name={me?.name || 'Uplift Admin'} size={42} ring={colors.violet} />
        </RowView>
      </RowView>

      <div style={{ borderRadius: radius.xl, overflow: 'hidden', border: `1px solid ${colors.inkLine}` }}>
        <div
          style={{
            background: 'linear-gradient(135deg, #2B1D5C 0%, #151821 100%)',
            padding: space.xl,
            display: 'flex',
            flexDirection: 'column',
            gap: space.md,
          }}
        >
          <T size={13} color={colors.faint} weight="medium">
            Monthly recurring revenue
          </T>
          <RowView gap={10}>
            <T size={36} weight="extrabold" color={colors.white} style={{ letterSpacing: -1, lineHeight: '42px' }}>
              {compactInr(o.mrr)}
            </T>
          </RowView>
          <T size={12} color={colors.faint}>
            ARR run-rate {compactInr(o.arr)} · ARPA ₹{o.arpa.toLocaleString('en-IN')} · {o.gyms} gym{o.gyms === 1 ? '' : 's'}
          </T>
          <AreaChart data={trend} height={100} id="mrr" />
        </div>
      </div>

      <RowView gap={12} wrap>
        <StatCard dark label="Gyms on Uplift" value={String(o.gyms)} icon={Building2} />
        <StatCard dark label="Active members" value={o.membersManaged.toLocaleString('en-IN')} icon={Users} />
      </RowView>
      <RowView gap={12} wrap>
        <StatCard dark label="Store GMV, all time" value={compactInr(o.storeGmv)} icon={ShoppingBag} />
        <StatCard dark label="WhatsApp sent this month" value={o.whatsappMessages.toLocaleString('en-IN')} icon={MessageCircle} />
      </RowView>

      <SectionTitle title="Markets" dark />
      <RowView gap={12}>
        {o.markets.map((m) => (
          <Card dark key={m.country} style={{ flex: 1, gap: 6 }}>
            <T size={22}>{m.country === 'India' ? '🇮🇳' : '🇦🇪'}</T>
            <T size={18} weight="extrabold" color={colors.white}>
              {compactInr(m.mrr)}
            </T>
            <T size={12} color={colors.faint}>
              {m.country} · {m.gyms} gym{m.gyms === 1 ? '' : 's'}
            </T>
          </Card>
        ))}
      </RowView>

      <Card dark style={{ gap: 10, borderColor: '#5C4300' }}>
        <RowView gap={10}>
          <TriangleAlert size={18} color={colors.amber} />
          <T size={15} weight="extrabold" color={colors.white}>
            Needs action
          </T>
        </RowView>
        <ListRow dark title={`${o.pastDue} gym${o.pastDue === 1 ? '' : 's'} past due`} subtitle="Payment to Uplift is overdue" chevron onPress={() => navigate('/super/gyms')} />
        <ListRow dark title={`${o.trials} on free trial`} subtitle="Follow up before the trial ends" chevron onPress={() => navigate('/super/gyms')} />
        <ListRow
          dark
          last
          title={`${o.atRisk.length} gym${o.atRisk.length === 1 ? '' : 's'} with low health`}
          subtitle={o.atRisk.map((g) => g.name).join(', ') || 'None'}
          chevron
          onPress={() => navigate('/super/gyms')}
        />
      </Card>

      <SectionTitle title="Top gyms by revenue" action="All gyms" onAction={() => navigate('/super/gyms')} dark />
      {o.topGyms.length === 0 ? (
        <Card dark style={{ gap: 12, alignItems: 'center', textAlign: 'center' }}>
          <Building2 size={28} color={colors.faint} />
          <T size={16} weight="bold" color={colors.white} align="center">
            No gyms on Uplift yet
          </T>
          <T size={13} color={colors.faint} align="center">
            Create your first gym workspace to track revenue, members, and store activity here.
          </T>
          <Button label="Create a gym" icon={Plus} small onPress={() => navigate('/onboarding')} />
        </Card>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {o.topGyms.map((g) => (
            <TenantCard key={g.id} g={g} />
          ))}
        </div>
      )}

      <SectionTitle title="Platform status" dark />
      <Card dark padded={false} style={{ paddingLeft: space.lg, paddingRight: space.lg, paddingTop: 4, paddingBottom: 4 }}>
        <ListRow
          dark
          left={<CheckCircle2 size={18} color={colors.lime} />}
          title="Cloud Firestore"
          right={<T size={14} weight="bold" color={colors.white}>Connected</T>}
        />
        <ListRow
          dark
          left={<CheckCircle2 size={18} color={colors.lime} />}
          title="Member dues collected (month)"
          right={<T size={14} weight="bold" color={colors.white}>{compactInr(o.duesCollectedThisMonth)}</T>}
        />
        <ListRow
          dark
          last
          left={o.pastDue + o.suspended > 0 ? <TriangleAlert size={18} color={colors.amber} /> : <CheckCircle2 size={18} color={colors.lime} />}
          title="Gyms needing billing attention"
          right={
            <T size={14} weight="bold" color={colors.white}>
              {o.pastDue + o.suspended}
            </T>
          }
        />
      </Card>
    </Screen>
  );
}
