import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { Button } from '../ui/Button';

interface ErrorBoundaryProps {
  children: ReactNode;
  scope?: 'app' | 'route';
  resetKey?: string;
  onReset?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'An unexpected rendering error occurred.',
    };
  }

  componentDidUpdate(prevProps: ErrorBoundaryProps) {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false, errorMessage: '' });
    }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(`[DuetBooth ${this.props.scope ?? 'app'} boundary]`, error, info.componentStack);
  }

  private handleReset = () => {
    this.setState({ hasError: false, errorMessage: '' });
    this.props.onReset?.();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="min-h-[60vh] flex items-center justify-center p-6 bg-canvas text-ink"
        >
          <div className="w-full max-w-md rounded-2xl bg-surface border border-hairline p-8 space-y-5">
            <div className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-danger-tint text-danger">
              <AlertTriangle className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="space-y-2">
              <h1 className="text-xl font-semibold text-ink tracking-tight">
                Something interrupted this view
              </h1>
              <p className="text-sm text-muted leading-relaxed">
                DuetBooth caught an unexpected interface error so the rest of your session stays
                protected. You can retry this screen or reload the studio.
              </p>
              {this.state.errorMessage ? (
                <p className="text-xs font-mono text-muted pt-1 break-words">
                  {this.state.errorMessage}
                </p>
              ) : null}
            </div>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button
                variant="primary"
                icon={<RefreshCw className="w-4 h-4" />}
                onClick={this.handleReset}
              >
                Try Again
              </Button>
              <Button
                variant="secondary"
                onClick={() => {
                  window.location.href = '/';
                }}
              >
                Return Home
              </Button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
