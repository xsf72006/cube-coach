import { REASONS, fmt, useLang, useT } from '../i18n';
import { CASE_CONTENT, STAGE_CONTENT, STAGE_ORDER } from '../curriculum';
import { LEVEL_UP, useAppStore, type AssistLevel } from '../store';
import { CASE_RECIPES } from '../../core';

const LEVEL_KEYS = {
  guided: 'tutorial.level.guided',
  goal: 'tutorial.level.goal',
  solo: 'tutorial.level.solo',
} as const;

export function TutorialPanel() {
  const t = useT();
  const lang = useLang();
  const tut = useAppStore((s) => s.tutorial);
  const beginStage = useAppStore((s) => s.beginStage);
  const nextStage = useAppStore((s) => s.nextStage);
  const restartStage = useAppStore((s) => s.restartStage);
  const jumpToStage = useAppStore((s) => s.jumpToStage);
  const restartTutorial = useAppStore((s) => s.restartTutorial);
  const setLevel = useAppStore((s) => s.setLevel);
  const undoMove = useAppStore((s) => s.undoMove);
  const revealStep = useAppStore((s) => s.revealStep);

  const key = STAGE_ORDER[tut.stage];
  const content = STAGE_CONTENT[lang][key];
  const level = tut.levels[tut.stage];
  const step = tut.plan[tut.planIndex];

  return (
    <aside className="panel">
      <p className="eyebrow">{t('tutorial.eyebrow')}</p>
      <ol className="stage-list">
        {STAGE_ORDER.map((k, i) => {
          const done = tut.completed[i];
          const rowClass = `stage-row${i === tut.stage ? ' active' : ''}`;
          const row = (
            <>
              <span className="stage-num">{i + 1}</span>
              <span>{STAGE_CONTENT[lang][k].name}</span>
              {done && <span className="stage-tick">✓ {t(LEVEL_KEYS[done])}</span>}
            </>
          );
          return (
            <li key={k}>
              {done
                ? <button className={rowClass} onClick={() => jumpToStage(i)}>{row}</button>
                : <div className={rowClass}>{row}</div>}
            </li>
          );
        })}
      </ol>

      {tut.phase === 'intro' && (
        <section className="card">
          <p className="eyebrow">{fmt(t('tutorial.stageOf'), { n: tut.stage + 1 })}</p>
          <h2 className="stage-name">{content.name}</h2>
          <p className="stage-intro">{content.intro}</p>
          <p className="stage-goal">
            <span className="goal-label">{t('tutorial.goalLabel')}</span> {content.goal}
          </p>
          <div className="level-group" role="group">
            {(['guided', 'goal', 'solo'] as AssistLevel[]).map((l) => (
              <button key={l}
                className={`level-btn${level === l ? ' active' : ''}`}
                onClick={() => setLevel(tut.stage, l)}>
                {t(LEVEL_KEYS[l])}
              </button>
            ))}
          </div>
          <button className="btn-primary" onClick={beginStage}>{t('btn.begin')}</button>
        </section>
      )}

      {tut.phase === 'working' && (
        <section className="card">
          <p className="eyebrow">{fmt(t('tutorial.stageOf'), { n: tut.stage + 1 })} · {content.name}</p>
          {tut.repairing && <p className="notice-warning">● {t('tutorial.repairNote')}</p>}
          {level === 'guided' && step && (
            <>
              {tut.recap && <p className="recap">✓ {CASE_CONTENT[lang][tut.recap].recap}</p>}
              <p className="situation">{CASE_CONTENT[lang][step.caseKey].situation}</p>
              <ol className="recipe">
                {CASE_RECIPES[step.caseKey].map((rk, i) => (
                  <li key={rk} className={`recipe-step${rk === step.reasonKey ? ' current' : ''}`}>
                    <span className="recipe-num">{i + 1}</span>
                    <span>{REASONS[lang][rk]}</span>
                  </li>
                ))}
              </ol>
              <p className="instruction-sub">{t('tutorial.turnAsShown')}</p>
            </>
          )}
          {level === 'goal' && (
            <>
              <p className="instruction">{tut.reveal && step ? REASONS[lang][step.reasonKey] : t('tutorial.goalOnly').replace('{showMe}', '')}</p>
              {!tut.reveal && (
                <button className="btn-hint" onClick={revealStep}>{t('btn.showMe')}</button>
              )}
            </>
          )}
          {level === 'solo' && (
            <p className="instruction">
              <span className="goal-label">{t('tutorial.goalLabel')}</span> {content.goal}
            </p>
          )}
          <div className="btn-row">
            <button className="btn-secondary" onClick={undoMove} disabled={!tut.prevCube}>
              {t('btn.undo')}
            </button>
            <button className="btn-secondary" onClick={restartStage}>{t('btn.restartStage')}</button>
            <button className="btn-secondary" onClick={restartTutorial}>{t('btn.startOver')}</button>
          </div>
        </section>
      )}

      {tut.phase === 'stageDone' && (
        <section className="card">
          <p className="status status-solved">{t('tutorial.stageDone')}</p>
          {tut.deviations === 0 && LEVEL_UP[level] && (
            <p className="stage-intro">
              {fmt(t('tutorial.cleanSuggest'), { level: t(LEVEL_KEYS[LEVEL_UP[level]!]) })}
            </p>
          )}
          <div className="btn-row">
            <button className="btn-primary" onClick={nextStage}>{t('btn.continue')}</button>
            <button className="btn-secondary" onClick={restartStage}>{t('btn.restartStage')}</button>
          </div>
        </section>
      )}

      {tut.phase === 'solvedAll' && (
        <section className="card">
          <p className="status status-solved">{t('tutorial.allSolved')}</p>
          <div className="btn-row">
            <button className="btn-primary" onClick={restartTutorial}>{t('btn.startOver')}</button>
            <button className="btn-secondary" onClick={restartStage}>{t('btn.restartStage')}</button>
          </div>
        </section>
      )}
    </aside>
  );
}
