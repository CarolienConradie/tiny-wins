import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Colors } from '../constants/colors';

export const PublicDemoBanner: React.FC = () => (
  <View style={styles.banner} accessibilityRole="alert">
    <Text style={styles.text}>Public demo — seeded data only. Nothing you do is saved.</Text>
  </View>
);

const styles = StyleSheet.create({
  banner: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  text: {
    color: Colors.background,
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
  },
});
