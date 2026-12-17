import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Download, Flame, Plus, Zap } from 'lucide-react';
import { colors, money, radius, space } from '@/theme';
import { Avatar, Badge, Button, Card, Chips, ErrorState, IconBtn, Loading, RowView, Screen, SearchBar, T } from '@/components/ui';
import { exportGymCsv, fetchMembersPage } from '@/lib/firestoreApi';
import { statusTone } from '@/lib/gymMath';
import { useSession } from '@/lib/session';
import type { MemberCard, MemberStatus } from '@/lib/types';
import { useQuery } from '@/lib/useQuery';

type MembersPage = { counts: Record<MemberStatus, number>; total: number; members: MemberCard[] };

const FILTERS = ['All', 'Active', 'Due soon', 'Overdue', 'Expired', 'Frozen'] as const;

export default function Members() {
  const navigate = useNavigate();
  const { me } = useSession();
  const gymId = me?.gym?.id ?? null;
  const [q, setQ] = useState('');
  const [debounced, setDebounced] = useState('');
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('All');

  useEffect(() => {
    const t = setTimeout(() => setDebounced(q.trim()), 250);
    return () => clearTimeout(t);
  }, [q]);

  const { data, error, loading, reload } = useQuery<MembersPage>(
    gymId ? () => fetchMembersPage(gymId, { q: debounced, status: filter }) : null,
    [gymId, debounced, filter],
  );
  const cur = me?.gym?.currency ?? 'INR';

  async function handleExport() {
    if (!gymId) return;
    const csv = await exportGymCsv(gymId);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(me?.gym?.name || 'gym').toLowerCase().replace(/\s+/g, '-')}-members.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (!data && loading) return <Loading />;
  if (!data) return <ErrorState message={error ?? 'Could not load members'} onRetry={() => void reload()} />;
  const list = data.members;
  const count = (s: MemberStatus) => data.counts[s];

  return (
    <div style={{ position: 'relative', minHeight: '100vh' }}>
      <Screen>
        <RowView style={{ justifyContent: 'space-between' }}>
          <div>
            <T size={26} weight="extrabold">
              Members
            </T>
            <T size={13} color={colors.muted}>
              {data.counts.Active + data.counts['Due soon']} active · {data.counts['Due soon']} due this week
            </T>
          </div>
          <IconBtn icon={Download} ariaLabel="Export members CSV" onPress={() => void handleExport()} />
        </RowView>

        <RowView gap={10}>
          {[
            { label: 'Active', n: count('Active'), c: colors.green },
            { label: 'Due soon', n: count('Due soon'), c: colors.amber },
            { label: 'Overdue', n: count('Overdue'), c: colors.red },
          ].map((s) => (
            <Card key={s.label} style={{ flex: 1, paddingTop: 12, paddingBottom: 12, gap: 2 }}>
              <RowView gap={6}>
                <div style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: s.c }} />
                <T size={12} color={colors.muted} weight="semibold">
                  {s.label}
                </T>
              </RowView>
              <T size={22} weight="extrabold">
                {s.n}
              </T>
            </Card>
          ))}
        </RowView>

        <SearchBar value={q} onChangeText={setQ} placeholder="Search name or phone" />
        <Chips options={FILTERS} value={filter} onChange={setFilter} />

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {list.map((m) => (
            <Card key={m.id} onPress={() => navigate(`/admin/member/${m.id}`)} style={{ padding: 14 }}>
              <RowView gap={12}>
                <Avatar name={m.name} size={48} />
                <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 3 }}>
                  <RowView style={{ justifyContent: 'space-between' }}>
                    <T size={15} weight="bold" numberOfLines={1} style={{ flex: 1 }}>
                      {m.name}
                    </T>
                    <Badge label={m.status} tone={statusTone[m.status]} small />
                  </RowView>
                  <T size={12} color={colors.muted}>
                    {m.plan} · until {m.expires}
                  </T>
                  <RowView gap={12} style={{ marginTop: 2 }}>
                    <RowView gap={4}>
                      <Flame size={13} color={(m.streak ?? 0) > 0 ? '#F97316' : colors.faint} />
                      <T size={12} weight="semibold" color={(m.streak ?? 0) > 0 ? colors.text : colors.faint}>
                        {m.streak ?? 0} day streak
                      </T>
                    </RowView>
                    {m.autopay ? (
                      <RowView gap={4}>
                        <Zap size={13} color={colors.violet} />
                        <T size={12} weight="semibold" color={colors.violet}>
                          AutoPay
                        </T>
                      </RowView>
                    ) : null}
                    {m.due > 0 ? (
                      <T size={12} weight="bold" color={colors.red}>
                        {money(m.due, cur)} due
                      </T>
                    ) : null}
                  </RowView>
                </div>
              </RowView>
            </Card>
          ))}
          {data.total > list.length ? (
            <T size={12} color={colors.muted} align="center">
              Showing {list.length} of {data.total}. Search to find others.
            </T>
          ) : null}
          {list.length === 0 ? (
            <Card style={{ alignItems: 'center', gap: 10, paddingTop: 28, paddingBottom: 28 }}>
              <T color={colors.muted} align="center">
                {q || filter !== 'All' ? 'No members match your filter.' : 'No members yet. Add your first gym member or import a CSV.'}
              </T>
              {!q && filter === 'All' ? <Button label="Add member" icon={Plus} small variant="dark" onPress={() => navigate('/admin/add-member')} /> : null}
            </Card>
          ) : null}
        </div>
      </Screen>

      <button
        type="button"
        onClick={() => navigate('/admin/add-member')}
        className="cursor-pointer border-none transition-opacity active:opacity-85 hover:opacity-95"
        style={{
          position: 'fixed',
          right: 20,
          bottom: 96,
          display: 'flex',
          flexDirection: 'row',
          alignItems: 'center',
          gap: 8,
          backgroundColor: colors.lime,
          paddingLeft: 20,
          paddingRight: 20,
          height: 56,
          borderRadius: radius.pill,
          boxShadow: '0 8px 16px rgba(0,0,0,0.2)',
          zIndex: 30,
        }}
      >
        <Plus size={20} color={colors.ink} strokeWidth={2.8} />
        <T size={15} weight="extrabold">
          Add member
        </T>
      </button>
    </div>
  );
}
