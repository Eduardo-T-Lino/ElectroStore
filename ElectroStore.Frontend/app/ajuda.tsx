import Head from 'expo-router/head';
import { StyleSheet, View } from 'react-native';
import { Footer } from '@/ui/chrome';
import { Copy, Frame, RouteAction, Screen, Title } from '@/ui/components';
import { color, font } from '@/ui/theme';

const help = [
  { question: 'Como uso um cupom?', answer: 'Adicione um produto ao carrinho e entre na sua conta. Digite o código no campo de cupom e selecione Aplicar. O valor e as condições aparecem no resumo.' },
  { question: 'Como é calculado o frete?', answer: 'A entrega simulada usa o endereço da sua conta. O frete para o Brasil custa R$ 24,90 e fica grátis a partir de R$ 999 de subtotal de produtos.' },
  { question: 'Vou receber uma cobrança?', answer: 'Pix e cartão são simulados. Nenhum dado financeiro é solicitado.' },
  { question: 'Onde vejo meus pedidos?', answer: 'Entre em Minha conta e selecione Ver pedido para conferir o endereço, os itens, seus valores e o pagamento simulado.' },
];

export default function Help() {
  return <Screen footer={<Footer />}>
    <Head><title>Ajuda | ElectroStore</title></Head>
    <Frame style={styles.frame}>
      <Title>Ajuda com sua compra</Title>
      {help.map(({ question, answer }) => <View key={question} style={styles.card}>
        <Copy style={styles.question}>{question}</Copy><Copy>{answer}</Copy>
      </View>)}
      <RouteAction label="Minha conta" href="/conta" variant="secondary" style={{ alignSelf: 'flex-start' }} />
    </Frame>
  </Screen>;
}

const styles = StyleSheet.create({
  frame: { maxWidth: 805, gap: 12, paddingTop: 24 },
  card: { gap: 5, borderWidth: 1, borderColor: color.border, backgroundColor: color.surface, borderRadius: 10, padding: 14 },
  question: { color: color.text, fontFamily: font.bold },
});
