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
  >
    <View style={styles.settingIcon}>
      <Text style={styles.settingIconText}>{icon}</Text>
    </View>
    <View style={styles.settingContent}>
      <Text style={styles.settingLabel}>{label}</Text>
      {description && <Text style={styles.settingDesc}>{description}</Text>}
    </View>
    {right && <View style={styles.settingRight}>{right}</View>}
    {onPress && !right && (
      <Text style={styles.chevron}>›</Text>
    )}
  </TouchableOpacity>
);

export const SettingsScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const [notifications, setNotifications] = useState(true);
  const [morningReminder, setMorningReminder] = useState(false);
  const [gentleMode, setGentleMode] = useState(true);

  const toggle = (setter: React.Dispatch<React.SetStateAction<boolean>>, label: string) =>
    (val: boolean) => {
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
        <Text style={styles.sectionTitle}>Notifications</Text>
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
        <Text style={styles.sectionTitle}>Experience</Text>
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
        <SettingRow
          icon="🎨"
          label="Theme"
          description="Warm neutral (default)"
        />
      </Card>

      {/* Support */}
      <Card style={styles.section}>
        <Text style={styles.sectionTitle}>Support</Text>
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
        <Text style={styles.sectionTitle}>Data</Text>
        <SettingRow
          icon="📦"
          label="Export my data"
          description="Get a copy of all your challenge history."
          onPress={() => Alert.alert('Coming soon', 'Data export will be available in a future update.')}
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
              ]
            )
          }
        />
      </Card>

      <Text style={styles.footer}>TinyWins v1.0.0 · Made with 🌱</Text>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { padding: 20, paddingBottom: 48, gap: 16 },

  section: { gap: 4, padding: 16 },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.7,
    marginBottom: 8,
  },

  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    gap: 12,
  },
  settingIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: Colors.cardAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingIconText: { fontSize: 18 },
  settingContent: { flex: 1, gap: 2 },
  settingLabel: { fontSize: 15, fontWeight: '600', color: Colors.text },
  settingDesc: { fontSize: 13, color: Colors.textSecondary, lineHeight: 18 },
  settingRight: { marginLeft: 8 },
  chevron: { fontSize: 20, color: Colors.textLight, fontWeight: '300' },

  divider: {
    height: 1,
    backgroundColor: Colors.border,
    marginLeft: 48,
  },

  footer: {
    textAlign: 'center',
    fontSize: 13,
    color: Colors.textLight,
    paddingVertical: 8,
  },
});
