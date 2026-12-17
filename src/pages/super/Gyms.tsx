import { useMemo, useState } from 'react';
import { colors } from '@/theme';
import { Chips, ErrorState, Loading, RowView, Screen, SearchBar, T } from '@/components/ui';
import { TenantCard } from '@/components/TenantCard';
import { useApi } from '@/lib/useApi';
import type { TenantGym } from '@/lib/types';

const FILTERS = ['All', 'India', 'UAE', 'Trial', 'Past due', 'Suspended'] as const;

export default function Gyms() {
  const [q, setQ] = useState('');
  const [f, setF] = useState<(typeof FILTERS)[number]>('All');
  const { data: tenants, error, loading, reload } = useApi<TenantGym[]>('/super/gyms');
  const list = useMemo(
    () =>
      (tenants ?? []).filter((g) => {
        const match = g.name.toLowerCase().includes(q.toLowerCase()) || g.city.toLowerCase().includes(q.toLowerCase());
        const filt = f === 'All' || g.country === f || g.status === f;
        return match && filt;
      }),
    [tenants, q, f],
  );
  if (!tenants && loading) return <Loading dark />;
  if (!tenants) return <ErrorState dark message={error ?? 'Could not load'} onRetry={reload} />;

  return (
    <Screen dark>
      <RowView style={{ justifyContent: 'space-between' }}>
        <div>
          <T size={26} weight="extrabold" color={colors.white}>
            Gyms
          </T>
          <T size={13} color={colors.faint}>
            {tenants.length} tenants · {tenants.filter((g) => g.status === 'Trial').length} on trial
          </T>
        </div>
      </RowView>
      <SearchBar value={q} onChangeText={setQ} placeholder="Search gym or city" dark />
      <Chips options={FILTERS} value={f} onChange={setF} dark />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {list.map((g) => (
          <TenantCard key={g.id} g={g} />
        ))}
        {list.length === 0 ? (
          <T color={colors.faint} align="center">
            No gyms match.
          </T>
        ) : null}
      </div>
    </Screen>
  );
}
