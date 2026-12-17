import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, CreditCard, Crown, Globe, Layers, LogOut, MessageCircle, ShieldCheck, Users } from 'lucide-react';
import { colors, money, space } from '@/theme';
import { Avatar, Badge, Button, Card, IconTile, InstagramIcon, ListRow, RowView, Screen, SectionTitle, Segmented, T } from '@/components/ui';
import { useSession } from '@/lib/session';

const PLAN_PRICE = { INR: { Starter: 999, Growth: 2499, Pro: 4999 }, AED: { Starter: 199, Growth: 449, Pro: 899 } } as const;
const PLAN_LIMIT = { Starter: 150, Growth: 600, Pro: 0 } as const;
const LANGS = ['English', 'العربية', 'हिंदी'] as const;

export default function Settings() {
  const navigate = useNavigate();
  const [lang, setLang] = useState<(typeof LANGS)[number]>('English');
  const { me, actingGym, signOut } = useSession();
  const gym = me?.gym;
  if (!gym) return null;
  const limit = PLAN_LIMIT[gym.plan];

  return (
    <Screen>
      <T size={26} weight="extrabold">
        Settings
      </T>

      <Card dark style={{ gap: space.md }}>
        <RowView gap={14}>
          <Avatar name={gym.name} size={56} ring={colors.lime} />
          <div style={{ flex: 1 }}>
            <T size={17} weight="extrabold" color={colors.white}>
              {gym.name}
            </T>
            <T size={12} color={colors.faint}>
              {[gym.branch, gym.city].filter(Boolean).join(', ')} · {gym.country}
            </T>
          </div>
        </RowView>
        <RowView style={{ justifyContent: 'space-between', backgroundColor: colors.ink3, borderRadius: 14, padding: 12 }}>
          <RowView gap={10}>
            <Crown size={18} color={colors.lime} />
            <div>
              <T size={14} weight="bold" color={colors.white}>
                {gym.plan} plan · {money(PLAN_PRICE[gym.currency][gym.plan], gym.currency)}/mo
              </T>
              <T size={12} color={colors.faint}>
                {gym.status === 'Trial' ? 'Free trial' : gym.status} · {limit ? `up to ${limit} members` : 'unlimited members'}
              </T>
            </div>
          </RowView>
        </RowView>
        <Button label="Upgrade to Pro — 3% store commission" small />
      </Card>

      <SectionTitle title="Connections" />
      <Card padded={false} style={{ paddingLeft: space.lg, paddingRight: space.lg, paddingTop: 4, paddingBottom: 4 }}>
        <ListRow
          left={<IconTile icon={MessageCircle} tone="green" size={38} />}
          title="WhatsApp Business"
          subtitle="Official API · setup pending"
          right={<Badge label="Coming soon" tone="amber" small />}
        />
        <ListRow
          left={
            <div style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: '#E1306C', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <InstagramIcon size={19} />
            </div>
          }
          title="Instagram"
          subtitle={gym.instagramHandle ?? 'Not connected'}
          right={<Badge label={gym.instagramHandle ? 'Connected' : 'Connect'} tone={gym.instagramHandle ? 'green' : 'neutral'} small />}
        />
        <ListRow
          last
          left={<IconTile icon={CreditCard} tone="blue" size={38} />}
          title="Payments (Razorpay)"
          subtitle="UPI AutoPay, cards, split payments"
          right={<Badge label="Coming soon" tone="amber" small />}
        />
      </Card>

      <SectionTitle title="Gym" />
      <Card padded={false} style={{ paddingLeft: space.lg, paddingRight: space.lg, paddingTop: 4, paddingBottom: 4 }}>
        <ListRow left={<IconTile icon={Building2} tone="violet" size={38} />} title="Gym profile & branches" subtitle="1 branch · GSTIN added" chevron onPress={() => {}} />
        <ListRow left={<IconTile icon={Users} tone="blue" size={38} />} title="Staff & roles" subtitle="Manager, 2 front desk, 3 trainers" chevron onPress={() => {}} />
        <ListRow left={<IconTile icon={Layers} tone="amber" size={38} />} title="Plans & pricing" subtitle="Prices and durations" chevron onPress={() => navigate('/admin/plans')} />
        <ListRow last left={<IconTile icon={ShieldCheck} tone="green" size={38} />} title="Privacy & data" subtitle="Member consent, exports" chevron onPress={() => {}} />
      </Card>

      <SectionTitle title="Language" />
      <Card style={{ gap: 10 }}>
        <RowView gap={10}>
          <Globe size={18} color={colors.muted} />
          <T size={13} color={colors.muted}>
            App and WhatsApp message language
          </T>
        </RowView>
        <Segmented options={LANGS} value={lang} onChange={setLang} />
      </Card>

      {actingGym ? null : <Button label="Log out" icon={LogOut} variant="outline" full onPress={() => void signOut().then(() => navigate('/login', { replace: true }))} />}
      <T size={12} color={colors.faint} align="center">
        Uplift v0.1 · web edition
      </T>
    </Screen>
  );
}
