import React from 'react';
import { TouchableOpacity, Text, StyleSheet, ViewStyle } from 'react-native';
import { Colors, CategoryColors, CategoryLightColors } from '../constants/colors';
import { A11Y_HIT_SLOP, MIN_TOUCH_TARGET } from '../constants/a11y';
import { Category } from '../types';

const CATEGORY_LABELS: Record<Category, string> = {
  health: '🌿 Health',
  social: '💌 Social',
  mindfulness: '🧘 Mindfulness',
  productivity: '⚡ Productivity',
  environment: '🌍 Environment',
};

interface CategoryPillProps {
  category: Category;
  selected?: boolean;
  onPress?: () => void;
  style?: ViewStyle;
}

export const CategoryPill: React.FC<CategoryPillProps> = ({
  category,
  selected = false,
  onPress,
  style,
}) => {
  const color = CategoryColors[category];
  const lightColor = CategoryLightColors[category];

  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.75}
      disabled={!onPress}
      hitSlop={A11Y_HIT_SLOP}
      accessibilityRole="button"
      accessibilityLabel={`${category} category${selected ? ', selected' : ''}`}
      accessibilityState={{ selected }}
      style={[styles.pill, { backgroundColor: selected ? color : lightColor }, style]}
    >
      <Text style={[styles.label, { color: selected ? Colors.white : color }]}>
        {CATEGORY_LABELS[category]}
      </Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  label: {
    fontSize: 14,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  pill: {
    alignSelf: 'flex-start',
    borderRadius: 100,
    minHeight: MIN_TOUCH_TARGET,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
});
