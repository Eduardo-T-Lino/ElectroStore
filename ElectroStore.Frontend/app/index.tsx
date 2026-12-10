import Head from 'expo-router/head';
import { StyleSheet, View } from 'react-native';
import { useQuery } from '@/api/client';
import type { Category, ProductPage } from '@/api/types';
import { Hero } from '@/catalog/Hero';
import { ProductGrid } from '@/catalog/ProductGrid';
import { Footer } from '@/ui/chrome';
import { Copy, Frame, Icon, Loading, RouteAction, Screen, State, Title, type IconName } from '@/ui/components';
import { color, departments, font, useLayout } from '@/ui/theme';

const benefits: { icon: IconName; title: string; detail: string }[] = [
  { icon: 'cube-outline', title: 'Entrega para todo o Brasil', detail: 'Frete grátis a partir de R$ 999' },
  { icon: 'shield-checkmark-outline', title: 'Acompanhe seus pedidos', detail: 'Histórico sempre na sua conta' },
  { icon: 'pricetag-outline', title: 'Ofertas no catálogo', detail: 'Veja o preço anterior e o desconto' },
];

export default function Home() {
  const { desktop, tablet } = useLayout();
  const products = useQuery<ProductPage>('/products?featured=true&pageSize=6');
  const categories = useQuery<Category[]>('/categories');
  const visible = categories.data ?? departments;
  const slides = products.data?.items.filter((product) => ['pc-gamer-voltx', 'teclado-forge-k75', 'monitor-apex-q27'].includes(product.slug));
  return <Screen footer={<Footer />}>
    <Head><title>ElectroStore | Eletrônicos e gaming</title><meta name="description" content="Loja fictícia de eletrônicos, computadores e periféricos." /></Head>
    <Frame style={{ paddingTop: tablet ? 23 : 14 }}>
      <Hero products={slides} />
      {tablet && <View style={styles.benefits}>
        {benefits.map((item, index) => <View key={item.title} style={[styles.benefit, index > 0 && { borderLeftWidth: 1, borderColor: color.border }]}>
          <Icon name={item.icon} tint={color.gold} size={24} />
          <View style={{ flex: 1 }}><Copy style={styles.benefitTitle}>{item.title}</Copy><Copy style={styles.benefitDetail}>{item.detail}</Copy></View>
        </View>)}
      </View>}
      <View style={styles.section}>
        <Title style={styles.heading}>Explore por categoria</Title>
        <View style={[styles.categories, !desktop && { flexWrap: 'wrap' }]}>
          {visible.map((item) => <RouteAction key={item.slug} href={{ pathname: '/produtos', params: { category: item.slug } }}
            label={item.name} icon={departments.find((department) => department.slug === item.slug)?.icon ?? 'grid-outline'}
            variant="secondary" style={[styles.category, desktop && { flex: 1 }]} />)}
        </View>
      </View>
      <View style={styles.section}>
        <View style={styles.sectionHead}>
          <Title style={[styles.heading, { flexShrink: 1 }]}>Produtos em destaque</Title>
          <RouteAction href="/produtos" label="Ver catálogo" iconAfter="arrow-forward" variant="quiet" compact />
        </View>
        {products.loading && <Loading label="Carregando destaques…" />}
        {products.error && <State title="Destaques indisponíveis" description={products.error} retry={products.retry} />}
        {products.data && <ProductGrid products={products.data.items} />}
      </View>
    </Frame>
  </Screen>;
}

const styles = StyleSheet.create({
  benefits: { flexDirection: 'row', borderWidth: 1, borderColor: color.border, backgroundColor: color.surface, borderRadius: 11, marginTop: 15 },
  benefit: { flex: 1, paddingVertical: 12, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 11 },
  benefitTitle: { color: color.text, fontSize: 13, fontFamily: font.bold, lineHeight: 18 },
  benefitDetail: { fontSize: 11, lineHeight: 17 },
  section: { marginTop: 31, gap: 12 },
  sectionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 4 },
  heading: { fontSize: 27, lineHeight: 34 },
  categories: { flexDirection: 'row', gap: 8 },
  category: { backgroundColor: color.surface, paddingHorizontal: 11, minHeight: 57 },
});
