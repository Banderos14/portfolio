import { Component, type ReactNode } from 'react';

interface Props {
  /** Shown in place of a part that failed. Nothing by default. */
  fallback?: ReactNode;
  /** When this changes, the part is given another try. */
  resetKey?: string;
  onError?: (error: unknown) => void;
  children: ReactNode;
}

/** Keeps a failure (a file that did not load, a browser without WebGL) inside its own part instead of blanking the whole site. */
export class Guard extends Component<Props, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    console.error(error);
    this.props.onError?.(error);
  }

  componentDidUpdate(before: Props) {
    if (this.state.failed && before.resetKey !== this.props.resetKey) this.setState({ failed: false });
  }

  render() {
    return this.state.failed ? (this.props.fallback ?? null) : this.props.children;
  }
}
