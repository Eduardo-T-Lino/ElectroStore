import Head from 'expo-router/head';
import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { ApiError } from '@/api/client';
import { useStore } from '@/store/session';
import { Footer } from '@/ui/chrome';
import { Action, Copy, ErrorText, Field, Frame, Icon, RouteAction, Screen, Title } from '@/ui/components';
import { color, font, useLayout } from '@/ui/theme';
import { AddressFields, initialAddress, validateAddress } from './AddressFields';

export function AuthScreen({ create = false }: { create?: boolean }) {
  const router = useRouter();
  const { next, product } = useLocalSearchParams<{ next?: string; product?: string }>();
  const { desktop, tablet, width } = useLayout();
  const { register, signIn, ready, user } = useStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [username, setUsername] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState(initialAddress);
  const [fields, setFields] = useState<Record<string, string[]>>({});
  const [message, setMessage] = useState('');
  const [pending, setPending] = useState(false);
  // Os parâmetros preservam o ponto de retorno depois de entrar ou criar uma conta.
  const productSlug = typeof product === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(product) && product.length <= 100 ? product : '';
  const destination: Href = next === 'carrinho' ? '/carrinho' : productSlug
    ? { pathname: '/produtos/[slug]', params: { slug: productSlug } } : '/conta';
  const title = create ? 'Crie sua conta' : 'Acesse sua conta';
  const artwork = create ? require('../../assets/cadastro-setup.webp') : require('../../assets/conta-setup.webp');

  function clear(key: string) {
    setFields((old) => ({ ...old, [key]: [] }));
    setMessage('');
  }

  async function submit() {
    if (pending) return;
    // A validação local dá feedback imediato. Os erros da API também aparecem nos próprios campos.
    const errors: Record<string, string[]> = create ? validateAddress(address) : {};
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) errors.email = ['Digite um e-mail válido.'];
    if (!password || (create && password.length < 10)) errors.password = [create ? 'Use pelo menos 10 caracteres.' : 'Digite sua senha.'];
    if (create && !/^[\p{L}\p{N}._-]{3,30}$/u.test(username.trim())) errors.username = ['Use 3 a 30 letras, números ou símbolos . _ -.'];
    if (create && phone.replace(/\D/g, '').length < 10) errors.phone = ['Inclua o DDD.'];
    setFields(errors);
    if (Object.keys(errors).length) {
      setMessage('Revise os campos destacados.');
      return;
    }
    setPending(true);
    setMessage('');
    try {
      if (create) await register({ email, password, username, phone, address });
      else await signIn({ email, password });
      if (destination === '/carrinho') router.dismissTo(destination);
      else router.replace(destination);
    } catch (error) {
      if (error instanceof ApiError) setFields(error.fields);
      setMessage((error as Error).message);
    } finally {
      setPending(false);
    }
  }

  return <Screen footer={<Footer />}>
    <Head><title>{title} | ElectroStore</title></Head>
    <Frame style={styles.frame}>
      <View testID="auth-card" style={[styles.split, desktop && styles.splitDesktop]}>
        <View style={[styles.visual, desktop ? styles.visualDesktop : styles.visualMobile, width < 370 && { height: 246 }]}>
          <Image source={artwork} style={styles.backdrop} resizeMode="cover" accessible={false} />
          <LinearGradient colors={['#110e0bf5', '#110e0baf', '#110e0b12']} locations={[0, 0.47, 1]} style={StyleSheet.absoluteFill} />
          <View style={styles.visualCopy}>
            <Icon name="flash" tint={color.bright} size={24} />
            <Copy style={[styles.visualHeading, !desktop && styles.visualTitle]}>
              {create ? 'Monte seu próximo setup.' : 'Fique à vontade.'}
            </Copy>
            <Copy style={{ color: color.text }}>{create
              ? 'Crie sua conta para salvar seus produtos no carrinho e acompanhar as entregas.'
              : 'Salve seu carrinho e acompanhe seus pedidos em um só lugar.'}</Copy>
          </View>
        </View>
        <View style={[styles.form, tablet ? styles.formTwoColumns : styles.formOneColumn]}>
          <View style={styles.tabs}>
            <RouteAction label="Entrar" variant={create ? 'secondary' : 'primary'} aria-current={create ? undefined : 'page'}
              href={{ pathname: '/entrar', params: { next: next ?? '', product: productSlug } }} style={{ flex: 1 }} />
            <RouteAction label="Criar conta" variant={create ? 'primary' : 'secondary'} aria-current={create ? 'page' : undefined}
              href={{ pathname: '/cadastro', params: { next: next ?? '', product: productSlug } }} style={{ flex: 1 }} />
          </View>
          <Title style={{ fontSize: 32, lineHeight: 37 }}>{title}</Title>
          {user ? <>
            <Copy>Você está conectado como {user.username}.</Copy>
            <RouteAction label={destination === '/carrinho' ? 'Voltar ao carrinho' : productSlug ? 'Voltar ao produto' : 'Acessar minha conta'} href={destination} />
          </> : <>
            <Field label="E-mail" value={email} onChangeText={(text) => { setEmail(text); clear('email'); }}
              placeholder="voce@exemplo.com" keyboardType="email-address" autoCapitalize="none" autoComplete="email"
              editable={!pending} error={fields.email?.[0]} maxLength={254} />
            {create && <View style={styles.group}>
              <Field label="Nome de usuário" value={username} placeholder="seu.usuario" autoCapitalize="none" autoComplete="username"
                onChangeText={(text) => { setUsername(text); clear('username'); }} editable={!pending} error={fields.username?.[0]} maxLength={30} />
              <Field label="Telefone com DDD" value={phone} placeholder="(11) 99999-9999" keyboardType="phone-pad"
                onChangeText={(text) => { setPhone(text); clear('phone'); }} editable={!pending} error={fields.phone?.[0]} maxLength={22} />
            </View>}
            <View style={styles.password}>
              <Field label="Senha" value={password} placeholder={create ? 'Mínimo de 10 caracteres' : 'Digite sua senha'}
                secureTextEntry={!visible} autoCapitalize="none" autoComplete={create ? 'new-password' : 'current-password'}
                onChangeText={(text) => { setPassword(text); clear('password'); }} editable={!pending} maxLength={128}
                error={fields.password?.[0]} container={{ flex: 1 }} onSubmitEditing={create ? undefined : submit} />
              <Action icon={visible ? 'eye-off-outline' : 'eye-outline'} accessibilityLabel={visible ? 'Ocultar senha' : 'Mostrar senha'}
                variant="secondary" onPress={() => setVisible(!visible)} style={{ marginTop: 28 }} />
            </View>
            {create && <><Copy style={styles.subtitle}>Endereço de entrega</Copy>
              <AddressFields value={address} change={(updated, key) => { setAddress(updated); clear(key); }} errors={fields} disabled={pending} />
            </>}
            {!!message && <ErrorText>{message}</ErrorText>}
            <Action label={pending ? 'Aguarde…' : create ? 'Criar minha conta' : 'Entrar'} iconAfter="arrow-forward"
              disabled={!ready || pending} onPress={submit} />
          </>}
        </View>
      </View>
    </Frame>
  </Screen>;
}

