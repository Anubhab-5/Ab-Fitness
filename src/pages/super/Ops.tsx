import { useState } from 'react';
import { Building2, CheckCircle2, Clapperboard, MessageCircle, RefreshCw, Sparkles, Users } from 'lucide-react';
import { colors, compactInr, space } from '@/theme';
import { Badge, Button, Card, ErrorState, IconTile, ListRow, Loading, Notice, RowView, Screen, SectionTitle, Segmented, StatCard, T } from '@/components/ui';
import { fetchSuperOverview, fetchSuperSocialQueue, updateSocialPost } from '@/lib/firestoreApi';
import { useQuery } from '@/lib/useQuery';
import type { Overview, SocialPost } from '@/lib/types';

const TABS = ['Social queue', 'Platform health'] as const;
const statusTone = {
  Posted: 'green',
  Scheduled: 'blue',
  'Needs approval': 'amber',
  Editing: 'violet',
} as const;

export default function Ops() {
  const [tab, setTab] = useState<(typeof TABS)[number]>('Social queue');
  const [notice, setNotice] = useState<{ text: string; tone: 'lime' | 'red' } | null>(null);

  const {
    data: posts,
    error: postsError,
    loading: postsLoading,
    reload: reloadPosts,
    setData: setPosts,
  } = useQuery<SocialPost[]>(fetchSuperSocialQueue, []);

  const {
    data: overview,
    error: ovError,
    loading: ovLoading,
    reload: reloadOverview,
  } = useQuery<Overview>(fetchSuperOverview, []);

  if ((!posts && postsLoading) || (!overview && ovLoading)) return <Loading dark />;
  if (postsError || ovError) {
    return (
      <ErrorState
        dark
        message={postsError || ovError || 'Could not load operations'}
        onRetry={() => {
          void reloadPosts();
          void reloadOverview();
        }}
      />
    );
  }

  const queue = posts ?? [];
  const pendingCount = queue.filter((p) => p.status === 'Editing' || p.status === 'Needs approval').length;

  async function advancePost(p: SocialPost) {
    setNotice(null);
    const nextStatus: SocialPost['status'] = p.status === 'Editing' ? 'Needs approval' : p.status === 'Needs approval' ? 'Scheduled' : 'Posted';
    try {
      await updateSocialPost(p.gymId, p.id, { status: nextStatus });
      setPosts((prev) => (prev ?? []).map((item) => (item.id === p.id ? { ...item, status: nextStatus } : item)));
      setNotice({ text: `Moved “${p.title}” (${p.gymName}) to ${nextStatus}.`, tone: 'lime' });
    } catch (e) {
      setNotice({ text: (e as Error).message, tone: 'red' });
    }
  }

  return (
    <Screen dark>
      <T size={26} weight="extrabold" color={colors.white}>
        Operations
      </T>
      <Segmented options={TABS} value={tab} onChange={setTab} dark />

      {notice ? <Notice text={notice.text} tone={notice.tone} /> : null}

      {tab === 'Social queue' ? (
        <>
          <RowView gap={12} wrap>
            <StatCard dark label="Total content items" value={String(queue.length)} icon={Clapperboard} />
            <StatCard dark label="Needs review / editing" value={String(pendingCount)} icon={Sparkles} />
          </RowView>
          <SectionTitle title="Cross-gym content queue" dark />
          {queue.length === 0 ? (
            <Card dark style={{ gap: 8, alignItems: 'center', textAlign: 'center' }}>
              <Clapperboard size={26} color={colors.faint} />
              <T weight="bold" color={colors.white}>
                No social posts scheduled yet
              </T>
              <T size={13} color={colors.faint} align="center">
                Posts created in any gym’s Grow &gt; Social calendar will appear here for HQ review.
              </T>
            </Card>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {queue.map((p) => (
                <Card dark key={p.id} style={{ gap: 10 }}>
                  <RowView style={{ justifyContent: 'space-between' }}>
                    <RowView gap={6}>
                      <Badge label={p.status} tone={statusTone[p.status]} small />
                      <Badge label={p.type} tone="dark" small />
                    </RowView>
                    <T size={12} color={colors.faint}>
                      {p.scheduledDate || 'Unscheduled'}
                    </T>
                  </RowView>
                  <div>
                    <T size={15} weight="bold" color={colors.white}>
                      {p.title}
                    </T>
                    <T size={12} color={colors.faint}>
                      {p.gymName || 'Gym workspace'}
                    </T>
                  </div>
                  {p.caption ? (
                    <T size={12} color={colors.faint} numberOfLines={2}>
                      {p.caption}
                    </T>
                  ) : null}
                  <RowView style={{ justifyContent: 'space-between' }}>
                    <T size={12} color={colors.faint}>
                      {p.views > 0 ? `${p.views.toLocaleString('en-IN')} views` : 'Draft'}
                    </T>
                    {p.status !== 'Posted' ? (
                      <Button
                        label={p.status === 'Scheduled' ? 'Mark Posted' : p.status === 'Needs approval' ? 'Approve & Schedule' : 'Send for Approval'}
                        small
                        variant={p.status === 'Needs approval' ? 'primary' : 'outlineDark'}
                        onPress={() => void advancePost(p)}
                      />
                    ) : (
                      <Badge label="Live" tone="green" small />
                    )}
                  </RowView>
                </Card>
              ))}
            </div>
          )}
        </>
      ) : (
        <>
          <Card dark style={{ gap: 6 }}>
            <RowView gap={12}>
              <IconTile icon={CheckCircle2} tone="green" />
              <div style={{ flex: 1 }}>
                <T size={15} weight="extrabold" color={colors.white}>
                  Live Firestore Telemetry
                </T>
                <T size={12} color={colors.faint}>
                  Real-time rollups across all gym workspaces
                </T>
              </div>
            </RowView>
          </Card>
          <Card dark padded={false} style={{ paddingLeft: space.lg, paddingRight: space.lg, paddingTop: 4, paddingBottom: 4 }}>
            <ListRow
              dark
              left={<IconTile icon={Building2} tone="dark" size={36} />}
              title="Active & trial gyms"
              subtitle={`${overview?.trials ?? 0} in trial · ${overview?.pastDue ?? 0} past due · ${overview?.suspended ?? 0} suspended`}
              right={<T weight="bold" color={colors.white}>{overview?.gyms ?? 0}</T>}
            />
            <ListRow
              dark
              left={<IconTile icon={Users} tone="dark" size={36} />}
              title="Managed gym members"
              subtitle="Across all gyms"
              right={<T weight="bold" color={colors.white}>{(overview?.membersManaged ?? 0).toLocaleString('en-IN')}</T>}
            />
            <ListRow
              dark
              left={<IconTile icon={MessageCircle} tone="dark" size={36} />}
              title="WhatsApp automation dispatches"
              subtitle="Logged this month across gyms"
              right={<T weight="bold" color={colors.white}>{(overview?.whatsappMessages ?? 0).toLocaleString('en-IN')}</T>}
            />
            <ListRow
              dark
              last
              left={<IconTile icon={Sparkles} tone="dark" size={36} />}
              title="Monthly member collections"
              subtitle="Paid invoices synced in Firestore"
              right={<T weight="bold" color={colors.white}>{compactInr(overview?.duesCollectedThisMonth ?? 0)}</T>}
            />
          </Card>
          <Button
            label="Refresh platform metrics"
            icon={RefreshCw}
            variant="violet"
            full
            onPress={async () => {
              await Promise.all([reloadPosts(), reloadOverview()]);
              setNotice({ text: 'Platform metrics synced from Firestore.', tone: 'lime' });
            }}
          />
        </>
      )}
    </Screen>
  );
}
