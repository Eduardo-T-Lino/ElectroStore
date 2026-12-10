import { useFocusEffect, type Href } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useStoreLoading } from '@/api/activity';
import { Action, Copy, RouteAction, Title } from '@/ui/components';
import { useReducedMotion } from '@/ui/motion';
import { color, useLayout } from '@/ui/theme';

const slides: { lead: string; accent: string; description: string; art: number; href: Href; label: string }[] = [
  { lead: 'O próximo nível', accent: 'do seu setup.', description: 'PCs, periféricos e hardware para jogar, criar e trabalhar.',
    art: require('../../assets/hero.webp'), href: '/produtos?offers=1', label: 'Explorar ofertas' },
  { lead: 'Controle em', accent: 'cada jogada.', description: 'Encontre teclados, mouses e headsets para montar um setup do seu jeito.',
    art: require('../../assets/hero-perifericos.webp'), href: '/produtos?category=teclados', label: 'Ver teclados' },
  { lead: 'Mais potência', accent: 'para o seu PC.', description: 'Da placa de vídeo ao SSD, escolha as peças para o próximo upgrade.',
    art: require('../../assets/hero-hardware.webp'), href: '/produtos?category=hardware', label: 'Ver hardware' },
];

type Direction = -1 | 1;
type SlideTransition = { from: number; direction: Direction };

export function Hero() {
  const { desktop, tablet, width } = useLayout();
  const reduced = useReducedMotion();
  const loading = useStoreLoading();
  const [routeActive, setRouteActive] = useState(false);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [hasFocus, setHasFocus] = useState(false);
  const [index, setIndex] = useState(0);
  const [transition, setTransition] = useState<SlideTransition | null>(null);
  const [panelWidth, setPanelWidth] = useState(0);
  const progress = useRef(new Animated.Value(0)).current;
  const narrow = width < 430;
  const distance = panelWidth || width;

  useFocusEffect(useCallback(() => { setRouteActive(true); return () => setRouteActive(false); }, []));

  const goTo = useCallback((next: number, direction: Direction) => {
    const target = (next + slides.length) % slides.length;
    if (target === index || transition) return;
    if (!reduced) {
      progress.setValue(0);
      setTransition({ from: index, direction });
    }
    setIndex(target);
  }, [index, progress, reduced, transition]);

  useEffect(() => {
    if (!routeActive || reduced || loading || paused || hovered || hasFocus || transition) return;
    const timer = setTimeout(() => goTo(index + 1, 1), 8500);
    return () => clearTimeout(timer);
  }, [goTo, routeActive, reduced, loading, paused, hovered, hasFocus, index, transition]);

  useEffect(() => {
    if (!transition) return;
    // Os dois painéis compartilham o mesmo progresso. Imagem, texto e ações cruzam juntos.
    const animation = Animated.timing(progress, { toValue: 1, duration: reduced ? 0 : 520,
      easing: Easing.inOut(Easing.cubic), useNativeDriver: true });
    animation.start(({ finished }) => { if (finished) setTransition(null); });
    return () => animation.stop();
  }, [progress, reduced, transition]);

  function select(next: number, direction: Direction) {
    setPaused(true);
    goTo(next, direction);
  }

  const holdFocus = { onFocus: () => setHasFocus(true), onBlur: () => setHasFocus(false) };
  return <View role="region" accessibilityLabel="Destaques da loja" style={styles.hero}
    onLayout={(event) => setPanelWidth(event.nativeEvent.layout.width)}
    onPointerEnter={() => setHovered(true)} onPointerLeave={() => setHovered(false)}>
    {slides.map((slide, position) => {
      const active = position === index;
      const outgoing = position === transition?.from;
      // A largura medida garante que ambos os painéis percorram toda a área, qualquer que seja o viewport.
      const offset = transition && (active || outgoing) ? progress.interpolate({
        inputRange: [0, 1],
        outputRange: active ? [transition.direction * distance, 0] : [0, -transition.direction * distance],
      }) : 0;
      const interactive = active && !transition;
      return <Animated.View key={slide.lead}
        {...(Platform.OS === 'web' && { dataSet: { heroSlide: position, active } })}
        aria-hidden={!interactive} accessibilityElementsHidden={!interactive}
        importantForAccessibility={interactive ? 'auto' : 'no-hide-descendants'} pointerEvents={interactive ? 'auto' : 'none'}
        style={[styles.panel, { minHeight: tablet ? 448 : 500 }, !active && StyleSheet.absoluteFill,
          !active && !outgoing && styles.hidden, { transform: [{ translateX: offset }] }]}>
        <View pointerEvents="none" style={[styles.artwork, tablet ? styles.artWide : styles.artMobile, tablet && position > 0 &&
          { width: Math.min(580, Math.max(350, width * 0.4)) }]}>
          <Image source={slide.art} style={styles.image} resizeMode="cover" accessible={false} />
          {tablet && position > 0 && <LinearGradient style={StyleSheet.absoluteFill}
            colors={['#100e0b', '#100e0b80', '#100e0b00']} locations={[0, 0.16, 0.38]}
            start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} />}
        </View>
        <LinearGradient pointerEvents="none" style={StyleSheet.absoluteFill}
          colors={tablet ? ['#100e0b', '#100e0bee', '#100e0b16', '#100e0b00'] : ['#100e0b00', '#100e0b00', '#100e0b', '#100e0b']}
          locations={tablet ? [0.21, 0.35, 0.68, 1] : [0, 0.19, 0.54, 1]}
          start={{ x: 0, y: 0 }} end={tablet ? { x: 1, y: 0 } : { x: 0, y: 1 }} />
        <View style={[styles.content, tablet ? { width: '56%', paddingLeft: desktop ? 54 : 28 } : styles.mobileContent]}>
          <Title style={[styles.headline, desktop && styles.headlineDesktop, narrow && styles.headlineNarrow]}>
            {slide.lead}{'\n'}<Text style={{ color: color.bright }}>{slide.accent}</Text>
          </Title>
          <Copy style={styles.subtitle}>{slide.description}</Copy>
          {(active || outgoing) && <View style={styles.actions}>
            <RouteAction href={slide.href} label={slide.label} iconAfter="arrow-forward" tabIndex={interactive ? 0 : -1} {...holdFocus} />
            {tablet && position === 0 && <RouteAction href="/produtos" label="Ver catálogo" variant="secondary"
              tabIndex={interactive ? 0 : -1} {...holdFocus} />}
          </View>}
        </View>
      </Animated.View>;
    })}
    <View style={[styles.controls, { left: desktop ? 44 : 9 }]}>
      {!narrow && <Action variant="quiet" compact icon="chevron-back" accessibilityLabel="Destaque anterior"
        onPress={() => select(index - 1, -1)} {...holdFocus} />}
      {slides.map((item, position) => <Pressable key={item.lead} accessibilityRole="button"
        accessibilityLabel={'Exibir destaque ' + (position + 1)} accessibilityState={{ selected: index === position }}
        {...(Platform.OS === 'web' && { dataSet: { storeAction: '', storeHoverOutline: '' } })}
        onPress={() => select(position, position < index ? -1 : 1)} style={styles.dotButton} {...holdFocus}>
        <View style={[styles.dot, index === position && styles.activeDot]} />
      </Pressable>)}
      {!narrow && <Action variant="quiet" compact icon="chevron-forward" accessibilityLabel="Próximo destaque"
        onPress={() => select(index + 1, 1)} {...holdFocus} />}
      {!reduced && <Action variant="quiet" compact icon={paused ? 'play-outline' : 'pause-outline'}
        accessibilityLabel={paused ? 'Retomar rotação' : 'Pausar rotação'} onPress={() => setPaused(!paused)} {...holdFocus} />}
    </View>
  </View>;
}

