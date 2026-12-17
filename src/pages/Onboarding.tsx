import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { ArrowRight, Sparkles } from 'lucide-react';
import { colors, space } from '@/theme';
import { Button, Card, Field, Loading, Notice, RowView, Screen, Segmented, T } from '@/components/ui';
import { Logo } from '@/components/Logo';
import { api } from '@/lib/api';
import { useSession } from '@/lib/session';
import type { Me } from '@/lib/types';

const COUNTRIES = ['India', 'UAE'] as const;

export default function Onboarding() {
  const { ready, me, refresh, signOut } = useSession();
  const navigate = useNavigate();
  const [gymName, setGymName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [city, setCity] = useState('');
  const [country, setCountry] = useState<(typeof COUNTRIES)[number]>('India');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!ready) return <Loading />;
  if (!me) return <Navigate to="/login" replace />;
  if (!me.needsGym) return <Navigate to="/" replace />;

  async function create() {
    setBusy(true);
    setError(null);
    try {
      await api<Me>('/auth/gym', { method: 'POST', body: { gymName, ownerName, city, country } });
      await refresh();
      navigate('/admin', { replace: true });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Logo dark={false} />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: space.md }}>
        <RowView gap={6}>
          <Sparkles size={16} color={colors.violet} />
          <T size={13} weight="bold" color={colors.violet}>
            14-day free trial · no card needed
          </T>
        </RowView>
        <T size={28} weight="extrabold" style={{ lineHeight: '34px' }}>
          Set up your gym
        </T>
        <T color={colors.muted}>We’ll add starter plans and switch on WhatsApp reminders for you. You can change everything later.</T>
      </div>
      <Card style={{ gap: space.md }}>
        <Field label="Gym name" value={gymName} onChangeText={setGymName} placeholder="e.g. Iron Pulse Fitness" />
        <Field label="Your name" value={ownerName} onChangeText={setOwnerName} placeholder="e.g. Rahul Mehta" />
        <Field label="City" value={city} onChangeText={setCity} placeholder="e.g. Mumbai or Dubai" />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <T size={13} weight="semibold" color={colors.muted}>
            Country
          </T>
          <Segmented options={COUNTRIES} value={country} onChange={setCountry} />
        </div>
      </Card>
      {error ? <Notice text={error} /> : null}
      <Button label={busy ? 'Creating…' : 'Create my gym'} icon={ArrowRight} full onPress={() => void create()} />
      <Button label="Use a different number" variant="ghost" full onPress={() => void signOut().then(() => navigate('/login', { replace: true }))} />
    </Screen>
  );
}
