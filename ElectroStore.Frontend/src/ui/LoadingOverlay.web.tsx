import { useEffect, type PropsWithChildren } from 'react';
import { useLoadingOverlay } from './useLoadingOverlay';

const scrollKeys = new Set([' ', 'PageUp', 'PageDown', 'Home', 'End', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);

export function LoadingOverlay({ children, waiting }: PropsWithChildren<{ waiting?: boolean }>) {
  const visible = useLoadingOverlay(waiting);

  useEffect(() => {
    if (!visible) return;
    const focus = document.activeElement;
    // A inércia e o encadeamento de rolagem podem alcançar o ScrollView mesmo sob a camada.
    const preventScroll = (event: Event) => { if (event.cancelable) event.preventDefault(); };
    const preventKeyScroll = (event: KeyboardEvent) => { if (scrollKeys.has(event.key)) preventScroll(event); };
    document.addEventListener('wheel', preventScroll, { passive: false, capture: true });
    document.addEventListener('touchmove', preventScroll, { passive: false, capture: true });
    document.addEventListener('keydown', preventKeyScroll, true);
    return () => {
      document.removeEventListener('wheel', preventScroll, true);
      document.removeEventListener('touchmove', preventScroll, true);
      document.removeEventListener('keydown', preventKeyScroll, true);
      if (focus instanceof HTMLElement && focus.isConnected && document.activeElement === document.body) {
        focus.focus({ preventScroll: true });
      }
    };
  }, [visible]);

  return <div className="store-loading-boundary">
    <div className="store-loading-content" inert={visible} aria-busy={visible}>{children}</div>
    <div role="status" aria-hidden={!visible} className="store-loading-overlay" data-visible={visible}>
      <div className="store-loading-message"><span className="store-loading-spinner" aria-hidden />Carregando…</div>
    </div>
  </div>;
}
