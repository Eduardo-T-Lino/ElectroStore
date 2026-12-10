import Head from 'expo-router/head';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { AddressFields, validateAddress } from '@/account/AddressFields';
import { ApiError, request, useQuery } from '@/api/client';
import type { Address, Order, User } from '@/api/types';
import { useStore } from '@/store/session';
import { Footer } from '@/ui/chrome';
import { Action, Copy, ErrorText, Frame, Loading, RouteAction, Screen, State, Title } from '@/ui/components';
import { color, font, money, useLayout } from '@/ui/theme';

export default function Account() {
  const { user, ready } = useStore();
  return <Screen footer={<Footer />}>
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
  const { setUser, signOut } = useStore();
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

  return <View style={[styles.layout, desktop && { flexDirection: 'row' }]}>
    <View style={styles.panel}>
      <Title style={styles.heading}>Olá, {user.username}</Title>
      <Copy>{user.email}</Copy>
      <Copy>{user.phone}</Copy>
      <Title style={styles.heading}>Endereço de entrega</Title>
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
      <Title style={styles.heading}>Meus pedidos</Title>
      {orders.loading && <Loading label="Carregando pedidos…" />}
      {orders.error && <State title="Histórico indisponível" description={orders.error} retry={orders.retry} />}
      {orders.data?.length === 0 && <Copy>Você ainda não fez nenhum pedido.</Copy>}
      {orders.data?.map((order) => <View key={order.id} style={styles.order}>
        <View style={{ flex: 1 }}><Copy style={styles.orderCode}>#{order.id.slice(0, 8).toUpperCase()}</Copy>
          <Copy>{new Date(order.createdAt).toLocaleDateString('pt-BR')} · {money(order.total)}</Copy>
        </View>
        <RouteAction label="Ver pedido" href={{ pathname: '/pedidos/[id]', params: { id: order.id } }} compact variant="secondary" />
      </View>)}
    </View>
  </View>;
}

const styles = StyleSheet.create({
  layout: { gap: 14, alignItems: 'flex-start' },
  panel: { flex: 1, width: '100%', backgroundColor: color.surface, borderWidth: 1, borderColor: color.border, borderRadius: 13, padding: 18, gap: 9 },
  heading: { fontSize: 24, lineHeight: 29 },
  order: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', borderTopWidth: 1, borderColor: color.border, paddingTop: 9, gap: 6 },
  orderCode: { fontFamily: font.bold, color: color.text },
});
