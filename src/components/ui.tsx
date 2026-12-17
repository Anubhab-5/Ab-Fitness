import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowDownRight, ArrowUpRight, ChevronLeft, ChevronRight, Loader2, Search, type LucideIcon } from 'lucide-react';
import { colors, fontWeights, MAX_WIDTH, radius, space, toneColors, type Tone } from '@/theme';

/* ---------- Text ---------- */

type Weight = keyof typeof fontWeights;
export function T({
  children,
  size = 15,
  weight = 'regular',
  color = colors.text,
  style,
  numberOfLines,
  align,
}: {
  children: React.ReactNode;
  size?: number;
  weight?: Weight;
  color?: string;
  style?: React.CSSProperties;
  numberOfLines?: number;
  align?: React.CSSProperties['textAlign'];
}) {
  const clampStyle: React.CSSProperties = numberOfLines
    ? numberOfLines === 1
      ? { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }
      : {
          display: '-webkit-box',
          WebkitLineClamp: numberOfLines,
          WebkitBoxOrient: 'vertical',
          overflow: 'hidden',
        }
    : {};

  return (
    <span
      style={{
        display: 'block',
        fontWeight: fontWeights[weight],
        fontSize: size,
        color,
        lineHeight: `${Math.round(size * 1.35)}px`,
        textAlign: align,
        ...clampStyle,
        ...style,
      }}
    >
      {children}
    </span>
  );
}

/* ---------- Layout ---------- */

export function Screen({
  children,
  dark,
  padTop = true,
  contentStyle,
}: {
  children: React.ReactNode;
  dark?: boolean;
  padTop?: boolean;
  contentStyle?: React.CSSProperties;
}) {
  return (
    <div
      style={{
        minHeight: '100%',
        backgroundColor: dark ? colors.ink : colors.bg,
        paddingBottom: 120,
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: MAX_WIDTH,
          margin: '0 auto',
          paddingLeft: space.xl,
          paddingRight: space.xl,
          paddingTop: padTop ? space.lg : 0,
          display: 'flex',
          flexDirection: 'column',
          gap: space.lg,
          ...contentStyle,
        }}
      >
        {children}
      </div>
    </div>
  );
}

export function RowView({
  gap = space.sm,
  children,
  style,
  wrap,
}: {
  gap?: number;
  children: React.ReactNode;
  style?: React.CSSProperties;
  wrap?: boolean;
}) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'center',
        gap,
        flexWrap: wrap ? 'wrap' : 'nowrap',
        ...style,
      }}
    >
      {children}
    </div>
  );
}

export function PageHeader({ title, subtitle, right, dark }: { title: string; subtitle?: string; right?: React.ReactNode; dark?: boolean }) {
  const navigate = useNavigate();
  return (
    <RowView style={{ marginBottom: space.lg, gap: space.md }}>
      <IconBtn icon={ChevronLeft} ariaLabel="Go back" onPress={() => (window.history.length > 1 ? navigate(-1) : navigate('/'))} dark={dark} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <T size={20} weight="extrabold" color={dark ? colors.white : colors.text} numberOfLines={1}>
          {title}
        </T>
        {subtitle ? (
          <T size={13} color={dark ? colors.faint : colors.muted} numberOfLines={1}>
            {subtitle}
          </T>
        ) : null}
      </div>
      {right}
    </RowView>
  );
}

/* ---------- Surfaces ---------- */

export function Card({
  children,
  style,
  dark,
  onPress,
  padded = true,
}: {
  children: React.ReactNode;
  style?: React.CSSProperties;
  dark?: boolean;
  onPress?: () => void;
  padded?: boolean;
}) {
  const baseStyle: React.CSSProperties = {
    backgroundColor: dark ? colors.ink2 : colors.card,
    borderRadius: radius.lg,
    boxShadow: dark ? 'none' : '0 6px 16px rgba(11, 13, 18, 0.06)',
    border: dark ? `1px solid ${colors.inkLine}` : 'none',
    padding: padded ? space.lg : 0,
    display: 'flex',
    flexDirection: 'column',
    ...style,
  };
  if (!onPress) return <div style={baseStyle}>{children}</div>;
  return (
    <button
      type="button"
      onClick={onPress}
      className="text-left transition-transform active:scale-[0.99] hover:opacity-95 cursor-pointer"
      style={baseStyle}
    >
      {children}
    </button>
  );
}

