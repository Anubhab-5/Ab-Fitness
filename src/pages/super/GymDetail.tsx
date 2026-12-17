import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Ban, CheckCircle2, LogIn, MessageCircle, Receipt } from 'lucide-react';
import { colors, fontWeights, inr, money, radius, space } from '@/theme';
import { Avatar, Badge, Button, Card, ErrorState, IconTile, ListRow, Loading, Notice, PageHeader, Progress, Ring, RowView, Screen, SectionTitle, T } from '@/components/ui';
import { flag, healthColor, tenantStatusTone } from '@/components/TenantCard';
import { api } from '@/lib/api';
import { useApi } from '@/lib/useApi';
import { useSession } from '@/lib/session';
import type { TenantDetail } from '@/lib/types';

export default function GymDetail() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { actAsGym } = useSession();
  const { data: g, error, loading, reload, setData } = useApi<TenantDetail>(`/super/gyms/${id}`);
  const [msg, setMsg] = useState<string | null>(null);
  if (!g && loading) return <Loading dark />;
  if (!g) return <ErrorState dark message={error ?? 'Could not load'} onRetry={reload} />;
  const limit = g.memberLimit;

  async function setStatus(status: TenantDetail['status']) {
    setMsg(null);
    try {
      setData(await api<TenantDetail>(`/super/gyms/${g!.id}`, { method: 'PATCH', body: { status } }));
    } catch (e) {
      setMsg((e as Error).message);
    }
  }

  function openAsGym() {
    actAsGym(g!);
    navigate('/admin');
  }

  return (
    <Screen dark>
      <PageHeader title={g.name} subtitle={`${flag(g.country)} ${g.city} · since ${g.joined}`} dark />

      <Card dark style={{ gap: space.md }}>
        <RowView gap={14}>
          <Avatar name={g.name} size={60} ring={colors.violet} />
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4 }}>
            <T size={18} weight="extrabold" color={colors.white}>
              {g.owner || 'No owner yet'}
            </T>
            <RowView gap={6}>
              <Badge label={g.status} tone={tenantStatusTone[g.status]} small />
              <Badge label={`${g.plan} plan`} tone="violet" small />
            </RowView>
          </div>
          <Ring value={g.health} size={64} stroke={8} color={healthColor(g.health)}>
            <T size={14} weight="extrabold" color={colors.white}>
              {Math.round(g.health * 100)}
            </T>
          </Ring>
        </RowView>
        <RowView gap={10}>
          {[
            { k: 'MRR', v: inr(g.mrr) },
            { k: 'Members', v: String(g.members) },
            { k: 'Add-ons', v: String(g.addons.length) },
          ].map((s) => (
            <div key={s.k} style={{ flex: 1, backgroundColor: colors.ink3, borderRadius: 14, padding: 12, display: 'flex', flexDirection: 'column', gap: 2 }}>
              <T size={16} weight="extrabold" color={colors.white}>
                {s.v}
              </T>
              <T size={11} color={colors.faint}>
                {s.k}
              </T>
            </div>
          ))}
        </RowView>
        {limit ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <RowView style={{ justifyContent: 'space-between' }}>
              <T size={12} color={colors.faint}>
                Member limit
              </T>
              <T size={12} weight="bold" color={colors.white}>
                {g.members} / {limit}
              </T>
            </RowView>
            <Progress value={g.members / limit} color={g.members / limit > 0.8 ? colors.amber : colors.violet} track={colors.ink3} />
            {g.members / limit > 0.8 ? (
              <T size={12} color={colors.amber} weight="semibold">
                Close to limit — good upsell to the next plan
              </T>
            ) : null}
          </div>
        ) : null}
      </Card>

      <RowView gap={10} wrap>
        <Button label="Open as gym" icon={LogIn} small variant="violet" onPress={openAsGym} />
        {g.ownerPhone ? (
          <a
            href={`https://wa.me/${g.ownerPhone.replace(/\D/g, '')}`}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              backgroundColor: 'transparent',
              border: `1.5px solid ${colors.inkLine}`,
              borderRadius: radius.pill,
              padding: '8px 14px',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              textDecoration: 'none',
              color: colors.white,
              fontWeight: fontWeights.bold,
              fontSize: 13,
            }}
          >
            <MessageCircle size={15} color={colors.white} strokeWidth={2.4} />
            WhatsApp owner
          </a>
        ) : null}
      </RowView>

      <SectionTitle title="Usage this month" dark />
      <Card dark padded={false} style={{ paddingLeft: space.lg, paddingRight: space.lg, paddingTop: 4, paddingBottom: 4 }}>
        <ListRow
          dark
          title="WhatsApp messages"
          right={
            <T weight="bold" color={colors.white}>
              {g.usage.whatsappThisMonth.toLocaleString('en-IN')}
            </T>
          }
        />
        <ListRow
          dark
          title="Check-ins"
          right={
            <T weight="bold" color={colors.white}>
              {g.usage.checkinsThisMonth.toLocaleString('en-IN')}
            </T>
          }
        />
        <ListRow
          dark
          last
          title="Member dues collected"
          right={
            <T weight="bold" color={colors.white}>
              {money(g.usage.duesCollected, g.currency)}
            </T>
          }
        />
      </Card>

      <SectionTitle title="Billing" dark />
      <Card dark padded={false} style={{ paddingLeft: space.lg, paddingRight: space.lg, paddingTop: 4, paddingBottom: 4 }}>
        {['Dec 2026', 'Nov 2026', 'Oct 2026'].map((m, i) => (
          <ListRow
            key={m}
            dark
            last={i === 2}
            left={<IconTile icon={Receipt} tone="dark" size={36} />}
            title={`Invoice · ${m}`}
            subtitle={inr(g.mrr)}
            right={<Badge label={i === 0 && g.status === 'Past due' ? 'Unpaid' : 'Paid'} tone={i === 0 && g.status === 'Past due' ? 'amber' : 'green'} small />}
          />
        ))}
      </Card>

      {msg ? <Notice text={msg} /> : null}
      {g.status === 'Suspended' ? (
        <Button label="Reactivate gym" icon={CheckCircle2} variant="primary" full onPress={() => void setStatus('Active')} />
      ) : (
        <Button label="Suspend gym" icon={Ban} variant="outlineDark" full onPress={() => void setStatus('Suspended')} />
      )}
    </Screen>
  );
}
