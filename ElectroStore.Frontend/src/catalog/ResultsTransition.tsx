import { useEffect, useLayoutEffect, useRef, useState, type PropsWithChildren } from 'react';
import { Animated, Easing, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import type { ProductPage } from '@/api/types';
import { useReducedMotion } from '@/ui/motion';

export function ResultsTransition({ data, children }: PropsWithChildren<{ data?: ProductPage }>) {
  const reduced = useReducedMotion();
  const height = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(1)).current;
  const measuredHeight = useRef<number | undefined>(undefined);
  const [measured, setMeasured] = useState(false);

  useLayoutEffect(() => {
    if (reduced || !data) {
      opacity.setValue(1);
      return;
    }
    opacity.setValue(0.72);
    const reveal = Animated.timing(opacity, {
      toValue: 1, duration: 290, easing: Easing.out(Easing.cubic), useNativeDriver: true,
    });
    reveal.start();
    return () => reveal.stop();
  }, [data, opacity, reduced]);

  useEffect(() => () => height.stopAnimation(), [height]);
  useEffect(() => {
    if (reduced && measuredHeight.current !== undefined) height.setValue(measuredHeight.current);
  }, [height, reduced]);

  function measure(event: LayoutChangeEvent) {
    const nextHeight = event.nativeEvent.layout.height;
    const previous = measuredHeight.current;
    if (previous !== undefined && Math.abs(previous - nextHeight) < 0.5) return;
    measuredHeight.current = nextHeight;
    if (previous === undefined || reduced) {
      height.setValue(nextHeight);
      setMeasured(true);
      return;
    }
    // A altura anterior segura o lugar da grade enquanto a próxima entra, inclusive se tiver menos linhas.
    Animated.timing(height, {
      toValue: nextHeight, duration: 320, easing: Easing.out(Easing.cubic), useNativeDriver: false,
    }).start();
  }

  return <Animated.View testID="product-results" style={[styles.clip, measured && !reduced && { height }]}>
    <View onLayout={measure} style={styles.measure}>
      <Animated.View style={[styles.results, { opacity }]}>{children}</Animated.View>
    </View>
  </Animated.View>;
}

const styles = StyleSheet.create({
  // A folga mantém o anel de foco visível na borda externa da grade e dos paginadores.
  clip: { margin: -4, overflow: 'hidden' },
  measure: { padding: 4 },
  results: { gap: 15 },
});
