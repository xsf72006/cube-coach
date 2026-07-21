import {
  AmbientLight, DirectionalLight, Group, Mesh, MeshBasicMaterial, PerspectiveCamera, Scene,
  WebGLRenderer,
} from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { CubeState, Move, Step } from '../core';
import { buildCubeMeshes } from './cubeView';
import { createAnimator } from './animator';
import { attachPointerInput } from './input';
import { buildGuide } from './overlay';

export { resolveDrag } from './input';

export function webglSupported(): boolean {
  try {
    const probe = document.createElement('canvas');
    return probe.getContext('webgl2') !== null || probe.getContext('webgl') !== null;
  } catch {
    return false;
  }
}

export interface CubeRenderer {
  setState(state: CubeState): void;
  playMove(move: Move, after: CubeState): void;
  showGuide(step: Step, state: CubeState, mode: 'full' | 'targets'): void;
  clearGuide(): void;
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
  let guide: { group: Group; step: Step; arrow: Group | null } | null = null;
  const fading: { group: Group; started: number }[] = [];
  const FADE_MS = 180;

  const detachInput = attachPointerInput({
    canvas, camera,
    cubies: [...view.byKey.values()],
    isBusy: () => animator.isBusy(),
    setOrbitEnabled: (enabled) => { controls.enabled = enabled; },
    onMove: opts.onUserMove,
    getArrowTargets: () => (guide?.arrow ? [guide.arrow] : []),
    onArrowTap: () => { if (guide) opts.onUserMove(guide.step.move); },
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

    const now2 = performance.now();
    for (let i = fading.length - 1; i >= 0; i--) {
      const f = fading[i];
      const t = (now2 - f.started) / FADE_MS;
      if (t >= 1) { scene.remove(f.group); fading.splice(i, 1); continue; }
      f.group.traverse((obj) => {
        const mesh = obj as Mesh;
        const mat = mesh.material as MeshBasicMaterial | undefined;
        if (mat && typeof mat.opacity === 'number') {
          mat.opacity = ((mesh.userData.baseOpacity as number | undefined) ?? 1) * (1 - t);
        }
      });
    }

    renderer.render(scene, camera);
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);

  function clearGuide(): void {
    if (!guide) return;
    guide.group.traverse((obj) => {
      const mesh = obj as Mesh;
      const mat = mesh.material as MeshBasicMaterial | undefined;
      if (mat && typeof mat.opacity === 'number') {
        mat.transparent = true;
        mesh.userData.baseOpacity = mat.opacity;
      }
    });
    fading.push({ group: guide.group, started: performance.now() });
    guide = null;
  }

  function showGuide(step: Step, state: CubeState, mode: 'full' | 'targets'): void {
    clearGuide();
    const group = buildGuide(step, state, mode, opts.accentHex);
    scene.add(group);
    const arrow = group.children.find((c) => c.userData.isArrow) as Group | undefined;
    guide = { group, step, arrow: arrow ?? null };
  }

  return {
    setState: (state) => { clearGuide(); animator.clear(); view.snap(); view.paint(state); },
    playMove: (move, after) => animator.enqueue(move, after),
    showGuide,
    clearGuide,
    showHint: (step, state) => showGuide(step, state, 'full'),
    clearHint: clearGuide,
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
