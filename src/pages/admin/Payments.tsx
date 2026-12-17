import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CreditCard, IndianRupee, Lock, Plus, RefreshCw, Smartphone, Wallet, Zap } from 'lucide-react';
import { colors, compactMoney, money, space } from '@/theme';
import { Avatar, Badge, BarChart, Button, Card, ErrorState, Field, IconTile, ListRow, Loading, Notice, Progress, RowView, Screen, SectionTitle, Segmented, StatCard, T } from '@/components/ui';
import { api } from '@/lib/api';
import { useApi } from '@/lib/useApi';
import { useSession } from '@/lib/session';
import type { Accounts, PaymentsPage } from '@/lib/types';

const TABS = ['Payments', 'Accounts'] as const;
const methodIcon = { 'UPI AutoPay': Zap, UPI: Smartphone, Card: CreditCard, Cash: IndianRupee } as const;
const statusToneMap = { Paid: 'green', Failed: 'red', Pending: 'amber' } as const;
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export default function Payments() {
  const navigate = useNavigate();
  const { me } = useSession();
  const [tab, setTab] = useState<(typeof TABS)[number]>('Payments');
  const cur = me?.gym?.currency ?? 'INR';
  const canSeeAccounts = me?.role !== 'staff';

  return (
    <Screen>
      <RowView style={{ justifyContent: 'space-between' }}>
        <div>
          <T size={26} weight="extrabold">
            Money
          </T>
          <T size={13} color={colors.muted}>
            {MONTHS[new Date().getMonth()]} {new Date().getFullYear()}
          </T>
        </div>
        <Button label="Add member" icon={Plus} small variant="dark" onPress={() => navigate('/admin/add-member')} />
      </RowView>

      <Segmented options={TABS} value={tab} onChange={setTab} />

      {tab === 'Payments' ? <PaymentsTab cur={cur} /> : canSeeAccounts ? <AccountsTab cur={cur} /> : <StaffLocked />}
    </Screen>
  );
}

function PaymentsTab({ cur }: { cur: 'INR' | 'AED' }) {
  const navigate = useNavigate();
  const { data, error, loading, reload } = useApi<PaymentsPage>('/gym/payments');
  if (!data && loading) return <Loading />;
  if (!data) return <ErrorState message={error ?? 'Could not load'} onRetry={reload} />;
  return (
    <>
      <RowView gap={12} wrap>
        <StatCard label="Collected this month" value={compactMoney(data.collectedThisMonth, cur)} icon={Wallet} tone="green" />
        <StatCard label="Pending or failed" value={compactMoney(data.pendingThisMonth, cur)} icon={RefreshCw} tone="amber" />
      </RowView>

      <Card dark style={{ gap: 10 }}>
        <RowView gap={12}>
          <IconTile icon={Zap} tone="lime" />
          <div style={{ flex: 1 }}>
            <T size={15} weight="extrabold" color={colors.white}>
              {Math.round(data.autopayShare * 100)}% of members on AutoPay
            </T>
            <T size={12} color={colors.faint}>
              They’re charged automatically on the due date, so nobody has to chase them.
            </T>
          </div>
        </RowView>
        <Progress value={data.autopayShare} color={colors.lime} track={colors.ink3} />
        <T size={12} color={colors.faint}>
          {data.autopayMissing} active members still pay by hand
        </T>
      </Card>

      <SectionTitle title="Recent payments" />
      <Card padded={false} style={{ paddingLeft: space.lg, paddingRight: space.lg, paddingTop: 4, paddingBottom: 4 }}>
        {data.payments.map((p, i) => {
          const Icon = methodIcon[p.method];
          return (
            <ListRow
              key={p.id}
              last={i === data.payments.length - 1}
              left={<Avatar name={p.member} size={40} />}
              title={p.member}
              subtitle={`${p.plan} · ${p.date}`}
              onPress={() => navigate(`/admin/member/${p.memberId}`)}
              right={
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4 }}>
                  <T size={14} weight="extrabold" color={p.status === 'Failed' ? colors.red : colors.text}>
                    {money(p.amount, cur)}
                  </T>
                  <RowView gap={4}>
                    <Icon size={12} color={colors.muted} />
                    <Badge label={p.status === 'Paid' ? p.method : p.status} tone={statusToneMap[p.status]} small />
                  </RowView>
                </div>
              }
            />
          );
        })}
      </Card>
    </>
  );
}

