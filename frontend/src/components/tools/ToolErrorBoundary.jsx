import { Component } from 'react';
export default class ToolErrorBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error) { console.error('Workspace tool failed to render', error); }
  render() {
    if (this.state.failed) return <section className="paper-card" role="alert"><h2>This tool couldn’t open</h2><p>Try opening the tool again. Your saved material is still available.</p><button className="btn btn-primary" onClick={() => this.setState({ failed: false })}>Try again</button></section>;
    return this.props.children;
  }
}
