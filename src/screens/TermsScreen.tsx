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
      TinyWins is a personal growth tool. You are responsible for how you use it — it is not a
      substitute for professional medical or mental health advice. If you are in crisis, please
      reach out to a qualified professional or emergency service.
    </Text>

    <Text style={styles.heading}>Your Account</Text>
    <Text style={styles.body}>
      You are responsible for maintaining your account and the data associated with it. You may
      delete your account at any time from Settings.
    </Text>

    <Text style={styles.heading}>Acceptable Use</Text>
    <Text style={styles.body}>
      {`Use TinyWins for its intended purpose: tracking small daily challenges. Do not misuse the service, attempt to access other users' data, or use it for any unlawful purpose.`}
    </Text>

    <Text style={styles.heading}>Changes</Text>
    <Text style={styles.body}>
      We may update these terms from time to time. Continued use after changes means you accept the
      updated terms.
    </Text>
  </ScrollView>
);

const styles = StyleSheet.create({
  body: { color: Colors.textSecondary, fontSize: 15, lineHeight: 23 },
  container: { backgroundColor: Colors.background, flex: 1 },
  content: { gap: 12, padding: 20, paddingBottom: 48 },
  heading: { color: Colors.text, fontSize: 16, fontWeight: '700', marginTop: 8 },
  title: { color: Colors.text, fontSize: 26, fontWeight: '800', marginBottom: 4 },
  updated: { color: Colors.textLight, fontSize: 13, marginBottom: 16 },
});
