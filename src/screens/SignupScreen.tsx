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
import { signUp } from '../services/authService';
import { AuthStackParamList } from '../types';
import { showMessage } from '../utils/dialog';
import { sanitizeDisplayName } from '../utils/sanitize';

type Nav = NativeStackNavigationProp<AuthStackParamList, 'Signup'>;

export const SignupScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSignup = async () => {
    const displayName = sanitizeDisplayName(name);
    if (!displayName || !email.trim() || !password) {
      showMessage('Missing fields', 'Please fill in all fields.');
      return;
    }
    if (password.length < 6) {
      showMessage('Password too short', 'Password must be at least 6 characters.');
      return;
    }
    setLoading(true);
    try {
      await signUp(email.trim().toLowerCase(), password, displayName);
    } catch (err: any) {
      showMessage('Sign up failed', err.message || 'Something went wrong.');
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
          <Text style={styles.emoji}>🌱</Text>
          <Text style={styles.title}>Start small</Text>
          <Text style={styles.subtitle}>Create your account and begin your tiny wins journey.</Text>
        </View>

        <View style={styles.form}>
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Your name</Text>
            <TextInput
              style={styles.input}
              value={name}
              onChangeText={setName}
              placeholder="What should we call you?"
              placeholderTextColor={Colors.textLight}
              autoCapitalize="words"
              maxLength={50}
            />
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Email</Text>
            <TextInput
              style={styles.input}
              value={email}
              onChangeText={setEmail}
              placeholder="you@example.com"
              placeholderTextColor={Colors.textLight}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
            />
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Password</Text>
            <TextInput
              style={styles.input}
              value={password}
              onChangeText={setPassword}
              placeholder="Min. 6 characters"
              placeholderTextColor={Colors.textLight}
              secureTextEntry
            />
          </View>

          <Button
            title="Create account"
            onPress={handleSignup}
            loading={loading}
            style={styles.btn}
          />
        </View>

        <TouchableOpacity
          onPress={() => navigation.navigate('Login')}
          style={styles.switchRow}
          accessibilityRole="button"
          accessibilityLabel="Go to login"
        >
          <Text style={styles.switchText}>
            Already have an account? <Text style={styles.switchLink}>Sign in</Text>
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
    fontSize: 16,
    lineHeight: 24,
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
