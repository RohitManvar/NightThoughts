import type { NavigatorScreenParams } from '@react-navigation/native';

/** 'pending' = recorded and saved, still waiting for Whisper. */
export type TranscriptStatus = 'pending' | 'done' | 'failed';

export interface Note {
  id: number;
  title: string;
  transcript: string;
  audioPath: string;
  language: string;
  duration: number; // seconds
  tags: string; // comma-separated Tag values, '' when untagged
  createdAt: string; // ISO date string
  status: TranscriptStatus;
  /** Comma-separated peaks from 0 to 100, '' for notes from before v2. */
  waveform: string;
  /** 1 once a to-do has been ticked off. */
  completed: 0 | 1;
}

/** Screens in the bottom-tab navigator (nested inside 'Tabs'). */
export type TabParamList = {
  Tonight: undefined;
  Thoughts: undefined;
  Week: undefined;
};

/** Screens in the root native-stack navigator. */
export type RootStackParamList = {
  Tabs: NavigatorScreenParams<TabParamList> | undefined;
  /** autoStartKey: changes on every Quick Settings tile tap to retrigger recording. */
  Capture: { autoStartKey?: number } | undefined;
  Thought: { noteId: number };
  Settings: undefined;
};
