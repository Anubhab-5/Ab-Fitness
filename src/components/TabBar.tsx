import { NavLink } from 'react-router-dom';
import type { LucideIcon } from 'lucide-react';
import { colors, fontWeights, MAX_WIDTH } from '@/theme';

export type TabItem = {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
};

export function BottomTabBar({
  items,
  accent = colors.lime,
  dark = false,
}: {
  items: TabItem[];
  accent?: string;
  dark?: boolean;
}) {
  return (
    <nav
      style={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: dark ? colors.ink2 : colors.ink,
        borderTop: dark ? `1px solid ${colors.inkLine}` : 'none',
        height: 78,
        paddingTop: 10,
        paddingBottom: 14,
        zIndex: 40,
      }}
    >
      <div
        style={{
          maxWidth: MAX_WIDTH,
          margin: '0 auto',
          height: '100%',
          display: 'flex',
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-around',
        }}
      >
        {items.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              textDecoration: 'none',
              gap: 3,
              flex: 1,
            }}
          >
            {({ isActive }) => (
              <>
                <div
                  style={{
                    width: 48,
                    height: 30,
                    borderRadius: 15,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: isActive ? accent : 'transparent',
                  }}
                >
                  <Icon
                    size={20}
                    color={isActive ? (accent === colors.lime ? colors.ink : colors.white) : colors.faint}
                    strokeWidth={2.3}
                  />
                </div>
                <span
                  style={{
                    fontWeight: fontWeights.semibold,
                    fontSize: 11,
                    color: isActive ? (dark ? colors.white : colors.lime) : colors.faint,
                  }}
                >
                  {label}
                </span>
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
