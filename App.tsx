import React, { useState, useCallback, useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StyleSheet, useColorScheme } from 'react-native';
import { SplashScreen } from './src/screens/SplashScreen';
import { RootNavigator } from './src/navigation/RootNavigator';
import { useAuthStore } from './src/store/authStore';
import { ThemeProvider, useTheme } from './src/theme/ThemeContext';
import {
  setupNotificationHandler,
  initNotificationsOnLaunch,
} from './src/services/notificationService';
import { loadLanguage } from './src/i18n';

// Register notification handler before any rendering — must be top-level
setupNotificationHandler();
loadLanguage();

const AppContent: React.FC = () => {
  const { isAuthenticated, hasCompletedOnboarding } = useAuthStore();
  const { isDark } = useTheme();

  useEffect(() => {
    if (isAuthenticated && hasCompletedOnboarding) {
      initNotificationsOnLaunch().catch(() => {});
    }
  }, [isAuthenticated, hasCompletedOnboarding]);

  return <RootNavigator />;
};

export default function App() {
  const [showSplash, setShowSplash] = useState(true);
  const onSplashFinish = useCallback(() => setShowSplash(false), []);

  return (
    <ThemeProvider>
      <GestureHandlerRootView style={styles.root}>
        <SafeAreaProvider>
          <StatusBar style="auto" />
          {showSplash ? (
            <SplashScreen onFinish={onSplashFinish} />
          ) : (
            <AppContent />
          )}
        </SafeAreaProvider>
      </GestureHandlerRootView>
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
