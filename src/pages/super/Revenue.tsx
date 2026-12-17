import { useState } from 'react';
import { colors, compactInr, space } from '@/theme';
import { BarChart, Card, ErrorState, Loading, Progress, RowView, Screen, SectionTitle, Segmented, T } from '@/components/ui';
import { fetchSuperOverview } from '@/lib/firestoreApi';
import { useQuery } from '@/lib/useQuery';
import type { Overview } from '@/lib/types';

const RANGE = ['3M', '6M'] as const;

export default function Revenue() {
  const [range, setRange] = useState<(typeof RANGE)[number]>('6M');
  const { data: o, error, loading, reload } = useQuery<Overview>(fetchSuperOverview, []);

  if (!o && loading) return <Loading dark />;
  if (!o) return <ErrorState dark message={error ?? 'Could not load revenue'} onRetry={() => void reload()} />;

  const n = range === '3M' ? 3 : 6;
  const slice = o.mrrTrend.slice(-n);
  const totalMix = o.revenueMix.reduce((a, r) => a + r.value, 0);
  const gymsTotal = o.planMix.reduce((a, p) => a + p.gyms, 0);

  return (
    <Screen dark>
      <T size={26} weight="extrabold" color={colors.white}>
        Revenue
      </T>

      <Card dark style={{ gap: space.md }}>
        <RowView style={{ justifyContent: 'space-between' }}>
          <div>
            <T size={13} color={colors.faint}>
              Monthly recurring revenue
            </T>
            <T size={24} weight="extrabold" color={colors.white}>
              {compactInr(o.mrr)}
            </T>
          </div>
          <div style={{ width: 120 }}>
            <Segmented options={RANGE} value={range} onChange={setRange} dark />
          </div>
        </RowView>
        <BarChart data={slice.map((m) => m.total)} labels={slice.map((m) => m.label)} dark highlight={colors.violet} />
      </Card>

      <SectionTitle title="Revenue mix" dark />
      <Card dark style={{ gap: 14 }}>
        <div style={{ display: 'flex', flexDirection: 'row', height: 14, borderRadius: 7, overflow: 'hidden', backgroundColor: colors.ink3 }}>
          {totalMix > 0
            ? o.revenueMix.map((r) => <div key={r.label} style={{ flex: Math.max(1, r.value), backgroundColor: r.color }} />)
            : null}
        </div>
        {o.revenueMix.map((r) => (
          <RowView key={r.label} style={{ justifyContent: 'space-between' }}>
            <RowView gap={10}>
              <div style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: r.color }} />
              <T size={14} color={colors.white} weight="semibold">
                {r.label}
              </T>
            </RowView>
            <RowView gap={10}>
              <T size={12} color={colors.faint}>
                {totalMix > 0 ? Math.round((r.value / totalMix) * 100) : 0}%
              </T>
              <T size={14} color={colors.white} weight="bold" style={{ minWidth: 70, textAlign: 'right' }}>
                {compactInr(r.value)}
              </T>
            </RowView>
          </RowView>
        ))}
      </Card>

      <SectionTitle title="Plan distribution" dark />
      <Card dark style={{ gap: 14 }}>
        {o.planMix.map((p, i) => (
          <div key={p.plan} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <RowView style={{ justifyContent: 'space-between' }}>
              <T size={14} color={colors.white} weight="semibold">
                {p.plan}
              </T>
              <T size={13} color={colors.faint}>
                {p.gyms} gym{p.gyms === 1 ? '' : 's'}
              </T>
            </RowView>
            <Progress value={gymsTotal > 0 ? p.gyms / gymsTotal : 0} color={[colors.blue, colors.lime, colors.violet][i % 3]} track={colors.ink3} />
          </div>
        ))}
      </Card>

      <SectionTitle title="Platform volume" dark />
      <Card dark style={{ gap: 10 }}>
        <RowView style={{ justifyContent: 'space-between' }}>
          <T color={colors.faint}>Member dues collected (this month)</T>
          <T weight="bold" color={colors.white}>
            {compactInr(o.duesCollectedThisMonth)}
          </T>
        </RowView>
        <RowView style={{ justifyContent: 'space-between' }}>
          <T color={colors.faint}>Store GMV (all time)</T>
          <T weight="bold" color={colors.white}>
            {compactInr(o.storeGmv)}
          </T>
        </RowView>
        <RowView style={{ justifyContent: 'space-between' }}>
          <T color={colors.faint}>WhatsApp messages logged (this month)</T>
          <T weight="extrabold" color={colors.lime}>
            {o.whatsappMessages.toLocaleString('en-IN')}
          </T>
        </RowView>
      </Card>
    </Screen>
  );
}
