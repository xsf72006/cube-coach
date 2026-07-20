import { useEffect } from 'react';
import { personalBest, useAppStore } from '../store';
import { formatDate, formatMs } from '../format';
import { REASON_TEXT } from '../reasons';

export function ExercisePanel() {
  const phase = useAppStore((s) => s.phase);
  const elapsedMs = useAppStore((s) => s.elapsedMs);
  const hintsUsed = useAppStore((s) => s.hintsUsed);
  const hint = useAppStore((s) => s.hint);
  const history = useAppStore((s) => s.history);
  const newScramble = useAppStore((s) => s.newScramble);
  const requestHint = useAppStore((s) => s.requestHint);
  const tickTimer = useAppStore((s) => s.tickTimer);

  useEffect(() => {
    if (phase !== 'solving') return;
    const id = setInterval(tickTimer, 100);
    return () => clearInterval(id);
  }, [phase, tickTimer]);

  const pb = personalBest(history);
  const canHint = phase === 'scrambled' || phase === 'solving';

  return (
    <aside className="panel">
      <p className="eyebrow">Exercise</p>
      <p className="timer">{formatMs(elapsedMs)}</p>
      <p className={`status status-${phase}`}>
        {phase === 'idle' && '● Ready — scramble to start'}
        {phase === 'scrambled' && '● Scrambled — your first turn starts the timer'}
        {phase === 'solving' && '● Solving…'}
        {phase === 'solved' &&
          `✓ Solved in ${formatMs(elapsedMs)}${hintsUsed > 0 ? ` · ${hintsUsed} hints` : ''}`}
      </p>
      <div className="actions">
        <button className="btn-primary" onClick={newScramble}>Scramble</button>
        <button className="btn-hint" onClick={requestHint} disabled={!canHint}>Hint</button>
      </div>
      {hint && <p className="hint-reason">{REASON_TEXT[hint.reasonKey]}</p>}
      <section className="history">
        <p className="eyebrow">Recent solves</p>
        {history.length === 0 ? (
          <p className="empty">No solves yet.</p>
        ) : (
          <table>
            <tbody>
              {history.slice(0, 8).map((r, i) => (
                <tr key={`${r.date}-${i}`}>
                  <td className="meta">{formatDate(r.date)}</td>
                  <td className="meta">{r.hints > 0 ? `● ${r.hints} hints` : ''}</td>
                  <td className="ms">{formatMs(r.ms)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {pb !== null && (
          <p className="pb">Best (no hints): <strong>{formatMs(pb)}</strong></p>
        )}
      </section>
    </aside>
  );
}
