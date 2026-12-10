import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Action, Title } from './components';
import { useReducedMotion } from './motion';
import { NavigationLinks } from './NavigationLinks';
import { color } from './theme';

export function Navigation() {
  const [open, setOpen] = useState(false);
  const [visible, setVisible] = useState(false);
  const progress = useRef(new Animated.Value(0)).current;
  const reduced = useReducedMotion();

  useEffect(() => {
    if (!visible) return;
    const animation = Animated.timing(progress, { toValue: open ? 1 : 0, duration: reduced ? 0 : 230,
      easing: Easing.out(Easing.cubic), useNativeDriver: true });
    animation.start(({ finished }) => { if (finished && !open) setVisible(false); });
    return () => animation.stop();
  }, [open, progress, reduced, visible]);

  const close = () => setOpen(false);
  return <>
    <Action compact variant="secondary" icon="menu-outline" accessibilityLabel="Abrir menu"
      accessibilityState={{ expanded: open }} style={styles.toggle} onPress={() => { setVisible(true); setOpen(true); }} />
    <Modal transparent visible={visible} onRequestClose={close} statusBarTranslucent={false}>
      <View style={styles.overlay}>
        <Animated.View style={[StyleSheet.absoluteFill, { opacity: progress }]}>
          <Pressable accessible={false} style={styles.scrim} onPress={close} />
        </Animated.View>
        <Animated.View accessibilityViewIsModal style={[styles.panel,
          { transform: [{ translateX: progress.interpolate({ inputRange: [0, 1], outputRange: [-280, 0] }) }] }]}>
          <View style={styles.heading}>
            <Title style={{ fontSize: 21 }}>Menu da loja</Title>
            <Action icon="close" compact variant="quiet" accessibilityLabel="Fechar menu" onPress={close} />
          </View>
          <ScrollView><NavigationLinks close={close} /></ScrollView>
        </Animated.View>
      </View>
    </Modal>
  </>;
}

const styles = StyleSheet.create({
  toggle: { position: 'absolute', left: 9, top: 13, zIndex: 12, backgroundColor: color.panel },
  overlay: { flex: 1, flexDirection: 'row' },
  scrim: { flex: 1, backgroundColor: '#0009' },
  panel: { width: 272, maxWidth: '90%', padding: 12, backgroundColor: color.surface,
    borderRightWidth: 1, borderColor: color.border },
  heading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
});