export function Badge({ label, tone = 'neutral', small }: { label: string; tone?: Tone; small?: boolean }) {
  const t = toneColors[tone];
  return (
    <div
      style={{
        backgroundColor: t.bg,
        borderRadius: radius.pill,
        paddingLeft: small ? 8 : 10,
        paddingRight: small ? 8 : 10,
        paddingTop: small ? 2 : 4,
        paddingBottom: small ? 2 : 4,
        display: 'inline-flex',
        alignSelf: 'flex-start',
        flexShrink: 0,
      }}
    >
      <T size={small ? 11 : 12} weight="semibold" color={t.fg}>
        {label}
      </T>
    </div>
  );
}

const AVATAR_COLORS = ['#7C5CFF', '#3B82F6', '#F97316', '#10B981', '#EC4899', '#0EA5E9', '#8B5CF6', '#14B8A6'];
export function Avatar({ name, size = 44, ring }: { name: string; size?: number; ring?: string }) {
  const initials = name
    .split(' ')
    .filter(Boolean)
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
  const c = AVATAR_COLORS[[...name].reduce((a, ch) => a + ch.charCodeAt(0), 0) % AVATAR_COLORS.length];
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: c,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        border: ring ? `2px solid ${ring}` : 'none',
        flexShrink: 0,
      }}
    >
      <T size={size * 0.36} weight="bold" color={colors.white}>
        {initials || '?'}
      </T>
    </div>
  );
}

export function IconTile({ icon: Icon, tone = 'neutral', size = 40 }: { icon: LucideIcon; tone?: Tone; size?: number }) {
  const t = toneColors[tone];
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.32,
        backgroundColor: t.bg,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      <Icon size={size * 0.5} color={t.fg} strokeWidth={2.2} />
    </div>
  );
}

/* ---------- Controls ---------- */

type BtnVariant = 'primary' | 'dark' | 'outline' | 'outlineDark' | 'ghost' | 'violet';
export function Button({
  label,
  onPress,
  variant = 'primary',
  icon: Icon,
  full,
  small,
  style,
}: {
  label: string;
  onPress?: () => void;
  variant?: BtnVariant;
  icon?: LucideIcon;
  full?: boolean;
  small?: boolean;
  style?: React.CSSProperties;
}) {
  const v = {
    primary: { bg: colors.lime, fg: colors.ink, border: colors.lime },
    dark: { bg: colors.ink, fg: colors.white, border: colors.ink },
    violet: { bg: colors.violet, fg: colors.white, border: colors.violet },
    outline: { bg: 'transparent', fg: colors.text, border: colors.line },
    outlineDark: { bg: 'transparent', fg: colors.white, border: colors.inkLine },
    ghost: { bg: 'transparent', fg: colors.text, border: 'transparent' },
  }[variant];
  return (
    <button
      type="button"
      onClick={onPress}
      className="cursor-pointer transition-opacity active:opacity-85 hover:opacity-90"
      style={{
        backgroundColor: v.bg,
        borderColor: v.border,
        borderWidth: 1.5,
        borderStyle: 'solid',
        borderRadius: radius.pill,
        paddingTop: small ? 8 : 14,
        paddingBottom: small ? 8 : 14,
        paddingLeft: small ? 14 : 20,
        paddingRight: small ? 14 : 20,
        display: 'inline-flex',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        width: full ? '100%' : 'auto',
        alignSelf: full ? 'stretch' : 'flex-start',
        ...style,
      }}
    >
      {Icon ? <Icon size={small ? 15 : 18} color={v.fg} strokeWidth={2.4} /> : null}
      <T size={small ? 13 : 15} weight="bold" color={v.fg}>
        {label}
      </T>
    </button>
  );
}

