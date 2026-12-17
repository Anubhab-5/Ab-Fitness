import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, Crown, Download, Globe, Layers, LogOut, Plus, ShieldCheck, Trash2, Users } from 'lucide-react';
import { colors, money, space } from '@/theme';
import { Avatar, Badge, Button, Card, Field, IconTile, InstagramIcon, ListRow, Notice, RowView, Screen, SectionTitle, Segmented, T } from '@/components/ui';
import { createStaffMember, deleteStaffMember, exportGymCsv, fetchStaff, switchGymPlan, updateGymProfile } from '@/lib/firestoreApi';
import { PLAN_CATALOG } from '@/lib/gymMath';
import { useSession } from '@/lib/session';
import type { Language, StaffMember } from '@/lib/types';
import { useQuery } from '@/lib/useQuery';

const LANGS: readonly Language[] = ['English', 'العربية', 'हिंदी'];
const PLANS = ['Starter', 'Growth', 'Pro'] as const;
const STAFF_ROLES: readonly StaffMember['roleTitle'][] = ['Manager', 'Front desk', 'Trainer'];

export default function Settings() {
  const navigate = useNavigate();
  const { me, actingGym, signOut, refresh } = useSession();
  const gym = me?.gym;

  const [notice, setNotice] = useState<{ text: string; tone: 'green' | 'red' } | null>(null);
  const [panel, setPanel] = useState<'none' | 'plan' | 'profile' | 'instagram' | 'staff'>('none');

  const [profileForm, setProfileForm] = useState({
    name: gym?.name ?? '',
    branch: gym?.branch ?? '',
    city: gym?.city ?? '',
    gstin: gym?.gstin ?? '',
  });
  const [igInput, setIgInput] = useState(gym?.instagramHandle ?? '');
  const [staffForm, setStaffForm] = useState<{ name: string; roleTitle: StaffMember['roleTitle']; email: string }>({
    name: '',
    roleTitle: 'Front desk',
    email: '',
  });

  const { data: staff, setData: setStaff } = useQuery<StaffMember[]>(
    gym ? () => fetchStaff(gym.id) : null,
    [gym?.id],
  );

  if (!gym) return null;
  const spec = PLAN_CATALOG[gym.currency][gym.plan];

  async function selectPlan(nextPlan: (typeof PLANS)[number]) {
    if (!gym) return;
    setNotice(null);
    await switchGymPlan(gym.id, gym.currency, nextPlan);
    await refresh();
    setPanel('none');
    setNotice({ text: `Switched to ${nextPlan} plan.`, tone: 'green' });
  }

  async function saveProfile() {
    if (!gym) return;
    setNotice(null);
    if (profileForm.name.trim().length < 2 || profileForm.city.trim().length < 2) {
      setNotice({ text: 'Gym name and city must be at least 2 characters.', tone: 'red' });
      return;
    }
    await updateGymProfile(gym.id, {
      name: profileForm.name.trim(),
      branch: profileForm.branch.trim(),
      city: profileForm.city.trim(),
      gstin: profileForm.gstin.trim(),
    });
    await refresh();
    setPanel('none');
    setNotice({ text: 'Gym profile updated.', tone: 'green' });
  }

  async function saveIg() {
    if (!gym) return;
    const clean = igInput.trim().replace(/^@/, '');
    await updateGymProfile(gym.id, { instagramHandle: clean || null });
    await refresh();
    setPanel('none');
    setNotice({ text: clean ? `Connected @${clean}` : 'Instagram disconnected.', tone: 'green' });
  }

  async function addStaff() {
    if (!gym) return;
    setNotice(null);
    try {
      setStaff(await createStaffMember(gym.id, staffForm));
      setStaffForm({ name: '', roleTitle: 'Front desk', email: '' });
      setNotice({ text: 'Staff member added.', tone: 'green' });
    } catch (e) {
      setNotice({ text: (e as Error).message, tone: 'red' });
    }
  }

  async function removeStaff(staffId: string) {
    if (!gym) return;
    setStaff(await deleteStaffMember(gym.id, staffId));
  }

  async function changeLanguage(lang: Language) {
    if (!gym) return;
    await updateGymProfile(gym.id, { language: lang });
    await refresh();
    setNotice({ text: `Language preference saved (${lang}).`, tone: 'green' });
  }

  async function exportData() {
    if (!gym) return;
    const csv = await exportGymCsv(gym.id);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${gym.name.toLowerCase().replace(/\s+/g, '-')}-export.csv`;
    a.click();
    URL.revokeObjectURL(url);
    setNotice({ text: 'Downloaded members CSV export.', tone: 'green' });
  }

  return (
    <Screen>
      <T size={26} weight="extrabold">
        Settings
      </T>

      {notice ? <Notice text={notice.text} tone={notice.tone} /> : null}

      <Card dark style={{ gap: space.md }}>
        <RowView gap={14}>
          <Avatar name={gym.name} size={56} ring={colors.lime} />
          <div style={{ flex: 1 }}>
            <T size={17} weight="extrabold" color={colors.white}>
              {gym.name}
            </T>
            <T size={12} color={colors.faint}>
              {[gym.branch, gym.city].filter(Boolean).join(', ')} · {gym.country}
            </T>
          </div>
        </RowView>
        <RowView style={{ justifyContent: 'space-between', backgroundColor: colors.ink3, borderRadius: 14, padding: 12 }}>
          <RowView gap={10}>
            <Crown size={18} color={colors.lime} />
            <div>
              <T size={14} weight="bold" color={colors.white}>
                {gym.plan} plan · {money(spec.price, gym.currency)}/mo
              </T>
              <T size={12} color={colors.faint}>
                {gym.status === 'Trial' ? 'Free trial' : gym.status} · {spec.limit ? `up to ${spec.limit} members` : 'unlimited members'}
              </T>
            </div>
          </RowView>
        </RowView>
        <Button label={panel === 'plan' ? 'Close plans' : 'Change or upgrade plan'} small onPress={() => setPanel(panel === 'plan' ? 'none' : 'plan')} />
      </Card>

      {panel === 'plan' ? (
        <Card style={{ gap: 10 }}>
          <T size={16} weight="extrabold">
            Choose Uplift plan
          </T>
          {PLANS.map((p) => {
            const pSpec = PLAN_CATALOG[gym.currency][p];
            const active = gym.plan === p && gym.status === 'Active';
            return (
              <RowView key={p} style={{ justifyContent: 'space-between', padding: 10, borderRadius: 12, border: `1px solid ${colors.line}` }}>
                <div>
                  <T weight="bold">
                    {p} · {money(pSpec.price, gym.currency)}/mo
                  </T>
                  <T size={12} color={colors.muted}>
                    {pSpec.limit ? `Up to ${pSpec.limit} members` : 'Unlimited members'} · {Math.round(pSpec.commission * 100)}% store fee
                  </T>
                </div>
                <Button label={active ? 'Current' : 'Select'} small variant={active ? 'outline' : 'dark'} onPress={() => void selectPlan(p)} />
              </RowView>
            );
          })}
        </Card>
      ) : null}

      <SectionTitle title="Connections" />
      <Card padded={false} style={{ paddingLeft: space.lg, paddingRight: space.lg, paddingTop: 4, paddingBottom: 4 }}>
        <ListRow
          last
          left={
            <div style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: '#E1306C', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <InstagramIcon size={19} />
            </div>
          }
          title="Instagram"
          subtitle={gym.instagramHandle ? `@${gym.instagramHandle}` : 'Not connected'}
          chevron
          onPress={() => {
            setIgInput(gym.instagramHandle ?? '');
            setPanel(panel === 'instagram' ? 'none' : 'instagram');
          }}
          right={<Badge label={gym.instagramHandle ? 'Connected' : 'Connect'} tone={gym.instagramHandle ? 'green' : 'neutral'} small />}
        />
      </Card>

      {panel === 'instagram' ? (
        <Card style={{ gap: space.md }}>
          <Field label="Instagram handle" value={igInput} onChangeText={setIgInput} placeholder="e.g. ironpulse.fitness" />
          <RowView gap={8}>
            <Button label="Save handle" small variant="dark" onPress={() => void saveIg()} />
            <Button label="Cancel" small variant="outline" onPress={() => setPanel('none')} />
          </RowView>
        </Card>
      ) : null}

      <SectionTitle title="Gym" />
      <Card padded={false} style={{ paddingLeft: space.lg, paddingRight: space.lg, paddingTop: 4, paddingBottom: 4 }}>
        <ListRow
          left={<IconTile icon={Building2} tone="violet" size={38} />}
          title="Gym profile & branch"
          subtitle={[gym.branch || 'Main branch', gym.gstin || 'No GSTIN'].join(' · ')}
          chevron
          onPress={() => {
            setProfileForm({ name: gym.name, branch: gym.branch, city: gym.city, gstin: gym.gstin ?? '' });
            setPanel(panel === 'profile' ? 'none' : 'profile');
          }}
        />
        <ListRow
          left={<IconTile icon={Users} tone="blue" size={38} />}
          title="Staff & roles"
          subtitle={`${staff?.length ?? 0} team members`}
          chevron
          onPress={() => setPanel(panel === 'staff' ? 'none' : 'staff')}
        />
        <ListRow left={<IconTile icon={Layers} tone="amber" size={38} />} title="Plans & pricing" subtitle="Prices and durations" chevron onPress={() => navigate('/admin/plans')} />
        <ListRow
          last
          left={<IconTile icon={Download} tone="green" size={38} />}
          title="Export gym data (CSV)"
          subtitle="Download complete member & dues sheet"
          chevron
          onPress={() => void exportData()}
        />
      </Card>

      {panel === 'profile' ? (
        <Card style={{ gap: space.md }}>
          <Field label="Gym name" value={profileForm.name} onChangeText={(name) => setProfileForm({ ...profileForm, name })} />
          <Field label="Branch" value={profileForm.branch} onChangeText={(branch) => setProfileForm({ ...profileForm, branch })} placeholder="e.g. Andheri West" />
          <Field label="City" value={profileForm.city} onChangeText={(city) => setProfileForm({ ...profileForm, city })} />
          <Field label="GSTIN / Tax ID (optional)" value={profileForm.gstin} onChangeText={(gstin) => setProfileForm({ ...profileForm, gstin })} />
          <RowView gap={8}>
            <Button label="Save profile" small variant="dark" onPress={() => void saveProfile()} />
            <Button label="Cancel" small variant="outline" onPress={() => setPanel('none')} />
          </RowView>
        </Card>
      ) : null}

      {panel === 'staff' ? (
        <Card style={{ gap: space.md }}>
          <T size={16} weight="extrabold">
            Team directory
          </T>
          <Field label="Name" value={staffForm.name} onChangeText={(name) => setStaffForm({ ...staffForm, name })} placeholder="e.g. Sana Khan" />
          <Field label="Email (optional)" value={staffForm.email} onChangeText={(email) => setStaffForm({ ...staffForm, email })} keyboardType="email-address" placeholder="sana@gym.com" />
          <Segmented options={STAFF_ROLES} value={staffForm.roleTitle} onChange={(roleTitle) => setStaffForm({ ...staffForm, roleTitle })} />
          <Button label="Add staff member" icon={Plus} small variant="dark" onPress={() => void addStaff()} />
          {(staff ?? []).map((s) => (
            <RowView key={s.id} style={{ justifyContent: 'space-between', paddingTop: 6, borderTop: `1px solid ${colors.line}` }}>
              <div>
                <T weight="bold">{s.name}</T>
                <T size={12} color={colors.muted}>
                  {s.roleTitle}{s.email ? ` · ${s.email}` : ''}
                </T>
              </div>
              <button
                type="button"
                aria-label={`Remove ${s.name}`}
                onClick={() => void removeStaff(s.id)}
                className="cursor-pointer bg-transparent border-none p-1"
              >
                <Trash2 size={15} color={colors.muted} />
              </button>
            </RowView>
          ))}
        </Card>
      ) : null}

      <SectionTitle title="Language" />
      <Card style={{ gap: 10 }}>
        <RowView gap={10}>
          <Globe size={18} color={colors.muted} />
          <T size={13} color={colors.muted}>
            App and WhatsApp message language
          </T>
        </RowView>
        <Segmented options={LANGS} value={gym.language} onChange={(lang) => void changeLanguage(lang)} />
      </Card>

      {me?.role === 'super_admin' && !actingGym ? (
        <Button label="Open Super Admin HQ" icon={ShieldCheck} variant="violet" full onPress={() => navigate('/super')} />
      ) : null}

      {actingGym ? null : <Button label="Log out" icon={LogOut} variant="outline" full onPress={() => void signOut().then(() => navigate('/login', { replace: true }))} />}
      <T size={12} color={colors.faint} align="center">
        Uplift · Firestore cloud sync
      </T>
    </Screen>
  );
}
