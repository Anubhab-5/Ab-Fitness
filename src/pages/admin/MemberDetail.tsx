import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { CalendarDays, Flame, MessageCircle, Pause, Phone, Play, Receipt, Target, Zap } from 'lucide-react';
import { colors, fontWeights, money, radius, space } from '@/theme';
import { AreaChart, Avatar, Badge, Button, Card, ErrorState, IconTile, ListRow, Loading, Notice, PageHeader, RowView, Screen, SectionTitle, T, Toggle } from '@/components/ui';
import { statusTone } from '@/data/mock';
import { api } from '@/lib/api';
import { useApi } from '@/lib/useApi';
import { useSession } from '@/lib/session';
import type { MemberDetail as Member } from '@/lib/types';

export default function MemberDetail() {
  const { id } = useParams<{ id: string }>();
  const { me } = useSession();
  const { data: m, error, loading, reload, setData } = useApi<Member>(`/gym/members/${id}`);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; tone: 'green' | 'red' } | null>(null);
  const cur = me?.gym?.currency ?? 'INR';

  if (!m && loading) return <Loading />;
  if (!m) return <ErrorState message={error ?? 'Could not load'} onRetry={reload} />;

  async function act(fn: () => Promise<Member>, ok: string) {
    setBusy(true);
    setMsg(null);
    try {
      setData(await fn());
      setMsg({ text: ok, tone: 'green' });
    } catch (e) {
      setMsg({ text: (e as Error).message, tone: 'red' });
    } finally {
      setBusy(false);
    }
  }

  const renew = () => act(() => api<Member>(`/gym/members/${m.id}/renew`, { method: 'POST', body: { method: 'Cash' } }), `Renewed. Paid ${money(m.planPrice, cur)} in cash.`);
  const patch = (body: Partial<Pick<Member, 'frozen' | 'autopay'>>, ok: string) => act(() => api<Member>(`/gym/members/${m.id}`, { method: 'PATCH', body }), ok);
  const checkIn = async () => {
    setBusy(true);
    setMsg(null);
    try {
      await api(`/gym/checkins`, { method: 'POST', body: { memberId: m.id } });
      setMsg({ text: `${m.name} checked in`, tone: 'green' });
      void reload();
    } catch (e) {
      setMsg({ text: (e as Error).message, tone: 'red' });
    } finally {
      setBusy(false);
    }
  };

  const w = m.weights;
  const change = w.length > 1 ? +(w[w.length - 1] - w[0]).toFixed(1) : 0;
  const wantsGain = m.goal === 'Muscle gain' || m.goal === 'Strength';
  const digits = m.phone.replace(/\D/g, '');

  return (
    <Screen>
      <PageHeader title="Member" subtitle={m.phone} />

      <Card dark style={{ alignItems: 'center', gap: 10, paddingTop: space.xxl, paddingBottom: space.xxl }}>
        <Avatar name={m.name} size={84} ring={colors.lime} />
        <T size={22} weight="extrabold" color={colors.white} align="center">
          {m.name}
        </T>
        <RowView gap={8} wrap style={{ justifyContent: 'center' }}>
          <Badge label={m.status} tone={statusTone[m.status]} />
          <Badge label={m.plan} tone="dark" />
          {m.autopay ? <Badge label="AutoPay on" tone="violet" /> : null}
        </RowView>
        <RowView gap={10} style={{ marginTop: 8 }}>
          <a
            href={`https://wa.me/${digits}`}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              backgroundColor: colors.lime,
              borderRadius: radius.pill,
              padding: '8px 14px',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              textDecoration: 'none',
              color: colors.ink,
              fontWeight: fontWeights.bold,
              fontSize: 13,
            }}
          >
            <MessageCircle size={15} color={colors.ink} strokeWidth={2.4} />
            WhatsApp
          </a>
          <a
            href={`tel:${m.phone}`}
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
            <Phone size={15} color={colors.white} strokeWidth={2.4} />
            Call
          </a>
        </RowView>
      </Card>

      {msg ? <Notice text={msg.text} tone={msg.tone} /> : null}

      <RowView gap={10}>
        {[
          { icon: Flame, label: 'Streak', value: `${m.streak}d`, tone: 'amber' as const },
          { icon: CalendarDays, label: 'This month', value: `${m.visitsThisMonth} visits`, tone: 'blue' as const },
          { icon: Target, label: 'Goal', value: m.goal || '—', tone: 'violet' as const },
        ].map((s) => (
          <Card key={s.label} style={{ flex: 1, gap: 8, padding: 12 }}>
            <IconTile icon={s.icon} tone={s.tone} size={32} />
            <div>
              <T size={14} weight="extrabold" numberOfLines={1}>
                {s.value}
              </T>
              <T size={11} color={colors.muted}>
                {s.label}
              </T>
            </div>
          </Card>
        ))}
      </RowView>

      {w.length > 1 ? (
        <Card style={{ gap: 6 }}>
          <RowView style={{ justifyContent: 'space-between' }}>
            <T size={16} weight="extrabold">
              Body weight
            </T>
            <Badge label={`${change > 0 ? '+' : ''}${change} kg`} tone={wantsGain === (change > 0) ? 'green' : 'amber'} />
          </RowView>
          <T size={28} weight="extrabold">
            {w[w.length - 1]} kg
          </T>
          <div style={{ backgroundColor: colors.ink, borderRadius: radius.md, padding: 12 }}>
            <AreaChart data={w} height={90} id={`w${m.id}`} />
          </div>
        </Card>
      ) : null}

      <Card style={{ gap: 12 }}>
        <RowView style={{ justifyContent: 'space-between' }}>
          <T size={16} weight="extrabold">
            Membership
          </T>
          <T size={13} color={colors.muted}>
            Since {m.joined}
          </T>
        </RowView>
        <RowView style={{ justifyContent: 'space-between' }}>
          <T color={colors.muted}>Valid until</T>
          <T weight="bold">{m.expires}</T>
        </RowView>
        <RowView style={{ justifyContent: 'space-between' }}>
          <T color={colors.muted}>Trainer</T>
          <T weight="bold">{m.trainer || '—'}</T>
        </RowView>
        <RowView style={{ justifyContent: 'space-between' }}>
          <T color={colors.muted}>Amount due</T>
          <T weight="extrabold" color={m.due ? colors.red : colors.green}>
            {m.due ? money(m.due, cur) : 'Nothing due'}
          </T>
        </RowView>
        <RowView style={{ justifyContent: 'space-between' }}>
          <T color={colors.muted}>AutoPay</T>
          <Toggle value={m.autopay} onChange={(v) => void patch({ autopay: v }, v ? 'AutoPay switched on' : 'AutoPay switched off')} />
        </RowView>
        <RowView gap={10} wrap>
          <Button label={busy ? 'Working…' : m.due ? `Collect ${money(m.planPrice, cur)} & renew` : 'Renew early'} icon={Receipt} small variant="dark" onPress={() => void renew()} />
          {m.status === 'Active' || m.status === 'Due soon' ? <Button label="Check in" icon={Zap} small variant="outline" onPress={() => void checkIn()} /> : null}
          <Button
            label={m.frozen ? 'Unfreeze' : 'Freeze'}
            icon={m.frozen ? Play : Pause}
            small
            variant="outline"
            onPress={() => void patch({ frozen: !m.frozen }, m.frozen ? 'Membership unfrozen' : 'Membership frozen')}
          />
        </RowView>
      </Card>

      <SectionTitle title="Payment history" />
      <Card padded={false} style={{ paddingLeft: space.lg, paddingRight: space.lg, paddingTop: 4, paddingBottom: 4 }}>
        {m.payments.length === 0 ? (
          <T color={colors.muted} align="center" style={{ paddingTop: 16, paddingBottom: 16 }}>
            No payments yet
          </T>
        ) : (
          m.payments.map((p, i, arr) => (
            <ListRow
              key={p.id}
              last={i === arr.length - 1}
              left={<IconTile icon={Receipt} tone={p.status === 'Failed' ? 'red' : 'green'} size={36} />}
              title={money(p.amount, cur)}
              subtitle={`${p.method} · ${p.date}`}
              right={<Badge label={p.status} tone={p.status === 'Paid' ? 'green' : p.status === 'Failed' ? 'red' : 'amber'} small />}
            />
          ))
        )}
      </Card>
    </Screen>
  );
}
