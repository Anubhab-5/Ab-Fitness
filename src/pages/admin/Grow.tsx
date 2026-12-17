import { useNavigate } from 'react-router-dom';
import { ArrowUpRight, Layers, Store, Zap } from 'lucide-react';
import { colors, compactMoney, radius, space } from '@/theme';
import { Badge, Card, IconTile, InstagramIcon, Progress, RowView, Screen, T } from '@/components/ui';
import { socialStats } from '@/data/mock';
import { useApi } from '@/lib/useApi';
import { useSession } from '@/lib/session';
import type { Automation, Plan, StorePage } from '@/lib/types';

export default function Grow() {
  const navigate = useNavigate();
  const { me } = useSession();
  const cur = me?.gym?.currency ?? 'INR';
  const automations = useApi<Automation[]>('/gym/automations').data ?? [];
  const plans = useApi<Plan[]>('/gym/plans').data ?? [];
  const store = useApi<StorePage>('/gym/products').data;
  const activeAuto = automations.filter((a) => a.enabled).length;
  const popular = plans.find((p) => p.popular);

  return (
    <Screen>
      <div>
        <T size={26} weight="extrabold">
          Grow
        </T>
        <T size={13} color={colors.muted}>
          Automations, Instagram and your store
        </T>
      </div>

      {/* Social — hero card */}
      <Card padded={false} onPress={() => navigate('/admin/social')} style={{ overflow: 'hidden' }}>
        <div
          style={{
            background: 'linear-gradient(135deg, #7C5CFF 0%, #E1306C 55%, #F77737 100%)',
            padding: space.xl,
            display: 'flex',
            flexDirection: 'column',
            gap: space.md,
            borderRadius: radius.lg,
          }}
        >
          <RowView style={{ justifyContent: 'space-between' }}>
            <RowView gap={10}>
              <div
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 13,
                  backgroundColor: 'rgba(255,255,255,0.2)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <InstagramIcon size={22} />
              </div>
              <div>
                <T size={16} weight="extrabold" color={colors.white}>
                  Social
                </T>
                <T size={12} color="rgba(255,255,255,0.8)">
                  @{me?.gym?.instagramHandle || 'ironpulse.fitness'} · Social Plus
                </T>
              </div>
            </RowView>
            <ArrowUpRight size={22} color={colors.white} />
          </RowView>
          <RowView gap={24}>
            <div>
              <T size={24} weight="extrabold" color={colors.white}>
                {socialStats.followers.toLocaleString('en-IN')}
              </T>
              <T size={12} color="rgba(255,255,255,0.8)">
                followers · +{socialStats.followersDelta}%
              </T>
            </div>
            <div>
              <T size={24} weight="extrabold" color={colors.white}>
                {(socialStats.reach / 1000).toFixed(1)}k
              </T>
              <T size={12} color="rgba(255,255,255,0.8)">
                reach · +{socialStats.reachDelta}%
              </T>
            </div>
          </RowView>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <T size={12} color={colors.white} weight="semibold">
              {socialStats.reelsThisMonth} of {socialStats.reelsQuota} reels this month · 1 needs your approval
            </T>
            <Progress value={socialStats.reelsThisMonth / socialStats.reelsQuota} color={colors.white} track="rgba(255,255,255,0.25)" />
          </div>
        </div>
      </Card>

      <Card onPress={() => navigate('/admin/automations')} style={{ gap: 12 }}>
        <RowView style={{ justifyContent: 'space-between' }}>
          <RowView gap={12}>
            <IconTile icon={Zap} tone="lime" size={44} />
            <div>
              <T size={16} weight="extrabold">
                Automations
              </T>
              <T size={12} color={colors.muted}>
                {activeAuto} of {automations.length} running on WhatsApp
              </T>
            </div>
          </RowView>
          <Badge label="Autopilot" tone="lime" />
        </RowView>
        <RowView gap={8} wrap>
          {automations.slice(0, 4).map((a) => (
            <Badge key={a.id} label={a.title} tone="neutral" small />
          ))}
        </RowView>
      </Card>

      <Card onPress={() => navigate('/admin/store')} style={{ gap: 12 }}>
        <RowView style={{ justifyContent: 'space-between' }}>
          <RowView gap={12}>
            <IconTile icon={Store} tone="amber" size={44} />
            <div>
              <T size={16} weight="extrabold">
                Gym store
              </T>
              <T size={12} color={colors.muted}>
                {store?.orders ?? 0} items sold · {store?.products.length ?? 0} products
              </T>
            </div>
          </RowView>
          <T size={18} weight="extrabold">
            {compactMoney(store?.sales ?? 0, cur)}
          </T>
        </RowView>
      </Card>

      <Card onPress={() => navigate('/admin/plans')} style={{ gap: 12 }}>
        <RowView style={{ justifyContent: 'space-between' }}>
          <RowView gap={12}>
            <IconTile icon={Layers} tone="violet" size={44} />
            <div>
              <T size={16} weight="extrabold">
                Plans & pricing
              </T>
              <T size={12} color={colors.muted}>
                {plans.length} plans{popular ? ` · ${popular.name} is most popular` : ''}
              </T>
            </div>
          </RowView>
          <ArrowUpRight size={20} color={colors.faint} />
        </RowView>
      </Card>
    </Screen>
  );
}
