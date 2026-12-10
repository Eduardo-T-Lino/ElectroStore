import AsyncStorage from '@react-native-async-storage/async-storage';
import { randomUUID } from 'expo-crypto';
import Head from 'expo-router/head';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { beginLoading } from '@/api/activity';
import { ApiError, assetUrl, request } from '@/api/client';
import type { Order, PaymentMethod, Product, Totals } from '@/api/types';
import { Quantity } from '@/cart/Quantity';
import { RemovedItems, removedSnapshot, useRemovedItems } from '@/cart/RemovedItems';
import { useStore } from '@/store/session';
import { Footer } from '@/ui/chrome';
import { Action, Copy, ErrorText, Field, Frame, Loading, Photo, RouteAction, Screen, State, Title } from '@/ui/components';
import { color, font, money, useLayout } from '@/ui/theme';

type Quote = { key: string; totals?: Totals; error?: string };

export default function CartPage() {
  const { user } = useStore();
  const owner = user?.id ?? 'guest';
  return <CartContent key={owner} owner={owner} />;
}

function CartContent({ owner }: { owner: string }) {
  const router = useRouter();
  const { desktop } = useLayout();
  const { user, cart, ready, busy, cartError, mergePending, retryMerge, refreshCart, changeQuantity, notify } = useStore();
  const [couponInput, setCouponInput] = useState('');
  const [coupon, setCoupon] = useState('');
  const [method, setMethod] = useState<PaymentMethod>('pix');
  const [quote, setQuote] = useState<Quote>();
  const [attempt, setAttempt] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [checkoutError, setCheckoutError] = useState('');
  const removed = useRemovedItems(owner);
  const [restoring, setRestoring] = useState<string>();
  const restoreRequest = useRef<AbortController | null>(null);
  const currentCart = useRef({ cart, changeQuantity });
  useEffect(() => { currentCart.current = { cart, changeQuantity }; }, [cart, changeQuantity]);
  useEffect(() => () => restoreRequest.current?.abort(), []);
  const activeIds = new Set(cart.items.map(({ product }) => product.id));
  const checkoutLock = useRef(false);
  const available = cart.items.length > 0 && cart.items.every((item) => item.available);
  const quoteKey = user && available ? JSON.stringify([
    user.id, user.address, coupon, cart.items.map(({ product, quantity }) => [product.id, product.price, quantity]), attempt,
  ]) : null;

  useEffect(() => {
    if (!quoteKey) return;
    const controller = new AbortController();
    request<Totals>('/orders/quote', { method: 'POST', body: { couponCode: coupon || null }, signal: controller.signal })
      .then(
        (totals) => { if (!controller.signal.aborted) setQuote({ key: quoteKey, totals }); },
        (error: Error) => { if (!controller.signal.aborted) setQuote({ key: quoteKey, error: error.message }); },
      );
    return () => controller.abort();
  }, [quoteKey, coupon]);

  const current = quote?.key === quoteKey ? quote : undefined;
  const totals = current?.totals;

  function saveRemoved(items: typeof removed.items) {
    void removed.save(items).catch(() => notify('O histórico de itens removidos não pôde ser salvo neste dispositivo.'));
  }

  async function restoreItem(item: (typeof removed.items)[number]) {
    if (restoreRequest.current || activeIds.has(item.id) || busy || submitting) return;
    const controller = new AbortController();
    restoreRequest.current = controller;
    setRestoring(item.id);
    setCheckoutError('');
    try {
      const product = await request<Product>('/products/' + encodeURIComponent(item.slug), { signal: controller.signal });
      if (controller.signal.aborted) return;
      if (product.id !== item.id || product.stock < 1) {
        notify('Este produto está indisponível no momento.');
        return;
      }
      const latest = currentCart.current;
      if (latest.cart.items.some((line) => line.product.id === item.id)) return;
      const quantity = Math.min(item.quantity, product.stock);
      if (await latest.changeQuantity(product, quantity)) {
        saveRemoved(removed.items.filter(({ id }) => id !== item.id));
        notify(quantity < item.quantity ? 'O produto voltou ao carrinho com a quantidade disponível.' : 'O produto voltou ao carrinho.');
      }
    } catch (error) {
      if (!controller.signal.aborted) notify((error as Error).message);
    } finally {
      restoreRequest.current = null;
      if (!controller.signal.aborted) setRestoring(undefined);
    }
  }

  async function checkout() {
    if (!totals || !user || checkoutLock.current) return;
    checkoutLock.current = true;
    setSubmitting(true);
    setCheckoutError('');
    const finish = beginLoading();
    const storageKey = 'electrostore.checkout.' + user.id;
    const payload = { method, couponCode: coupon || null, expectedTotal: totals.total };
    try {
      const signature = JSON.stringify([payload, cart.items.map((item) => [item.product.id, item.quantity])]);
      const existing = await AsyncStorage.getItem(storageKey);
      const pending = existing ? JSON.parse(existing) as { signature: string; requestKey: string } : null;
      const requestKey = pending?.signature === signature ? pending.requestKey : randomUUID();
      await AsyncStorage.setItem(storageKey, JSON.stringify({ signature, requestKey }));
      const order = await request<Order>('/orders', { method: 'POST', body: { ...payload, requestKey } });
      await AsyncStorage.removeItem(storageKey).catch(() => undefined);
      await refreshCart();
      router.replace({ pathname: '/pedidos/[id]', params: { id: order.id } });
    } catch (error) {
      setCheckoutError((error as Error).message);
      if (error instanceof ApiError && error.status === 409) {
        await refreshCart();
        setAttempt((value) => value + 1);
      }
    } finally {
      checkoutLock.current = false;
      setSubmitting(false);
      finish();
    }
  }

  return <Screen footer={<Footer />}>
    <Head><title>Carrinho | ElectroStore</title></Head>
    <Frame style={styles.frame}>
      <RouteAction href="/produtos" label="Continuar comprando" icon="chevron-back" compact variant="quiet" style={{ alignSelf: 'flex-start' }} />
      <Title>Meu carrinho</Title>
      {!ready && <Loading />}
      {cartError && <State title="Carrinho indisponível" description={cartError} retry={refreshCart} />}
      {mergePending && <View style={styles.warning}>
        <Copy>Os produtos deste dispositivo aguardam sincronização com a sua conta.</Copy>
        <Action label="Sincronizar carrinho" variant="secondary" onPress={retryMerge} compact disabled={busy || submitting} />
      </View>}
      {ready && !cartError && !cart.items.length && <State title="Seu carrinho está vazio"
        description="Explore o catálogo e adicione os produtos que quiser comprar." icon="cart-outline">
        <RouteAction href="/produtos" label="Explorar produtos" iconAfter="arrow-forward" />
      </State>}
      {cart.items.length > 0 && <View style={[styles.layout, desktop && { flexDirection: 'row' }]}>
        <View style={styles.lines}>
          {cart.items.map((item) => <View key={item.product.id} style={styles.line}>
            <Photo source={{ uri: assetUrl(item.product.images[0]) }} style={styles.photo} resizeMode="contain" accessible={false} />
            <View style={{ flex: 1, gap: 3, minWidth: 100 }}>
              <RouteAction href={{ pathname: '/produtos/[slug]', params: { slug: item.product.slug } }}
                label={item.product.name} variant="quiet" compact style={styles.productLink} />
              <Copy>{money(item.product.price)} por unidade</Copy>
              {!item.available && <ErrorText>Quantidade indisponível. Ajuste ou remova o item.</ErrorText>}
            </View>
            <Quantity value={item.quantity} max={Math.min(99, item.product.stock)} disabled={busy || submitting || !!restoring} name={item.product.name}
              style={{ alignSelf: 'center' }}
              change={(value) => {
                setCheckoutError('');
                void changeQuantity(item.product, Math.min(value, item.product.stock || 1));
              }} />
            <Copy style={styles.linePrice}>{money(item.quantity * item.product.price)}</Copy>
            <Action icon="trash-outline" variant="quiet" compact accessibilityLabel={'Remover ' + item.product.name}
              disabled={busy || submitting || !!restoring || !removed.loaded} onPress={async () => {
                setCheckoutError('');
                if (await changeQuantity(item.product, 0)) {
                  saveRemoved([removedSnapshot(item), ...removed.items.filter(({ id }) => id !== item.product.id)]);
                  notify(null);
                }
              }} />
          </View>)}
        </View>
        <View style={[styles.summary, desktop ? { width: 356 } : { width: '100%' }]}>
          <Title style={styles.heading}>Resumo do pedido</Title>
          <View style={styles.row}><Copy>Subtotal</Copy><Copy>{money(cart.subtotal)}</Copy></View>
          <View style={styles.row}><Copy>Frete</Copy><Copy>{totals ? (totals.shipping ? money(totals.shipping) : 'Grátis') : 'A calcular'}</Copy></View>
          {totals && totals.discount > 0 && <View style={styles.row}>
            <Copy>Desconto · {coupon}</Copy><Copy style={{ color: color.success }}>−{money(totals.discount)}</Copy>
          </View>}
          {user ? <>
            <View style={styles.coupon}>
              <Field label="Cupom de desconto" placeholder="Ex. VOLTS10" value={couponInput} autoCapitalize="characters" maxLength={24}
                onChangeText={setCouponInput} container={{ flex: 1 }} editable={!submitting} />
              <Action label="Aplicar" variant="secondary" disabled={!available || submitting} onPress={() => {
                setCheckoutError(''); setCoupon(couponInput.trim().toUpperCase()); setAttempt((value) => value + 1);
              }} />
            </View>
            {!!coupon && <Action label="Remover cupom" variant="quiet" compact disabled={submitting}
              onPress={() => { setCoupon(''); setCouponInput(''); setCheckoutError(''); }} />}
            <Copy>Entrega em {user.address.city} – {user.address.state} · CEP {user.address.postalCode}</Copy>
            <RouteAction href="/conta" label="Editar endereço" variant="quiet" compact
              disabled={submitting} style={{ alignSelf: 'flex-start' }} />
            <Copy style={styles.label}>Pagamento simulado</Copy>
            <View style={styles.methods}>
              <Action label="Pix" icon="qr-code-outline" variant={method === 'pix' ? 'primary' : 'secondary'} compact
                disabled={submitting} accessibilityState={{ selected: method === 'pix' }} onPress={() => setMethod('pix')} />
              <Action label="Cartão" icon="card-outline" variant={method === 'card' ? 'primary' : 'secondary'} compact
                disabled={submitting} accessibilityState={{ selected: method === 'card' }} onPress={() => setMethod('card')} />
            </View>
            {quoteKey && !current && <Copy accessibilityLiveRegion="polite">Calculando o total…</Copy>}
            {current?.error && <ErrorText>{current.error}</ErrorText>}
            {!!checkoutError && <ErrorText>{checkoutError}</ErrorText>}
            {totals && <View style={[styles.row, styles.total]}>
              <Copy style={styles.label}>Total</Copy><Copy style={styles.amount}>{money(totals.total)}</Copy>
            </View>}
            <Action label={submitting ? 'Confirmando…' : 'Confirmar pedido'} iconAfter="arrow-forward"
              disabled={!totals || busy || submitting || mergePending || !!restoring} onPress={checkout} />
          </> : <>
            <Copy>Entre para usar cupons, calcular o frete e confirmar o pedido.</Copy>
            <RouteAction href="/entrar?next=carrinho" label="Entrar para finalizar" iconAfter="arrow-forward" />
            <RouteAction href="/cadastro?next=carrinho" label="Criar conta" variant="secondary" />
          </>}
        </View>
      </View>}
      {ready && <RemovedItems items={removed.items.filter(({ id }) => !activeIds.has(id))}
        disabled={busy || submitting || !!restoring} restoring={restoring} restore={restoreItem} />}
    </Frame>
  </Screen>;
}

