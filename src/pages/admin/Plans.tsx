import { useState } from 'react';
import { Plus, Star, Trash2, Users } from 'lucide-react';
import { colors, money, space } from '@/theme';
import { Badge, Button, Card, ErrorState, Field, Loading, Notice, PageHeader, Progress, RowView, Screen, T } from '@/components/ui';
import { createPlan, deletePlan, fetchPlans, setPopularPlan } from '@/lib/firestoreApi';
import { planInputSchema } from '@/lib/gymMath';
import { useSession } from '@/lib/session';
import type { Plan } from '@/lib/types';
import { useQuery } from '@/lib/useQuery';

export default function Plans() {
  const { me } = useSession();
  const gymId = me?.gym?.id ?? null;
  const cur = me?.gym?.currency ?? 'INR';
  const { data: plans, error, loading, reload, setData } = useQuery<Plan[]>(gymId ? () => fetchPlans(gymId) : null, [gymId]);
  const [adding, setAdding] = useState(false);
  const [f, setF] = useState({ name: '', price: '', days: '30', label: '1 month' });
  const [msg, setMsg] = useState<string | null>(null);

  if (!plans && loading) return <Loading />;
  if (!plans) return <ErrorState message={error ?? 'Could not load plans'} onRetry={() => void reload()} />;
  const total = plans.reduce((a, p) => a + p.members, 0);

  async function save() {
    if (!gymId) return;
    setMsg(null);
    const parsed = planInputSchema.safeParse({
      name: f.name,
      price: Number(f.price),
      durationDays: Number(f.days),
      durationLabel: f.label,
    });
    if (!parsed.success) {
      setMsg(parsed.error.issues.map((i) => i.message).join('\n'));
      return;
    }
    try {
      setData(await createPlan(gymId, parsed.data));
      setAdding(false);
      setF({ name: '', price: '', days: '30', label: '1 month' });
    } catch (e) {
      setMsg((e as Error).message);
    }
  }

  async function markPopular(planId: string) {
    if (!gymId) return;
    setMsg(null);
    try {
      setData(await setPopularPlan(gymId, planId));
    } catch (e) {
      setMsg((e as Error).message);
    }
  }

  async function remove(planId: string) {
    if (!gymId) return;
    setMsg(null);
    try {
      setData(await deletePlan(gymId, planId));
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
      {msg && !adding ? <Notice text={msg} /> : null}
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
          <RowView style={{ justifyContent: 'space-between' }}>
            <RowView gap={6}>
              <Users size={14} color={p.popular ? colors.faint : colors.muted} />
              <T size={12} color={p.popular ? colors.faint : colors.muted}>
                {p.members} active members
              </T>
            </RowView>
            <RowView gap={6}>
              {!p.popular ? (
                <button
                  type="button"
                  onClick={() => void markPopular(p.id)}
                  className="cursor-pointer bg-transparent border-none flex items-center gap-1 p-1"
                  aria-label={`Mark ${p.name} as popular`}
                >
                  <Star size={14} color={colors.violet} />
                  <T size={12} weight="bold" color={colors.violet}>
                    Set popular
                  </T>
                </button>
              ) : null}
              {p.members === 0 && plans.length > 1 ? (
                <button
                  type="button"
                  onClick={() => void remove(p.id)}
                  className="cursor-pointer bg-transparent border-none p-1"
                  aria-label={`Delete ${p.name}`}
                >
                  <Trash2 size={15} color={p.popular ? colors.faint : colors.muted} />
                </button>
              ) : null}
            </RowView>
          </RowView>
          <Progress value={total ? p.members / total : 0} color={p.popular ? colors.lime : colors.ink} track={p.popular ? colors.ink3 : '#E9EBF0'} />
        </Card>
      ))}
    </Screen>
  );
}
