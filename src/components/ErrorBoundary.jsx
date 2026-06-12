import React from 'react';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    console.error('CLIENT_ERROR_BOUNDARY:', error, errorInfo);
  }

  handleReload = () => {
    if (typeof window !== 'undefined') {
      window.location.reload();
    }
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[rgb(var(--color-bg))] px-6 text-[rgb(var(--color-text))]">
          <div className="w-full max-w-md rounded-3xl border border-white/5 bg-[#161a23] p-8 text-center shadow-[0_0_30px_rgba(59,130,246,0.08)]">
            <p className="text-xs uppercase tracking-[0.24em] text-gray-500">System Recovery</p>
            <h1 className="mt-3 font-[var(--font-display)] text-3xl font-semibold text-white">
              Something went wrong
            </h1>
            <p className="mt-3 text-sm text-gray-400">
              The screen failed safely. Reload the application to continue.
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              className="mt-6 inline-flex items-center justify-center rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-500"
            >
              Reload App
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
