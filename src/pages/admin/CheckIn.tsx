import { useEffect, useState } from 'react';
import { ScanLine } from 'lucide-react';
import { colors, radius, space } from '@/theme';
import { Avatar, Button, Card, ListRow, Notice, PageHeader, RowView, Screen, SearchBar, T } from '@/components/ui';
import { api } from '@/lib/api';
import { useApi } from '@/lib/useApi';
import { useSession } from '@/lib/session';

type Recent = { id: number; name: string; memberId: number; time: string };
type Hit = { id: number; name: string; phone: string };

function FakeQR({ size = 220 }: { size?: number }) {
  const n = 25;
  const c = size / n;
  let seed = 7;
  const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  const finder = (x: number, y: number) => (x < 7 && y < 7) || (x >= n - 7 && y < 7) || (x < 7 && y >= n - 7);
  const cells: [number, number][] = [];
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      if (finder(x, y)) {
        const lx = x % (n - 7) === x ? x : x - (n - 7);
        const ly = y % (n - 7) === y ? y : y - (n - 7);
        const ring = lx === 0 || ly === 0 || lx === 6 || ly === 6;
        const core = lx >= 2 && lx <= 4 && ly >= 2 && ly <= 4;
        if (ring || core) cells.push([x, y]);
      } else if (rnd() > 0.52) {
        cells.push([x, y]);
      }
    }
  }
  return (
    <svg width={size} height={size}>
      {cells.map(([x, y], i) => (
        <rect key={i} x={x * c} y={y * c} width={c} height={c} rx={c * 0.25} fill={colors.ink} />
      ))}
    </svg>
  );
}

export default function CheckIn() {
  const { me } = useSession();
  const { data: recent, reload } = useApi<Recent[]>('/gym/checkins/today');
  const [q, setQ] = useState('');
  const [hits, setHits] = useState<Hit[]>([]);
  const [msg, setMsg] = useState<{ text: string; tone: 'green' | 'red' } | null>(null);

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) {
      setHits([]);
      return;
    }
    const t = setTimeout(() => {
      api<Hit[]>(`/gym/members/search?q=${encodeURIComponent(term)}`).then(setHits, () => setHits([]));
    }, 250);
    return () => clearTimeout(t);
  }, [q]);

  async function checkIn(h: Hit) {
    setMsg(null);
    try {
      await api('/gym/checkins', { method: 'POST', body: { memberId: h.id } });
      setMsg({ text: `${h.name} checked in`, tone: 'green' });
      setQ('');
      void reload();
    } catch (e) {
      setMsg({ text: (e as Error).message, tone: 'red' });
    }
  }

  return (
    <Screen dark>
      <PageHeader title="Front desk check-in" subtitle="Put this on the desk tablet" dark />
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: space.lg }}>
        <div style={{ backgroundColor: colors.lime, borderRadius: radius.xl, padding: 18 }}>
          <div style={{ backgroundColor: colors.white, borderRadius: radius.lg, padding: 16 }}>
            <FakeQR />
          </div>
        </div>
        <RowView gap={8}>
          <ScanLine size={18} color={colors.lime} />
          <T size={15} weight="bold" color={colors.white}>
            Members scan with the Uplift app
          </T>
        </RowView>
        <T size={13} color={colors.faint} align="center">
          {me?.gym?.name} · expired members are blocked automatically. (QR scanning arrives with the member app.)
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
        Checked in today ({recent?.length ?? 0} latest)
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
