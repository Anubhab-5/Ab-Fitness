import { useNavigate } from 'react-router-dom';
import { Bell, Building2, CheckCircle2, MessageCircle, ShoppingBag, TriangleAlert, Users } from 'lucide-react';
import { colors, compactInr, radius, space } from '@/theme';
import { AreaChart, Avatar, Card, ErrorState, IconBtn, ListRow, Loading, RowView, Screen, SectionTitle, StatCard, T } from '@/components/ui';
import { Logo } from '@/components/Logo';
import { TenantCard } from '@/components/TenantCard';
import { platformMrrTrend, systemHealth } from '@/data/mock';
import { useApi } from '@/lib/useApi';
import type { Overview } from '@/lib/types';

export default function SuperOverview() {
  const navigate = useNavigate();
  const { data: o, error, loading, reload } = useApi<Overview>('/super/overview');
  if (!o && loading) return <Loading dark />;
  if (!o) return <ErrorState dark message={error ?? 'Could not load'} onRetry={reload} />;

  const trend = [...platformMrrTrend.slice(0, -1).map((v) => (v / platformMrrTrend[platformMrrTrend.length - 1]) * o.mrr), o.mrr];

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
          <IconBtn icon={Bell} dark badge onPress={() => navigate('/super/ops')} />
          <Avatar name="Uplift Admin" size={42} ring={colors.violet} />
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
            ARR run-rate {compactInr(o.arr)} · ARPA ₹{o.arpa.toLocaleString('en-IN')} · UAE shown in ₹
          </T>
          <AreaChart data={trend} height={100} id="mrr" />
        </div>
      </div>

      <RowView gap={12} wrap>
        <StatCard dark label="Gyms on Uplift" value={String(o.gyms)} icon={Building2} />
        <StatCard dark label="Members managed" value={o.membersManaged.toLocaleString('en-IN')} icon={Users} />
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
              {m.country} · {m.gyms} gyms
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
        <ListRow dark last title={`${o.atRisk.length} gyms with low health`} subtitle={o.atRisk.map((g) => g.name).join(', ') || 'None'} chevron onPress={() => navigate('/super/gyms')} />
      </Card>

      <SectionTitle title="Top gyms by revenue" action="All gyms" onAction={() => navigate('/super/gyms')} dark />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {o.topGyms.map((g) => (
          <TenantCard key={g.id} g={g} />
        ))}
      </div>

      <SectionTitle title="System" dark />
      <Card dark padded={false} style={{ paddingLeft: space.lg, paddingRight: space.lg, paddingTop: 4, paddingBottom: 4 }}>
        {systemHealth.map((s, i) => (
          <ListRow
            key={s.label}
            dark
            last={i === systemHealth.length - 1}
            left={s.ok ? <CheckCircle2 size={18} color={colors.lime} /> : <TriangleAlert size={18} color={colors.amber} />}
            title={s.label}
            right={
              <T size={14} weight="bold" color={colors.white}>
                {s.value}
              </T>
            }
          />
        ))}
      </Card>
    </Screen>
  );
}
