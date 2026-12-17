import { Component, type ErrorInfo, type ReactNode } from 'react';
import { colors, radius, space } from '@/theme';

interface Props {
  children: ReactNode;
}

interface State {
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Uncaught UI error:', error, info);
  }

  render() {
    if (this.state.error) {
      let friendly = this.state.error.message;
      try {
        const parsed = JSON.parse(this.state.error.message) as { error?: string; operationType?: string; path?: string };
        if (parsed.error) friendly = `${parsed.error}${parsed.path ? ` (${parsed.operationType} on ${parsed.path})` : ''}`;
      } catch {
        // plain error message
      }
      return (
        <div
          style={{
            minHeight: '100vh',
            backgroundColor: colors.ink,
            color: colors.white,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: space.xl,
          }}
        >
          <div
            style={{
              maxWidth: 460,
              width: '100%',
              backgroundColor: colors.ink2,
              border: `1px solid ${colors.inkLine}`,
              borderRadius: radius.xl,
              padding: space.xl,
              display: 'flex',
              flexDirection: 'column',
              gap: space.md,
            }}
          >
            <h1 style={{ fontSize: 20, fontWeight: 800, margin: 0 }}>Something went wrong</h1>
            <p style={{ fontSize: 13, color: colors.faint, margin: 0, lineHeight: '20px' }}>{friendly}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              style={{
                backgroundColor: colors.lime,
                color: colors.ink,
                border: 'none',
                borderRadius: radius.pill,
                padding: '12px 18px',
                fontWeight: 800,
                fontSize: 14,
                cursor: 'pointer',
                alignSelf: 'flex-start',
              }}
            >
              Reload app
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
