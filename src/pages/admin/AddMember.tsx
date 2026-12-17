import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, FileSpreadsheet, MessageCircle, QrCode, Zap } from 'lucide-react';
import { colors, money, radius, space } from '@/theme';
import { Button, Card, Chips, ErrorState, Field, IconTile, Loading, Notice, PageHeader, RowView, Screen, T, Toggle } from '@/components/ui';
import { api } from '@/lib/api';
import { useApi } from '@/lib/useApi';
import { useSession } from '@/lib/session';
import type { MemberDetail, Plan } from '@/lib/types';

const METHODS = ['Cash', 'UPI', 'Card'] as const;

export default function AddMember() {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const { me } = useSession();
  const cur = me?.gym?.currency ?? 'INR';
  const uae = me?.gym?.country === 'UAE';
  const { data: plans, error: loadError, reload } = useApi<Plan[]>('/gym/plans');
  const [plan, setPlan] = useState<number | null>(null);
  const [autopay, setAutopay] = useState(true);
  const [welcome, setWelcome] = useState(true);
  const [method, setMethod] = useState<(typeof METHODS)[number]>('Cash');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!plans) return loadError ? <ErrorState message={loadError} onRetry={reload} /> : <Loading />;
  const planId = plan ?? (plans.find((p) => p.popular) ?? plans[0])?.id;
  const chosen = plans.find((p) => p.id === planId);

  async function save() {
    if (!chosen) return;
    setBusy(true);
    setError(null);
    const raw = phone.replace(/[\s-]/g, '');
    const full = raw.startsWith('+') ? raw : (uae ? '+971' : '+91') + raw.replace(/^0/, '');
    try {
      const m = await api<MemberDetail>('/gym/members', {
        method: 'POST',
        body: { name, phone: full, planId: chosen.id, autopay, method: autopay && !uae ? 'UPI AutoPay' : method },
      });
      navigate(`/admin/member/${m.id}`, { replace: true });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <PageHeader title="Add member" subtitle="Takes about 30 seconds" />

      <RowView gap={10}>
        <Card style={{ flex: 1, gap: 8, padding: 14 }} onPress={() => navigate('/admin/checkin')}>
          <IconTile icon={QrCode} tone="lime" size={36} />
          <T size={13} weight="bold">
            Self sign-up QR
          </T>
          <T size={11} color={colors.muted}>
            Member scans and fills it in
          </T>
        </Card>
        <Card style={{ flex: 1, gap: 8, padding: 14 }}>
          <IconTile icon={FileSpreadsheet} tone="blue" size={36} />
          <T size={13} weight="bold">
            Import Excel
          </T>
          <T size={11} color={colors.muted}>
            Move your whole list at once
          </T>
        </Card>
      </RowView>

      <Card style={{ gap: space.md }}>
        <Field label="Full name" value={name} onChangeText={setName} placeholder="e.g. Aarav Sharma" />
        <Field label="WhatsApp number" value={phone} onChangeText={setPhone} placeholder={uae ? '+971 50 xxx xxxx' : '+91 98xxx xxxxx'} keyboardType="phone-pad" />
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
                  {p.name} {p.popular ? '🔥' : ''}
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
          <Toggle value={autopay} onChange={setAutopay} />
        </RowView>
        <RowView style={{ justifyContent: 'space-between' }}>
          <RowView gap={10} style={{ flex: 1 }}>
            <IconTile icon={MessageCircle} tone="green" size={36} />
            <div style={{ flex: 1 }}>
              <T size={14} weight="bold">
                Send welcome on WhatsApp
              </T>
              <T size={12} color={colors.muted}>
                With app invite and GST invoice
              </T>
            </div>
          </RowView>
          <Toggle value={welcome} onChange={setWelcome} />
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
