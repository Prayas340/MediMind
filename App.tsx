import './global.css';

import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import type { User } from 'firebase/auth';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import {
  Fraunces_600SemiBold,
  Fraunces_700Bold,
} from '@expo-google-fonts/fraunces';
import {
  SpaceGrotesk_400Regular,
  SpaceGrotesk_500Medium,
  SpaceGrotesk_700Bold,
} from '@expo-google-fonts/space-grotesk';
import { MediMindProvider } from './src/context/MediMindContext';
import { TabNavigator } from './src/navigation/TabNavigator';
import { LoginScreen } from './src/screens/LoginScreen';
import { subscribeToAuthState } from './src/services/firebaseConfig';
import { MEDIMIND_COLORS } from './src/theme/colors';

void SplashScreen.preventAutoHideAsync();

export default function App() {
  const [fontsLoaded, fontError] = useFonts({
    Fraunces_600SemiBold,
    Fraunces_700Bold,
    SpaceGrotesk_400Regular,
    SpaceGrotesk_500Medium,
    SpaceGrotesk_700Bold,
    AppleGaramond: require('./apple/AppleGaramond.ttf'),
    AppleGaramond_Italic: require('./apple/AppleGaramond-Italic.ttf'),
    AppleGaramond_Bold: require('./apple/AppleGaramond-Bold.ttf'),
    AppleGaramond_BoldItalic: require('./apple/AppleGaramond-BoldItalic.ttf'),
    AppleGaramond_Light: require('./apple/AppleGaramond-Light.ttf'),
    AppleGaramond_LightItalic: require('./apple/AppleGaramond-LightItalic.ttf'),
  });

  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authResolved, setAuthResolved] = useState<boolean>(false);

  useEffect(() => {
    const unsubscribe = subscribeToAuthState((user) => {
      setAuthUser(user);
      setAuthResolved(true);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if ((fontsLoaded || fontError) && authResolved) {
      void SplashScreen.hideAsync();
    }
  }, [authResolved, fontsLoaded, fontError]);

  if ((!fontsLoaded && !fontError) || !authResolved) {
    return (
      <View
        className="flex-1 bg-[#DAF1DE]"
        style={{ backgroundColor: MEDIMIND_COLORS.canvas }}
      />
    );
  }

  return (
    <SafeAreaProvider style={{ backgroundColor: MEDIMIND_COLORS.canvas }}>
      <StatusBar style="dark" />
      {authUser === null ? (
        <LoginScreen />
      ) : (
        <MediMindProvider user={authUser}>
          <TabNavigator />
        </MediMindProvider>
      )}
    </SafeAreaProvider>
  );
}
