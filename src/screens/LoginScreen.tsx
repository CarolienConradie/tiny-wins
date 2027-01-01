import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import { Colors } from '../constants/colors';
import { Button } from '../components/Button';
import { signIn } from '../services/authService';
import { signInAsDemo, DEMO_EMAIL, DEMO_PASSWORD } from '../services/demoMode';
import { AuthStackParamList } from '../types';
import { showMessage } from '../utils/dialog';

type Nav = NativeStackNavigationProp<AuthStackParamList, 'Login'>;

export const LoginScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!email.trim() || !password) {
      showMessage('Missing fields', 'Please enter your email and password.');
      return;
    }
    setLoading(true);
    try {
      await signIn(email.trim().toLowerCase(), password);
    } catch (err: any) {
      showMessage('Login failed', err.message || 'Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={styles.emoji} accessibilityElementsHidden importantForAccessibility="no">
            🌱
          </Text>
          <Text style={styles.title} accessibilityRole="header">
            Welcome to TinyWins
          </Text>
          <Text style={styles.subtitle}>
            Small daily wins that build into something real. Take a two-minute tour with the demo,
            or sign in to your account.
          </Text>
        </View>

        {/* Cold-arrival CTA — the demo is the fastest way to see what the app
            does before committing to an account. */}
        <TouchableOpacity
          onPress={() => {
            setEmail(DEMO_EMAIL);
            setPassword(DEMO_PASSWORD);
            signInAsDemo();
          }}
          style={styles.demoHero}
          activeOpacity={0.85}
          accessibilityRole="button"
          accessibilityLabel="Try the demo → See the full app in one tap"
          accessibilityHint="Signs you in as a fully loaded demo account with a 12-day streak"
        >
          <Text
            style={styles.demoHeroEmoji}
            accessibilityElementsHidden
            importantForAccessibility="no"
          >
            ✨
          </Text>
          <View style={styles.demoHeroTextGroup}>
            <Text style={styles.demoHeroTitle}>Try the demo →</Text>
            <Text style={styles.demoHeroSubtitle}>See the full app in one tap</Text>
          </View>
        </TouchableOpacity>

        <View style={styles.form}>
          <View style={styles.fieldGroup}>
            <Text style={styles.label} nativeID="email-label">
              Email
            </Text>
            <TextInput
              style={styles.input}
              value={email}
              onChangeText={setEmail}
              placeholder="you@example.com"
              placeholderTextColor={Colors.textLight}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              accessibilityLabel="Email"
              accessibilityLabelledBy="email-label"
            />
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.label} nativeID="password-label">
              Password
            </Text>
            <TextInput
              style={styles.input}
              value={password}
              onChangeText={setPassword}
              placeholder="••••••••"
              placeholderTextColor={Colors.textLight}
              secureTextEntry
              autoComplete="current-password"
              accessibilityLabel="Password"
              accessibilityLabelledBy="password-label"
            />
          </View>

          <Button title="Sign in" onPress={handleLogin} loading={loading} style={styles.btn} />
        </View>

        <TouchableOpacity
          onPress={() => navigation.navigate('Signup')}
          style={styles.switchRow}
          accessibilityRole="link"
          accessibilityLabel="New here? Create an account"
        >
          <Text style={styles.switchText}>
            New here? <Text style={styles.switchLink}>Create an account</Text>
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  btn: {
    marginTop: 8,
  },
  container: {
    backgroundColor: Colors.background,
    flex: 1,
  },
  demoHero: {
    alignItems: 'center',
    backgroundColor: Colors.primary,
    borderRadius: 16,
    elevation: 4,
    flexDirection: 'row',
    gap: 14,
    marginBottom: 24,
    paddingHorizontal: 18,
    paddingVertical: 18,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
  },
  demoHeroEmoji: { fontSize: 28 },
  demoHeroSubtitle: {
    color: Colors.white,
    fontSize: 13,
    marginTop: 2,
    opacity: 0.85,
  },
  demoHeroTextGroup: { flex: 1 },
  demoHeroTitle: {
    color: Colors.white,
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: -0.1,
  },
  emoji: {
    fontSize: 44,
    marginBottom: 8,
  },
  fieldGroup: {
    gap: 8,
  },
  form: {
    gap: 20,
    marginBottom: 32,
  },
  header: {
    gap: 8,
    marginBottom: 40,
  },
  input: {
    backgroundColor: Colors.card,
    borderColor: Colors.border,
    borderRadius: 14,
    borderWidth: 1.5,
    color: Colors.text,
    fontSize: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  label: {
    color: Colors.text,
    fontSize: 14,
    fontWeight: '600',
  },
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingBottom: 40,
    paddingHorizontal: 24,
    paddingTop: 80,
  },
  subtitle: {
    color: Colors.textSecondary,
    fontSize: 15,
    lineHeight: 22,
  },
  switchLink: {
    color: Colors.primary,
    fontWeight: '600',
  },
  switchRow: {
    alignItems: 'center',
  },
  switchText: {
    color: Colors.textSecondary,
    fontSize: 15,
  },
  title: {
    color: Colors.text,
    fontSize: 30,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
});
