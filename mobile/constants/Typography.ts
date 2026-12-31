import { StyleSheet } from 'react-native';
import { Colors } from './Colors';

export const Typography = StyleSheet.create({
  h1: { fontSize: 28, fontWeight: '700', color: Colors.textPrimary, lineHeight: 36 },
  h2: { fontSize: 22, fontWeight: '700', color: Colors.textPrimary, lineHeight: 30 },
  h3: { fontSize: 18, fontWeight: '600', color: Colors.textPrimary, lineHeight: 26 },
  h4: { fontSize: 16, fontWeight: '600', color: Colors.textPrimary, lineHeight: 24 },
  bodyLarge: { fontSize: 16, fontWeight: '400', color: Colors.textPrimary, lineHeight: 24 },
  body: { fontSize: 14, fontWeight: '400', color: Colors.textPrimary, lineHeight: 22 },
  bodySmall: { fontSize: 12, fontWeight: '400', color: Colors.textSecondary, lineHeight: 18 },
  caption: { fontSize: 11, fontWeight: '400', color: Colors.textMuted, lineHeight: 16 },
  label: { fontSize: 13, fontWeight: '500', color: Colors.textSecondary, lineHeight: 20 },
  buttonText: { fontSize: 15, fontWeight: '600', color: Colors.textInverse },
  buttonTextSm: { fontSize: 13, fontWeight: '600', color: Colors.textInverse },
  link: { fontSize: 14, fontWeight: '500', color: Colors.accent },
  mono: { fontSize: 13, fontFamily: 'monospace', color: Colors.textPrimary },
});
