import React, { useEffect } from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { useAuthStore } from '../store/authStore';
import { useAppStore } from '../store/useAppStore';
import { AuthNavigator } from './AuthNavigator';
import { AppNavigator } from './AppNavigator';
import { OnboardingScreen } from '../screens/OnboardingScreen';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { Colors } from '../constants/colors';
import { useAuthListener } from '../hooks/useAuth';
import { isPublicDemo } from '../services/publicDemo';
import { signInAsDemo } from '../services/demoMode';
import { PublicDemoBanner } from '../components/PublicDemoBanner';

const AppContent: React.FC = () => {
  useAuthListener();

  useEffect(() => {
    if (isPublicDemo() && !useAppStore.getState().user) signInAsDemo();
  }, []);

  const { isAuthenticated, isLoading, hasCompletedOnboarding } = useAuthStore();
  // AsyncStorage rehydration is async on native, so on the first render
  // `isAuthenticated` is still the initial `false` even for a signed-in user.
  // Rendering the gate before that resolves flashes the Login screen at
  // someone who is already logged in — hold the spinner until the persisted
  // state has landed.
  const hasHydrated = useAppStore((s) => s._hasHydrated);

  if (!hasHydrated || isLoading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  if (isPublicDemo()) return <AppNavigator />;
  if (!isAuthenticated) return <AuthNavigator />;
  if (!hasCompletedOnboarding) return <OnboardingScreen />;
  return <AppNavigator />;
};

export const RootNavigator: React.FC = () => (
  <ErrorBoundary>
    <View style={styles.root}>
      {isPublicDemo() && <PublicDemoBanner />}
      <NavigationContainer>
        <AppContent />
      </NavigationContainer>
    </View>
  </ErrorBoundary>
);

const styles = StyleSheet.create({
  loading: {
    alignItems: 'center',
    backgroundColor: Colors.background,
    flex: 1,
    justifyContent: 'center',
  },
  root: {
    flex: 1,
  },
});