const styles = StyleSheet.create({
  hero: { backgroundColor: '#100e0b', borderRadius: 18, overflow: 'hidden', borderWidth: 1, borderColor: '#4a381b' },
  panel: { backgroundColor: '#100e0b', justifyContent: 'center' },
  hidden: { display: 'none' },
  artwork: { position: 'absolute', top: 0, right: 0 },
  artWide: { width: '70%', bottom: 0 },
  artMobile: { width: '100%', height: 276 },
  image: { width: '100%', height: '100%' },
  content: { gap: 15, paddingTop: 35, paddingBottom: 73 },
  mobileContent: { paddingHorizontal: 16, paddingTop: 214, paddingBottom: 71 },
  headline: { fontSize: 39, lineHeight: 43, letterSpacing: -1.7 },
  headlineDesktop: { fontSize: 68, lineHeight: 69, letterSpacing: -2.4 },
  headlineNarrow: { fontSize: 31, lineHeight: 35, letterSpacing: -1.3 },
  subtitle: { color: '#ded9d1', maxWidth: 390, fontSize: 16, lineHeight: 24 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 3 },
  controls: { flexDirection: 'row', alignItems: 'center', position: 'absolute', bottom: 12, gap: 1 },
  dotButton: { width: 44, height: 44, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  dot: { width: 7, height: 7, borderRadius: 7, backgroundColor: '#ada18a' },
  activeDot: { width: 17, backgroundColor: color.bright },
});
