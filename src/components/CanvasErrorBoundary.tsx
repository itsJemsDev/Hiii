import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class CanvasErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('3D Canvas error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      const isWebGL = /webgl|context/i.test(this.state.message);
      return (
        <div className="webgl-fallback">
          <div className="webgl-fallback-card">
            <h2>{isWebGL ? 'WebGL unavailable' : '3D scene failed to render'}</h2>
            <p>
              {isWebGL
                ? 'This interactive 3D bouquet requires a WebGL-capable browser with hardware acceleration enabled.'
                : 'An unexpected error occurred while initializing the 3D scene.'}{' '}
              {this.state.message}
            </p>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
