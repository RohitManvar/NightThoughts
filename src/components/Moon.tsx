import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '../ThemeContext';

interface Props {
  size: number;
  /** 0 = new, 0.5 = full, 1 = new again. */
  phase: number;
  /** Surface detail, for large moons only. */
  textured?: boolean;
}

const MARIA = [
  { left: 0.24, top: 0.2, size: 0.27 },
  { left: 0.52, top: 0.4, size: 0.18 },
  { left: 0.32, top: 0.62, size: 0.14 },
  { left: 0.68, top: 0.22, size: 0.1 },
];

/**
 * A moon at any phase, drawn with plain views: one lit half, plus an ellipse
 * across the middle that extends the light (gibbous) or the dark (crescent).
 */
export default function Moon({ size, phase, textured }: Props) {
  const { colors } = useTheme();
  // Never fully dark: this doubles as a button, so keep a sliver visible.
  const p = Math.min(0.94, Math.max(0.06, phase));
  const terminator = Math.cos(2 * Math.PI * p);
  const waxing = p < 0.5;

  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: colors.moonShadow,
        overflow: 'hidden',
      }}>
      <View
        style={[
          styles.fill,
          {
            width: size / 2,
            left: waxing ? size / 2 : 0,
            backgroundColor: colors.moon,
          },
        ]}
      />
      <View
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: terminator > 0 ? colors.moonShadow : colors.moon,
          transform: [{ scaleX: Math.max(0.001, Math.abs(terminator)) }],
        }}
      />
      {textured &&
        MARIA.map(m => (
          <View
            key={m.left}
            style={{
              position: 'absolute',
              left: m.left * size,
              top: m.top * size,
              width: m.size * size,
              height: m.size * size,
              borderRadius: size,
              backgroundColor: colors.bg,
              opacity: 0.07,
            }}
          />
        ))}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { position: 'absolute', top: 0, bottom: 0 },
});