export function IconBtn({ icon: Icon, onPress, dark, badge, ariaLabel }: { icon: LucideIcon; onPress?: () => void; dark?: boolean; badge?: boolean; ariaLabel?: string }) {
  return (
    <button
      type="button"
      aria-label={ariaLabel}
      onClick={onPress}
      className="cursor-pointer transition-opacity active:opacity-70"
      style={{
        position: 'relative',
        width: 42,
        height: 42,
        borderRadius: 21,
        backgroundColor: dark ? colors.ink3 : colors.card,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        border: `1px solid ${dark ? colors.inkLine : colors.line}`,
        flexShrink: 0,
      }}
    >
      <Icon size={20} color={dark ? colors.white : colors.text} strokeWidth={2.2} />
      {badge ? (
        <span
          style={{
            position: 'absolute',
            top: 9,
            right: 10,
            width: 8,
            height: 8,
            borderRadius: 4,
            backgroundColor: colors.red,
            border: `1.5px solid ${colors.white}`,
          }}
        />
      ) : null}
    </button>
  );
}

export function SearchBar({
  value,
  onChangeText,
  placeholder = 'Search',
  dark,
}: {
  value: string;
  onChangeText: (s: string) => void;
  placeholder?: string;
  dark?: boolean;
}) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        backgroundColor: dark ? colors.ink2 : colors.card,
        borderRadius: radius.pill,
        paddingLeft: 16,
        paddingRight: 16,
        height: 48,
        border: `1px solid ${dark ? colors.inkLine : colors.line}`,
      }}
    >
      <Search size={18} color={colors.faint} />
      <input
        type="text"
        value={value}
        onChange={(e) => onChangeText(e.target.value)}
        placeholder={placeholder}
        style={{
          flex: 1,
          backgroundColor: 'transparent',
          border: 'none',
          outline: 'none',
          fontWeight: fontWeights.medium,
          fontSize: 15,
          color: dark ? colors.white : colors.text,
        }}
      />
    </div>
  );
}

