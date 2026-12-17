import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import { colors, space } from '@/theme';
import { Button, Card, ListRow, RowView, Screen, SectionTitle, T, Toggle } from '@/components/ui';
import { useSession } from '@/lib/session';

const pricing = [
  { plan: 'Starter', inr: '₹999', aed: 'AED 199', limit: '150 members' },
  { plan: 'Growth', inr: '₹2,499', aed: 'AED 449', limit: '600 members' },
  { plan: 'Pro', inr: '₹4,999', aed: 'AED 899', limit: 'Unlimited' },
];

export default function SuperSettings() {
  const navigate = useNavigate();
  const { signOut } = useSession();
  const [flags, setFlags] = useState({ socialAuto: true, arabic: true, marketplace: true, whiteLabel: false });

  return (
    <Screen dark>
      <T size={26} weight="extrabold" color={colors.white}>
        Platform settings
      </T>

      <SectionTitle title="Subscription plans" action="Edit" dark />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {pricing.map((p) => (
          <Card dark key={p.plan} style={{ gap: 4 }}>
            <RowView style={{ justifyContent: 'space-between' }}>
              <T size={16} weight="extrabold" color={colors.white}>
                {p.plan}
              </T>
              <T size={12} color={colors.faint}>
                {p.limit}
              </T>
            </RowView>
            <RowView gap={16}>
              <T size={14} color={colors.lime} weight="bold">
                🇮🇳 {p.inr}/mo
              </T>
              <T size={14} color={colors.white} weight="bold">
                🇦🇪 {p.aed}/mo
              </T>
            </RowView>
          </Card>
        ))}
      </div>

      <SectionTitle title="Feature flags" dark />
      <Card dark padded={false} style={{ paddingLeft: space.lg, paddingRight: space.lg, paddingTop: 4, paddingBottom: 4 }}>
        {(
          [
            ['socialAuto', 'Social Auto (AI-only tier)', 'AI edits and posts with no human check'],
            ['arabic', 'Arabic + right-to-left', 'For UAE gyms'],
            ['marketplace', 'Marketplace', 'Gym stores with split payments'],
            ['whiteLabel', 'White-label apps', 'Gym-branded store apps'],
          ] as const
        ).map(([k, title, sub], i, arr) => (
          <ListRow
            key={k}
            dark
            last={i === arr.length - 1}
            title={title}
            subtitle={sub}
            right={<Toggle value={flags[k]} onChange={(v) => setFlags((f) => ({ ...f, [k]: v }))} />}
          />
        ))}
      </Card>

      <SectionTitle title="Integrations" dark />
      <Card dark padded={false} style={{ paddingLeft: space.lg, paddingRight: space.lg, paddingTop: 4, paddingBottom: 4 }}>
        <ListRow dark title="Meta (WhatsApp + Instagram)" subtitle="Business verified · App Review approved" chevron onPress={() => {}} />
        <ListRow dark title="Razorpay (India)" subtitle="Route + Subscriptions live" chevron onPress={() => {}} />
        <ListRow dark title="UAE payment gateway" subtitle="Cards, Apple Pay, Tabby" chevron onPress={() => {}} />
        <ListRow dark last title="Claude API (AI editing + assistant)" subtitle="Spend cap per gym: ₹300/mo" chevron onPress={() => {}} />
      </Card>

      <Button label="Log out" icon={LogOut} variant="outlineDark" full onPress={() => void signOut().then(() => navigate('/login', { replace: true }))} />
    </Screen>
  );
}
