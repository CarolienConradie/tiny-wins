import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Switch,
  TouchableOpacity,
  Alert,
  Linking,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Colors } from '../constants/colors';
import { Card } from '../components/Card';

interface SettingRowProps {
  icon: string;
  label: string;
  description?: string;
  onPress?: () => void;
  right?: React.ReactNode;
}

const SettingRow: React.FC<SettingRowProps> = ({ icon, label, description, onPress, right }) => (
  <TouchableOpacity
    onPress={onPress}
    disabled={!onPress}
    activeOpacity={onPress ? 0.7 : 1}
    style={styles.settingRow}
    accessibilityRole="button"
    accessibilityLabel={description ? `${label}, ${description}` : label}
    accessibilityState={{ disabled: !onPress }}
  >
    <View style={styles.settingIcon}>
      <Text style={styles.settingIconText}>{icon}</Text>
    </View>
    <View style={styles.settingContent}>
      <Text style={styles.settingLabel}>{label}</Text>
      {description && <Text style={styles.settingDesc}>{description}</Text>}
    </View>
    {right && <View style={styles.settingRight}>{right}</View>}
    {onPress && !right && <Text style={styles.chevron}>›</Text>}
  </TouchableOpacity>
);

export const SettingsScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const [notifications, setNotifications] = useState(true);
  const [morningReminder, setMorningReminder] = useState(false);
  const [gentleMode, setGentleMode] = useState(true);

  const toggle =
    (setter: React.Dispatch<React.SetStateAction<boolean>>, label: string) => (val: boolean) => {
      setter(val);
    };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Notifications */}
      <Card style={styles.section}>
        <Text style={styles.sectionTitle} accessibilityRole="header">
          Notifications
        </Text>
        <SettingRow
          icon="🔔"
          label="Daily reminder"
          description="Get a gentle nudge to complete your challenge."
          right={
            <Switch
              value={notifications}
              onValueChange={toggle(setNotifications, 'notifications')}
              trackColor={{ false: Colors.border, true: Colors.primaryLight }}
              thumbColor={notifications ? Colors.primary : Colors.card}
            />
          }
        />
        <View style={styles.divider} />
        <SettingRow
          icon="🌅"
          label="Morning check-in"
          description="See your challenge when the day begins."
          right={
            <Switch
              value={morningReminder}
              onValueChange={toggle(setMorningReminder, 'morning')}
              trackColor={{ false: Colors.border, true: Colors.primaryLight }}
              thumbColor={morningReminder ? Colors.primary : Colors.card}
            />
          }
        />
      </Card>

      {/* Experience */}
      <Card style={styles.section}>
        <Text style={styles.sectionTitle} accessibilityRole="header">
          Experience
        </Text>
        <SettingRow
          icon="🌿"
          label="Gentle mode"
          description="Softer language, no pressure. Always on is our default."
          right={
            <Switch
              value={gentleMode}
              onValueChange={toggle(setGentleMode, 'gentle')}
              trackColor={{ false: Colors.border, true: Colors.primaryLight }}
              thumbColor={gentleMode ? Colors.primary : Colors.card}
            />
          }
        />
        <View style={styles.divider} />
        <SettingRow icon="🎨" label="Theme" description="Warm neutral (default)" />
      </Card>

      {/* Support */}
      <Card style={styles.section}>
        <Text style={styles.sectionTitle} accessibilityRole="header">
          Support
        </Text>
        <SettingRow
          icon="📧"
          label="Send feedback"
          onPress={() => Linking.openURL('mailto:hello@tinywins.app?subject=Feedback')}
        />
        <View style={styles.divider} />
        <SettingRow
          icon="🔒"
          label="Privacy policy"
          onPress={() => navigation.navigate('Privacy')}
        />
        <View style={styles.divider} />
        <SettingRow
          icon="📄"
          label="Terms of service"
          onPress={() => navigation.navigate('Terms')}
        />
      </Card>

      {/* Data */}
      <Card style={styles.section}>
        <Text style={styles.sectionTitle} accessibilityRole="header">
          Data
        </Text>
        <SettingRow
          icon="📦"
          label="Export my data"
          description="Get a copy of all your challenge history."
          onPress={() =>
            Alert.alert('Coming soon', 'Data export will be available in a future update.')
          }
        />
        <View style={styles.divider} />
        <SettingRow
          icon="🗑️"
          label="Delete account"
          description="Permanently remove all your data."
          onPress={() =>
            Alert.alert(
              'Delete account?',
              'This will permanently delete all your data and cannot be undone.',
              [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Delete', style: 'destructive', onPress: () => {} },
              ],
            )
          }
        />
      </Card>

      <Text style={styles.footer}>TinyWins v1.0.0 · Made with 🌱</Text>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  chevron: { color: Colors.textLight, fontSize: 20, fontWeight: '300' },
  container: { backgroundColor: Colors.background, flex: 1 },

  content: { gap: 16, padding: 20, paddingBottom: 48 },
  divider: {
    backgroundColor: Colors.border,
    height: 1,
    marginLeft: 48,
  },

  footer: {
    color: Colors.textLight,
    fontSize: 13,
    paddingVertical: 8,
    textAlign: 'center',
  },
  section: { gap: 4, padding: 16 },
  sectionTitle: {
    color: Colors.textSecondary,
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.7,
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  settingContent: { flex: 1, gap: 2 },
  settingDesc: { color: Colors.textSecondary, fontSize: 13, lineHeight: 18 },
  settingIcon: {
    alignItems: 'center',
    backgroundColor: Colors.cardAlt,
    borderRadius: 10,
    height: 36,
    justifyContent: 'center',
    width: 36,
  },
  settingIconText: { fontSize: 18 },
  settingLabel: { color: Colors.text, fontSize: 15, fontWeight: '600' },

  settingRight: { marginLeft: 8 },

  settingRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
    paddingVertical: 10,
  },
});
