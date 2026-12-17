'use client';

import { Component } from 'react';

/** Keeps a failure inside one visualization; the article stays readable. */
export class VizBoundary extends Component<{ message: string; children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? <p role="alert">{this.props.message}</p> : this.props.children;
  }
}
