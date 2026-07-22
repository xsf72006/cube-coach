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

  it('Begin starts guided work with a situation card and its recipe', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Tutorial' }));
    fireEvent.click(screen.getByRole('button', { name: 'Begin' }));
    expect(useAppStore.getState().tutorial.phase).toBe('working');
    const situation = document.querySelector('.situation')!;
    expect(situation.textContent!.length).toBeGreaterThan(10);
    expect(situation.textContent).not.toMatch(/\b[UDFBRL]['2]?\b/);
    const steps = document.querySelectorAll('.recipe .recipe-step');
    expect(steps.length).toBeGreaterThan(0);
    expect(document.querySelectorAll('.recipe .recipe-step.current').length).toBe(1);
  });

  it('the stage-done card offers a restart alongside continue', () => {
    useAppStore.getState().restartTutorial();
    useAppStore.setState((s) => ({ tutorial: { ...s.tutorial, phase: 'stageDone' as const } }));
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Tutorial' }));
    fireEvent.click(screen.getByRole('button', { name: 'Restart stage' }));
    const t = useAppStore.getState().tutorial;
    expect(t.phase).toBe('working');
    expect(t.stage).toBe(0);
  });

  it('completed stage rows are tappable and jump back to that stage', () => {
    useAppStore.getState().restartTutorial();
    useAppStore.setState((s) => ({ tutorial: {
      ...s.tutorial, stage: 1,
      completed: ['guided', null, null, null, null, null, null],
    } }));
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Tutorial' }));
    expect(document.querySelectorAll('.stage-row').length).toBe(7);
    expect(document.querySelectorAll('button.stage-row').length).toBe(1);
    fireEvent.click(document.querySelector('button.stage-row')!);
    expect(useAppStore.getState().tutorial.stage).toBe(0);
    expect(useAppStore.getState().tutorial.phase).toBe('intro');
  });

  it('the level selector changes the stage assist level', () => {
    useAppStore.getState().restartTutorial();
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Tutorial' }));
    fireEvent.click(screen.getByRole('button', { name: 'Goal mode' }));
    expect(useAppStore.getState().tutorial.levels[0]).toBe('goal');
  });
});
