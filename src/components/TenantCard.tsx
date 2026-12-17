import { useNavigate } from 'react-router-dom';
import { colors, money } from '@/theme';
import type { TenantGym } from '@/lib/types';
import { Avatar, Badge, Card, Progress, RowView, T } from './ui';

export const tenantStatusTone = { Active: 'green', Trial: 'blue', 'Past due': 'amber', Suspended: 'red' } as const;
export const flag = (c: TenantGym['country']) => (c === 'India' ? '🇮🇳' : '🇦🇪');
export const healthColor = (h: number) => (h > 0.75 ? colors.lime : h > 0.5 ? colors.amber : colors.red);

export function TenantCard({ g }: { g: TenantGym }) {
  const navigate = useNavigate();
  return (
    <Card dark onPress={() => navigate(`/super/gym/${g.id}`)} style={{ gap: 12, padding: 14 }}>
      <RowView gap={12}>
        <Avatar name={g.name} size={46} />
        <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
          <RowView style={{ justifyContent: 'space-between' }}>
            <T size={15} weight="bold" color={colors.white} numberOfLines={1} style={{ flex: 1 }}>
              {g.name}
            </T>
            <Badge label={g.status} tone={tenantStatusTone[g.status]} small />
          </RowView>
          <T size={12} color={colors.faint}>
            {flag(g.country)} {g.city} · {g.plan} · {g.members} members
          </T>
        </div>
      </RowView>
      <RowView style={{ justifyContent: 'space-between' }}>
        <RowView gap={6}>
          {g.addons.length ? g.addons.map((a) => <Badge key={a} label={a} tone="dark" small />) : <T size={12} color={colors.faint}>No add-ons</T>}
        </RowView>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 2 }}>
          <T size={14} weight="extrabold" color={colors.white}>
            {money(g.mrr, g.currency)}
          </T>
          <T size={11} color={colors.faint}>
            /mo
          </T>
        </div>
      </RowView>
      <RowView gap={10}>
        <T size={11} color={colors.faint} weight="semibold">
          Health
        </T>
        <div style={{ flex: 1 }}>
          <Progress value={g.health} color={healthColor(g.health)} track={colors.ink3} height={6} />
        </div>
        <T size={11} color={colors.white} weight="bold">
          {Math.round(g.health * 100)}
        </T>
      </RowView>
    </Card>
  );
}
