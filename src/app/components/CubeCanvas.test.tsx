// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { CubeCanvas } from './CubeCanvas';
import { ErrorBoundary } from './ErrorBoundary';
import { UI_STRINGS } from '../i18n';

function Bomb(): never {
  throw new Error('boom');
}

describe('CubeCanvas fallbacks', () => {
  it('renders the WebGL fallback message when the probe fails', () => {
    render(<CubeCanvas probe={() => false} />);
    expect(screen.getByText(/WebGL/)).toBeTruthy();
    expect(document.querySelector('canvas')).toBeNull();
  });

  it('ErrorBoundary catches a crashing child and shows the fallback with a reset-cube button', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      render(
        <ErrorBoundary fallback={
          <div className="canvas-fallback">
            <p>crashed-fallback</p>
            <button className="btn-secondary">{UI_STRINGS.en['btn.resetCube']}</button>
          </div>
        }>
          <Bomb />
        </ErrorBoundary>,
      );
      expect(screen.getByText('crashed-fallback')).toBeTruthy();
      // Assert only that the button renders — jsdom's location.reload() throws
      // "Not implemented", so we don't click it here.
      expect(screen.getByRole('button', { name: UI_STRINGS.en['btn.resetCube'] })).toBeTruthy();
    } finally {
      spy.mockRestore();
    }
  });
});
