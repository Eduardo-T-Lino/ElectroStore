import Head from 'expo-router/head';
import { useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useQuery } from '@/api/client';
import type { Order } from '@/api/types';
import { useStore } from '@/store/session';
import { Footer } from '@/ui/chrome';
import { Copy, Frame, Icon, Loading, RouteAction, Screen, State, Title } from '@/ui/components';
import { color, font, money } from '@/ui/theme';

export default function OrderPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user, ready } = useStore();
  const result = useQuery<Order>(id && user ? '/orders/' + encodeURIComponent(id) : null);
  const order = result.data;
  return <Screen footer={<Footer />}>
    <Head><title>Pedido | ElectroStore</title></Head>
    <Frame style={styles.frame}>
      <RouteAction href="/conta" label="Meus pedidos" icon="chevron-back" variant="quiet" compact style={{ alignSelf: 'flex-start' }} />
      {!ready || result.loading ? <Loading /> : !user ?
        <State title="Acesse sua conta" description="Entre para consultar seus pedidos."><RouteAction href="/entrar" label="Entrar" /></State> : null}
      {result.error && <State title="Pedido indisponível" description={result.error} retry={result.status === 404 ? undefined : result.retry} />}
      {order && <>
        <View style={styles.confirmed}><Icon name="checkmark-circle" tint={color.success} size={24} /><Copy style={styles.approved}>Pedido confirmado</Copy></View>
        <Title>Pedido #{order.id.slice(0, 8).toUpperCase()}</Title>
        <Copy>{new Date(order.createdAt).toLocaleString('pt-BR')}</Copy>
        <View style={styles.panel}>
          {order.lines.map((line) => <View key={line.productId} style={styles.row}>
            <Copy style={{ flex: 1 }}>{line.quantity} × {line.name}</Copy><Copy>{money(line.quantity * line.unitPrice)}</Copy>
          </View>)}
          <View style={styles.row}><Copy>Frete</Copy><Copy>{order.shipping ? money(order.shipping) : 'Grátis'}</Copy></View>
          {!!order.discount && <View style={styles.row}><Copy>Desconto</Copy><Copy>−{money(order.discount)}</Copy></View>}
          <View style={styles.row}><Copy>Total</Copy><Copy style={styles.total}>{money(order.total)}</Copy></View>
        </View>
        <View style={styles.panel}>
          <Copy style={styles.label}>Pagamento simulado aprovado</Copy>
          <Copy>{order.payment.method === 'pix' ? 'Pix' : 'Cartão'} · nenhuma cobrança efetuada.</Copy>
          <Copy style={styles.label}>Endereço de entrega</Copy>
          <Copy>{order.address.street}, {order.address.number}{order.address.complement ? ' · ' + order.address.complement : ''}</Copy>
          <Copy>{order.address.neighborhood}, {order.address.city} – {order.address.state} · {order.address.postalCode}</Copy>
        </View>
        <RouteAction label="Continuar comprando" href="/produtos" style={{ alignSelf: 'flex-start' }} iconAfter="arrow-forward" />
      </>}
    </Frame>
  </Screen>;
}

const styles = StyleSheet.create({
  frame: { maxWidth: 820, gap: 12, paddingTop: 24 },
  confirmed: { flexDirection: 'row', gap: 7, alignItems: 'center' },
  approved: { color: color.success, fontFamily: font.bold },
  panel: { backgroundColor: color.surface, borderColor: color.border, borderWidth: 1, borderRadius: 13, padding: 14, gap: 9 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  total: { fontSize: 23, lineHeight: 30, color: color.bright, fontFamily: font.space },
  label: { color: color.text, fontFamily: font.bold },
});