const styles = StyleSheet.create({
  frame: { paddingTop: 25 },
  split: { borderWidth: 1, borderColor: color.border, backgroundColor: color.surface, overflow: 'hidden', borderRadius: 16 },
  splitDesktop: { flexDirection: 'row' },
  visual: { backgroundColor: '#110e0b', overflow: 'hidden' },
  visualDesktop: { flex: 0.78, minHeight: 458 },
  visualMobile: { height: 204 },
  backdrop: { position: 'absolute', inset: 0, width: '100%', height: '100%' },
  visualCopy: { gap: 8, padding: 22, maxWidth: 380 },
  visualHeading: { fontFamily: font.space, color: color.text, fontSize: 36, lineHeight: 43, letterSpacing: -0.9 },
  visualTitle: { fontSize: 28, lineHeight: 33 },
  form: { flex: 1, minWidth: 0, gap: 13, padding: 22 },
  // Os dois modos reservam a altura do cadastro normal. Erros e fontes ampliadas podem aumentar a área.
  formTwoColumns: { minHeight: 1050 },
  formOneColumn: { minHeight: 1310 },
  tabs: { flexDirection: 'row', gap: 7, marginBottom: 6 },
  group: { gap: 10 },
  password: { flexDirection: 'row', alignItems: 'flex-start', gap: 7 },
  subtitle: { fontFamily: font.bold, color: color.text, borderTopWidth: 1, borderColor: color.border, paddingTop: 13 },
});
