import { Component, type ReactNode } from 'react';

export default class RouteErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (this.state.failed) {
      return (
        <main className="grid min-h-screen place-content-center gap-3 p-6 text-center">
          <h1 className="text-xl font-bold">This page could not load</h1>
          <p className="text-text-muted">Reload the page to try again.</p>
          <button className="correction-primary justify-self-center" onClick={() => window.location.reload()}>Reload page</button>
        </main>
      );
    }
    return this.props.children;
  }
}
