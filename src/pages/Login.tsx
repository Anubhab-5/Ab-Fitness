import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { ArrowRight, Building2, Loader2, ShieldCheck, Sparkles, Zap } from 'lucide-react';
import { colors, fontWeights, radius, space } from '@/theme';
import { Notice, RowView, T } from '@/components/ui';
import { homeFor } from '@/lib/routes';
import { useSession } from '@/lib/session';
import { Logo } from '@/components/Logo';

export default function Login() {
  const navigate = useNavigate();
  const { ready, me, signInWithGoogle } = useSession();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (ready && me) return <Navigate to={homeFor(me)} replace />;

  async function handleGoogleSignIn() {
    setBusy(true);
    setError(null);
    try {
      const profile = await signInWithGoogle();
      navigate(homeFor(profile), { replace: true });
    } catch (e) {
      const msg = (e as Error).message || 'Could not sign in with Google';
      if (msg.includes('popup-closed-by-user')) {
        setError('Sign-in popup was closed before completing.');
      } else {
        setError(msg);
      }
    } finally {
      setBusy(false);
    }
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
          <h1 style={{ margin: 0, fontSize: 38, fontWeight: fontWeights.extrabold, color: colors.white, lineHeight: '44px', letterSpacing: -1 }}>
            Run your gym.
            <br />
            <span style={{ color: colors.lime }}>Uplift does the rest.</span>
          </h1>
          <T size={15} color={colors.faint}>
            Members, payments, WhatsApp reminders, Instagram content and your gym store — synced in real time across devices.
          </T>
        </div>

        <RowView gap={10} style={{ marginTop: 8 }} wrap>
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
          <T size={18} weight="extrabold" color={colors.white}>
            Sign in or create your gym
          </T>
          <T size={13} color={colors.faint}>
            Sign in with your Google account to create your gym workspace or access your existing dashboard.
          </T>

          {error ? <Notice text={error} /> : null}

          <button
            type="button"
            disabled={busy}
            onClick={() => void handleGoogleSignIn()}
            className="cursor-pointer transition-opacity active:opacity-85 hover:opacity-90"
            style={{
              display: 'flex',
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 10,
              height: 54,
              borderRadius: radius.pill,
              border: 'none',
              backgroundColor: colors.lime,
              color: colors.ink,
              fontWeight: fontWeights.extrabold,
              fontSize: 15,
              width: '100%',
              opacity: busy ? 0.7 : 1,
            }}
          >
            {busy ? (
              <Loader2 size={18} color={colors.ink} className="animate-spin" />
            ) : (
              <span
                style={{
                  width: 24,
                  height: 24,
                  borderRadius: 12,
                  backgroundColor: colors.ink,
                  color: colors.lime,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 800,
                  fontSize: 13,
                }}
              >
                G
              </span>
            )}
            <span>{busy ? 'Signing in…' : 'Continue with Google'}</span>
            {!busy ? <ArrowRight size={18} color={colors.ink} strokeWidth={2.5} /> : null}
          </button>
        </div>
      </div>
    </div>
  );
}
