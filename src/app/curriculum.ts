import type { StageKey } from '../core';
import type { Lang } from './store';

export const STAGE_ORDER: StageKey[] = [
  'whiteCross', 'whiteCorners', 'middleEdges', 'yellowCross',
  'yellowEdges', 'yellowCornersPos', 'yellowCornersOrient',
];

interface StageContent { name: string; intro: string; goal: string }

export const STAGE_CONTENT: Record<Lang, Record<StageKey, StageContent>> = {
  en: {
    whiteCross: {
      name: 'The white cross',
      intro: 'Every solve starts with a white cross on the bottom: four white edges, each matching the color beside it. The app points at one edge at a time — do the turn it shows, and watch where the piece goes.',
      goal: 'All four white edges home, matching their side centers.',
    },
    whiteCorners: {
      name: 'White corners',
      intro: 'Now the four white corners finish the first layer. Each one parks above its slot, then a little 4-move dance drops it in. Repeat the dance until the corner clicks home — that repetition IS the method.',
      goal: 'The whole white face done, with its side colors lined up.',
    },
    middleEdges: {
      name: 'Middle-layer edges',
      intro: 'Two layers down, one to go. The four middle edges each ride the top layer to line up with their center, then take a longer trip down into their slot. If one is stuck in the middle facing the wrong way, we pop it out first.',
      goal: 'Bottom two layers complete — only the top layer left.',
    },
    yellowCross: {
      name: 'The yellow cross',
      intro: 'From here we work on the top without breaking the bottom. One short dance, repeated up to three times, grows the yellow sticker pattern from a dot into a cross. Watch the top face change shape each round.',
      goal: 'Four yellow edge stickers facing up in a cross.',
    },
    yellowEdges: {
      name: 'Yellow edges home',
      intro: 'The yellow cross is up, but its edges may sit in the wrong order around the top. Line up the ones that already match, then a repeated sequence cycles the rest around until every edge color matches its side.',
      goal: 'Every top edge matches the center below it.',
    },
    yellowCornersPos: {
      name: 'Place the yellow corners',
      intro: 'Ignore which way the last four corners twist — first they need the right seats. One sequence cycles three corners at a time while keeping everything else safe. Where they face comes next.',
      goal: 'Each top corner sits between its three matching centers.',
    },
    yellowCornersOrient: {
      name: 'The final twist',
      intro: 'One corner at a time, a repeated 4-move pattern twists yellow to the top. Warning: the rest of the cube will look scrambled while you work — that is normal and it snaps back at the very end. Trust the process.',
      goal: 'The whole thing solved. Really.',
    },
  },
  zh: {
    whiteCross: {
      name: '白色十字',
      intro: '每次還原都由底面的白色十字開始：四顆白色邊塊，各自對齊旁邊的顏色。應用程式會逐顆指給你看 — 照指示轉，順便留意方塊去了哪裡。',
      goal: '四顆白色邊塊全部歸位，側面顏色對齊中心。',
    },
    whiteCorners: {
      name: '白色角塊',
      intro: '現在輪到四顆白色角塊，完成第一層。每顆先停在自己位置的正上方，然後用四步小舞送它入位。重複跳這支舞直到角塊卡入 — 這種重複正是方法本身。',
      goal: '整個白色面完成，側面顏色也對齊。',
    },
    middleEdges: {
      name: '中層邊塊',
      intro: '兩層快完成，剩下一層。四顆中層邊塊先在頂層對齊自己的中心，再繞一段較長的路落入自己的位置。如果有邊塊卡在中層而方向不對，就先把它推出來。',
      goal: '下面兩層完成 — 只剩頂層。',
    },
    yellowCross: {
      name: '黃色十字',
      intro: '從這裡開始，我們只處理頂層，不會破壞下面。一段短短的舞步，最多重複三次，黃色圖案就會由一點慢慢長成十字。留意頂面每一輪的變化。',
      goal: '四顆黃色邊塊朝上，砌成十字。',
    },
    yellowEdges: {
      name: '黃色邊塊歸位',
      intro: '黃色十字已經朝上，但邊塊未必在正確的位置。先對齊已經吻合的，然後用重複的一段轉法，把其餘的輪流換到正確位置，直到每顆邊塊的顏色都對上側面。',
      goal: '頂層每顆邊塊都對齊下方的中心。',
    },
    yellowCornersPos: {
      name: '安置黃色角塊',
      intro: '先不管最後四顆角塊朝哪個方向 — 首先要坐對位置。一段轉法可以一次輪換三顆角塊，而不影響其他部分。朝向的問題，下一關解決。',
      goal: '每顆頂層角塊都坐在三種顏色相符的位置。',
    },
    yellowCornersOrient: {
      name: '最後的扭轉',
      intro: '逐顆角塊，用重複的四步把黃色扭朝上。提醒：過程中方塊其他部分會看似亂了 — 這是正常的，最後一刻會自動歸位。相信這個過程。',
      goal: '整個方塊還原了。真的。',
    },
  },
};
