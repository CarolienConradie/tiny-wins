import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Text, StyleSheet, Platform } from 'react-native';
import { Colors } from '../constants/colors';
import { HomeScreen } from '../screens/HomeScreen';
import { DailyChallengeScreen } from '../screens/DailyChallengeScreen';
import { CompletedChallengeScreen } from '../screens/CompletedChallengeScreen';
import { ProgressScreen } from '../screens/ProgressScreen';
import { ProfileScreen } from '../screens/ProfileScreen';

import { ChaptersScreen } from '../screens/ChaptersScreen';
import { CoachScreen } from '../screens/CoachScreen';
import { FriendsScreen } from '../screens/FriendsScreen';
import { PrivacyScreen } from '../screens/PrivacyScreen';
import { TermsScreen } from '../screens/TermsScreen';
import { isPublicDemo } from '../services/publicDemo';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

// ── Tab icons ─────────────────────────────────────────────────────────────

interface TabIconProps {
  focused: boolean;
  emoji: string;
}

const TabIcon: React.FC<TabIconProps> = ({ focused, emoji }) => (
  <Text style={{ fontSize: 22, opacity: focused ? 1 : 0.45 }}>{emoji}</Text>
);

// ── Main tab navigator ────────────────────────────────────────────────────

const MainTabs: React.FC = () => (
  <Tab.Navigator
    screenOptions={({ route }) => ({
      headerShown: false,
      tabBarStyle: styles.tabBar,
      tabBarShowLabel: true,
      tabBarLabelStyle: styles.tabLabel,
      tabBarActiveTintColor: Colors.primary,
      tabBarInactiveTintColor: Colors.textSecondary,
      tabBarIcon: ({ focused }) => {
        const icons: Record<string, string> = {
          Home: focused ? '🏠' : '🏡',
          Progress: focused ? '📊' : '📈',
          Profile: '👤',
        };
        return <TabIcon focused={focused} emoji={icons[route.name] ?? '•'} />;
      },
    })}
  >
    <Tab.Screen name="Home" component={HomeScreen} options={{ tabBarLabel: 'Home' }} />
    <Tab.Screen name="Progress" component={ProgressScreen} options={{ tabBarLabel: 'Progress' }} />
    <Tab.Screen name="Profile" component={ProfileScreen} options={{ tabBarLabel: 'Profile' }} />
  </Tab.Navigator>
);

// ── Root stack ────────────────────────────────────────────────────────────

const SHARED_HEADER = {
  headerStyle: { backgroundColor: Colors.background },
  headerTintColor: Colors.text,
  headerTitleStyle: { fontWeight: '700' as const, fontSize: 17 },
  headerShadowVisible: false,
  contentStyle: { backgroundColor: Colors.background },
};

export const AppNavigator: React.FC = () => (
  <Stack.Navigator screenOptions={SHARED_HEADER}>
    {/* Tabs — no animation (instant switch feels native) */}
    <Stack.Screen
      name="Main"
      component={MainTabs}
      options={{ headerShown: false, animation: 'none' }}
    />

    {/* Challenge detail — slides in from right */}
    <Stack.Screen
      name="DailyChallenge"
      component={DailyChallengeScreen}
      options={{
        title: "Today's challenge",
        headerBackTitle: 'Home',
        animation: 'slide_from_right',
      }}
    />

    {/* Completion — modal slides up from bottom for celebration feel */}
    <Stack.Screen
      name="CompletedChallenge"
      component={CompletedChallengeScreen}
      options={{
        title: 'Tiny Win',
        presentation: 'modal',
        animation: 'slide_from_bottom',
        headerShown: false,
        gestureEnabled: false, // force user to use the CTA buttons
      }}
    />

    {/* Life Chapters — slides in from right */}
    <Stack.Screen
      name="Chapters"
      component={ChaptersScreen}
      options={{
        title: 'Life Chapters',
        headerBackTitle: 'Back',
        animation: 'slide_from_right',
      }}
    />

    {/* Coach — slides in from right */}
    <Stack.Screen
      name="Coach"
      component={CoachScreen}
      options={{
        title: 'Coach',
        headerBackTitle: 'Back',
        animation: 'slide_from_right',
      }}
    />

    {/* Friends — slides in from right */}
    {!isPublicDemo() && (
      <Stack.Screen
        name="Friends"
        component={FriendsScreen}
        options={{
          title: 'Friends',
          headerBackTitle: 'Back',
          animation: 'slide_from_right',
        }}
      />
    )}

    {/* Privacy — slides in from right */}
    <Stack.Screen
      name="Privacy"
      component={PrivacyScreen}
      options={{
        title: 'Privacy Policy',
        headerBackTitle: 'Back',
        animation: 'slide_from_right',
      }}
    />

    {/* Terms — slides in from right */}
    <Stack.Screen
      name="Terms"
      component={TermsScreen}
      options={{
        title: 'Terms of Service',
        headerBackTitle: 'Back',
        animation: 'slide_from_right',
      }}
    />
  </Stack.Navigator>
);

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: Colors.card,
    borderTopColor: Colors.border,
    borderTopWidth: 1,
    height: Platform.OS === 'ios' ? 76 : 68,
    paddingBottom: Platform.OS === 'ios' ? 0 : 8,
    paddingTop: 6,
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
});
