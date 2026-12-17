import { ArrowUp } from 'lucide-react';
import { colors } from '@/theme';
import { T } from './ui';

export function Logo({ size = 36, dark = true, wordmark = true }: { size?: number; dark?: boolean; wordmark?: boolean }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <div
        style={{
          width: size,
          height: size,
          borderRadius: size * 0.32,
          backgroundColor: colors.lime,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          transform: 'rotate(-8deg)',
        }}
      >
        <ArrowUp size={size * 0.6} color={colors.ink} strokeWidth={3.2} />
      </div>
      {wordmark ? (
        <T size={size * 0.72} weight="extrabold" color={dark ? colors.white : colors.ink} style={{ letterSpacing: -0.5 }}>
          uplift
        </T>
      ) : null}
    </div>
  );
}
