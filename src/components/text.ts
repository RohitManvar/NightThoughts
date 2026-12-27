import { StyleSheet } from 'react-native';
import { fonts } from '../theme';

/** Shared type styles; colour is applied where they are used. */
export const type = StyleSheet.create({
  title: {
    fontFamily: fonts.voice,
    fontSize: 34,
    lineHeight: 40,
    letterSpacing: -0.4,
  },
  heading: { fontSize: 15, fontWeight: '600' },
  body: { fontSize: 15, lineHeight: 22 },
  small: { fontSize: 13, lineHeight: 19 },
});
