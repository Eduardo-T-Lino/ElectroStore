import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { assetUrl } from '@/api/client';
import type { Product } from '@/api/types';
import { Action, Copy, Icon, RouteAction, Title } from '@/ui/components';
import { color, font, useLayout } from '@/ui/theme';

export const heroArtwork = require('../../assets/hero.webp');

export function Hero({ products = [] }: { products?: Product[] }) {
  const { tablet, desktop } = useLayout();
  const [focused, setFocused] = useState(false);
  useFocusEffect(useCallback(() => { setFocused(true); return () => setFocused(false); }, []));
  const [reduced, setReduced] = useState(true);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [index, setIndex] = useState(0);
  const opacity = useRef(new Animated.Value(1)).current;
  const product = index ? products[index - 1] : undefined;
  const slides = products.length + 1;

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduced).catch(() => undefined);
    const event = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    return () => event.remove();
  }, []);

  useEffect(() => {
    if (!focused || reduced || paused || hovered || slides <= 1) return;
    const timer = setInterval(() => setIndex((current) => (current + 1) % slides), 7800);
    return () => clearInterval(timer);
  }, [focused, reduced, paused, hovered, slides]);

  useEffect(() => {
    opacity.setValue(reduced ? 1 : 0);
    if (reduced) return;
    const animation = Animated.timing(opacity, { toValue: 1, duration: 430, easing: Easing.out(Easing.cubic), useNativeDriver: true });
    animation.start();
    return () => animation.stop();
  }, [index, opacity, reduced]);

  function select(next: number) {
    setIndex((next + slides) % slides);
    setPaused(true);
  }

  return <View style={[styles.hero, { minHeight: tablet ? 402 : 475 }]}>
    <Animated.View pointerEvents="none" style={[styles.artwork, { opacity },
      tablet ? { width: product ? '57%' : '70%', right: 0 } : { width: '100%', height: 300 }]}>
      <Image source={product ? { uri: assetUrl(product.images[0]) } : heroArtwork}
        style={styles.image} resizeMode={product ? 'contain' : 'cover'} accessible={false} />
      <LinearGradient style={StyleSheet.absoluteFill} colors={tablet
        ? ['#100e09', '#100e09aa', '#100e0900', '#100e0900'] : ['#100e0900', '#100e0933', '#100e09', '#100e09']}
        locations={tablet ? [0, 0.16, 0.46, 1] : [0, 0.48, 0.94, 1]}
        start={tablet ? { x: 0, y: 0 } : { x: 0, y: 0 }} end={tablet ? { x: 1, y: 0 } : { x: 0, y: 1 }} />
    </Animated.View>
    <View style={[styles.content, tablet ? { width: '53%', paddingLeft: desktop ? 52 : 28 } : styles.mobileContent]}>
      <View style={styles.eyebrow}><Icon name="flash" size={14} tint={color.bright} />
        <Text style={styles.eyebrowText}>{product ? 'EM DESTAQUE' : 'ELETRÔNICOS E GAMING'}</Text></View>
      {product ? <Title style={[styles.headline, { fontSize: desktop ? 52 : 36, lineHeight: desktop ? 55 : 39 }]}>{product.name}</Title>
        : <Title style={[styles.headline, { fontSize: desktop ? 64 : 38, lineHeight: desktop ? 64 : 41 }]}>
          O próximo nível{desktop ? '\n' : ' '}<Text style={{ color: color.bright }}>do seu setup.</Text>
        </Title>}
      <Copy style={styles.subtitle} numberOfLines={3}>{product ? product.description : 'Descubra PCs, periféricos e hardware para jogar, criar e trabalhar.'}</Copy>
      <View style={styles.heroActions}>
        <RouteAction href={product ? { pathname: '/produtos/[slug]', params: { slug: product.slug } } : '/produtos?offers=1'}
          label={product ? 'Ver produto' : 'Explorar ofertas'} iconAfter="arrow-forward" />
        {tablet && !product && <RouteAction href="/produtos" variant="secondary" label="Ver catálogo" />}
      </View>
    </View>
    {slides > 1 && <View style={[styles.controls, { left: desktop ? 46 : 16 }]}
      onPointerEnter={() => setHovered(true)} onPointerLeave={() => setHovered(false)}>
      <Action variant="quiet" compact icon="chevron-back" accessibilityLabel="Destaque anterior" onPress={() => select(index - 1)} />
      {Array.from({ length: slides }, (_, item) => <Pressable key={item} accessibilityRole="button"
        accessibilityLabel={'Exibir destaque ' + (item + 1)} accessibilityState={{ selected: index === item }}
        onPress={() => select(item)} style={styles.dotButton}>
        <View style={[styles.dot, index === item && styles.activeDot]} />
      </Pressable>)}
      <Action variant="quiet" compact icon="chevron-forward" accessibilityLabel="Próximo destaque" onPress={() => select(index + 1)} />
      {!reduced && <Action variant="quiet" compact icon={paused ? 'play-outline' : 'pause-outline'}
        accessibilityLabel={paused ? 'Retomar rotação' : 'Pausar rotação'} onPress={() => setPaused(!paused)} />}
    </View>}
  </View>;
}

const styles = StyleSheet.create({
  hero: { backgroundColor: '#100e09', borderRadius: 18, overflow: 'hidden', borderWidth: 1, borderColor: '#4a381b', justifyContent: 'center' },
  artwork: { position: 'absolute', top: 0, bottom: 0, right: 0 },
  image: { width: '100%', height: '100%' },
  content: { gap: 13, paddingTop: 30, paddingBottom: 69 },
  mobileContent: { paddingHorizontal: 20, paddingTop: 204, paddingBottom: 67 },
  eyebrow: { alignItems: 'center', flexDirection: 'row', gap: 7 },
  eyebrowText: { color: color.bright, fontFamily: font.bold, fontSize: 11, letterSpacing: 1.7 },
  headline: { letterSpacing: -1.75 },
  subtitle: { color: '#ded9d1', maxWidth: 360, fontSize: 15, lineHeight: 24 },
  heroActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  controls: { flexDirection: 'row', alignItems: 'center', position: 'absolute', bottom: 10, gap: 2 },
  dotButton: { minWidth: 28, minHeight: 40, alignItems: 'center', justifyContent: 'center' },
  dot: { width: 6, height: 6, borderRadius: 6, backgroundColor: '#ada18a' },
  activeDot: { width: 16, backgroundColor: color.bright },
});
