import { useGlobalSearchParams, usePathname, type Href } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { RouteAction, type IconName } from './components';
import { color, departments } from './theme';

const links: { label: string; icon: IconName; href: Href; active: string }[] = [
  { label: 'Início', icon: 'home-outline', href: '/', active: '/' },
  { label: 'Todos os produtos', icon: 'grid-outline', href: '/produtos', active: '/produtos' },
  ...departments.map((item) => ({
    label: item.name, icon: item.icon,
    href: { pathname: '/produtos' as const, params: { category: item.slug } }, active: item.slug,
  })),
  { label: 'Ofertas', icon: 'pricetag-outline', href: '/produtos?offers=1', active: 'ofertas' },
];

export function useStoreNavigationLinks() {
  const path = usePathname();
  const { category, offers } = useGlobalSearchParams<{ category?: string; offers?: string }>();
  const active = path === '/produtos' ? category || (offers === '1' ? 'ofertas' : path) : path === '/' ? category || path : path;
  return links.map((link) => ({
    ...link,
    href: path === '/' && typeof link.href === 'object' ? { ...link.href, pathname: '/' as const } : link.href,
    selected: active === link.active,
  }));
}

export function NavigationLinks({ close }: { close: () => void }) {
  const navigation = useStoreNavigationLinks();
  return <View style={styles.links}>
    {navigation.map((link) => <RouteAction key={link.active} href={link.href} label={link.label} icon={link.icon}
      variant="quiet" compact aria-current={link.selected ? 'page' : undefined} onPress={close}
      style={[styles.link, link.selected && styles.selected]} />)}
  </View>;
}

const styles = StyleSheet.create({
  links: { gap: 3 },
  link: { justifyContent: 'flex-start', borderColor: 'transparent' },
  selected: { backgroundColor: '#2a2317', borderColor: '#655028' },
});
