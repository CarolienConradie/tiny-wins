import React from 'react';
import { ScrollView, Text, StyleSheet } from 'react-native';
import { Colors } from '../constants/colors';

export const TermsScreen: React.FC = () => (
  <ScrollView
    style={styles.container}
    contentContainerStyle={styles.content}
    showsVerticalScrollIndicator={false}
  >
    <Text style={styles.title}>Terms of Service</Text>
    <Text style={styles.updated}>Last updated: July 2026</Text>

    <Text style={styles.heading}>Using TinyWins</Text>
    <Text style={styles.body}>
      TinyWins is a personal growth tool. You are responsible for how you use
      it — it is not a substitute for professional medical or mental health
      advice. If you are in crisis, please reach out to a qualified
      professional or emergency service.
    </Text>

    <Text style={styles.heading}>Your Account</Text>
    <Text style={styles.body}>
      You are responsible for maintaining your account and the data associated
      with it. You may delete your account at any time from Settings.
    </Text>

    <Text style={styles.heading}>Acceptable Use</Text>
    <Text style={styles.body}>
      Use TinyWins for its intended purpose: tracking small daily challenges.
      Do not misuse the service, attempt to access other users' data, or use
      it for any unlawful purpose.
    </Text>

    <Text style={styles.heading}>Changes</Text>
    <Text style={styles.body}>
      We may update these terms from time to time. Continued use after changes
      means you accept the updated terms.
    </Text>
  </ScrollView>
);

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { padding: 20, paddingBottom: 48, gap: 12 },
  title: { fontSize: 26, fontWeight: '800', color: Colors.text, marginBottom: 4 },
  updated: { fontSize: 13, color: Colors.textLight, marginBottom: 16 },
  heading: { fontSize: 16, fontWeight: '700', color: Colors.text, marginTop: 8 },
  body: { fontSize: 15, color: Colors.textSecondary, lineHeight: 23 },
});