const styles = StyleSheet.create({
  frame: { paddingTop: 22, gap: 16 },
  layout: { gap: 16, alignItems: 'flex-start' },
  lines: { width: '100%', flex: 1, gap: 8, minWidth: 0 },
  line: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10, padding: 10,
    backgroundColor: color.surface, borderWidth: 1, borderColor: color.border, borderRadius: 10 },
  photo: { width: 79, height: 72, borderRadius: 7, backgroundColor: color.panel },
  productLink: { justifyContent: 'flex-start', paddingHorizontal: 0, alignSelf: 'flex-start' },
  linePrice: { color: color.text, fontFamily: font.bold },
  summary: { borderWidth: 1, borderColor: color.border, borderRadius: 12, padding: 14, gap: 11, backgroundColor: color.surface },
  heading: { fontSize: 25, lineHeight: 30, marginBottom: 3 },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: 8, alignItems: 'center' },
  coupon: { flexDirection: 'row', alignItems: 'flex-end', gap: 7, borderTopWidth: 1, borderColor: color.border, paddingTop: 8 },
  methods: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  label: { fontFamily: font.bold, color: color.text },
  total: { borderTopWidth: 1, borderColor: color.border, paddingTop: 12 },
  amount: { fontSize: 23, lineHeight: 30, fontFamily: font.space, color: color.bright },
  warning: { alignSelf: 'flex-start', alignItems: 'flex-start', gap: 6, borderColor: color.border, borderWidth: 1, borderRadius: 8, padding: 10 },
});
