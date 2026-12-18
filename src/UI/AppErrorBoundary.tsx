import React from "react";

interface AppErrorBoundaryState {
  hasError: boolean;
  message: string;
}

/** Prevent a single malformed local record or view error from leaving a blank application. */
export class AppErrorBoundary extends React.Component<React.PropsWithChildren, AppErrorBoundaryState> {
  state: AppErrorBoundaryState = { hasError: false, message: "" };

  static getDerivedStateFromError(error: unknown): AppErrorBoundaryState {
    return {
      hasError: true,
      message: error instanceof Error ? error.message : "An unexpected application error occurred.",
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    // Keep diagnostics local; do not transmit character or campaign data.
    if (import.meta.env.DEV) console.error("Mothership Assistant UI error", error, info.componentStack);
  }

  private recover = () => {
    this.setState({ hasError: false, message: "" });
    window.location.assign("/");
  };

  render() {
    if (this.state.hasError) {
      return (
        <main className="main-menu-shell route-unavailable" role="alert">
          <h1>Something went wrong</h1>
          <p>The current screen could not be displayed. Your saved character and campaign data have not been intentionally cleared.</p>
          {import.meta.env.DEV && <p className="error-boundary-detail">{this.state.message}</p>}
          <button className="sheet-dark-button" onClick={this.recover}>Return to main menu</button>
        </main>
      );
    }
    return this.props.children;
  }
}
