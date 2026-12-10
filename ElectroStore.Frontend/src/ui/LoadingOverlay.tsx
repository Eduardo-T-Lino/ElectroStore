import { BlurView } from 'expo-blur';
import { useEffect, useRef, useState, type PropsWithChildren } from 'react';
import { ActivityIndicator, Animated, Easing, StyleSheet, View } from 'react-native';
import { Copy, Icon } from './components';
import { useReducedMotion } from './motion';
import { color } from './theme';
import { useLoadingOverlay } from './useLoadingOverlay';

export function LoadingOverlay({ children, waiting }: PropsWithChildren<{ waiting?: boolean }>) {
  const visible = useLoadingOverlay(waiting);
  const reduced = useReducedMotion();
  const [mounted, setMounted] = useState(visible);
  const opacity = useRef(new Animated.Value(visible ? 1 : 0)).current;

  useEffect(() => {
    if (reduced) {
      opacity.setValue(visible ? 1 : 0);
      setMounted(visible);
      return;
    }
    if (visible) setMounted(true);
    const fade = Animated.timing(opacity, {
      toValue: visible ? 1 : 0, duration: visible ? 160 : 320, easing: Easing.out(Easing.cubic), useNativeDriver: true,
    });
    fade.start(({ finished }) => { if (finished && !visible) setMounted(false); });
    return () => fade.stop();
  }, [opacity, reduced, visible]);

  return <View style={styles.content}>
    <View style={styles.content} pointerEvents={visible ? 'none' : 'auto'} accessibilityElementsHidden={visible}
      importantForAccessibility={visible ? 'no-hide-descendants' : 'auto'}>{children}</View>
    {mounted && <Animated.View pointerEvents={visible ? 'auto' : 'none'} accessibilityElementsHidden={!visible}
      importantForAccessibility={visible ? 'auto' : 'no-hide-descendants'} style={[styles.layer, { opacity }]}>
      <BlurView tint="dark" intensity={40} experimentalBlurMethod="dimezisBlurView" style={styles.overlay}>
        <View accessibilityRole="progressbar" accessibilityLabel="Carregando" accessibilityViewIsModal={visible} style={styles.message}>
          {reduced ? <Icon name="time-outline" tint={color.bright} size={28} /> : <ActivityIndicator size="large" color={color.bright} />}
          <Copy style={{ color: color.text }}>Carregando…</Copy>
        </View>
      </BlurView>
    </Animated.View>}
  </View>;
}

const styles = StyleSheet.create({
  content: { flex: 1 },
  layer: { ...StyleSheet.absoluteFillObject, zIndex: 30 },
  overlay: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#09090b70' },
  message: { backgroundColor: color.surface, paddingVertical: 18, paddingHorizontal: 24, borderRadius: 12,
    borderWidth: 1, borderColor: color.border, alignItems: 'center', gap: 10 },
});
