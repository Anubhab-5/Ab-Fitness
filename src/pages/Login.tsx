import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Building2, Crown, KeyRound, Loader2, Mail, Phone, ShieldCheck, Sparkles, UserRound, Zap } from 'lucide-react';
import { colors, fontWeights, radius, space } from '@/theme';
import { Button, Notice, RowView, Segmented, T } from '@/components/ui';
import { api } from '@/lib/api';
import { homeFor } from '@/lib/routes';
import { useSession } from '@/lib/session';
import type { Me } from '@/lib/types';
import { Logo } from '@/components/Logo';

const CODES = ['+91 India', '+971 UAE'] as const;

export default function Login() {
  const navigate = useNavigate();
  const { ready, me, signIn } = useSession();
  const [code, setCode] = useState<(typeof CODES)[number]>('+91 India');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [step, setStep] = useState<'phone' | 'code'>('phone');
  const [devCode, setDevCode] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (ready && me) return <Navigate to={homeFor(me)} replace />;

  const fullPhone = (raw = phone) => (raw.startsWith('+') ? raw : code.split(' ')[0] + raw).replace(/[\s-]/g, '');

  async function requestCode(p = fullPhone()) {
    setBusy(true);
    setError(null);
    try {
      const r = await api<{ sent: boolean; devCode?: string }>('/auth/otp/request', { method: 'POST', body: { phone: p } });
      setDevCode(r.devCode ?? null);
      if (r.devCode) setOtp(r.devCode);
      setStep('code');
      return r.devCode;
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function verify(p = fullPhone(), c = otp) {
    setBusy(true);
    setError(null);
    try {
      const r = await api<{ token: string; user: Me }>('/auth/otp/verify', { method: 'POST', body: { phone: p, code: c } });
      await signIn(r.token, r.user);
      navigate(homeFor(r.user), { replace: true });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function demo(p: string) {
    const c = await requestCode(p);
    if (c) await verify(p, c);
  }

  return (
    <div
      style={{
        minHeight: '100vh',
        backgroundColor: colors.ink,
        backgroundImage: 'radial-gradient(circle at 15% 5%, rgba(200,255,61,0.22) 0%, rgba(124,92,255,0.14) 35%, rgba(11,13,18,0) 65%)',
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 480,
          margin: '0 auto',
          paddingLeft: space.xl,
          paddingRight: space.xl,
          paddingTop: space.xl,
          paddingBottom: space.xxl,
          display: 'flex',
          flexDirection: 'column',
          gap: space.lg,
        }}
      >
        <Logo />

        <div style={{ marginTop: 32, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div
            style={{
              display: 'inline-flex',
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
              alignSelf: 'flex-start',
              backgroundColor: 'rgba(200,255,61,0.12)',
              borderRadius: radius.pill,
              paddingLeft: 12,
              paddingRight: 12,
              paddingTop: 6,
              paddingBottom: 6,
            }}
          >
            <Sparkles size={14} color={colors.lime} />
            <T size={12} weight="bold" color={colors.lime}>
              Gym management on autopilot
            </T>
          </div>
          <div style={{ fontSize: 38, fontWeight: fontWeights.extrabold, color: colors.white, lineHeight: '44px', letterSpacing: -1 }}>
            Run your gym.
            <br />
            <span style={{ color: colors.lime }}>Uplift does the rest.</span>
          </div>
          <T size={15} color={colors.faint}>
            Members, payments, WhatsApp reminders, Instagram and your own store — all in one app.
          </T>
        </div>

        <RowView gap={10} style={{ marginTop: 12 }} wrap>
          {[
            { icon: Zap, label: 'Auto reminders' },
            { icon: ShieldCheck, label: 'AutoPay dues' },
            { icon: Building2, label: 'Multi-branch' },
          ].map(({ icon: Icon, label }) => (
            <div
              key={label}
              style={{
                display: 'flex',
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                backgroundColor: 'rgba(255,255,255,0.08)',
                borderRadius: radius.pill,
                paddingLeft: 12,
                paddingRight: 12,
                paddingTop: 8,
                paddingBottom: 8,
              }}
            >
              <Icon size={14} color={colors.white} />
              <T size={12} weight="semibold" color={colors.white}>
                {label}
              </T>
            </div>
          ))}
        </RowView>

        <div
          style={{
            marginTop: 12,
            backgroundColor: 'rgba(21,24,33,0.92)',
            borderRadius: radius.xl,
            border: `1px solid ${colors.inkLine}`,
            padding: space.xl,
            display: 'flex',
            flexDirection: 'column',
            gap: space.md,
          }}
        >
          {step === 'phone' ? (
            <>
              <T size={18} weight="extrabold" color={colors.white}>
                Sign in or create your gym
              </T>
              <Segmented options={CODES} value={code} onChange={setCode} dark />
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 10,
                  backgroundColor: colors.ink3,
                  borderRadius: radius.md,
                  paddingLeft: 14,
                  paddingRight: 14,
                  height: 52,
                }}
              >
                <Phone size={18} color={colors.faint} />
                <T size={15} weight="semibold" color={colors.white}>
                  {code.split(' ')[0]}
                </T>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Mobile number"
                  onKeyDown={(e) => e.key === 'Enter' && void requestCode()}
                  style={{
                    flex: 1,
                    background: 'transparent',
                    border: 'none',
                    outline: 'none',
                    fontWeight: fontWeights.semibold,
                    fontSize: 15,
                    color: colors.white,
                  }}
                />
              </div>
              {error ? <Notice text={error} /> : null}
              <Button label={busy ? 'Sending…' : 'Send OTP on WhatsApp'} icon={ArrowRight} full onPress={() => void requestCode()} />
              <RowView gap={10}>
                <button
                  type="button"
                  onClick={() => setError('Google sign-in is coming soon — use your mobile number for now.')}
                  className="cursor-pointer hover:opacity-85"
                  style={{
                    flex: 1,
                    display: 'flex',
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8,
                    height: 48,
                    borderRadius: radius.pill,
                    border: `1px solid ${colors.inkLine}`,
                    backgroundColor: 'transparent',
                  }}
                >
                  <T size={16} weight="extrabold" color={colors.white}>
                    G
                  </T>
                  <T size={14} weight="semibold" color={colors.white}>
                    Google
                  </T>
                </button>
                <button
                  type="button"
                  onClick={() => setError('Email sign-in is coming soon — use your mobile number for now.')}
                  className="cursor-pointer hover:opacity-85"
                  style={{
                    flex: 1,
                    display: 'flex',
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8,
                    height: 48,
                    borderRadius: radius.pill,
                    border: `1px solid ${colors.inkLine}`,
                    backgroundColor: 'transparent',
                  }}
                >
                  <Mail size={17} color={colors.white} />
                  <T size={14} weight="semibold" color={colors.white}>
                    Email
                  </T>
                </button>
              </RowView>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setStep('phone')}
                className="cursor-pointer bg-transparent border-none p-0 flex items-center gap-1.5 self-start"
              >
                <ArrowLeft size={16} color={colors.faint} />
                <T size={13} color={colors.faint} weight="semibold">
                  Change number
                </T>
              </button>
              <T size={18} weight="extrabold" color={colors.white}>
                Enter the 6-digit code
              </T>
              <T size={13} color={colors.faint}>
                Sent on WhatsApp to {fullPhone()}
              </T>
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 10,
                  backgroundColor: colors.ink3,
                  borderRadius: radius.md,
                  paddingLeft: 14,
                  paddingRight: 14,
                  height: 52,
                }}
              >
                <KeyRound size={18} color={colors.faint} />
                <input
                  type="text"
                  inputMode="numeric"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="••••••"
                  onKeyDown={(e) => e.key === 'Enter' && void verify()}
                  style={{
                    flex: 1,
                    background: 'transparent',
                    border: 'none',
                    outline: 'none',
                    fontWeight: fontWeights.semibold,
                    fontSize: 20,
                    letterSpacing: 6,
                    color: colors.white,
                  }}
                />
              </div>
              {devCode ? <Notice tone="lime" text={`Dev mode: WhatsApp isn't connected yet, so your code is ${devCode}.`} /> : null}
              {error ? <Notice text={error} /> : null}
              <Button label={busy ? 'Checking…' : 'Verify and continue'} icon={ArrowRight} full onPress={() => void verify()} />
            </>
          )}
          {busy ? (
            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <Loader2 size={20} color={colors.lime} className="animate-spin" />
            </div>
          ) : null}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 8 }}>
          <T size={12} weight="bold" color={colors.faint} style={{ letterSpacing: 1 }}>
            DEMO — ENTER AS
          </T>
          <RoleCard icon={Building2} title="Gym owner (Admin)" subtitle="Iron Pulse Fitness · Mumbai" accent={colors.lime} onPress={() => void demo('+919000000001')} />
          <RoleCard icon={Crown} title="Uplift super admin" subtitle="All gyms, revenue, operations" accent={colors.violet} onPress={() => void demo('+910000000001')} />
          <RoleCard icon={UserRound} title="Front desk staff" subtitle="Iron Pulse · no access to accounts" accent={colors.blue} onPress={() => void demo('+919000009001')} />
        </div>
      </div>
    </div>
  );
}

function RoleCard({ icon: Icon, title, subtitle, accent, onPress }: { icon: typeof Crown; title: string; subtitle: string; accent: string; onPress: () => void }) {
  return (
    <button
      type="button"
      onClick={onPress}
      className="cursor-pointer transition-opacity active:opacity-80 hover:opacity-90 text-left"
      style={{
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        padding: 14,
        borderRadius: radius.lg,
        backgroundColor: colors.ink2,
        border: `1px solid ${colors.inkLine}`,
        width: '100%',
      }}
    >
      <div
        style={{
          width: 42,
          height: 42,
          borderRadius: 14,
          backgroundColor: accent,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
        }}
      >
        <Icon size={20} color={accent === colors.lime ? colors.ink : colors.white} strokeWidth={2.4} />
      </div>
      <div style={{ flex: 1 }}>
        <T size={15} weight="bold" color={colors.white}>
          {title}
        </T>
        <T size={12} color={colors.faint}>
          {subtitle}
        </T>
      </div>
      <ArrowRight size={18} color={colors.faint} />
    </button>
  );
}
