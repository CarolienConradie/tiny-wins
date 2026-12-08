import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Animated,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { USE_NATIVE_DRIVER } from '../utils/platform';
import { Colors } from '../constants/colors';
import { Category } from '../types';
import { CategoryPill } from '../components/CategoryPill';
import { Button } from '../components/Button';
import { updateUserPreferences } from '../services/authService';
import { scheduleDailyReminder, getNotificationPermission } from '../services/notificationService';
import { useAuthStore } from '../store/authStore';

const CATEGORIES: { value: Category; description: string }[] = [
  { value: 'health', description: 'Moving, hydrating, resting well' },
  { value: 'social', description: 'Connecting with people you love' },
  { value: 'mindfulness', description: 'Breathing, reflecting, being present' },
  { value: 'productivity', description: 'Organising, learning, creating' },
  { value: 'environment', description: 'Nature, sustainability, your space' },
];

// Reminder-hour options — the three windows most habit apps see the highest
// completion rates on. Users can change this later from Profile.
const REMINDER_OPTIONS: { hour: number; label: string; emoji: string }[] = [
  { hour: 7, label: 'Morning', emoji: '☀️' },
  { hour: 12, label: 'Midday', emoji: '🌤️' },
  { hour: 19, label: 'Evening', emoji: '🌙' },
];

type Step = 0 | 1 | 2;

export const OnboardingScreen: React.FC = () => {
  const [step, setStep] = useState<Step>(0);
  const [selected, setSelected] = useState<Category[]>([]);
  const [reminderHour, setReminderHour] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const { user, updatePreferences, completeOnboarding } = useAuthStore();
  const fadeAnim = useRef(new Animated.Value(0)).current;

  // Re-fire the step-fade on every step change so the transition feels intentional
  useEffect(() => {
    fadeAnim.setValue(0);
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 320,
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start();
  }, [step]);

  const toggleCategory = (cat: Category) => {
    setSelected((prev) => (prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]));
  };

  const finish = async () => {
    if (!user) return;
    setLoading(true);

    // Categories — default to all if the user skipped picking any
    const picked = selected.length === 0 ? CATEGORIES.map((c) => c.value) : selected;
    updatePreferences(picked);
    updateUserPreferences(user.uid, picked).catch(() =>
      console.warn('[Onboarding] Failed to save preferences to Firestore'),
    );
    completeOnboarding();

    // Reminder — only schedule if the user picked a time on step 3.
    // Wraps in a pre-permission gate: the user has already opted in via the
    // "Enable" pill, so the OS prompt is the natural next step.
    if (reminderHour !== null) {
      try {
        await scheduleDailyReminder(reminderHour);
      } catch {
        /* silently swallow — user can retry from Profile */
      }
    }
  };

  const primaryLabel =
    step === 0 ? "Let's set it up →" : step === 1 ? 'Next →' : 'Start my first day →';
  const canAdvance = step !== 1 || true; // Categories step accepts empty (defaults to all)

  const onPrimary = () => {
    if (step === 2) {
      finish();
      return;
    }
    setStep((s) => (s + 1) as Step);
  };

  return (
    <View style={styles.container}>
      {/* Progress dots */}
      <View style={styles.progress} accessibilityElementsHidden importantForAccessibility="no">
        {[0, 1, 2].map((i) => (
          <View
            key={i}
            style={[styles.dot, i === step && styles.dotActive, i < step && styles.dotDone]}
          />
        ))}
      </View>

      <Animated.View style={[styles.inner, { opacity: fadeAnim }]}>
        {step === 0 && <WelcomeStep />}
        {step === 1 && <CategoriesStep selected={selected} onToggle={toggleCategory} />}
        {step === 2 && <ReminderStep selected={reminderHour} onSelect={setReminderHour} />}

        <View style={styles.footer}>
          {step === 1 && selected.length === 0 && (
            <Text style={styles.hint}>Pick any that resonate, or skip to include everything.</Text>
          )}
          {step === 2 && reminderHour === null && (
            <TouchableOpacity
              onPress={finish}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel="Skip reminder for now"
            >
              <Text style={styles.skipLink}>Skip for now — I can turn this on later</Text>
            </TouchableOpacity>
          )}
          <Button
            title={primaryLabel}
            onPress={onPrimary}
            loading={loading}
            disabled={!canAdvance}
          />
        </View>
      </Animated.View>
    </View>
  );
};

