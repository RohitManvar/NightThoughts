import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTheme } from '../ThemeContext';
import { radius, spacing } from '../theme';

interface ButtonProps {
  label: string;
  onPress: () => void;
  icon?: string;
  variant?: 'primary' | 'quiet';
}

export function Button({ label, onPress, icon, variant = 'primary' }: ButtonProps) {
  const { colors } = useTheme();
  const primary = variant === 'primary';
  const color = primary ? colors.onMoon : colors.text;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.button,
        primary && { backgroundColor: colors.moon },
        pressed && styles.pressed,
      ]}>
      {icon && <Icon name={icon} size={18} color={color} />}
      <Text style={[styles.label, { color }]}>{label}</Text>
    </Pressable>
  );
}

interface IconButtonProps {
  icon: string;
  /** Read by screen readers, since there is no visible text. */
  label: string;
  onPress: () => void;
}

export function IconButton({ icon, label, onPress }: IconButtonProps) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.icon, pressed && styles.pressed]}>
      <Icon name={icon} size={22} color={colors.text} />
    </Pressable>
  );
}

interface ChipProps {
  label: string;
  selected: boolean;
  onPress: () => void;
  icon?: string;
}

export function Chip({ label, selected, onPress, icon }: ChipProps) {
  const { colors } = useTheme();
  const color = selected ? colors.onMoon : colors.textDim;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      hitSlop={{ top: 6, bottom: 6 }}
      style={({ pressed }) => [
        styles.chip,
        { backgroundColor: selected ? colors.moon : colors.surfaceHigh },
        pressed && styles.pressed,
      ]}>
      {icon && <Icon name={icon} size={15} color={color} />}
      <Text style={[styles.chipLabel, { color }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 52,
    borderRadius: radius.full,
    paddingHorizontal: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  label: { fontSize: 16, fontWeight: '600' },
  icon: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chip: {
    minHeight: 36,
    borderRadius: radius.full,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  chipLabel: { fontSize: 14, fontWeight: '600' },
  pressed: { opacity: 0.65 },
});
