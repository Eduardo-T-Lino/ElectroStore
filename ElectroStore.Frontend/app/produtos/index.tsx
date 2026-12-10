import Head from 'expo-router/head';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useQuery } from '@/api/client';
import type { Category, ProductPage } from '@/api/types';
import { ProductGrid } from '@/catalog/ProductGrid';
import { ResultsTransition } from '@/catalog/ResultsTransition';
import { Footer } from '@/ui/chrome';
import { Action, Copy, Frame, Loading, RouteAction, Screen, State, Title } from '@/ui/components';
import { color, departments, font, useLayout } from '@/ui/theme';

const sortOptions = [
  { id: 'featured', label: 'Destaques' }, { id: 'price-asc', label: 'Menor preço' },
  { id: 'price-desc', label: 'Maior preço' }, { id: 'name', label: 'Nome (A–Z)' },
];

export default function Catalog() {
  const params = useLocalSearchParams<{ q?: string; category?: string; offers?: string; sort?: string; page?: string }>();
  const router = useRouter();
  const { desktop, tablet, width } = useLayout();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const search = (params.q ?? '').slice(0, 100);
  const category = params.category ?? '';
  const offers = params.offers === '1';
  const sort = sortOptions.some((option) => option.id === params.sort) ? params.sort! : 'featured';
  const page = Math.min(10000, Math.max(1, Number.parseInt(params.page ?? '', 10) || 1));
  const query = new URLSearchParams({ q: search, category, offers: String(offers), sort, page: String(page), pageSize: '9' });
  const products = useQuery<ProductPage>('/products?' + query);
  const displayed = products.data ?? (products.loading ? products.previousData : undefined);
  const categories = useQuery<Category[]>('/categories');
  const options = categories.data ?? departments;
  const name = options.find((item) => item.slug === category)?.name;
  const title = search ? 'Resultados da busca' : name ?? (offers ? 'Ofertas' : 'Todos os produtos');
  // Atualiza a URL sem trocar a rota, preservando o filtro aberto e o foco.
  const change = (next: Record<string, string>) => router.setParams({ page: '1', ...next });

  return <Screen footer={<Footer />} preserveScroll>
    <Head><title>{title} | ElectroStore</title></Head>
    <Frame style={styles.frame}>
      <RouteAction label="Voltar ao início" icon="chevron-back" variant="quiet" compact href="/" style={{ alignSelf: 'flex-start' }} />
      <Title style={[!tablet && styles.titleCompact, width < 360 && styles.titleNarrow]}>{title}</Title>
      {search && <Copy>Busca por “{search}”</Copy>}
      {!desktop && <Action label={filtersOpen ? 'Ocultar filtros' : 'Filtros'} icon="filter-outline"
        variant="secondary" compact accessibilityState={{ expanded: filtersOpen }}
        style={{ alignSelf: 'flex-start' }} onPress={() => setFiltersOpen(!filtersOpen)} />}
      <View style={[styles.layout, desktop && { flexDirection: 'row' }]}>
        {(desktop || filtersOpen) && <View style={[styles.filters, desktop ? { width: 202 } : { width: '100%' }]}>
          <Copy style={styles.label}>Categorias</Copy>
          <View style={styles.categoryOptions}>
            {[{ slug: '', name: 'Todas' }, ...options].map((item) =>
              <Action key={item.slug} label={item.name} variant={category === item.slug ? 'primary' : 'secondary'}
                compact style={styles.categoryAction} accessibilityState={{ selected: category === item.slug }} onPress={() => change({ category: item.slug })} />)}
          </View>
          <Action label="Somente ofertas" compact style={styles.categoryAction} variant={offers ? 'primary' : 'secondary'} icon="pricetag-outline"
            accessibilityState={{ selected: offers }} onPress={() => change({ offers: offers ? '' : '1' })} />
          <Action label="Limpar filtros" variant="quiet" compact disabled={!search && !category && !offers && sort === 'featured'}
            onPress={() => change({ q: '', category: '', offers: '', sort: 'featured' })} />
        </View>}
        <View accessibilityState={{ busy: products.loading }} style={{ flex: 1, minWidth: 0, gap: 15 }}>
          <View style={styles.sort}>
            <Copy style={styles.label} accessibilityLiveRegion="polite">
              {displayed ? displayed.total + (displayed.total === 1 ? ' produto' : ' produtos') : 'Produtos'}
            </Copy>
            <View style={styles.options}>
              {sortOptions.map((option) => <Action key={option.id} label={option.label} variant="quiet" compact
                style={sort === option.id && styles.sortSelected} accessibilityState={{ selected: sort === option.id }}
                onPress={() => change({ sort: option.id })} />)}
            </View>
          </View>
          <ResultsTransition data={displayed}>
            {products.loading && !displayed && <Loading label="Buscando produtos…" layout="grid" />}
            {products.error && <State title="Falha ao carregar produtos" description={products.error} retry={products.retry} />}
            {displayed?.items.length ? <ProductGrid products={displayed.items} /> : null}
            {displayed && !displayed.items.length && <State title="Nenhum produto encontrado"
              description="Use outros termos ou ajuste os filtros." icon="search-outline">
              <Action label="Ver todos os produtos" onPress={() => change({ q: '', category: '', offers: '', sort: 'featured' })} />
            </State>}
            {displayed && (displayed.total > 9 || displayed.page > 1) && <View style={styles.pager}>
              <Action label="Anterior" icon="chevron-back" disabled={products.loading || displayed.page === 1}
                variant="secondary" compact onPress={() => change({ page: String(displayed.page - 1) })} />
              <Copy>Página {displayed.page}</Copy>
              <Action label="Próxima" iconAfter="chevron-forward" disabled={products.loading || displayed.page * 9 >= displayed.total}
                variant="secondary" compact onPress={() => change({ page: String(displayed.page + 1) })} />
            </View>}
          </ResultsTransition>
        </View>
      </View>
    </Frame>
  </Screen>;
}

const styles = StyleSheet.create({
  frame: { paddingTop: 22, gap: 12 },
  titleCompact: { fontSize: 29, lineHeight: 36 },
  titleNarrow: { fontSize: 24, lineHeight: 32 },
  layout: { gap: 19, marginTop: 5 },
  filters: { padding: 13, gap: 10, borderWidth: 1, borderColor: color.border, borderRadius: 12, backgroundColor: color.surface, alignSelf: 'flex-start' },
  label: { fontFamily: font.bold, color: color.text },
  options: { flexWrap: 'wrap', flexDirection: 'row', flexShrink: 1, minWidth: 0, maxWidth: '100%', gap: 5 },
  categoryOptions: { gap: 5, alignItems: 'stretch' },
  categoryAction: { width: '100%' },
  sort: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  sortSelected: { borderColor: color.gold },
  pager: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: 12, paddingTop: 10 },
});
