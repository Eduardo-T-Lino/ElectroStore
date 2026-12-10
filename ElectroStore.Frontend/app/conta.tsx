import Head from 'expo-router/head';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { AddressFields, validateAddress } from '@/account/AddressFields';
import { Recommendations } from '@/account/Recommendations';
import { ApiError, request, useQuery } from '@/api/client';
import type { Address, Order, User } from '@/api/types';
import { useStore } from '@/store/session';
import { Footer } from '@/ui/chrome';
import { Action, Copy, ErrorText, Frame, Icon, Loading, RouteAction, Screen, State, Title } from '@/ui/components';
import { color, font, money, useLayout } from '@/ui/theme';

export default function Account() {
  const { user, ready } = useStore();
  return <Screen footer={<Footer />} steadyScrollbar>
    <Head><title>Minha conta | ElectroStore</title></Head>
    <Frame style={{ paddingTop: 25, gap: 16 }}>
      <Title>Minha conta</Title>
      {!ready ? <Loading /> : user ? <Profile key={user.id} user={user} /> :
        <State title="Entre para ver sua conta" description="Seu endereço e o histórico de pedidos ficam aqui." icon="person-outline">
          <RouteAction href="/entrar" label="Entrar" /><RouteAction href="/cadastro" label="Criar conta" variant="secondary" />
        </State>}
    </Frame>
  </Screen>;
}

function Profile({ user }: { user: User }) {
  const router = useRouter();
  const { desktop } = useLayout();
  const { cart, setUser, signOut } = useStore();
  const orders = useQuery<Order[]>('/orders');
  const [address, setAddress] = useState(user.address);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [fields, setFields] = useState<Record<string, string[]>>({});
  const [editing, setEditing] = useState(false);

  async function updateAddress() {
    const errors = validateAddress(address);
    setFields(errors);
    if (Object.keys(errors).length) return;
    setSaving(true);
    setError('');
    try {
      const updated = await request<User>('/users/me/address', { method: 'PUT', body: address });
      setUser(updated);
      setAddress(updated.address);
      setEditing(false);
    } catch (failure) {
      if (failure instanceof ApiError) setFields(failure.fields);
      setError((failure as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return <View style={styles.profile}>
    <View style={styles.welcome}>
      <View style={styles.identity}>
        <View style={styles.avatar}><Icon name="person-outline" tint={color.bright} size={26} /></View>
        <View style={styles.contact}>
          <Title level={2} style={styles.greeting}>Olá, {user.username}</Title>
          <Copy>{user.email}</Copy>
          <Copy>{user.phone}</Copy>
        </View>
      </View>
      <RouteAction href="/carrinho" icon="cart-outline" label="Ver carrinho" variant="secondary" compact />
    </View>
    <View style={[styles.layout, desktop && styles.desktop]}>
      <View style={styles.panel}>
        <View style={styles.panelHeading}><Icon name="location-outline" tint={color.gold} />
          <Title level={2} style={styles.heading}>Endereço de entrega</Title></View>
        {editing ? <>
          <AddressFields value={address} change={setAddress} errors={fields} disabled={saving} />
          <Action label={saving ? 'Salvando…' : 'Salvar endereço'} disabled={saving} onPress={updateAddress} />
          <Action label="Cancelar" variant="quiet" disabled={saving} onPress={() => {
            setAddress(user.address); setEditing(false); setFields({}); setError('');
          }} />
        </> : <>
          <Copy>{user.address.street}, {user.address.number}{user.address.complement ? ' · ' + user.address.complement : ''}</Copy>
          <Copy>{user.address.neighborhood}, {user.address.city} – {user.address.state} · {user.address.postalCode}</Copy>
          <Action label="Editar endereço" variant="secondary" onPress={() => setEditing(true)} />
        </>}
        {!!error && <ErrorText>{error}</ErrorText>}
        <Action label="Sair da conta" variant="quiet" icon="log-out-outline" disabled={saving} onPress={async () => {
          setSaving(true);
          try { await signOut(); router.replace('/'); }
          catch (failure) { setError((failure as Error).message); setSaving(false); }
        }} />
      </View>
      <View style={styles.panel}>
        <View style={styles.panelHeading}><Icon name="receipt-outline" tint={color.gold} />
          <Title level={2} style={styles.heading}>Meus pedidos</Title></View>
        {orders.loading && <Loading label="Carregando pedidos…" />}
        {orders.error && <State title="Histórico indisponível" description={orders.error} retry={orders.retry} />}
        {orders.data?.length === 0 && <View style={styles.emptyOrders}>
          <Copy>Você ainda não fez nenhum pedido.</Copy>
          <RouteAction href="/produtos" label="Explorar catálogo" variant="secondary" compact style={styles.inline} />
        </View>}
        {orders.data?.map((order) => <View key={order.id} style={styles.order}>
          <View style={{ flex: 1 }}><Copy style={styles.orderCode}>#{order.id.slice(0, 8).toUpperCase()}</Copy>
            <Copy>{new Date(order.createdAt).toLocaleDateString('pt-BR')} · {money(order.total)}</Copy>
          </View>
          <RouteAction label="Ver pedido" href={{ pathname: '/pedidos/[id]', params: { id: order.id } }} compact variant="secondary" />
        </View>)}
      </View>
    </View>
    <Recommendations cart={cart.items} orders={orders.data ?? []} />
  </View>;
}

const styles = StyleSheet.create({
  profile: { gap: 25 },
  welcome: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 15,
    padding: 17, backgroundColor: color.surface, borderWidth: 1, borderColor: '#493a25', borderRadius: 13 },
  identity: { flexDirection: 'row', alignItems: 'center', gap: 12, flexShrink: 1 },
  avatar: { width: 52, height: 52, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: '#302616' },
  contact: { flexShrink: 1, minWidth: 0 },
  greeting: { fontSize: 27, lineHeight: 33 },
  layout: { gap: 14 },
  desktop: { flexDirection: 'row' },
  panel: { flex: 1, minWidth: 0, backgroundColor: color.surface, borderWidth: 1, borderColor: color.border, borderRadius: 13, padding: 18, gap: 10 },
  panelHeading: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  heading: { fontSize: 22, lineHeight: 28, flexShrink: 1 },
  order: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', borderTopWidth: 1, borderColor: color.border, paddingTop: 9, gap: 6 },
  orderCode: { fontFamily: font.bold, color: color.text },
  emptyOrders: { gap: 9 },
  inline: { alignSelf: 'flex-start' },
});
