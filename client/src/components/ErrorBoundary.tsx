import React from "react";

interface ErrorBoundaryState {
  hasError: boolean;
  error?: Error;
}

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error("[Turn4 ErrorBoundary]", error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex flex-col items-center justify-center text-center px-4 bg-background text-foreground">
          <div className="font-display text-[80px] leading-none text-primary/20 select-none mb-2">
            ⚠️
          </div>
          <h1 className="font-display text-3xl tracking-wide mb-2 text-foreground">
            Something went sideways
          </h1>
          <p className="text-muted-foreground max-w-sm mb-6 text-sm">
            An unexpected error occurred. Try reloading — if it keeps happening, let us know.
          </p>
          {this.state.error && (
            <pre className="text-xs text-muted-foreground bg-secondary rounded-lg px-4 py-3 max-w-lg overflow-auto mb-6 text-left">
              {this.state.error.message}
            </pre>
          )}
          <button
            onClick={() => window.location.reload()}
            className="rounded-lg bg-primary text-primary-foreground font-display tracking-wide px-6 py-3 text-base hover:opacity-90 transition"
          >
            Reload
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export default ErrorBoundary;
