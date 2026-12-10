import Head from 'expo-router/head';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { assetUrl, useQuery } from '@/api/client';
import type { Product } from '@/api/types';
import { Quantity } from '@/cart/Quantity';
import { Price } from '@/catalog/ProductGrid';
import { ProductReviews } from '@/catalog/ProductReviews';
import { ProductShipping } from '@/catalog/ProductShipping';
import { useStore } from '@/store/session';
import { Footer } from '@/ui/chrome';
import { Action, Copy, Frame, Icon, Loading, Photo, RouteAction, Screen, State, Title } from '@/ui/components';
import { color, departments, font, useLayout } from '@/ui/theme';

const conditionLabels = { new: 'Novo', used: 'Usado', refurbished: 'Recondicionado', unspecified: 'Não informada' };

export default function ProductPage() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const product = useQuery<Product>(slug ? '/products/' + encodeURIComponent(slug) : null);
  return <Screen footer={<Footer />}>
    <Head><title>{product.data?.name ?? 'Produto'} | ElectroStore</title></Head>
    <Frame style={styles.frame}>
      <RouteAction href="/produtos" label="Voltar ao catálogo" icon="chevron-back" variant="quiet" compact style={{ alignSelf: 'flex-start' }} />
      {product.loading && <Loading layout="detail" />}
      {product.error && <State title={product.status === 404 ? 'Produto indisponível' : 'Falha ao carregar produto'}
        description={product.error} retry={product.status === 404 ? undefined : product.retry} />}
      {product.data && <Details key={product.data.id} product={product.data} />}
    </Frame>
  </Screen>;
}

function Details({ product }: { product: Product }) {
  const { desktop } = useLayout();
  const { cart, ready, busy, changeQuantity, notify, user } = useStore();
  const [selected, setSelected] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const inCart = cart.items.find((item) => item.product.id === product.id)?.quantity ?? 0;
  const maximum = Math.min(99 - inCart, product.stock - inCart);
  const category = departments.find((item) => item.slug === product.categorySlug);
  const image = product.images[selected];
  return <>
    <View style={[styles.main, desktop && { flexDirection: 'row' }]}>
      <View style={styles.gallery}>
        <Photo key={image} source={{ uri: assetUrl(image) }} style={styles.mainPhoto} resizeMode="contain"
          accessible accessibilityLabel={product.name + ', foto ' + (selected + 1) + ' de ' + product.images.length} />
        {product.images.length > 1 && <View style={styles.previews}>
          {product.images.map((thumbnail, index) => <Pressable key={thumbnail + index} accessibilityRole="button"
            accessibilityLabel={index === 2 ? 'Exibir detalhe do produto' : 'Exibir foto ' + (index + 1)} accessibilityState={{ selected: selected === index }}
            {...(Platform.OS === 'web' && { dataSet: { storeAction: '', storeHoverOutline: '' } })}
            onPress={() => setSelected(index)} style={({ pressed }) => [styles.preview,
              { borderColor: selected === index ? color.gold : color.border, opacity: pressed ? 0.7 : 1 }]}>
            <Photo source={{ uri: assetUrl(thumbnail) }} style={styles.previewPhoto} accessible={false} resizeMode="contain" />
          </Pressable>)}
        </View>}
      </View>
      <View style={styles.summary}>
        {category && <RouteAction href={{ pathname: '/produtos', params: { category: category.slug } }} label={category.name}
          variant="quiet" compact style={{ alignSelf: 'flex-start' }} />}
        <Title>{product.name}</Title>
        <Copy>{product.description}</Copy>
        <Copy><Copy style={styles.specName}>Condição do produto</Copy> · {conditionLabels[product.condition ?? 'unspecified']}</Copy>
        <Price product={product} large />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
          <Icon size={17} name={product.stock ? 'checkmark-circle-outline' : 'time-outline'} tint={product.stock ? color.success : color.dim} />
          <Copy style={{ color: product.stock ? color.success : color.muted }}>
            {product.stock ? product.stock + ' em estoque' : 'Produto esgotado'}
          </Copy>
        </View>
        {maximum > 0 && <Quantity value={quantity} max={maximum} change={setQuantity} disabled={busy} name={product.name} />}
        <Action label={product.stock ? 'Adicionar ao carrinho' : 'Produto esgotado'} icon="cart-outline"
          disabled={!ready || busy || maximum < quantity} onPress={async () => {
            if (await changeQuantity(product, inCart + quantity)) {
              setQuantity(1);
              notify(product.name + ' foi adicionado ao carrinho.');
            }
          }} />
        {inCart > 0 && <RouteAction label={'Ver carrinho (' + inCart + ')'} href="/carrinho" variant="secondary" />}
        {product.stock > 0 && <ProductShipping key={user?.address?.postalCode ?? ''} slug={product.slug}
          quantity={Math.min(quantity, product.stock)} initialCep={user?.address?.postalCode ?? ''} />}
      </View>
    </View>
    <View style={styles.specs}>
      <Title level={2} style={styles.specTitle}>Sobre o produto</Title>
      <Copy style={{ maxWidth: 760 }}>{product.details || product.description}</Copy>
    </View>
    <View style={styles.specs}>
      <Title level={2} style={styles.specTitle}>Especificações técnicas</Title>
      {Object.entries(product.specifications).map(([name, value]) => <View key={name} style={styles.specRow}>
        <Copy style={styles.specName}>{name}</Copy><Copy style={{ flex: 2 }}>{value}</Copy>
      </View>)}
    </View>
    <ProductReviews slug={product.slug} />
  </>;
}

const styles = StyleSheet.create({
  frame: { gap: 16, paddingTop: 21 },
  main: { gap: 25 },
  gallery: { flex: 1, gap: 10, minWidth: 0 },
  mainPhoto: { width: '100%', aspectRatio: 1.55, borderWidth: 1, borderColor: color.border, borderRadius: 14, backgroundColor: color.panel },
  previews: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  preview: { width: 78, height: 52, borderWidth: 1, borderRadius: 6, overflow: 'hidden', backgroundColor: color.panel },
  previewPhoto: { width: '100%', height: '100%' },
  summary: { flex: 0.82, minWidth: 0, borderWidth: 1, borderColor: color.border, borderRadius: 14,
    padding: 22, backgroundColor: color.surface, gap: 14, alignSelf: 'stretch' },
  specs: { padding: 16, borderWidth: 1, borderColor: color.border, borderRadius: 12, marginTop: 6, backgroundColor: color.surface },
  specTitle: { fontSize: 24, lineHeight: 30, marginBottom: 12 },
  specRow: { borderTopWidth: 1, borderColor: color.border, paddingVertical: 11, flexDirection: 'row', gap: 10 },
  specName: { flex: 1, color: color.text, fontFamily: font.medium },
});
