module.exports = {
  root: true,
  extends: '@react-native',
  ignorePatterns: ['web/dist/', 'android/'],
  rules: {
    curly: ['warn', 'multi-line'],
    'prettier/prettier': 'off',
    'react-native/no-inline-styles': 'off',
  },
};
