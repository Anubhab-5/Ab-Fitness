import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, Plus } from 'lucide-react';
import { colors } from '@/theme';
import { Button, Card, Chips, ErrorState, Loading, RowView, Screen, SearchBar, T } from '@/components/ui';
import { TenantCard } from '@/components/TenantCard';
import { fetchSuperGyms } from '@/lib/firestoreApi';
import { useQuery } from '@/lib/useQuery';
import type { TenantGym } from '@/lib/types';

const FILTERS = ['All', 'India', 'UAE', 'Trial', 'Past due', 'Suspended'] as const;

export default function Gyms() {
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [f, setF] = useState<(typeof FILTERS)[number]>('All');
  const { data: tenants, error, loading, reload } = useQuery<TenantGym[]>(fetchSuperGyms, []);

  const list = useMemo(
    () =>
      (tenants ?? []).filter((g) => {
        const needle = q.trim().toLowerCase();
        const match = !needle || g.name.toLowerCase().includes(needle) || g.city.toLowerCase().includes(needle) || g.owner.toLowerCase().includes(needle);
        const filt = f === 'All' || g.country === f || g.status === f;
        return match && filt;
      }),
    [tenants, q, f],
  );

  if (!tenants && loading) return <Loading dark />;
  if (!tenants) return <ErrorState dark message={error ?? 'Could not load gyms'} onRetry={() => void reload()} />;

  return (
    <Screen dark>
      <RowView style={{ justifyContent: 'space-between' }}>
        <div>
          <T size={26} weight="extrabold" color={colors.white}>
            Gyms
          </T>
          <T size={13} color={colors.faint}>
            {tenants.length} tenant{tenants.length === 1 ? '' : 's'} · {tenants.filter((g) => g.status === 'Trial').length} on trial
          </T>
        </div>
        <Button label="New gym" icon={Plus} small onPress={() => navigate('/onboarding')} />
      </RowView>
      <SearchBar value={q} onChangeText={setQ} placeholder="Search gym, city, or owner" dark />
      <Chips options={FILTERS} value={f} onChange={setF} dark />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {list.map((g) => (
          <TenantCard key={g.id} g={g} />
        ))}
        {list.length === 0 ? (
          <Card dark style={{ gap: 10, alignItems: 'center', textAlign: 'center' }}>
            <Building2 size={26} color={colors.faint} />
            <T weight="bold" color={colors.white} align="center">
              {tenants.length === 0 ? 'No gyms created yet' : 'No gyms match your filter'}
            </T>
            <T size={13} color={colors.faint} align="center">
              {tenants.length === 0 ? 'Set up a gym workspace to start onboarding members.' : 'Try clearing the search query or choosing All.'}
            </T>
          </Card>
        ) : null}
      </div>
    </Screen>
  );
}