function AccountsTab({ cur }: { cur: 'INR' | 'AED' }) {
  const { data, error, loading, reload, setData } = useApi<Accounts>('/gym/accounts');
  const [label, setLabel] = useState('');
  const [amount, setAmount] = useState('');
  const [adding, setAdding] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  if (!data && loading) return <Loading />;
  if (!data) return <ErrorState message={error ?? 'Could not load'} onRetry={reload} />;

  async function addExpense() {
    setMsg(null);
    try {
      setData(await api<Accounts>('/gym/expenses', { method: 'POST', body: { label, amount: Number(amount) } }));
      setLabel('');
      setAmount('');
      setAdding(false);
    } catch (e) {
      setMsg((e as Error).message);
    }
  }

  const margin = data.income ? Math.round((data.profit / data.income) * 100) : 0;
  return (
    <>
      <Card style={{ gap: space.md }}>
        <T size={13} color={colors.muted} weight="semibold">
          Net profit this month so far
        </T>
        <T size={32} weight="extrabold" color={data.profit >= 0 ? colors.green : colors.red} style={{ letterSpacing: -1 }}>
          {money(data.profit, cur)}
        </T>
        <RowView gap={12}>
          {[
            ['Income', compactMoney(data.income, cur)],
            ['Expenses', compactMoney(data.totalExpenses, cur)],
            ['Margin', `${margin}%`],
          ].map(([k, v]) => (
            <div key={k} style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 2 }}>
              <T size={12} color={colors.muted}>
                {k}
              </T>
              <T size={16} weight="extrabold">
                {v}
              </T>
            </div>
          ))}
        </RowView>
        <T size={12} color={colors.muted}>
          Memberships {compactMoney(data.membershipIncome, cur)} · Store (after Uplift’s 6%) {compactMoney(data.storeIncome, cur)}
        </T>
      </Card>

      <Card style={{ gap: space.md }}>
        <T size={16} weight="extrabold">
          Membership income, last 7 months
        </T>
        <BarChart data={data.revenue.map((r) => r.total)} labels={data.revenue.map((r) => r.label)} color={colors.violet} highlight={colors.lime} />
      </Card>

      <SectionTitle title="Expenses this month" action={adding ? 'Cancel' : '+ Add expense'} onAction={() => setAdding(!adding)} />
      {adding ? (
        <Card style={{ gap: space.md }}>
          <Field label="What for" value={label} onChangeText={setLabel} placeholder="e.g. Rent" />
          <Field label={`Amount (${cur})`} value={amount} onChangeText={(t) => setAmount(t.replace(/\D/g, ''))} keyboardType="numeric" placeholder="0" />
          {msg ? <Notice text={msg} /> : null}
          <Button label="Save expense" variant="dark" small onPress={() => void addExpense()} />
        </Card>
      ) : null}
      <Card style={{ gap: 14 }}>
        {data.expenses.length === 0 ? (
          <T color={colors.muted}>No expenses added this month.</T>
        ) : (
          data.expenses.map((e) => (
            <div key={e.id} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <RowView style={{ justifyContent: 'space-between' }}>
                <T size={14} weight="semibold">
                  {e.label}
                </T>
                <T size={14} weight="bold">
                  {money(e.amount, cur)}
                </T>
              </RowView>
              <Progress value={data.totalExpenses ? e.amount / data.totalExpenses : 0} color={colors.violet} />
            </div>
          ))
        )}
      </Card>
    </>
  );
}

function StaffLocked() {
  return (
    <Card style={{ alignItems: 'center', gap: 10, paddingTop: 32, paddingBottom: 32 }}>
      <IconTile icon={Lock} tone="neutral" size={48} />
      <T size={16} weight="extrabold">
        Owner only
      </T>
      <T size={13} color={colors.muted} align="center">
        Profit, expenses and accounts are visible to the gym owner.
      </T>
    </Card>
  );
}
