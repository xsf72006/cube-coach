// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { CubeCanvas } from './CubeCanvas';
import { ErrorBoundary } from './ErrorBoundary';

function Bomb(): never {
  throw new Error('boom');
}

describe('CubeCanvas fallbacks', () => {
  it('renders the WebGL fallback message when the probe fails', () => {
    render(<CubeCanvas probe={() => false} />);
    expect(screen.getByText(/WebGL/)).toBeTruthy();
    expect(document.querySelector('canvas')).toBeNull();
  });

  it('ErrorBoundary catches a crashing child and shows the fallback', () => {
    render(
      <ErrorBoundary fallback={<p>crashed-fallback</p>}>
        <Bomb />
      </ErrorBoundary>,
    );
    expect(screen.getByText('crashed-fallback')).toBeTruthy();
  });
});
