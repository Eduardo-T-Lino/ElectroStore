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
import { Loading } from '@/ui/components';
import { color } from '@/ui/theme';

export default function RootLayout() {
  const [loaded, error] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_700Bold, SpaceGrotesk_700Bold });
  if (!loaded && !error) return <View style={{ flex: 1, backgroundColor: color.background }}><Loading /></View>;
  return <StoreProvider>
    <SafeAreaView style={{ flex: 1, backgroundColor: color.background }}>
      <StatusBar style="light" />
      <Header />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.background }, animation: 'fade' }} />
      <Toast />
    </SafeAreaView>
  </StoreProvider>;
}
