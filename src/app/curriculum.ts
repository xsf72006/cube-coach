import type { StageKey, CaseKey } from '../core';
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

export interface CaseContent { situation: string; recap: string }

export const CASE_CONTENT: Record<Lang, Record<CaseKey, CaseContent>> = {
  en: {
    'cross.petal': {
      situation: 'This white edge is on top with white facing up — the easy case. Once its side color sits over the matching center, a straight drop lands it perfectly in the cross.',
      recap: 'White-up edge on top: line it up, drop it in. Most edges take this route home.',
    },
    'cross.flippedTop': {
      situation: 'This white edge is on top but flipped — white faces sideways, so dropping it now would leave white sticking out. It takes the side door instead: tuck it into the middle layer, and from there it can come up the right way round.',
      recap: 'Flipped edges never drop straight in — the tuck-and-relift turns them the right way round.',
    },
    'cross.trappedBottom': {
      situation: 'This white edge is already in the bottom layer, but in the wrong spot or flipped. There is no fixing it down there — send it up to the top first, where there is room to work.',
      recap: 'Wrong in the bottom? Straight up to the top. Fix pieces where there is room.',
    },
    'cross.inMiddle': {
      situation: 'This white edge is stuck in the middle layer. The short lift brings it up to the top with white facing up — and leaves the cross you have built untouched.',
      recap: 'Middle-layer edges get lifted out to the top, then handled like any petal.',
    },
    'corner.stuckBottom': {
      situation: 'This white corner is in the bottom layer but wrong — the wrong seat, or the right seat twisted. Popping it up to the top frees it without disturbing the corners that are already correct.',
      recap: 'A corner seated wrong gets popped out before it can go in right.',
    },
    'corner.parkedTop': {
      situation: 'This white corner is on top. Park it directly above its home — the spot between its three matching colors — then repeat the four-move dance. Each round turns the corner a little; the moment white faces down, it clicks in.',
      recap: 'Park above home, dance until it clicks. Same dance every time — that is the whole trick.',
    },
    'middle.stuck': {
      situation: 'This middle edge is sitting in a middle slot, but the wrong one or the wrong way round. Running the insert moves on that slot pushes it back up to the top, where it can start over.',
      recap: 'A stuck middle edge gets ejected up top first — the moves that insert are the moves that eject.',
    },
    'middle.onTop': {
      situation: 'This middle edge is on top. First match its side sticker to the center of the same color — then the long trip down walks it into its slot without breaking the bottom layers.',
      recap: 'Match the side color first, then insert. The detour is what keeps the bottom intact.',
    },
    'yellowCross.dot': {
      situation: 'No yellow edges point up yet — just the yellow center dot. Do the six-move dance once and a shape will appear; the shape tells us what to do next.',
      recap: 'From a dot, the dance always grows something — check what shape appeared.',
    },
    'yellowCross.lShape': {
      situation: 'Two neighboring yellow edges point up, making an elbow. Turn the top until its arms point to the back and the left, then dance: the elbow grows into a line, and the line into the cross.',
      recap: 'The elbow goes back-left, then dance. Shapes always grow: dot, elbow, line, cross.',
    },
    'yellowCross.line': {
      situation: 'Two opposite yellow edges point up — a line. Turn the top until the line runs left to right, then one dance finishes the cross.',
      recap: 'A sideways line plus one dance makes the yellow cross.',
    },
    'yellowEdges.finalAlign': {
      situation: 'Good news — the four top edges are already in the right order. They just need one turn of the top to line every color up with its side.',
      recap: 'Sometimes the order is already right — always check before cycling.',
    },
    'yellowEdges.adjacentPair': {
      situation: 'Turn the top slowly and watch the edge colors: two neighboring edges can match their sides at the same time. Park that pair at the back and left — the cycle sequence then swaps the remaining two into place.',
      recap: 'Find a neighboring pair, park it back-left, cycle the rest.',
    },
    'yellowEdges.oppositePair': {
      situation: 'The two edges that can match sit across from each other, not side by side. Line them up anyway and run the cycle — it will not finish the job, but it turns this into the neighboring-pair situation, which the next round solves.',
      recap: 'An opposite pair takes two rounds: one cycle to make them neighbors, one to finish.',
    },
    'yellowEdges.noAnchor': {
      situation: 'Right now no two edges can match at the same time, whichever way you turn the top. Run the cycle once anyway — it reshuffles the edges into a pattern that can be lined up.',
      recap: 'When nothing lines up, cycle once and look again.',
    },
    'yellowCorners.oneHome': {
      situation: 'One top corner already sits in its right seat — the one whose three colors match its surroundings. Keep it as the anchor: the cycle sequence spins the other three around it until everyone is seated.',
      recap: 'Find the seated corner, anchor it, cycle the rest around it.',
    },
    'yellowCorners.noneHome': {
      situation: 'No top corner is in its right seat yet. Run the cycle once from any angle — it will seat at least one corner, and that one becomes your anchor for the next round.',
      recap: 'No anchor yet? One cycle always creates one.',
    },
    'orient.twistCorner': {
      situation: 'This corner is in the work spot at the front-right, but its yellow faces sideways. Repeat the four moves — always the complete set, never stopping halfway — until yellow points up. The lower layers will look wrecked while you work. They are not: the same moves that scramble them put them back.',
      recap: 'Twist done. The mess below repairs itself — those moves are their own undo.',
    },
    'orient.bringNext': {
      situation: 'This corner is done — its yellow points up. Do not turn the whole thing: turn only the top, so the next twisted corner arrives in the same front-right work spot. One work spot; every corner visits it.',
      recap: 'Corners come to the work spot — the work spot never moves.',
    },
    'orient.lastAlign': {
      situation: 'Every yellow sticker points up — the twisting is over. One last turn of the top lines the layers up, and the whole thing is solved.',
      recap: 'That is the solve. Every scramble ends with this same final turn.',
    },
  },
  zh: {
    'cross.petal': {
      situation: '這顆白色邊塊在頂層，白色朝上 — 最容易的情況。讓它側面的顏色對正同色中心，然後直接轉落去，就會端正地嵌入十字。',
      recap: '白色朝上的邊塊：對齊中心，直落入位。大部分邊塊最後都走這條路。',
    },
    'cross.flippedTop': {
      situation: '這顆白色邊塊在頂層，但反轉了 — 白色朝側面，現在直接落去，白色會露在外面。要走側門：先收入中層，之後就能以正確方向升上來。',
      recap: '反轉的邊塊不能直落 — 先收入中層再抽上來，方向就正了。',
    },
    'cross.trappedBottom': {
      situation: '這顆白色邊塊已經在底層，但位置錯了或者反轉了。在底層無法修正 — 先送上頂層，那裡才有空間處理。',
      recap: '底層擺錯的，先送上頂層。有空間才好辦事。',
    },
    'cross.inMiddle': {
      situation: '這顆白色邊塊卡在中層。用短短幾步把它抽上頂層，白色會朝上 — 已砌好的十字則不會受影響。',
      recap: '卡在中層的邊塊先抽上頂層，之後照花瓣的方法處理。',
    },
    'corner.stuckBottom': {
      situation: '這顆白色角塊在底層，但不對 — 坐錯了位，或者坐對位但扭歪了。先把它撬上頂層，過程不會影響已經完成的角塊。',
      recap: '坐得不對的角塊，先撬出來才能坐得正。',
    },
    'corner.parkedTop': {
      situation: '這顆白色角塊在頂層。先把它停在自己家的正上方 — 三種顏色相符的那個角 — 然後重複四步小舞。每跳一輪，角塊就轉一點；白色朝下的一刻，它就卡入位。',
      recap: '停在家門口，跳舞直到卡入位。每次都是同一支舞 — 這就是全部秘訣。',
    },
    'middle.stuck': {
      situation: '這顆中層邊塊在中層，但坐錯了槽，或者方向反了。對那個槽做一次插入步法，就會把它推回頂層，重新開始。',
      recap: '卡錯位的中層邊塊先推回頂層 — 插入的步法同時也是彈出的步法。',
    },
    'middle.onTop': {
      situation: '這顆中層邊塊在頂層。先讓它側面的貼紙對正同色中心，然後走一段較長的路落入自己的槽 — 繞路正是為了不破壞下面兩層。',
      recap: '先對齊側面顏色，再插入。繞遠路，下面才保得住。',
    },
    'yellowCross.dot': {
      situation: '頂面還沒有黃色邊塊朝上 — 只有中間一點黃。先跳一次六步舞，會長出一個形狀；看形狀就知道下一步。',
      recap: '由一點開始，跳舞總會長出形狀 — 記得看看長成什麼。',
    },
    'yellowCross.lShape': {
      situation: '兩顆相鄰的黃色邊塊朝上 — 一個曲尺形。轉動頂層，讓兩臂指向後方和左方，然後跳舞：曲尺會變成一條線，線再變成十字。',
      recap: '曲尺放後左，然後跳舞。形狀的路線：一點、曲尺、一條線、十字。',
    },
    'yellowCross.line': {
      situation: '兩顆相對的黃色邊塊朝上 — 一條線。轉動頂層讓線橫放，再跳一次舞，十字就完成。',
      recap: '橫線加一支舞，就是黃色十字。',
    },
    'yellowEdges.finalAlign': {
      situation: '好消息 — 頂層四顆邊塊的次序已經正確，只差轉一下頂層，讓每種顏色對上自己的側面。',
      recap: '有時次序本來就對 — 動手輪換之前，先檢查一次。',
    },
    'yellowEdges.adjacentPair': {
      situation: '慢慢轉動頂層，留意邊塊顏色：有兩顆相鄰的邊塊可以同時對上側面。把這一對安放在後方和左方，然後用輪換步法，把餘下兩顆換到正確位置。',
      recap: '找到相鄰的一對，安放在後左，輪換其餘。',
    },
    'yellowEdges.oppositePair': {
      situation: '能對上的兩顆邊塊隔著頂面相對，不是相鄰。照樣對齊，跑一次輪換 — 這次不會完成，但會把局面變成相鄰的情況，下一輪就能收尾。',
      recap: '相對的一對要兩輪：一輪變相鄰，一輪完成。',
    },
    'yellowEdges.noAnchor': {
      situation: '現在無論怎樣轉頂層，都湊不出能同時對上的一對。照樣跑一次輪換 — 它會把邊塊重新洗成可以對齊的排列。',
      recap: '對不上就先輪換一次，再看一次。',
    },
    'yellowCorners.oneHome': {
      situation: '有一顆頂層角塊已經坐對位 — 它的三種顏色跟周圍相符。以它為錨：用輪換步法讓其餘三顆繞著它轉，直到全部坐好。',
      recap: '找出坐對的角塊，以它為錨，輪換其餘。',
    },
    'yellowCorners.noneHome': {
      situation: '還沒有角塊坐對位。從任何角度跑一次輪換 — 至少會有一顆入座，它就是下一輪的錨。',
      recap: '未有錨？輪換一次就會出現一個。',
    },
    'orient.twistCorner': {
      situation: '這顆角塊在右前方的工作位，但黃色朝側面。重複那四步 — 每次都要做完整一組，切勿中途停 — 直到黃色朝上。過程中下面兩層會看似壞了。其實沒有：弄亂它們的步法，也正是還原它們的步法。',
      recap: '扭好一顆。下面的亂會自己修復 — 這套步法自己會抵消自己。',
    },
    'orient.bringNext': {
      situation: '這顆角塊黃色朝上 — 完成了。不要轉整個方塊：只轉頂層，把下一顆未扭好的角塊帶到同一個右前方工作位。工作位只有一個，每顆角塊輪流來。',
      recap: '角塊來遷就工作位 — 工作位永遠不動。',
    },
    'orient.lastAlign': {
      situation: '所有黃色都朝上 — 扭轉結束。最後轉一下頂層，層層對齊，整個方塊就還原了。',
      recap: '這就是還原。每次打亂，都以同一個最後一轉作結。',
    },
  },
};
