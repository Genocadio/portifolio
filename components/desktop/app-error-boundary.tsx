"use client";

import { Component, type ReactNode } from "react";
import { Button } from "@/components/ui/button";

type AppErrorBoundaryProps = {
  children: ReactNode;
  onClose?: () => void;
  resetKey?: string;
};

type AppErrorBoundaryState = {
  error: Error | null;
};

export class AppErrorBoundary extends Component<AppErrorBoundaryProps, AppErrorBoundaryState> {
  state: AppErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): AppErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error) {
    console.error("App window crashed:", error);
  }

  componentDidUpdate(prevProps: AppErrorBoundaryProps) {
    if (this.state.error && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ error: null });
    }
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4 p-8 text-center">
        <div className="space-y-1.5">
          <p className="text-sm font-semibold">This app hit an error</p>
          <p className="max-w-xs text-xs leading-5 text-muted-foreground">
            The rest of the desktop is still running. Try opening this app again.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button onClick={() => this.setState({ error: null })} size="sm" type="button">
            Try again
          </Button>
          {this.props.onClose && (
            <Button
              onClick={() => {
                this.setState({ error: null });
                this.props.onClose?.();
              }}
              size="sm"
              type="button"
              variant="outline"
            >
              Close app
            </Button>
          )}
        </div>
      </div>
    );
  }
}
