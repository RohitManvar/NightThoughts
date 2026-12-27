import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTheme } from '../ThemeContext';

interface Props {
  /** Peaks from 0 to 1. */
  peaks: number[];
  /** Played share, from 0 to 1. */
  progress: number;
  height: number;
  onSeek: (fraction: number) => void;
}

const STEP = 0.1;

export default function Waveform({ peaks, progress, height, onSeek }: Props) {
  const { colors } = useTheme();
  const [width, setWidth] = useState(0);
  const clamp = (v: number) => Math.min(1, Math.max(0, v));

  return (
    <Pressable
      onLayout={e => setWidth(e.nativeEvent.layout.width)}
      onPress={e => {
        // Mouse clicks in the browser demo report offsetX instead.
        const event = e.nativeEvent as { locationX?: number; offsetX?: number };
        const x = event.locationX ?? event.offsetX;
        if (width > 0 && x != null) onSeek(clamp(x / width));
      }}
      accessibilityRole="adjustable"
      accessibilityLabel="Playback position"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(progress * 100) }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={e =>
        onSeek(
          clamp(
            progress + (e.nativeEvent.actionName === 'increment' ? STEP : -STEP),
          ),
        )
      }
      style={[styles.row, { height }]}>
      {peaks.map((peak, i) => (
        <View
          // Touches must land on the row, or locationX is relative to a bar.
          pointerEvents="none"
          key={i}
          style={{
            width: 3,
            borderRadius: 2,
            height: Math.max(3, peak * height),
            backgroundColor:
              (i + 0.5) / peaks.length <= progress
                ? colors.moon
                : colors.moonShadow,
          }}
        />
      ))}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
