// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';

vi.mock('./components/CubeCanvas', () => ({
  CubeCanvas: () => <div data-testid="canvas-mock" />,
}));

import { App } from './App';
import { useAppStore } from './store';

describe('tutorial mode', () => {
  it('switching to the Tutorial tab shows the stage-1 intro with 7 stages listed', () => {
    useAppStore.getState().setMode('exercise');
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Tutorial' }));
    // The stage-1 intro heading ("The white cross") also appears as plain text in the
    // active stage-list row, so a bare getByText('The white cross') is ambiguous
    // (matches both) — scope to the heading to check the intro card specifically.
    expect(screen.getByRole('heading', { name: 'The white cross' })).toBeTruthy();
    expect(document.querySelectorAll('.stage-row').length).toBe(7);
  });

  it('Begin starts guided work and shows a plain-language instruction', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Tutorial' }));
    fireEvent.click(screen.getByRole('button', { name: 'Begin' }));
    expect(useAppStore.getState().tutorial.phase).toBe('working');
    const instruction = document.querySelector('.instruction')!;
    expect(instruction.textContent!.length).toBeGreaterThan(5);
    expect(instruction.textContent).not.toMatch(/\b[UDFBRL]['2]?\b/);
  });

  it('the level selector changes the stage assist level', () => {
    useAppStore.getState().restartTutorial();
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Tutorial' }));
    fireEvent.click(screen.getByRole('button', { name: 'Goal mode' }));
    expect(useAppStore.getState().tutorial.levels[0]).toBe('goal');
  });
});
