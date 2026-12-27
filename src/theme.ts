// Night is the home palette: warm moonlight on violet-black, low in blue light.
// Day is the same room with the curtains open.
//
// Type rule: the user's words, and lines spoken to the user, are set in
// Newsreader. Controls and metadata use the system sans.

export type ThemeColors = {
  bg: string;
  surface: string;
  surfaceHigh: string;
  line: string;
  /** Primary action fill, and the lit side of the moon. */
  moon: string;
  /** Text and icons on top of `moon`. */
  onMoon: string;
  /** The unlit side of the moon. */
  moonShadow: string;
  text: string;
  textDim: string;
  danger: string;
};

export const nightColors: ThemeColors = {
  bg: '#12111C',
  surface: '#1B1A28',
  surfaceHigh: '#272538',
  line: '#2C2A3D',
  moon: '#F2DDB2',
  onMoon: '#1C1829',
  moonShadow: '#2A283C',
  text: '#EDE8DF',
  textDim: '#A29DB3',
  danger: '#F08A7E',
};

export const dayColors: ThemeColors = {
  bg: '#ECEBF2',
  surface: '#F8F7FB',
  surfaceHigh: '#DEDCE9',
  line: '#D5D2E2',
  moon: '#3B3466',
  onMoon: '#FAF3E3',
  moonShadow: '#CFCBE0',
  text: '#1D1A2E',
  textDim: '#5F5A78',
  danger: '#B3372B',
};

export const fonts = {
  voice: 'Newsreader_400Regular',
  voiceItalic: 'Newsreader_400Regular_Italic',
  voiceMedium: 'Newsreader_500Medium',
};

export const radius = { sm: 10, md: 16, lg: 24, full: 999 };

export const spacing = { xs: 6, sm: 10, md: 16, lg: 24, xl: 36 };
