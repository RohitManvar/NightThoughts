import React, { useEffect, useState } from 'react';
import {
  DefaultTheme,
  NavigationContainer,
  createNavigationContainerRef,
} from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import CaptureScreen from '../screens/CaptureScreen';
import SettingsScreen from '../screens/SettingsScreen';
import ThoughtScreen from '../screens/ThoughtScreen';
import ThoughtsScreen from '../screens/ThoughtsScreen';
import TonightScreen from '../screens/TonightScreen';
import WeekScreen from '../screens/WeekScreen';
import {
  onQuickRecord,
  wasLaunchedForQuickRecord,
} from '../services/quickRecordService';
import {
  onReminderPress,
  wasOpenedFromReminder,
} from '../services/reminderService';
import { useTheme } from '../ThemeContext';
import { RootStackParamList, TabParamList } from '../types';

const Tab = createBottomTabNavigator<TabParamList>();
const Stack = createNativeStackNavigator<RootStackParamList>();
const navigationRef = createNavigationContainerRef<RootStackParamList>();

type CaptureParams = RootStackParamList['Capture'];

function openCapture(params: CaptureParams) {
  if (navigationRef.isReady()) navigationRef.navigate('Capture', params);
}

const tabIcon =
  (name: string) =>
  ({ color }: { color: string }) =>
    <Icon name={name} color={color} size={24} />;

const TAB_ICONS = {
  Tonight: tabIcon('moon-waning-crescent'),
  Thoughts: tabIcon('text-box-outline'),
  Week: tabIcon('calendar-week'),
};

function Tabs() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarIcon: TAB_ICONS[route.name],
        tabBarStyle: {
          backgroundColor: colors.bg,
          borderTopColor: colors.line,
          elevation: 0,
          height: 64 + insets.bottom,
          paddingTop: 8,
          paddingBottom: insets.bottom + 8,
        },
        tabBarLabelStyle: { fontSize: 12, fontWeight: '600' },
        tabBarActiveTintColor: colors.text,
        tabBarInactiveTintColor: colors.textDim,
        tabBarLabelPosition: 'below-icon',
        tabBarHideOnKeyboard: true,
      })}>
      <Tab.Screen name="Tonight" component={TonightScreen} />
      <Tab.Screen name="Thoughts" component={ThoughtsScreen} />
      <Tab.Screen name="Week" component={WeekScreen} />
    </Tab.Navigator>
  );
}

export default function AppNavigator() {
  const { colors, isDark } = useTheme();
  // undefined = still finding out how the app was opened. Rendering waits for
  // it, so a launch over the lock screen never flashes the notes underneath.
  const [launch, setLaunch] = useState<{ capture?: { autoStartKey?: number } }>();

  useEffect(() => {
    (async () => {
      const fromTile = await wasLaunchedForQuickRecord();
      const fromReminder =
        !fromTile && (await wasOpenedFromReminder().catch(() => false));
      if (fromTile) setLaunch({ capture: { autoStartKey: Date.now() } });
      else setLaunch(fromReminder ? { capture: {} } : {});
    })();
  }, []);

  useEffect(() => {
    const stops = [
      onQuickRecord(() => openCapture({ autoStartKey: Date.now() })),
      onReminderPress(() => openCapture(undefined)),
    ];
    return () => stops.forEach(stop => stop());
  }, []);

  if (!launch) return null;

  return (
    <NavigationContainer
      ref={navigationRef}
      initialState={
        launch.capture && {
          index: 1,
          routes: [
            { name: 'Tabs' },
            { name: 'Capture', params: launch.capture },
          ],
        }
      }
      theme={{
        ...DefaultTheme,
        dark: isDark,
        colors: {
          ...DefaultTheme.colors,
          background: colors.bg,
          card: colors.bg,
          text: colors.text,
          border: colors.line,
          primary: colors.moon,
        },
      }}>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="Tabs" component={Tabs} />
        <Stack.Screen
          name="Capture"
          component={CaptureScreen}
          options={{ animation: 'fade' }}
        />
        <Stack.Screen name="Thought" component={ThoughtScreen} />
        <Stack.Screen name="Settings" component={SettingsScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
