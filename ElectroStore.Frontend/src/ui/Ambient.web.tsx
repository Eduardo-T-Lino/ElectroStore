import { useFocusEffect } from 'expo-router';
import { useCallback, useRef } from 'react';
import { useReducedMotion } from './motion';

export function Ambient() {
  const field = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  // Rotas guardadas no Stack podem continuar montadas. Só a tela em foco acompanha o mouse.
  useFocusEffect(useCallback(() => {
    const layer = field.current;
    if (!layer || reduced) return;
    let frame = 0;
    let x = 0;
    let y = 0;
    function paint() {
      frame = 0;
      if (!layer) return;
      const bounds = layer.getBoundingClientRect();
      layer.style.setProperty('--charge-x', x - bounds.left + 'px');
      layer.style.setProperty('--charge-y', y - bounds.top + 'px');
      layer.dataset.following = 'true';
    }
    function move(event: PointerEvent) {
      if (event.pointerType !== 'mouse' || layer?.closest('[inert]')) return;
      x = event.clientX;
      y = event.clientY;
      // Eventos entre quadros usam a última posição, sem disparar uma renderização do React.
      if (!frame) frame = window.requestAnimationFrame(paint);
    }
    function clear() {
      window.cancelAnimationFrame(frame);
      frame = 0;
      if (layer) delete layer.dataset.following;
    }
    window.addEventListener('pointermove', move, { passive: true });
    document.documentElement.addEventListener('pointerleave', clear);
    window.addEventListener('blur', clear);
    return () => {
      clear();
      window.removeEventListener('pointermove', move);
      document.documentElement.removeEventListener('pointerleave', clear);
      window.removeEventListener('blur', clear);
    };
  }, [reduced]));

  return <div ref={field} aria-hidden className="store-background">
    <div className="store-charge">
      <div className="store-lightning">
        <span className="store-lightning-branch" />
        <span className="store-lightning-branch" />
        <span className="store-lightning-branch" />
        <span className="store-lightning-branch" />
        <span className="store-lightning-branch" />
        <span className="store-lightning-branch" />
      </div>
    </div>
  </div>;
}
