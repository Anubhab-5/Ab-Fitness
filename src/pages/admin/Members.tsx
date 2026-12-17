import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Flame, Plus, Upload, Zap } from 'lucide-react';
import { colors, money, radius, space } from '@/theme';
import { Avatar, Badge, Card, Chips, ErrorState, IconBtn, Loading, RowView, Screen, SearchBar, T } from '@/components/ui';
import { statusTone } from '@/data/mock';
import { useApi } from '@/lib/useApi';
import { useSession } from '@/lib/session';
import type { MemberCard, MemberStatus } from '@/lib/types';

type MembersPage = { counts: Record<MemberStatus, number>; total: number; members: MemberCard[] };

const FILTERS = ['All', 'Active', 'Due soon', 'Overdue', 'Expired', 'Frozen'] as const;

export default function Members() {
  const navigate = useNavigate();
  const { me } = useSession();
  const [q, setQ] = useState('');
  const [debounced, setDebounced] = useState('');
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('All');

  useEffect(() => {
    const t = setTimeout(() => setDebounced(q.trim()), 300);
    return () => clearTimeout(t);
  }, [q]);

  const params = new URLSearchParams();
  if (debounced) params.set('q', debounced);
  if (filter !== 'All') params.set('status', filter);
  const { data, error, loading, reload } = useApi<MembersPage>(`/gym/members?${params.toString()}`);
  const cur = me?.gym?.currency ?? 'INR';

  if (!data && loading) return <Loading />;
  if (!data) return <ErrorState message={error ?? 'Could not load'} onRetry={reload} />;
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
          <IconBtn icon={Upload} onPress={() => navigate('/admin/add-member')} />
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
            <T color={colors.muted} align="center" style={{ marginTop: space.xl }}>
              No members match.
            </T>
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