export function Field({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType,
  id,
}: {
  label: string;
  value: string;
  onChangeText: (s: string) => void;
  placeholder?: string;
  keyboardType?: 'default' | 'phone-pad' | 'email-address' | 'numeric';
  id?: string;
}) {
  const inputType = keyboardType === 'email-address' ? 'email' : keyboardType === 'phone-pad' ? 'tel' : 'text';
  const inputId = id ?? `field-${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <label htmlFor={inputId} style={{ fontWeight: fontWeights.semibold, fontSize: 13, color: colors.muted }}>
        {label}
      </label>
      <input
        id={inputId}
        type={inputType}
        inputMode={keyboardType === 'numeric' ? 'numeric' : keyboardType === 'phone-pad' ? 'tel' : undefined}
        value={value}
        onChange={(e) => onChangeText(e.target.value)}
        placeholder={placeholder}
        style={{
          backgroundColor: colors.card,
          border: `1px solid ${colors.line}`,
          borderRadius: radius.md,
          paddingLeft: 14,
          paddingRight: 14,
          height: 50,
          fontWeight: fontWeights.medium,
          fontSize: 15,
          color: colors.text,
          outline: 'none',
          width: '100%',
        }}
      />
    </div>
  );
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  dark,
}: {
  options: readonly T[];
  value: T;
  onChange: (v: T) => void;
  dark?: boolean;
}) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'row',
        backgroundColor: dark ? colors.ink3 : '#E9EBF0',
        borderRadius: radius.pill,
        padding: 4,
      }}
    >
      {options.map((o) => {
        const active = o === value;
        return (
          <button
            type="button"
            key={o}
            onClick={() => onChange(o)}
            className="cursor-pointer transition-colors"
            style={{
              flex: 1,
              paddingTop: 9,
              paddingBottom: 9,
              borderRadius: radius.pill,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: active ? (dark ? colors.lime : colors.ink) : 'transparent',
              border: 'none',
            }}
          >
            <T size={13} weight="bold" color={active ? (dark ? colors.ink : colors.white) : dark ? colors.faint : colors.muted}>
              {o}
            </T>
          </button>
        );
      })}
    </div>
  );
}

export function Chips<T extends string>({ options, value, onChange, dark }: { options: readonly T[]; value: T; onChange: (v: T) => void; dark?: boolean }) {
  return (
    <div className="no-scrollbar" style={{ display: 'flex', flexDirection: 'row', gap: 8, overflowX: 'auto', paddingBottom: 2 }}>
      {options.map((o) => {
        const active = o === value;
        return (
          <button
            type="button"
            key={o}
            onClick={() => onChange(o)}
            className="cursor-pointer shrink-0 transition-colors"
            style={{
              paddingLeft: 14,
              paddingRight: 14,
              paddingTop: 8,
              paddingBottom: 8,
              borderRadius: radius.pill,
              backgroundColor: active ? (dark ? colors.violet : colors.ink) : dark ? colors.ink2 : colors.card,
              border: `1px solid ${active ? (dark ? colors.violet : colors.ink) : dark ? colors.inkLine : colors.line}`,
            }}
          >
            <T size={13} weight="semibold" color={active || dark ? colors.white : colors.text}>
              {o}
            </T>
          </button>
        );
      })}
    </div>
  );
}

export function Toggle({ value, onChange, ariaLabel }: { value: boolean; onChange: (v: boolean) => void; ariaLabel?: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={value}
      aria-label={ariaLabel}
      onClick={() => onChange(!value)}
      className="cursor-pointer transition-colors"
      style={{
        width: 48,
        height: 28,
        borderRadius: 14,
        padding: 3,
        backgroundColor: value ? colors.ink : '#D5D8E0',
        display: 'flex',
        alignItems: 'center',
        justifyContent: value ? 'flex-end' : 'flex-start',
        border: 'none',
        flexShrink: 0,
      }}
    >
      <span
        style={{
          width: 22,
          height: 22,
          borderRadius: 11,
          backgroundColor: value ? colors.lime : colors.white,
          display: 'block',
        }}
      />
    </button>
  );
}

/* ---------- Data display ---------- */

export function SectionTitle({ title, action, onAction, dark }: { title: string; action?: string; onAction?: () => void; dark?: boolean }) {
  return (
    <RowView style={{ justifyContent: 'space-between', marginTop: space.sm }}>
      <T size={17} weight="extrabold" color={dark ? colors.white : colors.text}>
        {title}
      </T>
      {action ? (
        <button type="button" onClick={onAction} className="cursor-pointer bg-transparent border-none p-1">
          <T size={13} weight="bold" color={dark ? colors.lime : colors.violet}>
            {action}
          </T>
        </button>
      ) : null}
    </RowView>
  );
}

export function Delta({ value, dark }: { value: number; dark?: boolean }) {
  const up = value >= 0;
  const Icon = up ? ArrowUpRight : ArrowDownRight;
  const c = up ? (dark ? colors.lime : colors.green) : colors.red;
  return (
    <RowView gap={2}>
      <Icon size={14} color={c} strokeWidth={2.6} />
      <T size={12} weight="bold" color={c}>
        {Math.abs(value)}%
      </T>
    </RowView>
  );
}

export function StatCard({
  label,
  value,
  delta,
  icon,
  tone = 'neutral',
  dark,
  style,
}: {
  label: string;
  value: string;
  delta?: number;
  icon?: LucideIcon;
  tone?: Tone;
  dark?: boolean;
  style?: React.CSSProperties;
}) {
  return (
    <Card dark={dark} style={{ flex: 1, minWidth: 150, gap: 10, ...style }}>
      <RowView style={{ justifyContent: 'space-between' }}>
        {icon ? <IconTile icon={icon} tone={dark ? 'dark' : tone} size={36} /> : <div />}
        {delta !== undefined ? <Delta value={delta} dark={dark} /> : null}
      </RowView>
      <div>
        <T size={22} weight="extrabold" color={dark ? colors.white : colors.text}>
          {value}
        </T>
        <T size={12} weight="medium" color={dark ? colors.faint : colors.muted}>
          {label}
        </T>
      </div>
    </Card>
  );
}

export function ListRow({
  left,
  title,
  subtitle,
  right,
  onPress,
  chevron,
  dark,
  last,
}: {
  left?: React.ReactNode;
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
  onPress?: () => void;
  chevron?: boolean;
  dark?: boolean;
  last?: boolean;
}) {
  const content = (
    <>
      {left}
      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
        <T size={15} weight="semibold" color={dark ? colors.white : colors.text} numberOfLines={1}>
          {title}
        </T>
        {subtitle ? (
          <T size={13} color={dark ? colors.faint : colors.muted} numberOfLines={1}>
            {subtitle}
          </T>
        ) : null}
      </div>
      {right}
      {chevron ? <ChevronRight size={18} color={colors.faint} /> : null}
    </>
  );

  const rowStyle: React.CSSProperties = {
    display: 'flex',
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingTop: 12,
    paddingBottom: 12,
    borderBottom: last ? 'none' : `1px solid ${dark ? colors.inkLine : colors.line}`,
    width: '100%',
    background: 'transparent',
    textAlign: 'left',
  };

  if (!onPress) return <div style={rowStyle}>{content}</div>;
  return (
    <button type="button" onClick={onPress} className="cursor-pointer hover:opacity-80 transition-opacity border-x-0 border-t-0" style={rowStyle}>
      {content}
    </button>
  );
}

export function Progress({ value, color = colors.ink, track = '#E9EBF0', height = 8 }: { value: number; color?: string; track?: string; height?: number }) {
  return (
    <div style={{ height, borderRadius: height, backgroundColor: track, overflow: 'hidden', width: '100%' }}>
      <div
        style={{
          width: `${Math.min(100, Math.max(0, value * 100))}%`,
          height: '100%',
          borderRadius: height,
          backgroundColor: color,
        }}
      />
    </div>
  );
}

export function Ring({
  value,
  size = 84,
  stroke = 10,
  color = colors.lime,
  track = 'rgba(255,255,255,0.12)',
  children,
}: {
  value: number;
  size?: number;
  stroke?: number;
  color?: string;
  track?: string;
  children?: React.ReactNode;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div style={{ position: 'relative', width: size, height: size, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
      <svg width={size} height={size} style={{ position: 'absolute', transform: 'rotate(-90deg)' }}>
        <circle cx={size / 2} cy={size / 2} r={r} stroke={track} strokeWidth={stroke} fill="none" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={color}
          strokeWidth={stroke}
          fill="none"
          strokeDasharray={`${c} ${c}`}
          strokeDashoffset={c * (1 - Math.min(1, value))}
          strokeLinecap="round"
        />
      </svg>
      {children}
    </div>
  );
}

export function BarChart({
  data,
  labels,
  height = 140,
  color = colors.ink,
  highlight = colors.lime,
  dark,
}: {
  data: number[];
  labels?: string[];
  height?: number;
  color?: string;
  highlight?: string;
  dark?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => setW(el.clientWidth);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const max = Math.max(...data, 1);
  const gap = 8;
  const bw = w ? (w - gap * (data.length - 1)) / data.length : 0;

  return (
    <div ref={ref} style={{ width: '100%' }}>
      {w > 0 && (
        <svg width={w} height={height}>
          {data.map((v, i) => {
            const h = Math.max(6, (v / max) * (height - 6));
            return (
              <rect
                key={i}
                x={i * (bw + gap)}
                y={height - h}
                width={bw}
                height={h}
                rx={Math.min(8, bw / 2)}
                fill={i === data.length - 1 ? highlight : dark ? colors.inkLine : color}
                opacity={i === data.length - 1 ? 1 : dark ? 1 : 0.9}
              />
            );
          })}
        </svg>
      )}
      {labels ? (
        <RowView style={{ justifyContent: 'space-between', marginTop: 6 }}>
          {labels.map((l, i) => (
            <T key={i} size={11} weight="medium" color={dark ? colors.faint : colors.muted} style={{ width: bw || undefined }} align="center">
              {l}
            </T>
          ))}
        </RowView>
      ) : null}
    </div>
  );
}

export function AreaChart({ data, height = 120, color = colors.lime, id = 'g' }: { data: number[]; height?: number; color?: string; id?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => setW(el.clientWidth);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  if (data.length < 2) return <div ref={ref} style={{ height }} />;
  const max = Math.max(...data);
  const min = Math.min(...data) * 0.85;
  const pts = data.map((v, i) => [(i / (data.length - 1)) * w, height - ((v - min) / (max - min || 1)) * (height - 12) - 6] as const);
  let d = '';
  pts.forEach(([x, y], i) => {
    if (i === 0) d = `M ${x} ${y}`;
    else {
      const [px, py] = pts[i - 1];
      const cx = (px + x) / 2;
      d += ` C ${cx} ${py}, ${cx} ${y}, ${x} ${y}`;
    }
  });

  return (
    <div ref={ref} style={{ height, width: '100%' }}>
      {w > 0 && (
        <svg width={w} height={height}>
          <defs>
            <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={color} stopOpacity={0.45} />
              <stop offset="1" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <path d={`${d} L ${w} ${height} L 0 ${height} Z`} fill={`url(#${id})`} />
          <path d={d} stroke={color} strokeWidth={3} fill="none" strokeLinecap="round" />
          <circle cx={pts[pts.length - 1][0] - 4} cy={pts[pts.length - 1][1]} r={5} fill={color} stroke={colors.ink} strokeWidth={2} />
        </svg>
      )}
    </div>
  );
}

