import { Component, type ReactNode } from 'react';

interface Props { fallback: ReactNode; children: ReactNode }

export class ErrorBoundary extends Component<Props, { crashed: boolean }> {
  state = { crashed: false };
  static getDerivedStateFromError(): { crashed: boolean } {
    return { crashed: true };
  }
  render(): ReactNode {
    return this.state.crashed ? this.props.fallback : this.props.children;
  }
}
