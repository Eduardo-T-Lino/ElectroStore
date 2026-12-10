import Ionicons from '@expo/vector-icons/Ionicons';
import { Link, type Href } from 'expo-router';
import { forwardRef, useState, type ComponentProps, type PropsWithChildren } from 'react';
import {
  Image, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View,
  type ImageProps, type PressableProps, type StyleProp, type TextInputProps, type TextProps, type ViewStyle,
} from 'react-native';
import { Ambient } from './Ambient';
import { color, font, useCatalogColumns, useLayout } from './theme';

export type IconName = ComponentProps<typeof Ionicons>['name'];
export function Icon({ name, size = 20, tint = color.muted }: { name: IconName; size?: number; tint?: string }) {
  return <Ionicons name={name} color={tint} size={size} accessible={false} />;
}

type ActionProps = Omit<PressableProps, 'children' | 'style'> & {
  label?: string;
  icon?: IconName;
  iconAfter?: IconName;
  variant?: 'primary' | 'secondary' | 'quiet';
  compact?: boolean;
  momentary?: boolean;
  style?: StyleProp<ViewStyle>;
};

export const Action = forwardRef<View, ActionProps>(function Action({
  label, icon, iconAfter, variant = 'primary', compact, momentary = false, style, disabled, ...props
}, ref) {
  const [hover, setHover] = useState(false);
  const [focus, setFocus] = useState(false);
  const primary = variant === 'primary';
  const secondary = variant === 'secondary';
  const tint = primary ? color.ink : color.text;
  return <Pressable ref={ref} accessibilityRole="button" accessibilityLabel={label} {...props}
    {...(Platform.OS === 'web' && { dataSet: { storeAction: '', ...(momentary && { storeMomentary: '' }) } })}
    disabled={disabled} onHoverIn={(event) => { setHover(true); props.onHoverIn?.(event); }}
    onHoverOut={(event) => { setHover(false); props.onHoverOut?.(event); }}
    onFocus={(event) => { setFocus(true); props.onFocus?.(event); }}
    onBlur={(event) => { setFocus(false); props.onBlur?.(event); }}
    style={({ pressed }) => [
      styles.action,
      { minHeight: compact ? 44 : 48, paddingHorizontal: label ? (compact ? 13 : 18) : 11,
        backgroundColor: primary ? color.gold : 'transparent',
        borderColor: primary ? color.gold : secondary ? color.border : 'transparent',
        opacity: disabled ? 0.48 : pressed ? 0.85 : 1 },
      style,
      !disabled && (momentary ? pressed : hover || (Platform.OS !== 'web' && focus)) && { borderColor: color.bright },
    ]}>
    {icon && <Icon name={icon} tint={tint} size={compact ? 17 : 20} />}
    {label && <Text style={[styles.actionLabel, { color: tint }]}>{label}</Text>}
    {iconAfter && <Icon name={iconAfter} tint={tint} size={18} />}
  </Pressable>;
});

export function RouteAction({ href, style, disabled, ...props }: ActionProps & { href: Href }) {
  if (disabled) return <Action {...props} style={style} disabled />;
  return <Link href={href} asChild><Action {...props} style={StyleSheet.flatten(style)} accessibilityRole="link" /></Link>;
}

export function Copy({ children, style, ...props }: TextProps) {
  return <Text style={[styles.copy, style]} {...props}>{children}</Text>;
}

export function Title({ children, style, level = 1, ...props }: TextProps & { level?: 1 | 2 | 3 }) {
  return <Text accessibilityRole="header" {...(Platform.OS === 'web' && { 'aria-level': level })}
    style={[styles.title, style]} {...props}>{children}</Text>;
}

export function Frame({ children, style, maxWidth = 1312 }: PropsWithChildren<{ style?: StyleProp<ViewStyle>; maxWidth?: number }>) {
  const { padding, width } = useLayout();
  const outerMargin = Math.max(0, (width - maxWidth) / 2);
  // A margem da janela já cria espaço para o menu em telas largas. Completamos essa folga nas menores.
  const left = Platform.OS === 'web' ? Math.max(padding, 74 - outerMargin) : padding;
  return <View style={[styles.frame, { maxWidth, paddingLeft: left, paddingRight: padding }, style]}>{children}</View>;
}

export function Screen({ children, footer, preserveScroll, steadyScrollbar }: PropsWithChildren<{
  footer?: React.ReactNode; preserveScroll?: boolean; steadyScrollbar?: boolean;
}>) {
  return <View style={styles.screen}>
    <Ambient />
    <ScrollView style={styles.scroll} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.scrollContent}
      persistentScrollbar={steadyScrollbar} {...(Platform.OS === 'web' && { dataSet: {
        storeScroll: '', ...(preserveScroll && { storePreserveScroll: '' }), ...(steadyScrollbar && { storeSteadyScroll: '' }),
      } })}>
      <View role="main" style={styles.body}>{children}</View>{footer}
    </ScrollView>
  </View>;
}

