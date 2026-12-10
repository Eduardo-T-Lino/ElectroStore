import { useEffect, useState } from 'react';
import { useStoreLoading } from '@/api/activity';

export function useLoadingOverlay(waiting = false) {
  const loading = useStoreLoading();
  const active = waiting || loading;
  const [visible, setVisible] = useState(waiting);

  useEffect(() => {
    // Um intervalo curto evita piscadas em operações rápidas e entre requisições encadeadas.
    const timer = setTimeout(() => setVisible(active), active ? 140 : 80);
    return () => clearTimeout(timer);
  }, [active]);

  return visible;
}
