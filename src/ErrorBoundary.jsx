import React from "react";

export default class ErrorBoundary extends React.Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="app-error-page" role="alert">
          <section>
            <p className="eyebrow">LIFELINE</p>
            <h1>We couldn’t load this page.</h1>
            <p>Try reloading. If the problem continues, check the deployment logs or contact your administrator.</p>
            <button className="primary-btn" onClick={() => window.location.reload()}>Reload page</button>
          </section>
        </main>
      );
    }
    return this.props.children;
  }
}