export function Loading({ label = 'Carregando…', layout = 'rows' }: { label?: string; layout?: 'rows' | 'grid' | 'detail' }) {
  const { desktop } = useLayout();
  const { columns, gap } = useCatalogColumns();
  const blocks = <><View style={[styles.bone, { width: '78%', height: 18 }]} />
    <View style={[styles.bone, { width: '48%', height: 13 }]} />
    <View style={[styles.bone, { width: '100%', height: 35 }]} /></>;
  return <View accessibilityRole="progressbar" accessibilityState={{ busy: true }} accessibilityLabel={label} style={{ gap: 9 }}>
    <Copy accessibilityLiveRegion="polite">{label}</Copy>
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden
      {...(Platform.OS === 'web' && { dataSet: { skeleton: '' } })}
      style={[styles.skeleton, layout === 'grid' && { flexDirection: 'row', gap },
        layout === 'detail' && desktop && { flexDirection: 'row' }]}>
      {layout === 'rows' ? blocks : Array.from({ length: layout === 'grid' ? columns : 2 }, (_, index) =>
        <View key={index} style={[styles.skeletonCard, (layout === 'grid' || desktop) && { flex: 1, minWidth: 0 }]}>
          {(layout === 'grid' || index === 0) && <View style={[styles.bone, { aspectRatio: layout === 'grid' ? 1.69 : 2.1 }]} />}
          {blocks}
        </View>)}
    </View>
  </View>;
}

export function State({ title, description, retry, icon = 'information-circle-outline', children }: PropsWithChildren<{
  title: string; description: string; retry?: () => void; icon?: IconName;
}>) {
  return <View style={styles.state}>
    <Icon name={icon} tint={color.gold} size={31} />
    <Title style={{ fontSize: 24, lineHeight: 30, textAlign: 'center' }}>{title}</Title>
    <Copy style={{ textAlign: 'center' }}>{description}</Copy>
    {retry && <Action label="Tentar novamente" variant="secondary" onPress={retry} />}
    {children}
  </View>;
}

export function Field({ label, error, container, style, ...props }: TextInputProps & {
  label: string; error?: string; container?: StyleProp<ViewStyle>;
}) {
  const [focused, setFocused] = useState(false);
  return <View style={[styles.field, container]}>
    <Copy style={styles.fieldLabel}>{label}</Copy>
    <TextInput accessibilityLabel={label} placeholderTextColor={color.dim} selectionColor={color.gold} {...props}
      onFocus={(event) => { setFocused(true); props.onFocus?.(event); }}
      onBlur={(event) => { setFocused(false); props.onBlur?.(event); }}
      style={[styles.input, focused && styles.inputFocused, error && { borderColor: color.error }, style]} />
    {error && <Copy accessibilityLiveRegion="polite" style={styles.error}>{error}</Copy>}
  </View>;
}

export function Photo({ onError, ...props }: ImageProps) {
  const [broken, setBroken] = useState(false);
  return broken ? <View style={[props.style as StyleProp<ViewStyle>, styles.photoFallback]}>
    <Icon name="image-outline" size={28} />
    <Copy>Imagem indisponível</Copy>
  </View> : <Image {...props} onError={(event) => { setBroken(true); onError?.(event); }} />;
}

export function ErrorText({ children }: PropsWithChildren) {
  return <Text accessibilityRole="alert" style={styles.error}>{children}</Text>;
}

const styles = StyleSheet.create({
  action: { minWidth: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderWidth: 1, borderRadius: 9 },
  actionLabel: { fontFamily: font.bold, fontSize: 13, lineHeight: 18, textAlign: 'center', flexShrink: 1 },
  copy: { color: color.muted, fontFamily: font.body, fontSize: 14, lineHeight: 22 },
  title: { fontFamily: font.space, color: color.text, fontSize: 36, lineHeight: 43, letterSpacing: -0.9 },
  frame: { width: '100%', alignSelf: 'center' },
  screen: { flex: 1, backgroundColor: color.background },
  scroll: { flex: 1 },
  scrollContent: { flexGrow: 1 },
  body: { flex: 1 },
  skeleton: { gap: 12 },
  skeletonCard: { backgroundColor: color.surface, borderWidth: 1, borderColor: color.border, borderRadius: 12, padding: 12, gap: 9 },
  bone: { borderRadius: 7, backgroundColor: color.elevated },
  state: { alignItems: 'center', justifyContent: 'center', padding: 32, minHeight: 190, gap: 12 },
  field: { gap: 6, minWidth: 0 },
  fieldLabel: { fontFamily: font.medium, color: color.text, fontSize: 13 },
  input: { minHeight: 46, paddingHorizontal: 13, paddingVertical: 10, color: color.text, backgroundColor: color.background,
    borderWidth: 1, borderRadius: 8, borderColor: color.border, fontFamily: font.body, fontSize: 15 },
  inputFocused: { borderColor: color.gold },
  error: { color: color.error, fontFamily: font.medium, fontSize: 13, lineHeight: 19 },
  photoFallback: { alignItems: 'center', justifyContent: 'center', gap: 9, backgroundColor: color.panel },
});
