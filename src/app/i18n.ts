import type { ReasonKey } from '../core';
import { defaultLang, useAppStore, type Lang } from './store';

export { defaultLang };
export type { Lang };

export function fmt(s: string, vars: Record<string, string | number>): string {
  return s.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? `{${k}}`));
}

export type UiKey =
  | 'tab.exercise' | 'tab.tutorial'
  | 'btn.scramble' | 'btn.hint' | 'btn.undo' | 'btn.begin' | 'btn.continue'
  | 'btn.showMe' | 'btn.startOver' | 'btn.restartStage' | 'btn.resetCube'
  | 'status.ready' | 'status.scrambled' | 'status.solving' | 'status.solvedIn' | 'status.hintsSuffix'
  | 'exercise.eyebrow' | 'exercise.recent' | 'exercise.empty' | 'exercise.best' | 'exercise.hintsMark'
  | 'tutorial.eyebrow' | 'tutorial.stageOf' | 'tutorial.goalLabel'
  | 'tutorial.level.guided' | 'tutorial.level.goal' | 'tutorial.level.solo'
  | 'tutorial.turnAsShown' | 'tutorial.goalOnly'
  | 'tutorial.repairNote' | 'tutorial.stageDone' | 'tutorial.cleanSuggest'
  | 'tutorial.allSolved'
  | 'fallback.webgl' | 'fallback.crashed' | 'app.title';

export const UI_STRINGS: Record<Lang, Record<UiKey, string>> = {
  en: {
    'tab.exercise': 'Exercise',
    'tab.tutorial': 'Tutorial',
    'btn.scramble': 'Scramble',
    'btn.hint': 'Hint',
    'btn.undo': 'Undo',
    'btn.begin': 'Begin',
    'btn.continue': 'Continue',
    'btn.showMe': 'Show me',
    'btn.startOver': 'Start over',
    'btn.restartStage': 'Restart stage',
    'btn.resetCube': 'Reset the cube',
    'status.ready': '● Ready — scramble to start',
    'status.scrambled': '● Scrambled — your first turn starts the timer',
    'status.solving': '● Solving…',
    'status.solvedIn': '✓ Solved in {time}',
    'status.hintsSuffix': ' · {n} hints',
    'exercise.eyebrow': 'Exercise',
    'exercise.recent': 'Recent solves',
    'exercise.empty': 'No solves yet.',
    'exercise.best': 'Best (no hints): {time}',
    'exercise.hintsMark': '● {n} hints',
    'tutorial.eyebrow': 'Tutorial',
    'tutorial.stageOf': 'Stage {n} of 7',
    'tutorial.goalLabel': 'Goal',
    'tutorial.level.guided': 'Guided',
    'tutorial.level.goal': 'Goal mode',
    'tutorial.level.solo': 'Solo',
    'tutorial.turnAsShown': 'Turn as shown — or tap the arrow',
    'tutorial.goalOnly': 'The highlighted pieces are next. Stuck? {showMe}',
    'tutorial.repairNote': 'A move knocked an earlier stage loose — fixing that first.',
    'tutorial.stageDone': '✓ Stage complete',
    'tutorial.cleanSuggest': 'Clean run! Try {level} next time?',
    'tutorial.allSolved': '★ You solved the whole thing. That was you, not the app.',
    'fallback.webgl': 'This app draws the cube with WebGL, which your browser has turned off or does not support.',
    'fallback.crashed': 'The cube view hit a problem. Reload the page to continue — your progress is saved.',
    'app.title': 'Cube Coach — 3×3 twisty-puzzle trainer',
  },
  zh: {
    'tab.exercise': '練習',
    'tab.tutorial': '教學',
    'btn.scramble': '打亂',
    'btn.hint': '提示',
    'btn.undo': '復原',
    'btn.begin': '開始',
    'btn.continue': '繼續',
    'btn.showMe': '示範',
    'btn.startOver': '重新開始',
    'btn.restartStage': '重玩本關',
    'btn.resetCube': '重設方塊',
    'status.ready': '● 準備好了 — 按「打亂」開始',
    'status.scrambled': '● 已打亂 — 你的第一步會開始計時',
    'status.solving': '● 還原中…',
    'status.solvedIn': '✓ 完成 — {time}',
    'status.hintsSuffix': ' · 提示 {n} 次',
    'exercise.eyebrow': '練習',
    'exercise.recent': '最近紀錄',
    'exercise.empty': '未有紀錄。',
    'exercise.best': '最佳（無提示）：{time}',
    'exercise.hintsMark': '● 提示 {n} 次',
    'tutorial.eyebrow': '教學',
    'tutorial.stageOf': '第 {n} 關（共 7 關）',
    'tutorial.goalLabel': '目標',
    'tutorial.level.guided': '逐步帶領',
    'tutorial.level.goal': '目標模式',
    'tutorial.level.solo': '自己來',
    'tutorial.turnAsShown': '照指示轉 — 或直接點箭嘴',
    'tutorial.goalOnly': '亮起的就是下一步要處理的方塊。卡住了？{showMe}',
    'tutorial.repairNote': '剛才那一步弄鬆了之前的成果 — 先修好它。',
    'tutorial.stageDone': '✓ 本關完成',
    'tutorial.cleanSuggest': '一次過完成！下次試試「{level}」？',
    'tutorial.allSolved': '★ 整個方塊還原了。是你做到的，不是應用程式。',
    'fallback.webgl': '這個應用程式需要 WebGL 來繪畫方塊，你的瀏覽器已停用或不支援。',
    'fallback.crashed': '方塊畫面出了問題。重新載入頁面即可繼續 — 你的進度已儲存。',
    'app.title': 'Cube Coach — 3×3 方塊訓練器',
  },
};

