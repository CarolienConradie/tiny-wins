import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Animated,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { Colors } from '../constants/colors';
import { Category } from '../types';
import { CategoryPill } from '../components/CategoryPill';
import { Button } from '../components/Button';
import { updateUserPreferences } from '../services/authService';
import { useAuthStore } from '../store/authStore';

const CATEGORIES: { value: Category; description: string }[] = [
  { value: 'health', description: 'Moving, hydrating, resting well' },
  { value: 'social', description: 'Connecting with people you love' },
  { value: 'mindfulness', description: 'Breathing, reflecting, being present' },
  { value: 'productivity', description: 'Organising, learning, creating' },
  { value: 'environment', description: 'Nature, sustainability, your space' },
];

export const OnboardingScreen: React.FC = () => {
  const [selected, setSelected] = useState<Category[]>([]);
  const [loading, setLoading] = useState(false);
  const { user, updatePreferences } = useAuthStore();
  const fadeAnim = useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 600,
      useNativeDriver: true,
    }).start();
  }, []);

  const toggle = (cat: Category) => {
    setSelected(prev =>
      prev.includes(cat) ? prev.filter(c => c !== cat) : [...prev, cat]
    );
  };

  const handleContinue = async () => {
    if (!user) return;
    setLoading(true);
    const picked = selected.length === 0
      ? CATEGORIES.map(c => c.value)
      : selected;
    // Update store first so the user proceeds immediately
    updatePreferences(picked);
    // Persist to Firestore in the background — don't block navigation
    updateUserPreferences(user.uid, picked).catch((e) =>
      console.warn('[Onboarding] Failed to save preferences to Firestore:', e)
    );
  };

  return (
    <View style={styles.container}>
      <Animated.View style={[styles.inner, { opacity: fadeAnim }]}>
        <View style={styles.header}>
          <Text style={styles.emoji}>🌿</Text>
          <Text style={styles.title}>What matters most to you?</Text>
          <Text style={styles.subtitle}>
            Pick the areas you'd like to focus on. We'll tailor your daily challenges to match.
          </Text>
        </View>

        <ScrollView
          contentContainerStyle={styles.categories}
          showsVerticalScrollIndicator={false}
        >
          {CATEGORIES.map(({ value, description }) => (
            <TouchableOpacity
              key={value}
              onPress={() => toggle(value)}
              activeOpacity={0.8}
              style={[
                styles.categoryRow,
                selected.includes(value) && styles.categoryRowSelected,
              ]}
            >
              <CategoryPill category={value} selected={selected.includes(value)} />
              <Text style={styles.description}>{description}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <View style={styles.footer}>
          {selected.length === 0 && (
            <Text style={styles.hint}>Select any that resonate, or skip for all categories.</Text>
          )}
          <Button
            title={selected.length === 0 ? 'Include everything' : 'Let\'s go →'}
            onPress={handleContinue}
            loading={loading}
          />
        </View>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  inner: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 60,
    paddingBottom: 40,
  },
  header: {
    marginBottom: 32,
    gap: 10,
  },
  emoji: {
    fontSize: 40,
    marginBottom: 4,
  },
  title: {
    fontSize: 26,
    fontWeight: '700',
    color: Colors.text,
    letterSpacing: -0.3,
    lineHeight: 34,
  },
  subtitle: {
    fontSize: 16,
    color: Colors.textSecondary,
    lineHeight: 24,
  },
  categories: {
    gap: 12,
    paddingBottom: 24,
  },
  categoryRow: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 16,
    gap: 8,
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  categoryRowSelected: {
    borderColor: Colors.primary,
    backgroundColor: Colors.card,
  },
  description: {
    fontSize: 14,
    color: Colors.textSecondary,
    paddingLeft: 4,
  },
  footer: {
    gap: 12,
    paddingTop: 8,
  },
  hint: {
    textAlign: 'center',
    fontSize: 13,
    color: Colors.textLight,
  },
});
