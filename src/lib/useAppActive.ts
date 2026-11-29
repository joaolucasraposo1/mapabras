import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

/** true só enquanto o app está na tela. Em segundo plano, a tela não precisa se atualizar. */
export function useAppActive(): boolean {
  const [active, setActive] = useState(AppState.currentState === 'active');
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => setActive(s === 'active'));
    return () => sub.remove();
  }, []);
  return active;
}
