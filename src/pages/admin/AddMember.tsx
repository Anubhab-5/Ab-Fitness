import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, FileSpreadsheet, MessageCircle, QrCode, Zap } from 'lucide-react';
import { colors, money, radius, space } from '@/theme';
import { Button, Card, Chips, ErrorState, Field, IconTile, Loading, Notice, PageHeader, RowView, Screen, T, Toggle } from '@/components/ui';
import { bulkImportMembers, createMemberWithPayment, fetchPlans } from '@/lib/firestoreApi';
import { memberInputSchema, normalizePhone, parseCsvMembers } from '@/lib/gymMath';
import { useSession } from '@/lib/session';
import type { Plan } from '@/lib/types';
import { useQuery } from '@/lib/useQuery';

const METHODS = ['Cash', 'UPI', 'Card'] as const;

export default function AddMember() {
  const navigate = useNavigate();
  const fileRef = useRef<HTMLInputElement>(null);
  const { me } = useSession();
  const gymId = me?.gym?.id ?? null;
  const cur = me?.gym?.currency ?? 'INR';
  const country = me?.gym?.country ?? 'India';
  const uae = country === 'UAE';

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [trainer, setTrainer] = useState('');
  const [goal, setGoal] = useState('');
  const { data: plans, error: loadError, reload } = useQuery<Plan[]>(gymId ? () => fetchPlans(gymId) : null, [gymId]);
  const [plan, setPlan] = useState<string | null>(null);
  const [autopay, setAutopay] = useState(true);
  const [welcome, setWelcome] = useState(true);
  const [method, setMethod] = useState<(typeof METHODS)[number]>('Cash');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [importNotice, setImportNotice] = useState<string | null>(null);

  if (!plans) return loadError ? <ErrorState message={loadError} onRetry={() => void reload()} /> : <Loading />;
  const planId = plan ?? (plans.find((p) => p.popular) ?? plans[0])?.id;
  const chosen = plans.find((p) => p.id === planId);

  async function save() {
    if (!chosen || !gymId) return;
    setBusy(true);
    setError(null);
    setImportNotice(null);
    const fullPhone = normalizePhone(phone, country);
    const payMethod = autopay && !uae ? 'UPI AutoPay' : method;
    const parsed = memberInputSchema.safeParse({
      name,
      phone: fullPhone,
      planId: chosen.id,
      autopay,
      method: payMethod,
      trainer,
      goal,
    });
    if (!parsed.success) {
      setError(parsed.error.issues.map((i) => i.message).join('\n'));
      setBusy(false);
      return;
    }
    try {
      const m = await createMemberWithPayment(gymId, { ...parsed.data, sendWelcome: welcome });
      navigate(`/admin/member/${m.id}`, { replace: true });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function handleCsvFile(file: File | undefined) {
    if (!file || !chosen || !gymId) return;
    setBusy(true);
    setError(null);
    setImportNotice(null);
    try {
      const text = await file.text();
      const parsed = parseCsvMembers(text, country);
      if (parsed.valid.length === 0) {
        setError(parsed.errors.slice(0, 3).join('\n') || 'No valid rows found. Format: name,phone,trainer,goal');
        return;
      }
      const res = await bulkImportMembers(gymId, parsed.valid, chosen.id);
      const errNote = parsed.errors.length ? ` (${parsed.errors.length} rows invalid)` : '';
      setImportNotice(`Imported ${res.created} member${res.created === 1 ? '' : 's'} onto ${chosen.name}${res.skipped ? `, ${res.skipped} duplicate phone skipped` : ''}${errNote}.`);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  return (
    <Screen>
      <PageHeader title="Add member" subtitle="Takes about 30 seconds" />

      <input
        ref={fileRef}
        type="file"
        accept=".csv,text/csv"
        style={{ display: 'none' }}
        onChange={(e) => void handleCsvFile(e.target.files?.[0])}
      />

      <RowView gap={10}>
        <Card style={{ flex: 1, gap: 8, padding: 14 }} onPress={() => navigate('/admin/checkin')}>
          <IconTile icon={QrCode} tone="lime" size={36} />
          <T size={13} weight="bold">
            Front desk check-in
          </T>
          <T size={11} color={colors.muted}>
            Open member check-in desk
          </T>
        </Card>
        <Card style={{ flex: 1, gap: 8, padding: 14 }} onPress={() => fileRef.current?.click()}>
          <IconTile icon={FileSpreadsheet} tone="blue" size={36} />
          <T size={13} weight="bold">
            Import CSV
          </T>
          <T size={11} color={colors.muted}>
            Columns: name, phone, trainer, goal
          </T>
        </Card>
      </RowView>

      {importNotice ? <Notice text={importNotice} tone="green" /> : null}

      <Card style={{ gap: space.md }}>
        <Field label="Full name" value={name} onChangeText={setName} placeholder="e.g. Aarav Sharma" />
        <Field label="WhatsApp number" value={phone} onChangeText={setPhone} placeholder={uae ? '+971 50 xxx xxxx' : '+91 98xxx xxxxx'} keyboardType="phone-pad" />
        <RowView gap={10}>
          <div style={{ flex: 1 }}>
            <Field label="Trainer (optional)" value={trainer} onChangeText={setTrainer} placeholder="e.g. Vikram" />
          </div>
          <div style={{ flex: 1 }}>
            <Field label="Goal (optional)" value={goal} onChangeText={setGoal} placeholder="e.g. Strength" />
          </div>
        </RowView>
      </Card>

      <T size={16} weight="extrabold">
        Choose a plan
      </T>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {plans.map((p) => {
          const active = p.id === planId;
          return (
            <button
              type="button"
              key={p.id}
              onClick={() => setPlan(p.id)}
              className="cursor-pointer text-left"
              style={{
                display: 'flex',
                flexDirection: 'row',
                alignItems: 'center',
                gap: 12,
                padding: 14,
                borderRadius: radius.lg,
                backgroundColor: active ? colors.ink : colors.card,
                border: `1.5px solid ${active ? colors.ink : colors.line}`,
                width: '100%',
              }}
            >
              <div
                style={{
                  width: 22,
                  height: 22,
                  borderRadius: 11,
                  border: `2px solid ${active ? colors.lime : colors.line}`,
                  backgroundColor: active ? colors.lime : 'transparent',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                {active ? <Check size={13} color={colors.ink} strokeWidth={3.5} /> : null}
              </div>
              <div style={{ flex: 1 }}>
                <T size={15} weight="bold" color={active ? colors.white : colors.text}>
                  {p.name}
                </T>
                <T size={12} color={active ? colors.faint : colors.muted}>
                  {p.durationLabel} · {p.members} members
                </T>
              </div>
              <T size={16} weight="extrabold" color={active ? colors.lime : colors.text}>
                {money(p.price, cur)}
              </T>
            </button>
          );
        })}
      </div>

      <Card style={{ gap: 14 }}>
        <RowView style={{ justifyContent: 'space-between' }}>
          <RowView gap={10} style={{ flex: 1 }}>
            <IconTile icon={Zap} tone="violet" size={36} />
            <div style={{ flex: 1 }}>
              <T size={14} weight="bold">
                {uae ? 'Save card for auto-renew' : 'Set up UPI AutoPay'}
              </T>
              <T size={12} color={colors.muted}>
                Renews automatically on the due date
              </T>
            </div>
          </RowView>
          <Toggle ariaLabel="Enable AutoPay" value={autopay} onChange={setAutopay} />
        </RowView>
        <RowView style={{ justifyContent: 'space-between' }}>
          <RowView gap={10} style={{ flex: 1 }}>
            <IconTile icon={MessageCircle} tone="green" size={36} />
            <div style={{ flex: 1 }}>
              <T size={14} weight="bold">
                Log welcome message
              </T>
              <T size={12} color={colors.muted}>
                Tracks welcome automation count
              </T>
            </div>
          </RowView>
          <Toggle ariaLabel="Log welcome message" value={welcome} onChange={setWelcome} />
        </RowView>
      </Card>

      {!autopay || uae ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <T size={13} weight="semibold" color={colors.muted}>
            First payment received by
          </T>
          <Chips options={METHODS} value={method} onChange={setMethod} />
        </div>
      ) : null}
      {error ? <Notice text={error} /> : null}
      <Button label={busy ? 'Saving…' : `Add member · collect ${chosen ? money(chosen.price, cur) : ''}`} full onPress={() => void save()} />
    </Screen>
  );
}
