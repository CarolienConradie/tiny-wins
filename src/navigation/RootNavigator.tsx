import React from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { useAuthStore } from '../store/authStore';
import { AuthNavigator } from './AuthNavigator';
import { AppNavigator } from './AppNavigator';
import { OnboardingScreen } from '../screens/OnboardingScreen';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { Colors } from '../constants/colors';
import { useAuthListener } from '../hooks/useAuth';

const AppContent: React.FC = () => {
  useAuthListener();

  const { isAuthenticated, isLoading, hasCompletedOnboarding } = useAuthStore();

  if (isLoading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  if (!isAuthenticated)        return <AuthNavigator />;
  if (!hasCompletedOnboarding) return <OnboardingScreen />;
  return <AppNavigator />;
};

export const RootNavigator: React.FC = () => (
  <ErrorBoundary>
    <NavigationContainer>
      <AppContent />
    </NavigationContainer>
  </ErrorBoundary>
);

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    backgroundColor: Colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
