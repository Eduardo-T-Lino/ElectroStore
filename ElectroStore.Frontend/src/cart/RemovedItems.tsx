import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { beginLoading } from '@/api/activity';
import { assetUrl } from '@/api/client';
import type { CartItem } from '@/api/types';
import { Action, Copy, Photo, Title } from '@/ui/components';
import { color, font, money } from '@/ui/theme';

type RemovedItem = { id: string; slug: string; name: string; image: string; price: number; quantity: number };

export function removedSnapshot({ product, quantity }: CartItem): RemovedItem {
  return { id: product.id, slug: product.slug, name: product.name, image: product.images[0] ?? '', price: product.price, quantity };
}

export function useRemovedItems(owner: string) {
  const key = 'electrostore.removed-cart.v1.' + owner;
  const [items, setItems] = useState<RemovedItem[] | null>(null);

  useEffect(() => {
    let active = true;
    const finish = beginLoading();
    async function read() {
      let saved: RemovedItem[] = [];
      try {
        const raw = await AsyncStorage.getItem(key);
        const data: unknown = raw ? JSON.parse(raw) : [];
        if (Array.isArray(data)) saved = data.filter(item =>
          typeof item?.id === 'string' && typeof item.slug === 'string' && typeof item.name === 'string' &&
          typeof item.image === 'string' && Number.isFinite(item.price) && Number.isInteger(item.quantity) &&
          item.quantity > 0 && item.quantity <= 99);
      } catch { /* O carrinho segue disponível se o histórico local estiver ilegível. */ }
      if (active) setItems(saved);
      finish();
    }
    void read();
    return () => { active = false; finish(); };
  }, [key]);

  async function save(next: RemovedItem[]) {
    setItems(next);
    const finish = beginLoading();
    try { await AsyncStorage.setItem(key, JSON.stringify(next)); }
    finally { finish(); }
  }

  return { items: items ?? [], loaded: items !== null, save };
}

export function RemovedItems({ items, disabled, restoring, restore }: {
  items: RemovedItem[]; disabled?: boolean; restoring?: string; restore: (item: RemovedItem) => void;
}) {
  if (!items.length) return null;
  return <View role="region" aria-labelledby="removed-title" style={styles.section}>
    <Title level={2} nativeID="removed-title" style={styles.heading}>Itens removidos</Title>
    <Copy>Devolva ao carrinho os produtos que você quiser comprar.</Copy>
    {items.map((item) => <View key={item.id} style={styles.line}>
      {!!item.image && <Photo source={{ uri: assetUrl(item.image) }} style={styles.photo} resizeMode="contain" accessible={false} />}
      <View style={styles.description}>
        <Copy style={styles.name}>{item.name}</Copy>
        <Copy>{money(item.price)} por unidade · {item.quantity} {item.quantity === 1 ? 'unidade' : 'unidades'}</Copy>
      </View>
      <Action compact variant="secondary" icon="return-up-back-outline"
        label={restoring === item.id ? 'Restaurando…' : 'Trazer de volta'}
        accessibilityLabel={'Trazer de volta ' + item.name} disabled={disabled} onPress={() => restore(item)} />
    </View>)}
  </View>;
}

const styles = StyleSheet.create({
  section: { marginTop: 14, gap: 9 },
  heading: { fontSize: 25, lineHeight: 30 },
  line: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12, padding: 12,
    backgroundColor: color.surface, borderWidth: 1, borderColor: color.border, borderRadius: 10 },
  photo: { width: 68, height: 57, borderRadius: 7, backgroundColor: color.panel },
  description: { flex: 1, minWidth: 100 },
  name: { fontFamily: font.bold, color: color.text },
});
