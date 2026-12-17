import { useState } from 'react';
import { Package, Plus, ShoppingBag, TriangleAlert } from 'lucide-react';
import { colors, compactMoney, money, space } from '@/theme';
import { Badge, Button, Card, ErrorState, Field, Loading, Notice, PageHeader, RowView, Screen, SectionTitle, StatCard, T } from '@/components/ui';
import { api } from '@/lib/api';
import { useApi } from '@/lib/useApi';
import { useSession } from '@/lib/session';
import type { StorePage } from '@/lib/types';

export default function StoreScreen() {
  const { me } = useSession();
  const cur = me?.gym?.currency ?? 'INR';
  const { data, error, loading, reload, setData } = useApi<StorePage>('/gym/products');
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ name: '', category: 'Supplements', price: '', stock: '' });
  const [msg, setMsg] = useState<string | null>(null);

  if (!data && loading) return <Loading />;
  if (!data) return <ErrorState message={error ?? 'Could not load'} onRetry={reload} />;
  const low = data.products.filter((p) => p.stock < 10);

  async function save() {
    setMsg(null);
    try {
      setData(
        await api<StorePage>('/gym/products', {
          method: 'POST',
          body: { name: form.name, category: form.category, price: Number(form.price), stock: Number(form.stock) },
        }),
      );
      setForm({ name: '', category: 'Supplements', price: '', stock: '' });
      setAdding(false);
    } catch (e) {
      setMsg((e as Error).message);
    }
  }

  return (
    <Screen>
      <PageHeader
        title="Gym store"
        subtitle="Sell to your members in the Uplift app"
        right={<Button label={adding ? 'Close' : 'Add'} icon={Plus} small variant="dark" onPress={() => setAdding(!adding)} />}
      />

      {adding ? (
        <Card style={{ gap: space.md }}>
          <Field label="Product name" value={form.name} onChangeText={(name) => setForm({ ...form, name })} placeholder="e.g. Whey Protein 1kg" />
          <Field label="Category" value={form.category} onChangeText={(category) => setForm({ ...form, category })} />
          <RowView gap={10}>
            <div style={{ flex: 1 }}>
              <Field label={`Price (${cur})`} value={form.price} onChangeText={(t) => setForm({ ...form, price: t.replace(/\D/g, '') })} keyboardType="numeric" />
            </div>
            <div style={{ flex: 1 }}>
              <Field label="Stock" value={form.stock} onChangeText={(t) => setForm({ ...form, stock: t.replace(/\D/g, '') })} keyboardType="numeric" />
            </div>
          </RowView>
          {msg ? <Notice text={msg} /> : null}
          <Button label="Save product" variant="dark" small onPress={() => void save()} />
        </Card>
      ) : null}

      <RowView gap={12} wrap>
        <StatCard label="Total sales" value={compactMoney(data.sales, cur)} icon={ShoppingBag} tone="amber" />
        <StatCard label="Items sold" value={String(data.orders)} icon={Package} tone="blue" />
      </RowView>

      <Card dark style={{ gap: 6 }}>
        <T size={14} weight="bold" color={colors.white}>
          Money goes straight to your bank
        </T>
        <T size={12} color={colors.faint}>
          Split payments: you receive {Math.round((1 - data.commission) * 100)}% instantly, Uplift keeps {Math.round(data.commission * 100)}%. Upgrade to Pro for 3%.
        </T>
      </Card>

      {low.length ? (
        <Card style={{ flexDirection: 'row', gap: 10, alignItems: 'center', backgroundColor: colors.amberSoft }}>
          <TriangleAlert size={20} color="#B45309" />
          <T size={13} weight="semibold" color="#B45309" style={{ flex: 1 }}>
            Low stock: {low.map((p) => p.name).join(', ')}
          </T>
        </Card>
      ) : null}

      <SectionTitle title="Products" />
      {data.products.length === 0 ? (
        <Card>
          <T color={colors.muted} align="center">
            No products yet. Tap Add to list your first one.
          </T>
        </Card>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))', gap: 12 }}>
          {data.products.map((p) => (
            <Card key={p.id} padded={false} style={{ overflow: 'hidden' }}>
              <div style={{ height: 110, backgroundColor: p.color, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Package size={38} color="rgba(255,255,255,0.9)" />
              </div>
              <div style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 6 }}>
                <Badge label={p.category} tone="neutral" small />
                <T size={14} weight="bold" numberOfLines={2}>
                  {p.name}
                </T>
                <RowView style={{ justifyContent: 'space-between' }}>
                  <T size={15} weight="extrabold">
                    {money(p.price, cur)}
                  </T>
                  <T size={11} color={p.stock < 10 ? colors.red : colors.muted} weight="semibold">
                    {p.stock > 500 ? 'Digital' : `${p.stock} left`}
                  </T>
                </RowView>
                <T size={11} color={colors.muted}>
                  {p.sold} sold
                </T>
              </div>
            </Card>
          ))}
        </div>
      )}
    </Screen>
  );
}
