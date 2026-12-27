import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';
import { useReduceMotion } from '../hooks/useReduceMotion';
import { useTheme } from '../ThemeContext';
import { moonPhase } from '../utils/moonPhase';
import Moon from './Moon';

interface Props {
  size: number;
  recording?: boolean;
  /** Loudness from 0 to 1, drives the glow while recording. */
  level?: number;
  label: string;
  onPress: () => void;
}

const HALOS = [
  { scale: 1.16, reach: 0.12, opacity: 0.1 },
  { scale: 1.36, reach: 0.3, opacity: 0.06 },
  { scale: 1.6, reach: 0.55, opacity: 0.035 },
];

/** Tonight's moon as the record button: it turns full while listening. */
export default function MoonButton({
  size,
  recording = false,
  level = 0,
  label,
  onPress,
}: Props) {
  const { colors } = useTheme();
  const reduceMotion = useReduceMotion();
  const fullness = useRef(new Animated.Value(recording ? 1 : 0)).current;
  const glow = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fullness, {
      toValue: recording ? 1 : 0,
      duration: reduceMotion ? 0 : 700,
      useNativeDriver: true,
    }).start();
  }, [recording, reduceMotion, fullness]);

  useEffect(() => {
    Animated.timing(glow, {
      toValue: reduceMotion ? 0 : level,
      duration: 160,
      useNativeDriver: true,
    }).start();
  }, [level, reduceMotion, glow]);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.wrap,
        { width: size, height: size },
        pressed && styles.pressed,
      ]}>
      {HALOS.map(h => (
        <Animated.View
          key={h.scale}
          pointerEvents="none"
          style={{
            position: 'absolute',
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: colors.moon,
            opacity: h.opacity,
            transform: [
              {
                scale: glow.interpolate({
                  inputRange: [0, 1],
                  outputRange: [h.scale, h.scale + h.reach],
                }),
              },
            ],
          }}
        />
      ))}
      <Moon size={size} phase={moonPhase().phase} textured />
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: fullness }]}>
        <Moon size={size} phase={0.5} textured />
        <View style={[StyleSheet.absoluteFill, styles.center]}>
          <View style={[styles.stop, { backgroundColor: colors.onMoon }]} />
        </View>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', justifyContent: 'center' },
  center: { alignItems: 'center', justifyContent: 'center' },
  stop: { width: 32, height: 32, borderRadius: 8 },
  pressed: { transform: [{ scale: 0.97 }] },
});
