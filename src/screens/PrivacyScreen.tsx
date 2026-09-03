import React from 'react';
import { ScrollView, Text, StyleSheet } from 'react-native';
import { Colors } from '../constants/colors';

export const PrivacyScreen: React.FC = () => (
  <ScrollView
    style={styles.container}
    contentContainerStyle={styles.content}
    showsVerticalScrollIndicator={false}
  >
    <Text style={styles.title}>Privacy Policy</Text>
    <Text style={styles.updated}>Last updated: July 2026</Text>

    <Text style={styles.heading}>Data We Collect</Text>
    <Text style={styles.body}>
      TinyWins stores the challenges you complete, the time you complete them, and optional notes
      you write. This data is linked to your account email. We do not collect location, contacts, or
      device identifiers beyond what is necessary for push notifications.
    </Text>

    <Text style={styles.heading}>How We Use It</Text>
    <Text style={styles.body}>
      Your completion history personalises your experience — streak tracking, coaching messages,
      chapter progress, and challenge recommendations. We never sell your data or share it with
      third parties for advertising.
    </Text>

    <Text style={styles.heading}>AI Coaching</Text>
    <Text style={styles.body}>
      Conversation history with the AI coach is stored locally and in Firestore to maintain
      continuity. You can clear your conversation at any time from the coach screen.
    </Text>

    <Text style={styles.heading}>Data Export & Deletion</Text>
    <Text style={styles.body}>
      You can export all your data or delete your account from Settings. When you delete your
      account, all challenge history, streaks, and personal information are permanently removed.
    </Text>

    <Text style={styles.heading}>Contact</Text>
    <Text style={styles.body}>Questions about your data? Email hello@tinywins.app.</Text>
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
