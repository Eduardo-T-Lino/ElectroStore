import { usePathname, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useStore } from '@/store/session';
import { Action, Copy, Frame, Icon, RouteAction } from './components';
import { color, font, useLayout } from './theme';

function Wordmark() {
  const router = useRouter();
  const [focused, setFocused] = useState(false);
  return <Pressable accessibilityRole="link" accessibilityLabel="ElectroStore, página inicial" onPress={() => router.push('/')}
    onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} style={[styles.brand, focused && { borderColor: color.gold }]}>
    <View style={styles.brandIcon}><Icon name="flash" tint={color.ink} size={19} /></View>
    <Text style={styles.wordmark}>ELECTRO<Text style={{ color: color.gold }}>STORE</Text></Text>
  </Pressable>;
}

export function Header() {
  const { desktop, tablet } = useLayout();
  const router = useRouter();
  const path = usePathname();
  const { user, cart } = useStore();
  const [search, setSearch] = useState('');
  const [activeSearch, setActiveSearch] = useState(false);
  const quantity = cart.items.reduce((sum, item) => sum + item.quantity, 0);
  const searchBox = <View style={[styles.search, activeSearch && { borderColor: color.gold }]}>
    <Icon name="search-outline" tint={color.dim} size={18} />
    <TextInput accessibilityLabel="Buscar produtos" placeholder="Buscar produtos, marcas e mais"
      placeholderTextColor={color.dim} style={styles.searchInput} returnKeyType="search"
      value={search} onFocus={() => setActiveSearch(true)} onBlur={() => setActiveSearch(false)}
      onChangeText={setSearch} maxLength={100}
      onSubmitEditing={() => router.push({ pathname: '/produtos', params: { q: search.trim() } })} />
    <Action compact variant="quiet" icon="arrow-forward" accessibilityLabel="Enviar busca"
      onPress={() => router.push({ pathname: '/produtos', params: { q: search.trim() } })} />
  </View>;

  return <View style={styles.header}>
    <View style={styles.promotion}>
      <Icon name="car-outline" size={15} tint={color.bright} />
      <Text style={styles.promoText}>Frete grátis a partir de R$ 999 no Brasil</Text>
    </View>
    <Frame style={styles.main}>
      <Wordmark />
      {tablet && searchBox}
      <View style={styles.account}>
        {desktop ? <RouteAction variant="quiet" compact icon="person-outline" label={user ? 'Minha conta' : 'Entrar'} href={user ? '/conta' : '/entrar'} />
          : <RouteAction variant="quiet" compact icon="person-outline" accessibilityLabel={user ? 'Minha conta' : 'Entrar'} href={user ? '/conta' : '/entrar'} />}
        <View>
          <RouteAction variant="secondary" compact icon="cart-outline" label={desktop ? 'Carrinho' : undefined}
            accessibilityLabel={quantity ? 'Carrinho, ' + quantity + (quantity === 1 ? ' item' : ' itens') : 'Carrinho'} href="/carrinho" />
          {quantity > 0 && <View pointerEvents="none" style={styles.count}><Text style={styles.countText}>{quantity}</Text></View>}
        </View>
      </View>
    </Frame>
    {!tablet && <Frame style={{ paddingBottom: 9 }}>{searchBox}</Frame>}
    <View style={styles.navigation}>
      <Frame>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.navContent}>
          <RouteAction variant="quiet" compact icon="grid-outline" label="Início" href="/" style={path === '/' && styles.navSelected} />
          <RouteAction variant="quiet" compact label="Todos os produtos" href="/produtos" style={path === '/produtos' && styles.navSelected} />
          <RouteAction variant="quiet" compact label="Computadores" href="/produtos?category=computadores" />
          <RouteAction variant="quiet" compact label="Áudio" href="/produtos?category=audio" />
          <RouteAction variant="quiet" compact label="Hardware" href="/produtos?category=hardware" />
          <RouteAction variant="quiet" compact label="Consoles" href="/produtos?category=consoles" />
          <RouteAction variant="quiet" compact icon="pricetag-outline" label="Ofertas" href="/produtos?offers=1" style={styles.offers} />
        </ScrollView>
      </Frame>
    </View>
  </View>;
}