// ─── Steps ──────────────────────────────────────────────────────────────────

const WelcomeStep: React.FC = () => (
  <ScrollView showsVerticalScrollIndicator={false}>
    <View style={styles.header}>
      <Text style={styles.emoji} accessibilityElementsHidden importantForAccessibility="no">
        🌱
      </Text>
      <Text style={styles.title} accessibilityRole="header">
        One small win a day
      </Text>
      <Text style={styles.subtitle}>
        {`Tiny challenges that build into something real. Here's how it works.`}
      </Text>
    </View>

    <View style={styles.bullets}>
      <Bullet
        emoji="✦"
        title="One challenge, chosen for you"
        body="A single 5–20 minute action, tailored to what you care about."
      />
      <Bullet
        emoji="🔥"
        title="Streaks that reward showing up"
        body={`Every day counts. Miss a day and there's a grace window.`}
      />
      <Bullet
        emoji="🌿"
        title="Yours to shape"
        body="The more you complete, the better the app gets at picking for you."
      />
    </View>
  </ScrollView>
);

interface CategoriesStepProps {
  selected: Category[];
  onToggle: (cat: Category) => void;
}
const CategoriesStep: React.FC<CategoriesStepProps> = ({ selected, onToggle }) => (
  <ScrollView showsVerticalScrollIndicator={false}>
    <View style={styles.header}>
      <Text style={styles.emoji} accessibilityElementsHidden importantForAccessibility="no">
        🎯
      </Text>
      <Text style={styles.title} accessibilityRole="header">
        What matters most?
      </Text>
      <Text style={styles.subtitle}>
        {`Pick the areas you'd like to focus on. You can change these any time.`}
      </Text>
    </View>

    <View style={styles.categories}>
      {CATEGORIES.map(({ value, description }) => {
        const isSelected = selected.includes(value);
        return (
          <TouchableOpacity
            key={value}
            onPress={() => onToggle(value)}
            activeOpacity={0.8}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: isSelected }}
            accessibilityLabel={value}
            style={[styles.categoryRow, isSelected && styles.categoryRowSelected]}
          >
            <CategoryPill category={value} selected={isSelected} />
            <Text style={styles.description}>{description}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  </ScrollView>
);

interface ReminderStepProps {
  selected: number | null;
  onSelect: (hour: number) => void;
}
const ReminderStep: React.FC<ReminderStepProps> = ({ selected, onSelect }) => {
  const handlePick = async (hour: number) => {
    // Pre-permission gate — show an in-app explainer before the OS prompt so
    // the OS ask doesn't fire cold. Users who've already granted/denied skip
    // straight through. See ProfileScreen for the identical toggle flow.
    const perm = await getNotificationPermission();
    if (perm === 'undetermined') {
      Alert.alert(
        'One gentle nudge a day',
        `A single notification at your chosen time — no marketing, no streak-shaming. You can turn it off any time.`,
        [
          { text: 'Not now', style: 'cancel' },
          { text: 'Enable', onPress: () => onSelect(hour) },
        ],
      );
      return;
    }
    onSelect(hour);
  };

  return (
    <ScrollView showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <Text style={styles.emoji} accessibilityElementsHidden importantForAccessibility="no">
          🕊️
        </Text>
        <Text style={styles.title} accessibilityRole="header">
          A gentle daily nudge?
        </Text>
        <Text style={styles.subtitle}>
          {`One notification at your chosen time. Skip this if you'd rather come to us.`}
        </Text>
      </View>

      <View style={styles.reminderGrid}>
        {REMINDER_OPTIONS.map(({ hour, label, emoji }) => {
          const isSelected = selected === hour;
          return (
            <TouchableOpacity
              key={hour}
              onPress={() => handlePick(hour)}
              activeOpacity={0.8}
              accessibilityRole="radio"
              accessibilityState={{ selected: isSelected }}
              accessibilityLabel={`${label} reminder`}
              style={[styles.reminderCard, isSelected && styles.reminderCardSelected]}
            >
              <Text style={styles.reminderEmoji}>{emoji}</Text>
              <Text style={styles.reminderLabel}>{label}</Text>
              <Text style={styles.reminderTime}>
                {hour === 12 ? '12:00 pm' : hour < 12 ? `${hour}:00 am` : `${hour - 12}:00 pm`}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </ScrollView>
  );
};

// ─── Shared bullet ──────────────────────────────────────────────────────────

const Bullet: React.FC<{ emoji: string; title: string; body: string }> = ({
  emoji,
  title,
  body,
}) => (
  <View style={styles.bulletRow}>
    <Text style={styles.bulletEmoji} accessibilityElementsHidden importantForAccessibility="no">
      {emoji}
    </Text>
    <View style={styles.bulletText}>
      <Text style={styles.bulletTitle}>{title}</Text>
      <Text style={styles.bulletBody}>{body}</Text>
    </View>
  </View>
);

/* eslint-disable react-native/sort-styles -- grouped by section for readability */
const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.background,
    flex: 1,
    paddingTop: 60,
  },

  // Progress dots
  progress: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 24,
  },
  dot: {
    width: 24,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.border,
  },
  dotActive: {
    backgroundColor: Colors.primary,
    width: 32,
  },
  dotDone: {
    backgroundColor: Colors.primaryLight,
  },

  inner: {
    flex: 1,
    paddingBottom: 40,
    paddingHorizontal: 24,
  },

  // Shared header
  header: { gap: 10, marginBottom: 24 },
  emoji: { fontSize: 40, marginBottom: 4 },
  title: {
    color: Colors.text,
    fontSize: 26,
    fontWeight: '700',
    letterSpacing: -0.3,
    lineHeight: 34,
  },
  subtitle: {
    color: Colors.textSecondary,
    fontSize: 15,
    lineHeight: 22,
  },

  // Welcome bullets
  bullets: { gap: 18, marginTop: 8 },
  bulletRow: { flexDirection: 'row', gap: 14, alignItems: 'flex-start' },
  bulletEmoji: { fontSize: 22, width: 28, textAlign: 'center' },
  bulletText: { flex: 1, gap: 3 },
  bulletTitle: { color: Colors.text, fontSize: 15, fontWeight: '700' },
  bulletBody: { color: Colors.textSecondary, fontSize: 14, lineHeight: 20 },

  // Categories
  categories: { gap: 12, paddingBottom: 24 },
  categoryRow: {
    backgroundColor: Colors.card,
    borderColor: Colors.border,
    borderRadius: 16,
    borderWidth: 1.5,
    gap: 8,
    padding: 16,
  },
  categoryRowSelected: {
    backgroundColor: Colors.card,
    borderColor: Colors.primary,
  },
  description: {
    color: Colors.textSecondary,
    fontSize: 14,
    paddingLeft: 4,
  },

  // Reminder
  reminderGrid: { flexDirection: 'row', gap: 10, marginTop: 8 },
  reminderCard: {
    flex: 1,
    backgroundColor: Colors.card,
    borderColor: Colors.border,
    borderRadius: 16,
    borderWidth: 1.5,
    padding: 16,
    alignItems: 'center',
    gap: 4,
  },
  reminderCardSelected: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryLight,
  },
  reminderEmoji: { fontSize: 28, marginBottom: 4 },
  reminderLabel: { color: Colors.text, fontSize: 15, fontWeight: '600' },
  reminderTime: { color: Colors.textSecondary, fontSize: 12 },

  // Footer
  footer: { gap: 12, paddingTop: 8 },
  hint: {
    color: Colors.textLight,
    fontSize: 13,
    textAlign: 'center',
  },
  skipLink: {
    color: Colors.textSecondary,
    fontSize: 14,
    textAlign: 'center',
    textDecorationLine: 'underline',
  },
});
