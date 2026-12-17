import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Ban, CheckCircle2, LogIn, MessageCircle, Receipt } from 'lucide-react';
import { colors, money, space } from '@/theme';
import {
  Avatar,
  Badge,
  Button,
  Card,
  ConfirmModal,
  ErrorState,
  IconTile,
  InstagramIcon,
  ListRow,
  Loading,
  Notice,
  PageHeader,
  Progress,
  Ring,
  RowView,
  Screen,
  SectionTitle,
  T,
} from '@/components/ui';
import { flag, healthColor, tenantStatusTone } from '@/components/TenantCard';
import { fetchSuperGymDetail, updateGymStatus } from '@/lib/firestoreApi';
import { useSession } from '@/lib/session';
import { useQuery } from '@/lib/useQuery';
import type { TenantDetail } from '@/lib/types';

export default function GymDetail() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { actAsGym } = useSession();
  const { data: g, error, loading, reload, setData } = useQuery<TenantDetail>(
    id ? () => fetchSuperGymDetail(id) : null,
    [id],
  );
  const [msg, setMsg] = useState<{ text: string; tone: 'green' | 'red' } | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  if (!g && loading) return <Loading dark />;
  if (!g) return <ErrorState dark message={error ?? 'Could not load gym'} onRetry={() => void reload()} />;
  const limit = g.memberLimit;
  const nextStatus: TenantDetail['status'] = g.status === 'Suspended' ? 'Active' : 'Suspended';

  async function applyStatus(status: TenantDetail['status']) {
    if (!g) return;
    setBusy(true);
    setMsg(null);
    try {
      setData(await updateGymStatus(g.id, status));
      setMsg({ text: status === 'Suspended' ? `${g.name} suspended.` : `${g.name} reactivated.`, tone: 'green' });
      setConfirmOpen(false);
    } catch (e) {
      setMsg({ text: (e as Error).message, tone: 'red' });
    } finally {
      setBusy(false);
    }
  }

  function openAsGym() {
    if (!g) return;
    actAsGym(g);
    navigate('/admin');
  }

  return (
    <Screen dark>
      <PageHeader title={g.name} subtitle={`${flag(g.country)} ${g.city} · since ${g.joined}`} dark />

      {msg ? <Notice text={msg.text} tone={msg.tone} /> : null}

      <Card dark style={{ gap: space.md }}>
        <RowView gap={14}>
          <Avatar name={g.name} size={60} ring={colors.violet} />
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4 }}>
            <T size={18} weight="extrabold" color={colors.white}>
              {g.owner || 'Owner pending'}
            </T>
            <RowView gap={6}>
              <Badge label={g.status} tone={tenantStatusTone[g.status]} small />
              <Badge label={`${g.plan} plan`} tone="violet" small />
            </RowView>
          </div>
          <Ring value={g.health} size={64} stroke={8} color={healthColor(g.health)}>
            <T size={14} weight="extrabold" color={colors.white}>
              {Math.round(g.health * 100)}
            </T>
          </Ring>
        </RowView>
        <RowView gap={10}>
          {[
            { k: 'MRR', v: money(g.mrr, g.currency) },
            { k: 'Active members', v: String(g.members) },
            { k: 'Add-ons', v: String(g.addons.length) },
          ].map((s) => (
            <div key={s.k} style={{ flex: 1, backgroundColor: colors.ink3, borderRadius: 14, padding: 12, display: 'flex', flexDirection: 'column', gap: 2 }}>
              <T size={16} weight="extrabold" color={colors.white}>
                {s.v}
              </T>
              <T size={11} color={colors.faint}>
                {s.k}
              </T>
            </div>
          ))}
        </RowView>
        {limit ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <RowView style={{ justifyContent: 'space-between' }}>
              <T size={12} color={colors.faint}>
                Member limit
              </T>
              <T size={12} weight="bold" color={colors.white}>
                {g.members} / {limit}
              </T>
            </RowView>
            <Progress value={g.members / limit} color={g.members / limit > 0.8 ? colors.amber : colors.violet} track={colors.ink3} />
            {g.members / limit > 0.8 ? (
              <T size={12} color={colors.amber} weight="semibold">
                Close to limit — good candidate for plan upgrade
              </T>
            ) : null}
          </div>
        ) : (
          <T size={12} color={colors.faint}>
            Unlimited member capacity on {g.plan} plan
          </T>
        )}
      </Card>

      <RowView gap={10} wrap>
        <Button label="Open as gym" icon={LogIn} small variant="violet" onPress={openAsGym} />
        {g.status === 'Trial' ? (
          <Button label="Mark Active" icon={CheckCircle2} small variant="outlineDark" onPress={() => void applyStatus('Active')} />
        ) : null}
        {g.status === 'Active' ? (
          <Button label="Mark Past due" small variant="outlineDark" onPress={() => void applyStatus('Past due')} />
        ) : null}
      </RowView>

      <SectionTitle title="Usage this month" dark />
      <Card dark padded={false} style={{ paddingLeft: space.lg, paddingRight: space.lg, paddingTop: 4, paddingBottom: 4 }}>
        <ListRow
          dark
          left={<IconTile icon={MessageCircle} tone="green" size={34} />}
          title="WhatsApp messages"
          subtitle={`${Math.max(0, g.whatsappCredit - g.whatsappUsed)} credits remaining`}
          right={
            <T weight="bold" color={colors.white}>
              {g.usage.whatsappThisMonth.toLocaleString('en-IN')}
            </T>
          }
        />
        <ListRow
          dark
          title="Check-ins"
          right={
            <T weight="bold" color={colors.white}>
              {g.usage.checkinsThisMonth.toLocaleString('en-IN')}
            </T>
          }
        />
        <ListRow
          dark
          last
          title="Member dues collected"
          right={
            <T weight="bold" color={colors.white}>
              {money(g.usage.duesCollected, g.currency)}
            </T>
          }
        />
      </Card>

      <SectionTitle title="Account & billing" dark />
      <Card dark padded={false} style={{ paddingLeft: space.lg, paddingRight: space.lg, paddingTop: 4, paddingBottom: 4 }}>
        <ListRow
          dark
          left={<IconTile icon={Receipt} tone="dark" size={36} />}
          title={`${g.plan} subscription`}
          subtitle={g.status === 'Trial' ? 'Free trial' : `${money(g.mrr, g.currency)}/mo`}
          right={<Badge label={g.status} tone={tenantStatusTone[g.status]} small />}
        />
        <ListRow
          dark
          last
          left={
            <div style={{ width: 36, height: 36, borderRadius: 11, backgroundColor: '#E1306C', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <InstagramIcon size={18} />
            </div>
          }
          title="Instagram"
          subtitle={g.instagramHandle ? `@${g.instagramHandle}` : 'Not linked'}
        />
      </Card>

      {g.status === 'Suspended' ? (
        <Button label="Reactivate gym" icon={CheckCircle2} variant="primary" full onPress={() => setConfirmOpen(true)} />
      ) : (
        <Button label="Suspend gym" icon={Ban} variant="outlineDark" full onPress={() => setConfirmOpen(true)} />
      )}

      <ConfirmModal
        open={confirmOpen}
        title={nextStatus === 'Suspended' ? `Suspend ${g.name}?` : `Reactivate ${g.name}?`}
        message={
          nextStatus === 'Suspended'
            ? 'This marks the gym workspace as suspended in billing and HQ views.'
            : 'This restores active workspace billing status for the gym.'
        }
        confirmLabel={nextStatus === 'Suspended' ? 'Suspend gym' : 'Reactivate'}
        busy={busy}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() => void applyStatus(nextStatus)}
      />
    </Screen>
  );
}
