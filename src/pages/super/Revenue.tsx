import { useState } from 'react';
import { colors, compactInr, inr, space } from '@/theme';
import { BarChart, Card, Progress, RowView, Screen, SectionTitle, Segmented, T } from '@/components/ui';
import { planMix, platform, platformMonths, platformMrrTrend, revenueMix, whatsappUsage } from '@/data/mock';

const RANGE = ['6M', '9M', 'YTD'] as const;

export default function Revenue() {
  const [range, setRange] = useState<(typeof RANGE)[number]>('9M');
  const n = range === '6M' ? 6 : 9;
  const total = revenueMix.reduce((a, r) => a + r.value, 0);
  const gymsTotal = planMix.reduce((a, p) => a + p.gyms, 0);
  const waMargin = whatsappUsage.billedToGyms - whatsappUsage.metaCost;

  return (
    <Screen dark>
      <T size={26} weight="extrabold" color={colors.white}>
        Revenue
      </T>

      <Card dark style={{ gap: space.md }}>
        <RowView style={{ justifyContent: 'space-between' }}>
          <div>
            <T size={13} color={colors.faint}>
              MRR growth (₹ lakh)
            </T>
            <T size={24} weight="extrabold" color={colors.white}>
              {compactInr(platform.mrr)}
            </T>
          </div>
          <div style={{ width: 150 }}>
            <Segmented options={RANGE} value={range} onChange={setRange} dark />
          </div>
        </RowView>
        <BarChart data={platformMrrTrend.slice(-n)} labels={platformMonths.slice(-n)} dark highlight={colors.violet} />
      </Card>

      <SectionTitle title="Where the money comes from" dark />
      <Card dark style={{ gap: 14 }}>
        <div style={{ display: 'flex', flexDirection: 'row', height: 14, borderRadius: 7, overflow: 'hidden' }}>
          {revenueMix.map((r) => (
            <div key={r.label} style={{ flex: r.value, backgroundColor: r.color }} />
          ))}
        </div>
        {revenueMix.map((r) => (
          <RowView key={r.label} style={{ justifyContent: 'space-between' }}>
            <RowView gap={10}>
              <div style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: r.color }} />
              <T size={14} color={colors.white} weight="semibold">
                {r.label}
              </T>
            </RowView>
            <RowView gap={10}>
              <T size={12} color={colors.faint}>
                {Math.round((r.value / total) * 100)}%
              </T>
              <T size={14} color={colors.white} weight="bold" style={{ minWidth: 70, textAlign: 'right' }}>
                {compactInr(r.value)}
              </T>
            </RowView>
          </RowView>
        ))}
      </Card>

      <SectionTitle title="Plan mix" dark />
      <Card dark style={{ gap: 14 }}>
        {planMix.map((p, i) => (
          <div key={p.plan} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <RowView style={{ justifyContent: 'space-between' }}>
              <T size={14} color={colors.white} weight="semibold">
                {p.plan}
              </T>
              <T size={13} color={colors.faint}>
                {p.gyms} gyms
              </T>
            </RowView>
            <Progress value={p.gyms / gymsTotal} color={[colors.blue, colors.lime, colors.violet][i]} track={colors.ink3} />
          </div>
        ))}
      </Card>

      <SectionTitle title="WhatsApp pass-through" dark />
      <Card dark style={{ gap: 10 }}>
        <RowView style={{ justifyContent: 'space-between' }}>
          <T color={colors.faint}>Messages sent (Dec)</T>
          <T weight="bold" color={colors.white}>
            {whatsappUsage.messages.toLocaleString('en-IN')}
          </T>
        </RowView>
        <RowView style={{ justifyContent: 'space-between' }}>
          <T color={colors.faint}>Paid to Meta</T>
          <T weight="bold" color={colors.white}>
            {inr(whatsappUsage.metaCost)}
          </T>
        </RowView>
        <RowView style={{ justifyContent: 'space-between' }}>
          <T color={colors.faint}>Billed to gyms</T>
          <T weight="bold" color={colors.white}>
            {inr(whatsappUsage.billedToGyms)}
          </T>
        </RowView>
        <RowView style={{ justifyContent: 'space-between' }}>
          <T weight="bold" color={colors.white}>
            Margin
          </T>
          <T weight="extrabold" color={colors.lime}>
            {inr(waMargin)} · {Math.round((waMargin / whatsappUsage.billedToGyms) * 100)}%
          </T>
        </RowView>
      </Card>
    </Screen>
  );
}