export const REASONS: Record<Lang, Record<ReasonKey, string>> = {
  en: {
    'cross.free': 'Free the white edge from the bottom layer',
    'cross.lift': 'Lift the white edge to the top, white facing up',
    'cross.align': 'Line the edge up with its matching center',
    'cross.tuck': 'Tuck the edge into the middle layer',
    'cross.drop': 'Drop the edge down into the white cross',
    'corner.free': 'Pop the white corner out of the bottom layer',
    'corner.align': 'Bring the corner above its home slot',
    'corner.insert': 'Repeat the 4-move dance until the corner clicks in',
    'middle.eject': 'Push the stuck edge back up to the top layer',
    'middle.align': "Match the edge's side color with its center",
    'middle.insert': 'Send the edge down into the middle layer',
    'yellowCross.setup': 'Turn the top to set up the yellow-cross pattern',
    'yellowCross.dance': 'Do the 6-move dance to grow the yellow cross',
    'yellowEdges.align': 'Turn the top to line up matching edges',
    'yellowEdges.cycle': 'Cycle the yellow edges toward home',
    'yellowCorners.cycle': 'Cycle the yellow corners toward their slots',
    'orient.twist': 'Repeat the 4 moves — the cube will look messy, trust it',
    'orient.next': 'Turn the top to bring the next corner in',
    'orient.final': 'One last turn to line everything up',
  },
  zh: {
    'cross.free': '把白色邊塊從底層鬆出來',
    'cross.lift': '把白色邊塊帶上頂層，白色朝上',
    'cross.align': '轉動頂層，讓邊塊對齊同色中心',
    'cross.tuck': '把邊塊收進中層',
    'cross.drop': '把邊塊轉落白色十字',
    'corner.free': '把白色角塊從底層撬出來',
    'corner.align': '把角塊移到它家的正上方',
    'corner.insert': '重複四步小舞，直到角塊卡入位',
    'middle.eject': '先把卡住的邊塊推回頂層',
    'middle.align': '讓邊塊側面的顏色對齊中心',
    'middle.insert': '把邊塊送入中層',
    'yellowCross.setup': '轉動頂層，擺好黃色十字的圖案',
    'yellowCross.dance': '做六步小舞，讓黃色十字長出來',
    'yellowEdges.align': '轉動頂層，對齊相同顏色的邊塊',
    'yellowEdges.cycle': '讓黃色邊塊輪流回家',
    'yellowCorners.cycle': '讓黃色角塊輪流回到自己的位置',
    'orient.twist': '重複這四步 — 方塊會看似亂了，相信它',
    'orient.next': '轉動頂層，換下一顆角塊進來',
    'orient.final': '最後一轉，全部歸位',
  },
};

export function useLang(): Lang {
  return useAppStore((s) => s.lang);
}

export function useT(): (key: UiKey) => string {
  const lang = useLang();
  return (key) => UI_STRINGS[lang][key];
}
