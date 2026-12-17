import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { CalendarDays, Edit3, Flame, MessageCircle, Pause, Phone, Play, Plus, Receipt, Target, Trash2, Zap } from 'lucide-react';
import { colors, fontWeights, money, radius, space } from '@/theme';
import {
  AreaChart,
  Avatar,
  Badge,
  Button,
  Card,
  Chips,
  ConfirmModal,
  ErrorState,
  Field,
  IconTile,
  ListRow,
  Loading,
  Notice,
  PageHeader,
  RowView,
  Screen,
  SectionTitle,
  T,
  Toggle,
} from '@/components/ui';
import { deleteMember, fetchMemberDetail, logMemberWeight, recordCheckIn, renewMember, updateMember } from '@/lib/firestoreApi';
import { buildWhatsappReminderUrl, statusTone } from '@/lib/gymMath';
import { useSession } from '@/lib/session';
import type { MemberDetail as Member, PayMethod } from '@/lib/types';
import { useQuery } from '@/lib/useQuery';

const PAY_METHODS: readonly PayMethod[] = ['Cash', 'UPI', 'Card', 'UPI AutoPay'];

export default function MemberDetail() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { me } = useSession();
  const gymId = me?.gym?.id ?? null;
  const gymName = me?.gym?.name ?? 'Uplift Gym';
  const cur = me?.gym?.currency ?? 'INR';

  const { data: m, error, loading, reload, setData } = useQuery<Member>(
    gymId && id ? () => fetchMemberDetail(gymId, id) : null,
    [gymId, id],
  );
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; tone: 'green' | 'red' } | null>(null);
  const [payMethod, setPayMethod] = useState<PayMethod>('Cash');
  const [weightInput, setWeightInput] = useState('');
  const [editingProfile, setEditingProfile] = useState(false);
  const [trainerInput, setTrainerInput] = useState('');
  const [goalInput, setGoalInput] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (!m && loading) return <Loading />;
  if (!m) return <ErrorState message={error ?? 'Could not load member'} onRetry={() => void reload()} />;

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

  const renew = () =>
    act(
      () => renewMember(gymId!, m.id, payMethod),
      `Renewed. Recorded ${money(m.planPrice, cur)} via ${payMethod}.`,
    );

  const patch = (body: Parameters<typeof updateMember>[2], ok: string) =>
    act(() => updateMember(gymId!, m.id, body), ok);

  const checkIn = async () => {
    setBusy(true);
    setMsg(null);
    try {
      await recordCheckIn(gymId!, m.id);
      setMsg({ text: `${m.name} checked in`, tone: 'green' });
      void reload();
    } catch (e) {
      setMsg({ text: (e as Error).message, tone: 'red' });
    } finally {
      setBusy(false);
    }
  };

  async function saveWeight() {
    const kg = Number(weightInput);
    if (!Number.isFinite(kg) || kg < 20 || kg > 400) {
      setMsg({ text: 'Enter a weight between 20 and 400 kg.', tone: 'red' });
      return;
    }
    await act(() => logMemberWeight(gymId!, m!.id, kg), `Logged ${kg.toFixed(1)} kg`);
    setWeightInput('');
  }

  async function saveProfileEdit() {
    await act(
      () => updateMember(gymId!, m!.id, { trainer: trainerInput.trim(), goal: goalInput.trim() }),
      'Member profile updated.',
    );
    setEditingProfile(false);
  }

  async function handleDelete() {
    if (!gymId) return;
    setBusy(true);
    try {
      await deleteMember(gymId, m!.id);
      navigate('/admin/members', { replace: true });
    } catch (e) {
      setMsg({ text: (e as Error).message, tone: 'red' });
      setBusy(false);
      setConfirmDelete(false);
    }
  }

  const w = m.weights.map((x) => x.weightKg);
  const change = w.length > 1 ? +(w[w.length - 1] - w[0]).toFixed(1) : 0;
  const wantsGain = m.goal === 'Muscle gain' || m.goal === 'Strength';
  const waUrl = buildWhatsappReminderUrl(m.phone, m.name, gymName, m.due, cur);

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
            href={waUrl}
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

      <Card style={{ gap: 10 }}>
        <RowView style={{ justifyContent: 'space-between' }}>
          <T size={16} weight="extrabold">
            Body weight
          </T>
          {w.length > 1 ? (
            <Badge label={`${change > 0 ? '+' : ''}${change} kg`} tone={wantsGain === (change > 0) ? 'green' : 'amber'} />
          ) : null}
        </RowView>
        {w.length > 0 ? (
          <T size={28} weight="extrabold">
            {w[w.length - 1]} kg
          </T>
        ) : (
          <T size={13} color={colors.muted}>
            No weight entries logged yet.
          </T>
        )}
        {w.length > 1 ? (
          <div style={{ backgroundColor: colors.ink, borderRadius: radius.md, padding: 12 }}>
            <AreaChart data={w} height={90} id={`w${m.id}`} />
          </div>
        ) : null}
        <RowView gap={8} style={{ alignItems: 'flex-end' }}>
          <div style={{ flex: 1 }}>
            <Field label="Log weight (kg)" value={weightInput} onChangeText={setWeightInput} placeholder="e.g. 72.5" keyboardType="numeric" />
          </div>
          <Button label="Log" icon={Plus} small variant="dark" onPress={() => void saveWeight()} />
        </RowView>
      </Card>

      <Card style={{ gap: 12 }}>
        <RowView style={{ justifyContent: 'space-between' }}>
          <T size={16} weight="extrabold">
            Membership
          </T>
          <RowView gap={8}>
            <T size={13} color={colors.muted}>
              Since {m.joined}
            </T>
            <button
              type="button"
              aria-label="Edit trainer and goal"
              onClick={() => {
                setTrainerInput(m.trainer);
                setGoalInput(m.goal);
                setEditingProfile(!editingProfile);
              }}
              className="cursor-pointer bg-transparent border-none p-1"
            >
              <Edit3 size={16} color={colors.violet} />
            </button>
          </RowView>
        </RowView>

        {editingProfile ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <Field label="Trainer" value={trainerInput} onChangeText={setTrainerInput} placeholder="Trainer name" />
            <Field label="Fitness goal" value={goalInput} onChangeText={setGoalInput} placeholder="e.g. Fat loss, Strength" />
            <RowView gap={8}>
              <Button label="Save details" small variant="dark" onPress={() => void saveProfileEdit()} />
              <Button label="Cancel" small variant="outline" onPress={() => setEditingProfile(false)} />
            </RowView>
          </div>
        ) : null}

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
          <Toggle ariaLabel="Toggle AutoPay" value={m.autopay} onChange={(v) => void patch({ autopay: v }, v ? 'AutoPay switched on' : 'AutoPay switched off')} />
        </RowView>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <T size={12} weight="semibold" color={colors.muted}>
            Renewal payment method
          </T>
          <Chips options={PAY_METHODS} value={payMethod} onChange={setPayMethod} />
        </div>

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
          <Button label="Remove" icon={Trash2} small variant="ghost" onPress={() => setConfirmDelete(true)} />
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

      <ConfirmModal
        open={confirmDelete}
        title="Remove member?"
        message={`This removes ${m.name} from your active gym roster.`}
        confirmLabel="Remove"
        busy={busy}
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() => void handleDelete()}
      />
    </Screen>
  );
}
