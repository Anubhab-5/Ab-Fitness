import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, LogOut } from 'lucide-react';
import { colors, inr, space } from '@/theme';
import { Button, Card, ErrorState, IconTile, ListRow, Loading, Notice, RowView, Screen, SectionTitle, T, Toggle } from '@/components/ui';
import { fetchPlatformConfig, updatePlatformConfig } from '@/lib/firestoreApi';
import { PLAN_CATALOG } from '@/lib/gymMath';
import { useSession } from '@/lib/session';
import { useQuery } from '@/lib/useQuery';
import type { PlatformConfig } from '@/lib/types';

const PLANS = ['Starter', 'Growth', 'Pro'] as const;

export default function SuperSettings() {
  const navigate = useNavigate();
  const { signOut } = useSession();
  const { data: flags, error, loading, reload, setData } = useQuery<PlatformConfig>(fetchPlatformConfig, []);
  const [notice, setNotice] = useState<{ text: string; tone: 'green' | 'red' } | null>(null);

  if (!flags && loading) return <Loading dark />;
  if (!flags) return <ErrorState dark message={error ?? 'Could not load settings'} onRetry={() => void reload()} />;

  async function toggleFlag(key: keyof PlatformConfig, value: boolean) {
    if (!flags) return;
    const next = { ...flags, [key]: value };
    setData(next);
    setNotice(null);
    try {
      await updatePlatformConfig(next);
      setNotice({ text: 'Platform setting saved.', tone: 'green' });
    } catch (e) {
      setData(flags);
      setNotice({ text: (e as Error).message, tone: 'red' });
    }
  }

  return (
    <Screen dark>
      <T size={26} weight="extrabold" color={colors.white}>
        Platform settings
      </T>

      {notice ? <Notice text={notice.text} tone={notice.tone} /> : null}

      <SectionTitle title="Subscription plans" dark />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {PLANS.map((plan) => {
          const inSpec = PLAN_CATALOG.INR[plan];
          const aeSpec = PLAN_CATALOG.AED[plan];
          return (
            <Card dark key={plan} style={{ gap: 4 }}>
              <RowView style={{ justifyContent: 'space-between' }}>
                <T size={16} weight="extrabold" color={colors.white}>
                  {plan}
                </T>
                <T size={12} color={colors.faint}>
                  {inSpec.limit ? `${inSpec.limit} members` : 'Unlimited members'}
                </T>
              </RowView>
              <RowView gap={16}>
                <T size={14} color={colors.lime} weight="bold">
                  🇮🇳 {inr(inSpec.price)}/mo
                </T>
                <T size={14} color={colors.white} weight="bold">
                  🇦🇪 AED {aeSpec.price}/mo
                </T>
              </RowView>
            </Card>
          );
        })}
      </div>

      <SectionTitle title="Feature flags" dark />
      <Card dark padded={false} style={{ paddingLeft: space.lg, paddingRight: space.lg, paddingTop: 4, paddingBottom: 4 }}>
        {(
          [
            ['socialAuto', 'Social Auto (AI-only tier)', 'AI drafts and scheduling workflows for gyms'],
            ['arabic', 'Arabic + right-to-left', 'Localization support for UAE gyms'],
            ['marketplace', 'Marketplace', 'Gym merchandise storefronts and order tracking'],
            ['whiteLabel', 'White-label apps', 'Custom gym-branded storefront mode'],
          ] as const
        ).map(([k, title, sub], i, arr) => (
          <ListRow
            key={k}
            dark
            last={i === arr.length - 1}
            title={title}
            subtitle={sub}
            right={<Toggle ariaLabel={title} value={flags[k]} onChange={(v) => void toggleFlag(k, v)} />}
          />
        ))}
      </Card>

      <SectionTitle title="Platform services" dark />
      <Card dark padded={false} style={{ paddingLeft: space.lg, paddingRight: space.lg, paddingTop: 4, paddingBottom: 4 }}>
        <ListRow
          dark
          left={<IconTile icon={CheckCircle2} tone="green" size={34} />}
          title="Firebase Authentication"
          subtitle="Google Sign-In active"
        />
        <ListRow
          dark
          left={<IconTile icon={CheckCircle2} tone="green" size={34} />}
          title="Cloud Firestore"
          subtitle="Multi-tenant gym database & security rules deployed"
        />
        <ListRow
          dark
          last
          left={<IconTile icon={CheckCircle2} tone="green" size={34} />}
          title="WhatsApp deep links"
          subtitle="Click-to-chat member renewal reminders enabled"
        />
      </Card>

      <Button label="Log out" icon={LogOut} variant="outlineDark" full onPress={() => void signOut().then(() => navigate('/login', { replace: true }))} />
    </Screen>
  );
}
