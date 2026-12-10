import { StyleSheet, View } from 'react-native';
import type { Address } from '@/api/types';
import { Field } from '@/ui/components';
import { useLayout } from '@/ui/theme';

export const initialAddress: Address = { postalCode: '', city: '', state: '', country: 'Brasil', street: '', number: '', complement: '', neighborhood: '' };

const fields = [
  { key: 'postalCode', label: 'CEP', placeholder: '00000-000', max: 9 },
  { key: 'city', label: 'Cidade', placeholder: 'São Paulo', max: 100 },
  { key: 'state', label: 'Estado', placeholder: 'SP', max: 100 },
  { key: 'country', label: 'País', placeholder: 'Brasil', max: 100 },
  { key: 'street', label: 'Rua, avenida ou travessa', placeholder: 'Rua das Tecnologias', max: 160 },
  { key: 'number', label: 'Número do endereço', placeholder: '123', max: 24 },
  { key: 'neighborhood', label: 'Bairro', placeholder: 'Centro', max: 100 },
  { key: 'complement', label: 'Complemento (opcional)', placeholder: 'Apartamento, bloco ou sala', max: 100 },
] as const;

export function validateAddress(address: Address): Record<string, string[]> {
  const problems: Record<string, string[]> = {};
  for (const field of fields) {
    if (field.key !== 'complement' && !address[field.key]?.trim()) problems[field.key] = ['Preencha este campo.'];
  }
  if (address.postalCode.replace(/\D/g, '').length !== 8) problems.postalCode = ['Digite um CEP com 8 dígitos.'];
  return problems;
}

export function AddressFields({ value, change, errors, disabled }: {
  value: Address; change: (address: Address, key: keyof Address) => void; errors: Record<string, string[]>; disabled?: boolean;
}) {
  const { tablet } = useLayout();
  return <View style={styles.address}>
    {fields.map(({ key, label, placeholder, max }) => <Field key={key} label={label} value={value[key] ?? ''}
      placeholder={placeholder} maxLength={max} editable={!disabled} keyboardType={key === 'postalCode' ? 'number-pad' : 'default'}
      onChangeText={(text) => change({ ...value, [key]: text }, key)} error={errors[key]?.[0]}
      container={{ width: tablet && key !== 'street' ? '48%' : '100%' }} />)}
  </View>;
}

const styles = StyleSheet.create({ address: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 10 } });
