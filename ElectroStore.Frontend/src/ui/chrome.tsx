import { Link, useRouter } from 'expo-router';
import { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useStore } from '@/store/session';
import { Action, Copy, Frame, Icon, RouteAction } from './components';
import { color, font, useLayout } from './theme';

function Wordmark() {
  const { width } = useLayout();
  const narrow = width < 390;
  return <Link href="/" asChild>
    <Pressable accessibilityRole="link" accessibilityLabel="ElectroStore, página inicial" style={styles.brand}
      {...(Platform.OS === 'web' && { dataSet: { storeBrand: '' } })}>
      {!narrow && <View style={styles.brandIcon}><Icon name="flash" tint={color.ink} size={19} /></View>}
      <Text style={[styles.wordmark, narrow && { fontSize: 16 }]}>ELECTRO<Text style={{ color: color.gold }}>STORE</Text></Text>
    </Pressable>
  </Link>;
}

export function Header() {
  const { desktop, tablet } = useLayout();
  const router = useRouter();
  const { user, cart } = useStore();
  const [search, setSearch] = useState('');
  const [activeSearch, setActiveSearch] = useState(false);
  const quantity = cart.items.reduce((sum, item) => sum + item.quantity, 0);
  const searchBox = <View style={[styles.search, activeSearch && { borderColor: color.gold }]}>
    <Icon name="search-outline" tint={color.dim} size={18} />
    <TextInput nativeID="store-search-input" accessibilityLabel="Buscar produtos" placeholder="Buscar produtos, marcas e mais"
      placeholderTextColor={color.dim} style={styles.searchInput} returnKeyType="search"
      value={search} onFocus={() => setActiveSearch(true)} onBlur={() => setActiveSearch(false)}
      onChangeText={setSearch} maxLength={100}
      onSubmitEditing={() => router.push({ pathname: '/produtos', params: { q: search.trim() } })} />
    <Action compact variant="quiet" icon="arrow-forward" accessibilityLabel="Enviar busca"
      onPress={() => router.push({ pathname: '/produtos', params: { q: search.trim() } })} />
  </View>;

  return <View style={styles.header}>
    <Frame style={[styles.main, !tablet && { gap: 5 }]}>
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
  </View>;
}

export function Footer() {
  const { tablet } = useLayout();
  return <View role="contentinfo" style={styles.footer}><Frame style={[styles.footerFrame, !tablet && { alignItems: 'flex-start', flexDirection: 'column' }]}>
    <View style={{ gap: 8, alignItems: 'flex-start' }}><Wordmark /><Copy>Loja fictícia de eletrônicos e acessórios.</Copy>
      <View style={styles.shipping}><Icon name="car-outline" size={17} tint={color.gold} />
        <Copy style={{ fontSize: 12 }}>Frete grátis a partir de R$ 999 no Brasil</Copy></View>
    </View>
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
  header: { backgroundColor: color.background, zIndex: 4, borderBottomWidth: 1, borderColor: color.border },
  main: { minHeight: 70, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 18 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, borderRadius: 7 },
  brandIcon: { backgroundColor: color.gold, borderRadius: 7, width: 34, height: 34, justifyContent: 'center', alignItems: 'center' },
  wordmark: { fontFamily: font.space, fontSize: 19, letterSpacing: 0.05, color: color.text },
  search: { backgroundColor: color.surface, borderWidth: 1, borderColor: color.border, flexDirection: 'row', alignItems: 'center',
    gap: 9, borderRadius: 9, minHeight: 44, paddingLeft: 13, flex: 1, maxWidth: 545 },
  searchInput: { minWidth: 0, flex: 1, color: color.text, fontFamily: font.body, fontSize: 13, paddingVertical: 9 },
  account: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  count: { position: 'absolute', top: -5, right: -5, minWidth: 17, height: 17, paddingHorizontal: 2, borderRadius: 10,
    alignItems: 'center', justifyContent: 'center', backgroundColor: color.gold },
  countText: { fontFamily: font.bold, fontSize: 10, color: color.ink },
  shipping: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 7 },
  footer: { borderTopWidth: 1, borderColor: '#ffffff1a', marginTop: 55 },
  footerFrame: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', gap: 18, paddingVertical: 32 },
  toast: { position: 'absolute', bottom: 18, right: 18, left: 18, gap: 10, maxWidth: 420, backgroundColor: color.elevated,
    borderColor: color.gold, borderWidth: 1, padding: 9, paddingLeft: 14, borderRadius: 10, flexDirection: 'row', alignItems: 'center',
    alignSelf: 'flex-end', zIndex: 20 },
});
