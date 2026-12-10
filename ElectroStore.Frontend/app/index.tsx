import Head from 'expo-router/head';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useQuery } from '@/api/client';
import type { Category, ProductPage } from '@/api/types';
import { Hero } from '@/catalog/Hero';
import { ProductGrid } from '@/catalog/ProductGrid';
import { ResultsTransition } from '@/catalog/ResultsTransition';
import { Footer } from '@/ui/chrome';
import { Action, Frame, Loading, RouteAction, Screen, State, Title } from '@/ui/components';
import { color, departments, useLayout } from '@/ui/theme';

export default function Home() {
  const router = useRouter();
  const { category: param } = useLocalSearchParams<{ category?: string }>();
  const { width, tablet } = useLayout();
  const categories = useQuery<Category[]>('/categories');
  const visible = categories.data ?? departments;
  const category = visible.find((item) => item.slug === param);
  const query = new URLSearchParams(category ? { category: category.slug, pageSize: '6' } : { featured: 'true', pageSize: '6' });
  const products = useQuery<ProductPage>('/products?' + query);
  const displayed = products.data ?? (products.loading ? products.previousData : undefined);
  return <Screen footer={<Footer />} preserveScroll>
    <Head><title>ElectroStore | Eletrônicos e gaming</title><meta name="description" content="Loja fictícia de eletrônicos, computadores e periféricos." /></Head>
    <Frame maxWidth={1650} style={{ paddingTop: tablet ? 20 : 12 }}><Hero /></Frame>
    <Frame>
      <View role="region" aria-labelledby="categories-title" style={styles.section}>
        <Title level={2} nativeID="categories-title" style={styles.heading}>Explore por categoria</Title>
        <View style={styles.categories}>
          {visible.map((item) => <Action key={item.slug}
            label={item.name} icon={departments.find((department) => department.slug === item.slug)?.icon ?? 'grid-outline'}
            variant={category?.slug === item.slug ? 'primary' : 'secondary'}
            accessibilityState={{ selected: category?.slug === item.slug }}
            onPress={() => router.setParams({ category: category?.slug === item.slug ? undefined : item.slug })}
            style={[styles.category, category?.slug === item.slug && { backgroundColor: color.gold }, width >= 1200 && { flex: 1 }]} />)}
        </View>
      </View>
      <View role="region" aria-labelledby="featured-title" accessibilityState={{ busy: products.loading }} style={styles.section}>
        <View style={[styles.sectionHead, !tablet && styles.sectionHeadCompact]}>
          <Title level={2} nativeID="featured-title" style={[styles.heading, { flexShrink: 1 }]}>
            {category?.name ?? 'Produtos em destaque'}
          </Title>
          <RouteAction href={{ pathname: '/produtos', params: { category: category?.slug ?? '' } }}
            label="Ver catálogo" iconAfter="arrow-forward" variant="quiet" compact />
        </View>
        <ResultsTransition data={displayed}>
          {products.loading && !displayed && <Loading label="Carregando produtos…" layout="grid" />}
          {products.error && <State title="Produtos indisponíveis" description={products.error} retry={products.retry} />}
          {!!displayed?.items.length && <ProductGrid products={displayed.items} />}
          {displayed?.items.length === 0 && <State title="Nenhum produto nesta categoria"
            description="Selecione outra categoria para continuar." icon="search-outline" />}
        </ResultsTransition>
      </View>
    </Frame>
  </Screen>;
}

const styles = StyleSheet.create({
  section: { marginTop: 31, gap: 12 },
  sectionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 4 },
  sectionHeadCompact: { minHeight: 68 },
  heading: { fontSize: 27, lineHeight: 34 },
  categories: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  category: { backgroundColor: color.surface, paddingHorizontal: 11, minHeight: 50, flexBasis: 'auto' },
});
