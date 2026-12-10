import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { Action, Copy } from '@/ui/components';
import { color, font } from '@/ui/theme';

export function Quantity({ value, max, disabled, change, name, style }: {
  value: number; max: number; disabled?: boolean; change: (value: number) => void; name?: string; style?: StyleProp<ViewStyle>;
}) {
  const suffix = name ? ' de ' + name : '';
  return <View style={[styles.quantity, style]}>
    <Action variant="quiet" compact momentary icon="remove" accessibilityLabel={'Diminuir quantidade' + suffix}
      disabled={disabled || value <= 1} onPress={() => change(value - 1)} />
    <Copy style={styles.number} accessibilityLiveRegion="polite">{value}</Copy>
    <Action variant="quiet" compact momentary icon="add" accessibilityLabel={'Aumentar quantidade' + suffix}
      disabled={disabled || value >= max} onPress={() => change(value + 1)} />
  </View>;
}

const styles = StyleSheet.create({
  quantity: { flexDirection: 'row', borderRadius: 8, borderWidth: 1, borderColor: color.border, alignItems: 'center', alignSelf: 'flex-start' },
  number: { textAlign: 'center', minWidth: 24, color: color.text, fontFamily: font.bold },
});
