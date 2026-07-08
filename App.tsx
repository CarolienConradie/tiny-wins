import React, { useState, useCallback, useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StyleSheet } from 'react-native';
import { SplashScreen } from './src/screens/SplashScreen';
import { RootNavigator } from './src/navigation/RootNavigator';
import { useAuthStore } from './src/store/authStore';
import {
  setupNotificationHandler,
  initNotificationsOnLaunch,
} from './src/services/notificationService';
import { Colors } from './src/constants/colors';

// Register notification handler before any rendering — must be top-level
setupNotificationHandler();

const AppContent: React.FC = () => {
  // useAuthListener lives inside RootNavigator — don't double-subscribe here.
  const { isAuthenticated, hasCompletedOnboarding } = useAuthStore();

  useEffect(() => {
    // Silently re-schedule notifications on every launch (survives reinstalls)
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
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <StatusBar style="dark" />
        {showSplash ? (
          <SplashScreen onFinish={onSplashFinish} />
        ) : (
          <AppContent />
        )}
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background,
  },
});
