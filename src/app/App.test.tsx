// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';

vi.mock('./components/CubeCanvas', () => ({
  CubeCanvas: () => <div data-testid="canvas-mock" />,
}));

import { App } from './App';

describe('App', () => {
  it('renders the shell: wordmark, tabs, canvas, exercise panel', () => {
    render(<App />);
    expect(screen.getByText('Cube Coach')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Scramble' })).toBeTruthy();
    expect(screen.getByTestId('canvas-mock')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Tutorial' })).toHaveProperty('disabled', false);
  });

  it('scramble moves the status to awaiting-first-turn and enables Hint', () => {
    render(<App />);
    const hint = screen.getByRole('button', { name: 'Hint' }) as HTMLButtonElement;
    expect(hint.disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Scramble' }));
    expect(screen.getByText(/your first turn starts the timer/i)).toBeTruthy();
    expect(hint.disabled).toBe(false);
  });

  it('requesting a hint shows a human reason with no move notation', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Scramble' }));
    fireEvent.click(screen.getByRole('button', { name: 'Hint' }));
    const reason = document.querySelector('.hint-reason')!;
    expect(reason.textContent!.length).toBeGreaterThan(5);
    expect(reason.textContent).not.toMatch(/\b[UDFBRL]['2]?\b/); // no notation leaks
  });

  it('language toggle switches UI to Traditional Chinese', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: '中文' }));
    expect(screen.getByRole('button', { name: '打亂' })).toBeTruthy();
    expect(document.documentElement.lang).toBe('zh-Hant');
    expect(document.title).toContain('方塊');
    fireEvent.click(screen.getByRole('button', { name: 'EN' }));
  });
});
