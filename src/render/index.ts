import {
  AmbientLight, DirectionalLight, Group, PerspectiveCamera, Scene, WebGLRenderer,
} from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { CubeState, Move, Step } from '../core';
import { buildCubeMeshes } from './cubeView';
import { createAnimator } from './animator';
import { attachPointerInput } from './input';
import { buildArrow, buildHighlights, faceletsOfPieces } from './overlay';

export { resolveDrag } from './input';

export interface CubeRenderer {
  setState(state: CubeState): void;
  playMove(move: Move, after: CubeState): void;
  showHint(step: Step, state: CubeState): void;
  clearHint(): void;
  isBusy(): boolean;
  dispose(): void;
}

export function createCubeRenderer(
  canvas: HTMLCanvasElement,
  opts: { accentHex: number; onUserMove(move: Move): void },
): CubeRenderer {
  const scene = new Scene();
  const view = buildCubeMeshes();
  scene.add(view.group);
  scene.add(new AmbientLight(0xffffff, 1.1));
  const key = new DirectionalLight(0xffffff, 1.4); key.position.set(4, 7, 5); scene.add(key);
  const fill = new DirectionalLight(0xffffff, 0.5); fill.position.set(-5, -3, -4); scene.add(fill);

  const camera = new PerspectiveCamera(35, 1, 0.1, 100);
  camera.position.set(4.9, 5.1, 7.5);
  camera.lookAt(0, 0, 0);

  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  const controls = new OrbitControls(camera, canvas);
  controls.enablePan = false;
  controls.enableDamping = true;
  controls.minDistance = 4.5;
  controls.maxDistance = 12;

  const animator = createAnimator(view);
  let hintGroup: Group | null = null;

  const detachInput = attachPointerInput({
    canvas, camera,
    cubies: [...view.byKey.values()],
    isBusy: () => animator.isBusy(),
    setOrbitEnabled: (enabled) => { controls.enabled = enabled; },
    onMove: opts.onUserMove,
  });

  function resize(): void {
    const { clientWidth, clientHeight } = canvas;
    if (clientWidth === 0 || clientHeight === 0) return;
    camera.aspect = clientWidth / clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(clientWidth, clientHeight, false);
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();

  let last = performance.now();
  let raf = 0;
  const loop = (now: number) => {
    animator.tick(now - last);
    last = now;
    controls.update();
    renderer.render(scene, camera);
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);

  function clearHint(): void {
    if (hintGroup) { scene.remove(hintGroup); hintGroup = null; }
  }

  return {
    setState: (state) => { animator.clear(); view.snap(); view.paint(state); },
    playMove: (move, after) => animator.enqueue(move, after),
    showHint: (step, state) => {
      clearHint();
      hintGroup = new Group();
      hintGroup.add(buildHighlights(faceletsOfPieces(state, step.targetPieces), opts.accentHex));
      hintGroup.add(buildArrow(step.move, opts.accentHex));
      scene.add(hintGroup);
    },
    clearHint,
    isBusy: () => animator.isBusy(),
    dispose: () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      detachInput();
      controls.dispose();
      renderer.dispose();
    },
  };
}
