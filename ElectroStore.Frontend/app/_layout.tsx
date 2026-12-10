import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';
import { useFonts } from 'expo-font';
import { SpaceGrotesk_700Bold } from '@expo-google-fonts/space-grotesk/700Bold';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StoreProvider } from '@/store/session';
import { Header, Toast } from '@/ui/chrome';
import { Frame, Loading } from '@/ui/components';
import { LoadingOverlay } from '@/ui/LoadingOverlay';
import { Navigation } from '@/ui/Navigation';
import { color } from '@/ui/theme';
import '@/ui/webStyles';

export default function RootLayout() {
  const [loaded, error] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_700Bold, SpaceGrotesk_700Bold });
  const waiting = !loaded && !error;
  return <SafeAreaView style={{ flex: 1, backgroundColor: color.background }}>
    <StatusBar style="light" />
    <LoadingOverlay waiting={waiting}>
      {waiting ? <Frame style={{ paddingTop: 76 }}><Loading layout="detail" /></Frame> : <StoreProvider>
        <View style={{ flex: 1 }}>
          <Navigation />
          <Header />
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: 'transparent' }, animation: 'none' }} />
          <Toast />
        </View>
      </StoreProvider>}
    </LoadingOverlay>
  </SafeAreaView>;
}