export function Footer() {
  const { tablet } = useLayout();
  return <View style={styles.footer}><Frame style={[styles.footerFrame, !tablet && { alignItems: 'flex-start', flexDirection: 'column' }]}>
    <View style={{ gap: 8, alignItems: 'flex-start' }}><Wordmark /><Copy>Loja fictícia de eletrônicos e acessórios.</Copy></View>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4 }}>
      <RouteAction href="/produtos" label="Catálogo" variant="quiet" compact />
      <RouteAction href="/produtos?offers=1" label="Ofertas" variant="quiet" compact />
      <RouteAction href="/conta" label="Minha conta" variant="quiet" compact />
      <RouteAction href="/ajuda" label="Ajuda" variant="quiet" compact />
    </View>
  </Frame></View>;
}

export function Toast() {
  const { notice, notify } = useStore();
  if (!notice) return null;
  return <View accessibilityLiveRegion="polite" style={styles.toast}>
    <Icon name="information-circle-outline" tint={color.bright} />
    <Copy style={{ color: color.text, flex: 1 }}>{notice}</Copy>
    <Action variant="quiet" compact icon="close" accessibilityLabel="Fechar aviso" onPress={() => notify(null)} />
  </View>;
}

const styles = StyleSheet.create({
  header: { backgroundColor: color.background, zIndex: 4 },
  promotion: { minHeight: 31, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 7,
    backgroundColor: '#201a0d', borderBottomWidth: 1, borderColor: '#34270f' },
  promoText: { fontFamily: font.medium, fontSize: 11, letterSpacing: 0.25, color: color.bright },
  main: { minHeight: 70, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 18 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderColor: 'transparent', borderRadius: 7 },
  brandIcon: { backgroundColor: color.gold, borderRadius: 7, width: 34, height: 34, justifyContent: 'center', alignItems: 'center' },
  wordmark: { fontFamily: font.space, fontSize: 19, letterSpacing: 0.05, color: color.text },
  search: { backgroundColor: color.surface, borderWidth: 1, borderColor: color.border, flexDirection: 'row', alignItems: 'center',
    gap: 9, borderRadius: 9, minHeight: 44, paddingLeft: 13, flex: 1, maxWidth: 545 },
  searchInput: { minWidth: 0, flex: 1, color: color.text, fontFamily: font.body, fontSize: 13, paddingVertical: 9 },
  account: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  count: { position: 'absolute', top: -5, right: -5, minWidth: 17, height: 17, paddingHorizontal: 2, borderRadius: 10,
    alignItems: 'center', justifyContent: 'center', backgroundColor: color.gold },
  countText: { fontFamily: font.bold, fontSize: 10, color: color.ink },
  navigation: { borderTopWidth: 1, borderBottomWidth: 1, borderColor: color.border, backgroundColor: '#101012' },
  navContent: { paddingVertical: 3, alignItems: 'center', gap: 4 },
  navSelected: { borderBottomColor: color.gold, borderBottomWidth: 2, borderRadius: 4 },
  offers: { backgroundColor: '#251e10', borderColor: '#4d3914', marginLeft: 5 },
  footer: { backgroundColor: color.surface, borderTopWidth: 1, borderColor: color.border, marginTop: 55 },
  footerFrame: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', gap: 18, paddingVertical: 32 },
  toast: { position: 'absolute', bottom: 18, right: 18, left: 18, gap: 10, maxWidth: 420, backgroundColor: color.elevated,
    borderColor: color.gold, borderWidth: 1, padding: 9, paddingLeft: 14, borderRadius: 10, flexDirection: 'row', alignItems: 'center',
    alignSelf: 'flex-end', zIndex: 20 },
});
