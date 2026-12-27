import React, { useEffect } from 'react';
import { StatusBar, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import AppNavigator from './src/navigation/AppNavigator';
import { resumePending } from './src/services/transcriptionQueue';
import { ThemeProvider, useTheme } from './src/ThemeContext';

function Root() {
  const { colors, isDark } = useTheme();

  useEffect(() => {
    // Finish anything that was interrupted when the app last closed.
    resumePending().catch(e =>
      console.warn('[NightThoughts] Could not resume transcription:', e),
    );
  }, []);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor={colors.bg}
      />
      <AppNavigator />
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <Root />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
