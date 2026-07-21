import { useEffect, useRef, useState } from 'react';
import { applyMove } from '../../core';
import { createCubeRenderer, webglSupported, type CubeRenderer } from '../../render';
import { useT } from '../i18n';
import { useAppStore } from '../store';

function accentFromCss(): number {
  const raw = getComputedStyle(document.documentElement)
    .getPropertyValue('--color-accent').trim();
  return raw.startsWith('#') ? parseInt(raw.slice(1), 16) : 0x9c4631;
}

export function CubeCanvas({ probe = webglSupported }: { probe?: () => boolean }) {
  const t = useT();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [supported] = useState(probe);

  useEffect(() => {
    if (!supported || !canvasRef.current) return;
    const renderer: CubeRenderer = createCubeRenderer(canvasRef.current, {
      accentHex: accentFromCss(),
      onUserMove: (move) => {
        const st = useAppStore.getState();
        renderer.playMove(move, applyMove(st.cube, move));
        st.applyUserMove(move);
      },
    });
    renderer.setState(useAppStore.getState().cube);

    const unsubscribe = useAppStore.subscribe((s, prev) => {
      if (s.version !== prev.version) renderer.setState(s.cube);
      if (s.hint !== prev.hint) {
        if (s.hint) renderer.showHint(s.hint, s.cube);
        else renderer.clearHint();
      }
    });
    return () => { unsubscribe(); renderer.dispose(); };
  }, [supported]);

  if (!supported) return <div className="canvas-fallback">{t('fallback.webgl')}</div>;
  return <canvas ref={canvasRef} className="cube-canvas" aria-label="3×3 puzzle cube" />;
}
