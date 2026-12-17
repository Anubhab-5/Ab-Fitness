import { useState } from 'react';
import { Package, Plus, ShoppingBag, Trash2, TriangleAlert } from 'lucide-react';
import { colors, compactMoney, money, space } from '@/theme';
import { Badge, Button, Card, ErrorState, Field, ListRow, Loading, Notice, PageHeader, RowView, Screen, SectionTitle, StatCard, T } from '@/components/ui';
import { createProduct, deleteProduct, fetchStorePage, recordProductSale, updateProductStock } from '@/lib/firestoreApi';
import { productInputSchema } from '@/lib/gymMath';
import { useSession } from '@/lib/session';
import type { StorePage } from '@/lib/types';
import { useQuery } from '@/lib/useQuery';

export default function StoreScreen() {
  const { me } = useSession();
  const gym = me?.gym ?? null;
  const cur = gym?.currency ?? 'INR';
  const { data, error, loading, reload, setData } = useQuery<StorePage>(
    gym ? () => fetchStorePage(gym) : null,
    [gym?.id, gym?.plan],
  );
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ name: '', category: 'Supplements', price: '', stock: '' });
  const [msg, setMsg] = useState<{ text: string; tone: 'green' | 'red' } | null>(null);

  if (!data && loading) return <Loading />;
  if (!data || !gym) return <ErrorState message={error ?? 'Could not load store'} onRetry={() => void reload()} />;
  const low = data.products.filter((p) => p.stock < 10);

  async function save() {
    if (!gym) return;
    setMsg(null);
    const parsed = productInputSchema.safeParse({
      name: form.name,
      category: form.category,
      price: Number(form.price),
      stock: Number(form.stock),
    });
    if (!parsed.success) {
      setMsg({ text: parsed.error.issues.map((i) => i.message).join('\n'), tone: 'red' });
      return;
    }
    try {
      setData(await createProduct(gym, parsed.data));
      setForm({ name: '', category: 'Supplements', price: '', stock: '' });
      setAdding(false);
      setMsg({ text: 'Product added to store.', tone: 'green' });
    } catch (e) {
      setMsg({ text: (e as Error).message, tone: 'red' });
    }
  }

  async function sellOne(productId: string, name: string) {
    if (!gym) return;
    setMsg(null);
    try {
      setData(await recordProductSale(gym, productId, 1));
      setMsg({ text: `Recorded 1 sale of ${name}.`, tone: 'green' });
    } catch (e) {
      setMsg({ text: (e as Error).message, tone: 'red' });
    }
  }

  async function restock(productId: string, currentStock: number) {
    if (!gym) return;
    setData(await updateProductStock(gym, productId, currentStock + 5));
  }

  async function remove(productId: string) {
    if (!gym) return;
    setData(await deleteProduct(gym, productId));
  }

  return (
    <Screen>
      <PageHeader
        title="Gym store"
        subtitle="Sell supplements, merch & plans at your desk"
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
          {msg ? <Notice text={msg.text} tone={msg.tone} /> : null}
          <Button label="Save product" variant="dark" small onPress={() => void save()} />
        </Card>
      ) : null}

      {msg && !adding ? <Notice text={msg.text} tone={msg.tone} /> : null}

      <RowView gap={12} wrap>
        <StatCard label="Total sales" value={compactMoney(data.sales, cur)} icon={ShoppingBag} tone="amber" />
        <StatCard label="Items sold" value={String(data.orders)} icon={Package} tone="blue" />
      </RowView>

      <Card dark style={{ gap: 6 }}>
        <T size={14} weight="bold" color={colors.white}>
          Store payout split
        </T>
        <T size={12} color={colors.faint}>
          You receive {Math.round((1 - data.commission) * 100)}% of gross store sales; Uplift platform fee is {Math.round(data.commission * 100)}%.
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
            No products yet. Tap Add to list your first item.
          </T>
        </Card>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(190px, 1fr))', gap: 12 }}>
          {data.products.map((p) => (
            <Card key={p.id} padded={false} style={{ overflow: 'hidden' }}>
              <div style={{ height: 96, backgroundColor: p.color, display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative' }}>
                <Package size={34} color="rgba(255,255,255,0.9)" />
                <button
                  type="button"
                  aria-label={`Delete ${p.name}`}
                  onClick={() => void remove(p.id)}
                  className="cursor-pointer border-none"
                  style={{
                    position: 'absolute',
                    top: 8,
                    right: 8,
                    backgroundColor: 'rgba(11,13,18,0.45)',
                    borderRadius: 99,
                    width: 28,
                    height: 28,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Trash2 size={14} color={colors.white} />
                </button>
              </div>
              <div style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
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
                <RowView gap={6}>
                  <Button label="+1 Sale" small variant="dark" onPress={() => void sellOne(p.id, p.name)} />
                  <Button label="+5 Stock" small variant="outline" onPress={() => void restock(p.id, p.stock)} />
                </RowView>
              </div>
            </Card>
          ))}
        </div>
      )}

      {data.recentOrders.length > 0 ? (
        <>
          <SectionTitle title="Recent store sales" />
          <Card padded={false} style={{ paddingLeft: space.lg, paddingRight: space.lg, paddingTop: 4, paddingBottom: 4 }}>
            {data.recentOrders.map((o, i) => (
              <ListRow
                key={o.id}
                last={i === data.recentOrders.length - 1}
                title={`${o.productName} × ${o.quantity}`}
                subtitle={o.soldAt}
                right={<T weight="extrabold">{money(o.totalAmount, cur)}</T>}
              />
            ))}
          </Card>
        </>
      ) : null}
    </Screen>
  );
}
