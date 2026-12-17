import { useEffect, useMemo, useState } from 'react';
import { ScanLine } from 'lucide-react';
import { colors, radius, space } from '@/theme';
import { Avatar, Button, Card, ListRow, Notice, PageHeader, RowView, Screen, SearchBar, T } from '@/components/ui';
import { fetchTodayCheckIns, recordCheckIn, searchMembers } from '@/lib/firestoreApi';
import { useSession } from '@/lib/session';
import { useQuery } from '@/lib/useQuery';

type Recent = { id: string; name: string; memberId: string; time: string };
type Hit = { id: string; name: string; phone: string };

function DeskQR({ seedKey, size = 220 }: { seedKey: string; size?: number }) {
  const n = 25;
  const c = size / n;
  const cells = useMemo(() => {
    let seed = [...seedKey].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) % 233280, 17);
    const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
    const finder = (x: number, y: number) => (x < 7 && y < 7) || (x >= n - 7 && y < 7) || (x < 7 && y >= n - 7);
    const pts: [number, number][] = [];
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        if (finder(x, y)) {
          const lx = x % (n - 7) === x ? x : x - (n - 7);
          const ly = y % (n - 7) === y ? y : y - (n - 7);
          const ring = lx === 0 || ly === 0 || lx === 6 || ly === 6;
          const core = lx >= 2 && lx <= 4 && ly >= 2 && ly <= 4;
          if (ring || core) pts.push([x, y]);
        } else if (rnd() > 0.52) {
          pts.push([x, y]);
        }
      }
    }
    return pts;
  }, [seedKey]);

  return (
    <svg width={size} height={size} aria-label="Gym check-in QR pattern">
      {cells.map(([x, y], i) => (
        <rect key={i} x={x * c} y={y * c} width={c} height={c} rx={c * 0.25} fill={colors.ink} />
      ))}
    </svg>
  );
}

export default function CheckIn() {
  const { me } = useSession();
  const gymId = me?.gym?.id ?? null;
  const { data: recent, reload } = useQuery<Recent[]>(gymId ? () => fetchTodayCheckIns(gymId) : null, [gymId]);
  const [q, setQ] = useState('');
  const [hits, setHits] = useState<Hit[]>([]);
  const [msg, setMsg] = useState<{ text: string; tone: 'green' | 'red' } | null>(null);

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2 || !gymId) {
      setHits([]);
      return;
    }
    const t = setTimeout(() => {
      searchMembers(gymId, term).then(setHits, () => setHits([]));
    }, 200);
    return () => clearTimeout(t);
  }, [q, gymId]);

  async function checkIn(h: Hit) {
    if (!gymId) return;
    setMsg(null);
    try {
      await recordCheckIn(gymId, h.id);
      setMsg({ text: `${h.name} checked in`, tone: 'green' });
      setQ('');
      setHits([]);
      void reload();
    } catch (e) {
      setMsg({ text: (e as Error).message, tone: 'red' });
    }
  }

  return (
    <Screen dark>
      <PageHeader title="Front desk check-in" subtitle="Search a member to verify & log entry" dark />
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: space.lg }}>
        <div style={{ backgroundColor: colors.lime, borderRadius: radius.xl, padding: 18 }}>
          <div style={{ backgroundColor: colors.white, borderRadius: radius.lg, padding: 16 }}>
            <DeskQR seedKey={gymId || 'uplift'} />
          </div>
        </div>
        <RowView gap={8}>
          <ScanLine size={18} color={colors.lime} />
          <T size={15} weight="bold" color={colors.white}>
            {me?.gym?.name} check-in desk
          </T>
        </RowView>
        <T size={13} color={colors.faint} align="center">
          Expired, overdue, and frozen memberships are blocked automatically on check-in.
        </T>
      </div>

      <T size={16} weight="extrabold" color={colors.white}>
        Manual check-in
      </T>
      <SearchBar value={q} onChangeText={setQ} placeholder="Type a name or phone" dark />
      {msg ? <Notice text={msg.text} tone={msg.tone} /> : null}
      {hits.length ? (
        <Card dark padded={false} style={{ paddingLeft: space.lg, paddingRight: space.lg, paddingTop: 4, paddingBottom: 4 }}>
          {hits.map((h, i) => (
            <ListRow
              key={h.id}
              dark
              last={i === hits.length - 1}
              left={<Avatar name={h.name} size={38} />}
              title={h.name}
              subtitle={h.phone}
              right={<Button label="Check in" small onPress={() => void checkIn(h)} />}
            />
          ))}
        </Card>
      ) : null}

      <T size={16} weight="extrabold" color={colors.white}>
        Checked in today ({recent?.length ?? 0})
      </T>
      <Card dark padded={false} style={{ paddingLeft: space.lg, paddingRight: space.lg, paddingTop: 4, paddingBottom: 4 }}>
        {(recent ?? []).map((r, i, arr) => (
          <ListRow key={r.id} dark last={i === arr.length - 1} left={<Avatar name={r.name} size={38} />} title={r.name} subtitle={`Checked in at ${r.time}`} />
        ))}
        {recent && recent.length === 0 ? (
          <T color={colors.faint} align="center" style={{ paddingTop: 16, paddingBottom: 16 }}>
            No check-ins yet today
          </T>
        ) : null}
      </Card>
    </Screen>
  );
}
