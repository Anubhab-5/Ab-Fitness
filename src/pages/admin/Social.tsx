import { useState } from 'react';
import { Check, Clapperboard, Eye, Image as ImageIcon, Upload, X } from 'lucide-react';
import { colors, radius, space } from '@/theme';
import { Badge, Button, Card, IconTile, ListRow, Notice, PageHeader, RowView, Screen, SectionTitle, T } from '@/components/ui';
import { posts as initialPosts, socialStats } from '@/data/mock';

const stageTone = { Scheduled: 'blue', 'Needs approval': 'amber', Editing: 'violet', Posted: 'green' } as const;

export default function Social() {
  const [postList, setPostList] = useState(initialPosts);
  const [feedback, setFeedback] = useState<string | null>(null);
  const approval = postList.find((p) => p.status === 'Needs approval');

  function approvePost(id: string) {
    setPostList((prev) => prev.map((p) => (p.id === id ? { ...p, status: 'Scheduled' as const } : p)));
    setFeedback('Post approved and scheduled.');
  }

  function requestChanges(id: string) {
    setPostList((prev) => prev.map((p) => (p.id === id ? { ...p, status: 'Editing' as const } : p)));
    setFeedback('Sent back to editor for revisions.');
  }

  return (
    <Screen>
      <PageHeader title="Social" subtitle="@ironpulse.fitness · Social Plus" />

      <div style={{ borderRadius: radius.xl, overflow: 'hidden' }}>
        <div
          style={{
            background: 'linear-gradient(135deg, #0B0D12 0%, #2B1D5C 100%)',
            padding: space.xl,
            display: 'flex',
            flexDirection: 'column',
            gap: space.md,
          }}
        >
          <T size={16} weight="extrabold" color={colors.white}>
            Send us raw clips — we edit and post
          </T>
          <T size={13} color={colors.faint}>
            Shoot on your phone. AI makes the first cut, our editor polishes it, you approve, and it posts at the best time.
          </T>
          <Button label="Upload clips" icon={Upload} onPress={() => setFeedback('Clip upload queue ready — connect Meta & storage to upload raw reels.')} />
          <RowView gap={10}>
            {[
              { k: 'Uploaded', v: '1' },
              { k: 'Editing', v: String(postList.filter((p) => p.status === 'Editing').length) },
              { k: 'Approve', v: String(postList.filter((p) => p.status === 'Needs approval').length) },
              { k: 'Scheduled', v: String(postList.filter((p) => p.status === 'Scheduled').length) },
            ].map((s, i) => (
              <div key={s.k} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                <div
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: 15,
                    backgroundColor: i === 2 ? colors.lime : colors.ink3,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <T size={12} weight="extrabold" color={i === 2 ? colors.ink : colors.white}>
                    {s.v}
                  </T>
                </div>
                <T size={11} color={colors.faint} weight="semibold">
                  {s.k}
                </T>
              </div>
            ))}
          </RowView>
        </div>
      </div>

      {feedback ? <Notice text={feedback} tone="green" /> : null}

      {approval ? (
        <Card style={{ gap: 12, border: `1.5px solid ${colors.amber}` }}>
          <RowView style={{ justifyContent: 'space-between' }}>
            <Badge label="Needs your approval" tone="amber" />
            <T size={12} color={colors.muted}>
              Posts {approval.date}
            </T>
          </RowView>
          <RowView gap={12}>
            <div
              style={{
                background: 'linear-gradient(135deg, #7C5CFF 0%, #E1306C 100%)',
                width: 72,
                height: 96,
                borderRadius: 14,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <ImageIcon size={26} color={colors.white} />
            </div>
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4 }}>
              <T size={15} weight="bold">
                {approval.title}
              </T>
              <T size={12} color={colors.muted} numberOfLines={3}>
                “New year, new you 💪 Join for 3 months, get 1 free. Offer ends 31 Dec. #IronPulse #MumbaiFitness”
              </T>
            </div>
          </RowView>
          <RowView gap={10}>
            <Button label="Approve" icon={Check} small variant="dark" onPress={() => approvePost(approval.id)} />
            <Button label="Ask for changes" icon={X} small variant="outline" onPress={() => requestChanges(approval.id)} />
          </RowView>
        </Card>
      ) : null}

      <RowView gap={12}>
        <Card style={{ flex: 1, gap: 4 }}>
          <T size={22} weight="extrabold">
            {socialStats.followers.toLocaleString('en-IN')}
          </T>
          <T size={12} color={colors.muted}>
            Followers · +{socialStats.followersDelta}%
          </T>
        </Card>
        <Card style={{ flex: 1, gap: 4 }}>
          <T size={22} weight="extrabold">
            {(socialStats.reach / 1000).toFixed(1)}k
          </T>
          <T size={12} color={colors.muted}>
            Reach · +{socialStats.reachDelta}%
          </T>
        </Card>
      </RowView>

      <SectionTitle title="Content calendar" />
      <Card padded={false} style={{ paddingLeft: space.lg, paddingRight: space.lg, paddingTop: 4, paddingBottom: 4 }}>
        {postList.map((p, i) => (
          <ListRow
            key={p.id}
            last={i === postList.length - 1}
            left={<IconTile icon={p.type === 'Reel' ? Clapperboard : ImageIcon} tone={p.type === 'Reel' ? 'violet' : 'blue'} size={38} />}
            title={p.title}
            subtitle={`${p.type} · ${p.date}`}
            right={
              p.views ? (
                <RowView gap={4}>
                  <Eye size={13} color={colors.muted} />
                  <T size={12} weight="bold">
                    {(p.views / 1000).toFixed(1)}k
                  </T>
                </RowView>
              ) : (
                <Badge label={p.status} tone={stageTone[p.status]} small />
              )
            }
          />
        ))}
      </Card>
    </Screen>
  );
}
