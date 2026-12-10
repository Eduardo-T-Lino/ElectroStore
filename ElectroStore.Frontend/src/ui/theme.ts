import { Platform, useWindowDimensions } from 'react-native';

export const color = {
  background: '#09090b',
  surface: '#151517',
  panel: '#18181b',
  elevated: '#212126',
  border: '#2b2b30',
  gold: '#ddb343',
  bright: '#f5d76e',
  ink: '#151106',
  text: '#fafafa',
  muted: '#b1afb7',
  dim: '#8d8b96',
  success: '#86d6a7',
  error: '#ff9b9b',
};

export const font = {
  body: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  bold: 'Inter_700Bold',
  space: 'SpaceGrotesk_700Bold',
};

export function useLayout() {
  const { width } = useWindowDimensions();
  return { width, desktop: width >= 960, tablet: width >= 680, padding: width < 680 ? 18 : 32 };
}

export function useCatalogColumns() {
  const { desktop, tablet, width } = useLayout();
  return { columns: desktop ? 3 : width >= (Platform.OS === 'web' ? 390 : 360) ? 2 : 1, gap: tablet ? 16 : 11 };
}

export function money(amount: number) {
  return new Intl.NumberFormat('pt-BR', { currency: 'BRL', style: 'currency' }).format(amount);
}

export const departments = [
  { slug: 'computadores', name: 'Computadores', icon: 'desktop-outline' },
  { slug: 'teclados', name: 'Teclados', icon: 'keypad-outline' },
  { slug: 'mouses', name: 'Mouses', icon: 'hardware-chip-outline' },
  { slug: 'monitores', name: 'Monitores', icon: 'tv-outline' },
  { slug: 'hardware', name: 'Hardware', icon: 'layers-outline' },
  { slug: 'consoles', name: 'Consoles', icon: 'game-controller-outline' },
  { slug: 'audio', name: 'Áudio', icon: 'headset-outline' },
  { slug: 'colecionaveis', name: 'Colecionáveis', icon: 'cube-outline' },
] as const;
