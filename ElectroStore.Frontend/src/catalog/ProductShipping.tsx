import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useQuery } from '@/api/client';
import type { ShippingQuote } from '@/api/types';
import { Action, Copy, ErrorText, Field, Icon } from '@/ui/components';
import { color, font, money } from '@/ui/theme';

export function ProductShipping({ slug, quantity, initialCep }: { slug: string; quantity: number; initialCep: string }) {
  const [cep, setCep] = useState(initialCep);
  const [submitted, setSubmitted] = useState('');
  const [error, setError] = useState('');
  const query = useQuery<ShippingQuote>(submitted
    ? '/products/' + encodeURIComponent(slug) + '/shipping?' + new URLSearchParams({ postalCode: submitted, quantity: String(quantity) })
    : null);

  function calculate() {
    if (!/^[0-9]{5}-?[0-9]{3}$/.test(cep.trim())) {
      setError('Informe um CEP com oito dígitos.');
      return;
    }
    setError('');
    if (submitted === cep.trim()) query.retry();
    else setSubmitted(cep.trim());
  }

  return <View style={styles.section}>
    <View style={styles.title}><Icon name="car-outline" tint={color.gold} /><Copy style={styles.label}>Calcular frete</Copy></View>
    <Field label="CEP de entrega" placeholder="00000-000" autoComplete="postal-code" keyboardType="number-pad"
      maxLength={9} value={cep} error={error || undefined} onSubmitEditing={calculate} onChangeText={(value) => {
        setCep(value.replace(/[^0-9-]/g, ''));
        setError('');
        setSubmitted('');
      }} />
    <Action variant="secondary" compact icon="arrow-forward" label={query.loading ? 'Calculando…' : 'Consultar frete'}
      disabled={query.loading} onPress={calculate} />
    {query.error && <ErrorText>{query.error}</ErrorText>}
    {query.data && <View accessibilityLiveRegion="polite" style={styles.result}>
      <Copy style={styles.label}>{query.data.shipping === 0 ? 'Frete grátis' : money(query.data.shipping)} para {query.data.quantity}
        {query.data.quantity === 1 ? ' unidade' : ' unidades'}</Copy>
      <Copy>Simulação para o Brasil. O frete final considera o carrinho completo.</Copy>
    </View>}
  </View>;
}

const styles = StyleSheet.create({
  section: { borderTopWidth: 1, borderColor: color.border, paddingTop: 14, gap: 9 },
  title: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  label: { color: color.text, fontFamily: font.bold },
  result: { padding: 10, borderWidth: 1, borderRadius: 7, borderColor: '#5a4629', backgroundColor: '#231c13' },
});
