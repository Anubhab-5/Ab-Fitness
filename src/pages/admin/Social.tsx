import { useState } from 'react';
import { Check, Clapperboard, Eye, Image as ImageIcon, Plus, Trash2, Upload, X } from 'lucide-react';
import { colors, radius, space } from '@/theme';
import { Badge, Button, Card, Chips, ErrorState, Field, IconTile, ListRow, Loading, Notice, PageHeader, RowView, Screen, SectionTitle, T } from '@/components/ui';
import { createSocialPost, deleteSocialPost, fetchSocialPosts, updateGymProfile, updateSocialPost } from '@/lib/firestoreApi';
import { socialPostInputSchema } from '@/lib/gymMath';
import { useSession } from '@/lib/session';
import type { SocialPost } from '@/lib/types';
import { useQuery } from '@/lib/useQuery';

const stageTone = { Scheduled: 'blue', 'Needs approval': 'amber', Editing: 'violet', Posted: 'green' } as const;
const POST_TYPES = ['Reel', 'Post', 'Story'] as const;

export default function Social() {
  const { me, refresh } = useSession();
  const gym = me?.gym ?? null;
  const { data: postList, error, loading, reload, setData } = useQuery<SocialPost[]>(
    gym ? () => fetchSocialPosts(gym.id) : null,
    [gym?.id],
  );
  const [adding, setAdding] = useState(false);
  const [editingHandle, setEditingHandle] = useState(false);
  const [handleInput, setHandleInput] = useState(gym?.instagramHandle ?? '');
  const [form, setForm] = useState<{ title: string; caption: string; type: (typeof POST_TYPES)[number]; scheduledDate: string }>({
    title: '',
    caption: '',
    type: 'Reel',
    scheduledDate: '',
  });
  const [feedback, setFeedback] = useState<{ text: string; tone: 'green' | 'red' } | null>(null);

  if (!postList && loading) return <Loading />;
  if (!postList || !gym) return <ErrorState message={error ?? 'Could not load social calendar'} onRetry={() => void reload()} />;

  const approval = postList.find((p) => p.status === 'Needs approval');
  const totalViews = postList.reduce((a, p) => a + p.views, 0);

  async function saveHandle() {
    if (!gym) return;
    const clean = handleInput.trim().replace(/^@/, '');
    await updateGymProfile(gym.id, { instagramHandle: clean || null });
    await refresh();
    setEditingHandle(false);
    setFeedback({ text: clean ? `Connected @${clean}` : 'Instagram handle cleared', tone: 'green' });
  }

  async function addPost() {
    if (!gym) return;
    setFeedback(null);
    const parsed = socialPostInputSchema.safeParse(form);
    if (!parsed.success) {
      setFeedback({ text: parsed.error.issues.map((i) => i.message).join('\n'), tone: 'red' });
      return;
    }
    try {
      setData(await createSocialPost(gym, parsed.data));
      setForm({ title: '', caption: '', type: 'Reel', scheduledDate: '' });
      setAdding(false);
      setFeedback({ text: 'Added to your content calendar.', tone: 'green' });
    } catch (e) {
      setFeedback({ text: (e as Error).message, tone: 'red' });
    }
  }

  async function setStatus(id: string, status: SocialPost['status'], msg: string) {
    if (!gym) return;
    setData(await updateSocialPost(gym.id, id, { status }));
    setFeedback({ text: msg, tone: 'green' });
  }

  async function removePost(id: string) {
    if (!gym) return;
    setData(await deleteSocialPost(gym.id, id));
    setFeedback({ text: 'Removed from calendar.', tone: 'green' });
  }

  return (
    <Screen>
      <PageHeader
        title="Social"
        subtitle={gym.instagramHandle ? `@${gym.instagramHandle}` : 'Add your Instagram handle'}
        right={<Button label={adding ? 'Close' : 'New post'} icon={Plus} small variant="dark" onPress={() => setAdding(!adding)} />}
      />

      {editingHandle ? (
        <Card style={{ gap: space.md }}>
          <Field label="Instagram handle" value={handleInput} onChangeText={setHandleInput} placeholder="e.g. ironpulse.fitness" />
          <RowView gap={8}>
            <Button label="Save handle" small variant="dark" onPress={() => void saveHandle()} />
            <Button label="Cancel" small variant="outline" onPress={() => setEditingHandle(false)} />
          </RowView>
        </Card>
      ) : null}

      {adding ? (
        <Card style={{ gap: space.md }}>
          <Field label="Title" value={form.title} onChangeText={(title) => setForm({ ...form, title })} placeholder="e.g. Deadlift form breakdown" />
          <Field label="Caption" value={form.caption} onChangeText={(caption) => setForm({ ...form, caption })} placeholder="Post caption and hashtags" />
          <Field label="Scheduled date/time" value={form.scheduledDate} onChangeText={(scheduledDate) => setForm({ ...form, scheduledDate })} placeholder="e.g. Fri, 7:00 PM" />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <T size={13} weight="semibold" color={colors.muted}>
              Format
            </T>
            <Chips options={POST_TYPES} value={form.type} onChange={(type) => setForm({ ...form, type })} />
          </div>
          <Button label="Save post" variant="dark" small onPress={() => void addPost()} />
        </Card>
      ) : null}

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
            Plan & approve your gym content
          </T>
          <T size={13} color={colors.faint}>
            Track drafts in editing, approve scheduled reels, and review live calendar status.
          </T>
          <RowView gap={10} wrap>
            <Button label="Add post idea" icon={Upload} small onPress={() => setAdding(true)} />
            <Button label={gym.instagramHandle ? `@${gym.instagramHandle}` : 'Set Instagram handle'} small variant="outlineDark" onPress={() => setEditingHandle(true)} />
          </RowView>
          <RowView gap={10}>
            {[
              { k: 'Editing', v: String(postList.filter((p) => p.status === 'Editing').length) },
              { k: 'Approve', v: String(postList.filter((p) => p.status === 'Needs approval').length) },
              { k: 'Scheduled', v: String(postList.filter((p) => p.status === 'Scheduled').length) },
              { k: 'Posted', v: String(postList.filter((p) => p.status === 'Posted').length) },
            ].map((s, i) => (
              <div key={s.k} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                <div
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: 15,
                    backgroundColor: i === 1 ? colors.lime : colors.ink3,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <T size={12} weight="extrabold" color={i === 1 ? colors.ink : colors.white}>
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

      {feedback ? <Notice text={feedback.text} tone={feedback.tone} /> : null}

      {approval ? (
        <Card style={{ gap: 12, border: `1.5px solid ${colors.amber}` }}>
          <RowView style={{ justifyContent: 'space-between' }}>
            <Badge label="Needs your approval" tone="amber" />
            <T size={12} color={colors.muted}>
              {approval.scheduledDate}
            </T>
          </RowView>
          <RowView gap={12}>
            <div
              style={{
                background: 'linear-gradient(135deg, #7C5CFF 0%, #E1306C 100%)',
                width: 64,
                height: 80,
                borderRadius: 14,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <ImageIcon size={24} color={colors.white} />
            </div>
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4 }}>
              <T size={15} weight="bold">
                {approval.title}
              </T>
              {approval.caption ? (
                <T size={12} color={colors.muted} numberOfLines={3}>
                  {approval.caption}
                </T>
              ) : null}
            </div>
          </RowView>
          <RowView gap={10}>
            <Button label="Approve" icon={Check} small variant="dark" onPress={() => void setStatus(approval.id, 'Scheduled', 'Post approved and scheduled.')} />
            <Button label="Ask for changes" icon={X} small variant="outline" onPress={() => void setStatus(approval.id, 'Editing', 'Sent back to editing.')} />
          </RowView>
        </Card>
      ) : null}

      <RowView gap={12}>
        <Card style={{ flex: 1, gap: 4 }}>
          <T size={22} weight="extrabold">
            {postList.length}
          </T>
          <T size={12} color={colors.muted}>
            Total content items
          </T>
        </Card>
        <Card style={{ flex: 1, gap: 4 }}>
          <T size={22} weight="extrabold">
            {totalViews >= 1000 ? `${(totalViews / 1000).toFixed(1)}k` : totalViews}
          </T>
          <T size={12} color={colors.muted}>
            Tracked post views
          </T>
        </Card>
      </RowView>

      <SectionTitle title="Content calendar" />
      <Card padded={false} style={{ paddingLeft: space.lg, paddingRight: space.lg, paddingTop: 4, paddingBottom: 4 }}>
        {postList.length === 0 ? (
          <T color={colors.muted} align="center" style={{ paddingTop: 20, paddingBottom: 20 }}>
            No posts scheduled yet. Tap New post to plan your calendar.
          </T>
        ) : (
          postList.map((p, i) => (
            <ListRow
              key={p.id}
              last={i === postList.length - 1}
              left={<IconTile icon={p.type === 'Reel' ? Clapperboard : ImageIcon} tone={p.type === 'Reel' ? 'violet' : 'blue'} size={38} />}
              title={p.title}
              subtitle={`${p.type} · ${p.scheduledDate}`}
              right={
                <RowView gap={8}>
                  {p.status === 'Scheduled' ? (
                    <Button label="Mark posted" small variant="outline" onPress={() => void setStatus(p.id, 'Posted', `Marked "${p.title}" as posted.`)} />
                  ) : null}
                  {p.views > 0 ? (
                    <RowView gap={4}>
                      <Eye size={13} color={colors.muted} />
                      <T size={12} weight="bold">
                        {p.views >= 1000 ? `${(p.views / 1000).toFixed(1)}k` : p.views}
                      </T>
                    </RowView>
                  ) : (
                    <Badge label={p.status} tone={stageTone[p.status]} small />
                  )}
                  <button
                    type="button"
                    aria-label={`Delete ${p.title}`}
                    onClick={() => void removePost(p.id)}
                    className="cursor-pointer bg-transparent border-none p-1"
                  >
                    <Trash2 size={15} color={colors.muted} />
                  </button>
                </RowView>
              }
            />
          ))
        )}
      </Card>
    </Screen>
  );
}
