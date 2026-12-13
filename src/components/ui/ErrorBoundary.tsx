import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    let message = error.message || 'An unexpected error occurred.';
    try {
      const parsed = JSON.parse(error.message);
      if (parsed && parsed.error && parsed.operationType) {
        message = `Database ${parsed.operationType} error (${parsed.path ?? 'unknown'}): ${parsed.error}`;
      }
    } catch {
      // Plain error message
    }
    return { hasError: true, message };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#101713] text-[#F2F3EF] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-[#17231D] border border-[#2A3F33] rounded-xl p-8 space-y-4">
            <p className="text-xs font-mono uppercase tracking-wider text-[#D5B77A]">
              Application Recovery
            </p>
            <h2 className="text-xl font-semibold text-[#F2F3EF]">
              Something interrupted the workspace
            </h2>
            <p className="text-sm text-[#A5B0A8] leading-relaxed">{this.state.message}</p>
            <div className="pt-2 flex items-center gap-3">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-4 py-2 text-sm font-medium bg-[#16A34A] hover:bg-[#15803D] text-white rounded-lg transition-colors"
              >
                Reload Workspace
              </button>
              <button
                type="button"
                onClick={() => this.setState({ hasError: false, message: '' })}
                className="px-4 py-2 text-sm font-medium border border-[#2A3F33] hover:bg-[#1E3027] text-[#F2F3EF] rounded-lg transition-colors"
              >
                Dismiss
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