export function InstagramIcon({ size = 20, color = colors.white }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round">
      <rect x={3} y={3} width={18} height={18} rx={5} />
      <circle cx={12} cy={12} r={4} />
      <circle cx={17.5} cy={6.5} r={0.6} fill={color} />
    </svg>
  );
}

export function Loading({ dark }: { dark?: boolean }) {
  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: dark ? colors.ink : colors.bg,
      }}
    >
      <Loader2 size={32} color={dark ? colors.lime : colors.ink} className="animate-spin" />
    </div>
  );
}

export function ErrorState({ message, onRetry, dark }: { message: string; onRetry?: () => void; dark?: boolean }) {
  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 32,
        gap: 14,
        backgroundColor: dark ? colors.ink : colors.bg,
      }}
    >
      <T size={16} weight="bold" color={dark ? colors.white : colors.text} align="center">
        {message}
      </T>
      {onRetry ? <Button label="Try again" variant={dark ? 'primary' : 'dark'} small onPress={onRetry} /> : null}
    </div>
  );
}

export function Notice({ text, tone = 'red' }: { text: string; tone?: Tone }) {
  const t = toneColors[tone];
  return (
    <div style={{ backgroundColor: t.bg, borderRadius: radius.md, padding: 12 }}>
      <T size={13} weight="semibold" color={t.fg}>
        {text}
      </T>
    </div>
  );
}

export function ConfirmModal({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  onConfirm,
  onCancel,
  busy,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
  busy?: boolean;
}) {
  if (!open) return null;
  return (
    <div
      role="dialog"
      aria-modal="true"
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(11, 13, 18, 0.65)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: space.xl,
        zIndex: 100,
      }}
    >
      <Card style={{ maxWidth: 420, width: '100%', gap: space.md }}>
        <T size={18} weight="extrabold">
          {title}
        </T>
        <T size={14} color={colors.muted}>
          {message}
        </T>
        <RowView gap={10} style={{ justifyContent: 'flex-end', marginTop: 4 }}>
          <Button label="Cancel" small variant="outline" onPress={onCancel} />
          <Button label={busy ? 'Working…' : confirmLabel} small variant="dark" onPress={onConfirm} />
        </RowView>
      </Card>
    </div>
  );
}
