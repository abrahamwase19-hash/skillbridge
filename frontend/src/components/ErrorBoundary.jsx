import { AlertOctagon, Home, RotateCcw } from 'lucide-react';
import React from 'react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-16">
          <div className="card max-w-md p-8 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 ring-1 ring-rose-600/15">
              <AlertOctagon className="h-6 w-6" />
            </div>
            <h1 className="mt-4 text-xl font-bold text-slate-900">Something went wrong</h1>
            <p className="mt-2 text-sm text-slate-600">
              An unexpected interface error occurred. You can reload the page or return to the FindBack home view.
            </p>
            {this.state.error?.message && (
              <p className="mt-3 rounded-xl bg-slate-100 px-3 py-2 font-mono text-xs text-slate-600">
                {this.state.error.message}
              </p>
            )}
            <div className="mt-6 flex justify-center gap-3">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="btn-primary"
              >
                <RotateCcw className="h-4 w-4" /> Reload Page
              </button>
              <a href="/" className="btn-secondary">
                <Home className="h-4 w-4" /> Home
              </a>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
