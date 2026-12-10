import { Link } from 'expo-router';
import { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { assetUrl } from '@/api/client';
import type { Product } from '@/api/types';
import { useStore } from '@/store/session';
import { Action, Copy, Photo } from '@/ui/components';
import { color, departments, font, money, useCatalogColumns } from '@/ui/theme';

export function Price({ product, large }: { product: Product; large?: boolean }) {
  return <View style={styles.prices}>
    {product.compareAtPrice != null && <Copy style={styles.previous}>{money(product.compareAtPrice)}</Copy>}
    <Text style={[styles.price, large && styles.largePrice]}>{money(product.price)}</Text>
  </View>;
}

export function ProductGrid({ products }: { products: Product[] }) {
  const { columns, gap } = useCatalogColumns();
  // Cada linha divide toda a largura disponível. As células vazias mantêm o tamanho dos últimos cartões.
  return <View style={{ gap }}>
    {Array.from({ length: Math.ceil(products.length / columns) }, (_, row) => {
      const items = products.slice(row * columns, (row + 1) * columns);
      return <View key={items[0].id} style={[styles.row, { gap }]}>
        {items.map((product) => <View key={product.id} style={styles.column}><ProductCard product={product} /></View>)}
        {Array.from({ length: columns - items.length }, (_, index) => <View key={index} style={styles.column} />)}
      </View>;
    })}
  </View>;
}

export function ProductCard({ product }: { product: Product }) {
  const { cart, ready, busy, changeQuantity, notify } = useStore();
  const [highlighted, setHighlighted] = useState(false);
  const [focused, setFocused] = useState(false);
  const discount = product.compareAtPrice ? Math.round((1 - product.price / product.compareAtPrice) * 100) : 0;
  const category = departments.find((item) => item.slug === product.categorySlug)?.name;
  const quantity = cart.items.find((item) => item.product.id === product.id)?.quantity ?? 0;
  async function add() {
    if (await changeQuantity(product, quantity + 1)) notify(product.name + ' foi adicionado ao carrinho.');
  }

  return <View style={[styles.card, (highlighted || focused) && styles.cardHover]}
    {...(Platform.OS === 'web' && { dataSet: { storeCard: '' } })}>
    <Link href={{ pathname: '/produtos/[slug]', params: { slug: product.slug } }} asChild>
      <Pressable accessibilityRole="link" accessibilityLabel={'Ver detalhes de ' + product.name}
        {...(Platform.OS === 'web' && { dataSet: { storeAction: '' } })}
        onHoverIn={() => setHighlighted(true)} onHoverOut={() => setHighlighted(false)}
        onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}>
        <View style={styles.cardPhoto}>
          <Photo source={{ uri: assetUrl(product.images[0]) }} style={styles.photo} resizeMode="contain"
            accessible={false} />
          {discount > 0 && <View style={styles.badge}><Text style={styles.badgeText}>−{discount}%</Text></View>}
        </View>
        <View style={styles.cardCopy}>
          <Copy style={styles.category}>{category ?? product.brand}</Copy>
          <Text style={styles.productName}>{product.name}</Text>
          <Price product={product} />
        </View>
      </Pressable>
    </Link>
    <View style={styles.add}>
      <Action icon={product.stock > 0 ? 'cart-outline' : 'time-outline'} label={product.stock > 0 ? 'Adicionar' : 'Esgotado'}
        variant="secondary" compact disabled={!ready || busy || product.stock <= quantity} onPress={add}
        accessibilityLabel={product.stock ? 'Adicionar ' + product.name + ' ao carrinho' : product.name + ' esgotado'} />
    </View>
  </View>;
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  column: { flex: 1, minWidth: 0 },
  card: { flex: 1, backgroundColor: color.surface, borderColor: color.border, borderWidth: 1, borderRadius: 13, overflow: 'hidden' },
  cardHover: { borderColor: color.gold },
  cardPhoto: { backgroundColor: color.panel, aspectRatio: 1.69, overflow: 'hidden', justifyContent: 'center', alignItems: 'center' },
  photo: { width: '95%', height: '100%' },
  badge: { position: 'absolute', left: 12, top: 12, borderRadius: 5, backgroundColor: color.bright, paddingHorizontal: 8, paddingVertical: 4 },
  badgeText: { color: color.ink, fontFamily: font.bold, fontSize: 11 },
  cardCopy: { padding: 13, gap: 3 },
  category: { fontSize: 12, lineHeight: 16 },
  productName: { color: color.text, fontFamily: font.bold, fontSize: 16, lineHeight: 22, minHeight: 44 },
  prices: { minHeight: 49, justifyContent: 'flex-end' },
  previous: { textDecorationLine: 'line-through', lineHeight: 18, fontSize: 12 },
  price: { color: color.bright, fontFamily: font.space, fontSize: 23, lineHeight: 29 },
  largePrice: { fontSize: 37, lineHeight: 45 },
  add: { paddingHorizontal: 13, paddingBottom: 14, marginTop: 'auto' },
});
