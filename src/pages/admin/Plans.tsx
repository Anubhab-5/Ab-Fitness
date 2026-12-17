import { useState } from 'react';
import { Plus, Users } from 'lucide-react';
import { colors, money, space } from '@/theme';
import { Badge, Button, Card, ErrorState, Field, Loading, Notice, PageHeader, Progress, RowView, Screen, T } from '@/components/ui';
import { api } from '@/lib/api';
import { useApi } from '@/lib/useApi';
import { useSession } from '@/lib/session';
import type { Plan } from '@/lib/types';

export default function Plans() {
  const { me } = useSession();
  const cur = me?.gym?.currency ?? 'INR';
  const { data: plans, error, loading, reload, setData } = useApi<Plan[]>('/gym/plans');
  const [adding, setAdding] = useState(false);
  const [f, setF] = useState({ name: '', price: '', days: '30', label: '1 month' });
  const [msg, setMsg] = useState<string | null>(null);

  if (!plans && loading) return <Loading />;
  if (!plans) return <ErrorState message={error ?? 'Could not load'} onRetry={reload} />;
  const total = plans.reduce((a, p) => a + p.members, 0);

  async function save() {
    setMsg(null);
    try {
      setData(await api<Plan[]>('/gym/plans', { method: 'POST', body: { name: f.name, price: Number(f.price), durationDays: Number(f.days), durationLabel: f.label } }));
      setAdding(false);
      setF({ name: '', price: '', days: '30', label: '1 month' });
    } catch (e) {
      setMsg((e as Error).message);
    }
  }

  return (
    <Screen>
      <PageHeader
        title="Plans & pricing"
        subtitle={`${total} active members across ${plans.length} plans`}
        right={me?.role !== 'staff' ? <Button label={adding ? 'Close' : 'New'} icon={Plus} small variant="dark" onPress={() => setAdding(!adding)} /> : undefined}
      />
      {adding ? (
        <Card style={{ gap: space.md }}>
          <Field label="Plan name" value={f.name} onChangeText={(name) => setF({ ...f, name })} placeholder="e.g. Student monthly" />
          <RowView gap={10}>
            <div style={{ flex: 1 }}>
              <Field label={`Price (${cur})`} value={f.price} onChangeText={(t) => setF({ ...f, price: t.replace(/\D/g, '') })} keyboardType="numeric" />
            </div>
            <div style={{ flex: 1 }}>
              <Field label="Length in days" value={f.days} onChangeText={(t) => setF({ ...f, days: t.replace(/\D/g, '') })} keyboardType="numeric" />
            </div>
          </RowView>
          <Field label="Shown as" value={f.label} onChangeText={(label) => setF({ ...f, label })} placeholder="e.g. 1 month" />
          {msg ? <Notice text={msg} /> : null}
          <Button label="Save plan" variant="dark" small onPress={() => void save()} />
        </Card>
      ) : null}
      {plans.map((p) => (
        <Card key={p.id} dark={p.popular} style={{ gap: 12 }}>
          <RowView style={{ justifyContent: 'space-between' }}>
            <div>
              <RowView gap={8}>
                <T size={17} weight="extrabold" color={p.popular ? colors.white : colors.text}>
                  {p.name}
                </T>
                {p.popular ? <Badge label="Most popular" tone="lime" small /> : null}
              </RowView>
              <T size={12} color={p.popular ? colors.faint : colors.muted}>
                {p.durationLabel}
              </T>
            </div>
            <T size={22} weight="extrabold" color={p.popular ? colors.lime : colors.text}>
              {money(p.price, cur)}
            </T>
          </RowView>
          <RowView gap={6}>
            <Users size={14} color={p.popular ? colors.faint : colors.muted} />
            <T size={12} color={p.popular ? colors.faint : colors.muted}>
              {p.members} active members
            </T>
          </RowView>
          <Progress value={total ? p.members / total : 0} color={p.popular ? colors.lime : colors.ink} track={p.popular ? colors.ink3 : '#E9EBF0'} />
        </Card>
      ))}
    </Screen>
  );
}
