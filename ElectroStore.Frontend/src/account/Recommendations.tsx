import { useRef, useState } from 'react';
import { Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useQuery } from '@/api/client';
import type { CartItem, Order, Product, ProductPage } from '@/api/types';
import { ProductCard } from '@/catalog/ProductGrid';
import { Action, Copy, Loading, State, Title } from '@/ui/components';
import { useReducedMotion } from '@/ui/motion';

function recommend(catalog: Product[], cart: CartItem[], orders: Order[]) {
  const byId = new Map(catalog.map(product => [product.id, product]));
  const recentIds = orders.slice(0, 5).flatMap(order => order.lines.map(line => line.productId));
  const excluded = new Set([...cart.map(({ product }) => product.id), ...recentIds]);
  const categories = new Set(cart.map(({ product }) => product.categorySlug));
  for (const id of recentIds) {
    const product = byId.get(id);
    if (product) categories.add(product.categorySlug);
  }
  const available = catalog.filter(product => product.stock > 0 && !excluded.has(product.id));
  // A API já ordena os destaques. Mantemos essa ordem ao preencher as vagas sem produtos relacionados.
  const related = available.filter(product => categories.has(product.categorySlug));
  const others = available.filter(product => !categories.has(product.categorySlug));
  return { items: [...related, ...others].slice(0, 8), personalized: related.length > 0 };
}

const gap = 14;

export function Recommendations({ cart, orders }: { cart: CartItem[]; orders: Order[] }) {
  const catalog = useQuery<ProductPage>('/products?pageSize=48');
  const { items, personalized } = recommend(catalog.data?.items ?? [], cart, orders);
  const [width, setWidth] = useState(0);
  const [offset, setOffset] = useState(0);
  const scroll = useRef<ScrollView>(null);
  const reduced = useReducedMotion();
  const columns = width >= 940 ? 4 : width >= 680 ? 3 : width >= 490 ? 2 : 1;
  const cardWidth = width === 0 ? 220 : Math.floor((width - gap * (columns - 1)) / columns);
  const step = cardWidth + gap;
  const maxOffset = Math.max(0, step * items.length - gap - width);

  function move(direction: -1 | 1) {
    scroll.current?.scrollTo({ x: Math.max(0, Math.min(maxOffset, offset + direction * step)), animated: !reduced });
  }

  return <View role="region" aria-labelledby="account-recommendations" style={styles.section}
    onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
    <View style={styles.head}>
      <View style={styles.intro}>
        <Title level={2} nativeID="account-recommendations" style={styles.heading}>Recomendados para você</Title>
        <Copy>{personalized ? 'Sugestões relacionadas ao seu carrinho e aos pedidos recentes.' : 'Destaques do catálogo para explorar.'}</Copy>
      </View>
      {items.length > columns && <View style={styles.controls}>
        <Action compact variant="secondary" icon="chevron-back" accessibilityLabel="Recomendações anteriores"
          disabled={offset <= 2} onPress={() => move(-1)} />
        <Action compact variant="secondary" icon="chevron-forward" accessibilityLabel="Próximas recomendações"
          disabled={offset >= maxOffset - 2} onPress={() => move(1)} />
      </View>}
    </View>
    {catalog.loading && <Loading label="Buscando recomendações…" layout="grid" />}
    {catalog.error && <State title="Recomendações indisponíveis" description={catalog.error} retry={catalog.retry} />}
    {catalog.data && !items.length && <Copy>As sugestões aparecem conforme novos produtos ficam disponíveis.</Copy>}
    {items.length > 0 && <ScrollView ref={scroll} horizontal contentContainerStyle={styles.track} persistentScrollbar
      {...(Platform.OS === 'web' && { dataSet: { storeScroll: '', storeSteadyScroll: '' } })}
      snapToInterval={step} decelerationRate="fast" scrollEventThrottle={32}
      onScroll={(event) => setOffset(event.nativeEvent.contentOffset.x)}>
      {items.map((item) => <View key={item.id} style={{ width: cardWidth }}><ProductCard product={item} /></View>)}
    </ScrollView>}
  </View>;
}

const styles = StyleSheet.create({
  section: { minWidth: 0, gap: 12 },
  head: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8 },
  intro: { flexShrink: 1, gap: 2 },
  heading: { fontSize: 25, lineHeight: 31 },
  controls: { flexDirection: 'row', gap: 6 },
  track: { gap, paddingBottom: 10 },
});
