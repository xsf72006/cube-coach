import { useEffect } from 'react';
import { personalBest, useAppStore } from '../store';
import { formatDate, formatMs } from '../format';
import { fmt, REASONS, useLang, useT } from '../i18n';

export function ExercisePanel() {
  const phase = useAppStore((s) => s.phase);
  const elapsedMs = useAppStore((s) => s.elapsedMs);
  const hintsUsed = useAppStore((s) => s.hintsUsed);
  const hint = useAppStore((s) => s.hint);
  const history = useAppStore((s) => s.history);
  const newScramble = useAppStore((s) => s.newScramble);
  const requestHint = useAppStore((s) => s.requestHint);
  const tickTimer = useAppStore((s) => s.tickTimer);
  const t = useT();
  const lang = useLang();

  useEffect(() => {
    if (phase !== 'solving') return;
    const id = setInterval(tickTimer, 100);
    return () => clearInterval(id);
  }, [phase, tickTimer]);

  const pb = personalBest(history);
  const canHint = phase === 'scrambled' || phase === 'solving';

  return (
    <aside className="panel">
      <p className="eyebrow">{t('exercise.eyebrow')}</p>
      <p className="timer">{formatMs(elapsedMs)}</p>
      <p className={`status status-${phase}`}>
        {phase === 'idle' && t('status.ready')}
        {phase === 'scrambled' && t('status.scrambled')}
        {phase === 'solving' && t('status.solving')}
        {phase === 'solved' &&
          fmt(t('status.solvedIn'), { time: formatMs(elapsedMs) }) +
            (hintsUsed > 0 ? fmt(t('status.hintsSuffix'), { n: hintsUsed }) : '')}
      </p>
      <div className="actions">
        <button className="btn-primary" onClick={newScramble}>{t('btn.scramble')}</button>
        <button className="btn-hint" onClick={requestHint} disabled={!canHint}>{t('btn.hint')}</button>
      </div>
      {hint && <p className="hint-reason">{REASONS[lang][hint.reasonKey]}</p>}
      <section className="history">
        <p className="eyebrow">{t('exercise.recent')}</p>
        {history.length === 0 ? (
          <p className="empty">{t('exercise.empty')}</p>
        ) : (
          <table>
            <tbody>
              {history.slice(0, 8).map((r, i) => (
                <tr key={`${r.date}-${i}`}>
                  <td className="meta">{formatDate(r.date)}</td>
                  <td className="meta">{r.hints > 0 ? fmt(t('exercise.hintsMark'), { n: r.hints }) : ''}</td>
                  <td className="ms">{formatMs(r.ms)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {pb !== null && (() => {
          const [before, after] = t('exercise.best').split('{time}');
          return <p className="pb">{before}<strong>{formatMs(pb)}</strong>{after}</p>;
        })()}
      </section>
    </aside>
  );
}
