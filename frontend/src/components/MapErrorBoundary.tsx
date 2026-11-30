import React from 'react';
import { AlertTriangle, MapPinOff } from 'lucide-react';

interface MapErrorBoundaryProps {
  children: React.ReactNode;
}

interface MapErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class MapErrorBoundary extends React.Component<MapErrorBoundaryProps, MapErrorBoundaryState> {
  constructor(props: MapErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): MapErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'Interactive map rendering is unavailable on this device.',
    };
  }

  componentDidCatch(error: Error): void {
    console.warn('[KolkataOne] MapComponent isolated failure (routing unaffected):', error?.message);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          data-testid="map-fallback-isolated"
          className="rounded-2xl border p-6 text-center space-y-2"
          style={{
            backgroundColor: 'var(--k1-bg-surface)',
            borderColor: 'var(--k1-border)',
            color: 'var(--k1-text-primary)',
          }}
        >
          <div className="inline-flex items-center justify-center w-10 h-10 rounded-full mx-auto" style={{ backgroundColor: 'var(--k1-amber-soft)', color: 'var(--k1-amber)' }}>
            <MapPinOff className="w-5 h-5" />
          </div>
          <h4 className="text-sm font-extrabold">Map view unavailable — route results remain active</h4>
          <p className="text-xs max-w-md mx-auto" style={{ color: 'var(--k1-text-secondary)' }}>
            <AlertTriangle className="w-3.5 h-3.5 inline mr-1" />
            {this.state.errorMessage} All shared-auto, metro, and bus route cards above are generated independently of the map.
          </p>
        </div>
      );
    }
    return this.props.children;
  }
}
