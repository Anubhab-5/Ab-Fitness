import { useState } from 'react';
import { MessageCircle, Send, Zap } from 'lucide-react';
import { colors, fontWeights, money, radius, space } from '@/theme';
import { Avatar, Badge, Card, ErrorState, IconTile, ListRow, Loading, Notice, PageHeader, Progress, RowView, Screen, SectionTitle, T, Toggle } from '@/components/ui';
import { fetchDashboardData, fetchAutomations, logAutomationDispatch, toggleAutomation } from '@/lib/firestoreApi';
import { buildWhatsappReminderUrl } from '@/lib/gymMath';
import { useSession } from '@/lib/session';
import type { Automation, MemberCard } from '@/lib/types';
import { useQuery } from '@/lib/useQuery';

export default function Automations() {
  const { me, refresh } = useSession();
  const gym = me?.gym ?? null;
  const { data: items, error, loading, reload, setData } = useQuery<Automation[]>(
    gym ? () => fetchAutomations(gym.id) : null,
    [gym?.id],
  );
  const { data: dash } = useQuery(gym ? () => fetchDashboardData(gym) : null, [gym?.id]);
  const [msg, setMsg] = useState<{ text: string; tone: 'green' | 'red' } | null>(null);

  if (!items && loading) return <Loading />;
  if (!items) return <ErrorState message={error ?? 'Could not load automations'} onRetry={() => void reload()} />;
  const on = items.filter((a) => a.enabled).length;
  const sent = items.reduce((a, x) => a + x.sentThisMonth, 0);
  const renewalAuto = items.find((a) => a.key === 'renewal') ?? items[0];

  async function toggle(a: Automation, enabled: boolean) {
    if (!gym) return;
    setMsg(null);
    setData(items!.map((x) => (x.id === a.id ? { ...x, enabled } : x)));
    try {
      setData(await toggleAutomation(gym.id, a.id, enabled));
    } catch (e) {
      setMsg({ text: (e as Error).message, tone: 'red' });
      void reload();
    }
  }

  async function logDispatch(m: MemberCard) {
    if (!gym || !renewalAuto) return;
    try {
      setData(await logAutomationDispatch(gym.id, renewalAuto.id, 1));
      await refresh();
      setMsg({ text: `Logged WhatsApp reminder for ${m.name}.`, tone: 'green' });
    } catch (e) {
      setMsg({ text: (e as Error).message, tone: 'red' });
    }
  }

  const dueMembers = dash?.attention ?? [];

  return (
    <Screen>
      <PageHeader title="Automations" subtitle={`${on} active · reminder & WhatsApp workflows`} />

      <Card dark style={{ gap: space.md }}>
        <RowView gap={12}>
          <IconTile icon={MessageCircle} tone="green" />
          <div style={{ flex: 1 }}>
            <T size={15} weight="extrabold" color={colors.white}>
              {sent.toLocaleString('en-IN')} messages logged this month
            </T>
            <T size={12} color={colors.faint}>
              WhatsApp renewal & welcome workflows
            </T>
          </div>
        </RowView>
        {gym ? (
          <>
            <RowView style={{ justifyContent: 'space-between' }}>
              <T size={12} color={colors.faint}>
                Credit used
              </T>
              <T size={12} weight="bold" color={colors.white}>
                {money(gym.whatsappUsed)} of {money(gym.whatsappCredit)} included
              </T>
            </RowView>
            <Progress value={gym.whatsappCredit ? gym.whatsappUsed / gym.whatsappCredit : 0} color={colors.lime} track={colors.ink3} />
          </>
        ) : null}
      </Card>

      {msg ? <Notice text={msg.text} tone={msg.tone} /> : null}

      {dueMembers.length > 0 && gym ? (
        <>
          <SectionTitle title="Ready to remind now" />
          <Card padded={false} style={{ paddingLeft: space.lg, paddingRight: space.lg, paddingTop: 4, paddingBottom: 4 }}>
            {dueMembers.map((m, i) => (
              <ListRow
                key={m.id}
                last={i === dueMembers.length - 1}
                left={<Avatar name={m.name} size={36} />}
                title={m.name}
                subtitle={`${m.status} · ${money(m.due, gym.currency)} due`}
                right={
                  <a
                    href={buildWhatsappReminderUrl(m.phone, m.name, gym.name, m.due, gym.currency)}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => void logDispatch(m)}
                    style={{
                      backgroundColor: colors.ink,
                      color: colors.lime,
                      borderRadius: radius.pill,
                      padding: '6px 12px',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                      textDecoration: 'none',
                      fontSize: 12,
                      fontWeight: fontWeights.bold,
                    }}
                  >
                    <Send size={12} />
                    Remind
                  </a>
                }
              />
            ))}
          </Card>
        </>
      ) : null}

      <SectionTitle title="Rules" />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {items.map((a) => (
          <Card key={a.id} style={{ gap: 10, opacity: a.enabled ? 1 : 0.65 }}>
            <RowView gap={12}>
              <IconTile icon={Zap} tone={a.tone} size={40} />
              <div style={{ flex: 1 }}>
                <T size={15} weight="bold">
                  {a.title}
                </T>
                <T size={12} color={colors.muted}>
                  {a.trigger}
                </T>
              </div>
              <Toggle ariaLabel={`Toggle ${a.title}`} value={a.enabled} onChange={(v) => void toggle(a, v)} />
            </RowView>
            <RowView gap={8}>
              <Badge label={a.channel} tone="green" small />
              <T size={12} color={colors.muted}>
                {a.sentThisMonth} sent this month
              </T>
            </RowView>
          </Card>
        ))}
      </div>
    </Screen>
  );
}
