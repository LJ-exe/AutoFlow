// AutoFlow ERP — Design System Colors
export const Colors = {
  // Primary palette
  primary: '#0F2D55',       // Navy blue — headers, primary buttons
  primaryLight: '#1A4080',  // Lighter navy
  accent: '#00B4D8',        // Cyan/turquoise — actions, highlights
  accentLight: '#90E0EF',   // Light cyan

  // Backgrounds
  background: '#F4F6F9',    // Page background
  surface: '#FFFFFF',       // Cards, panels
  surfaceAlt: '#EEF2F7',    // Subtle background

  // Text
  textPrimary: '#1A1A2E',
  textSecondary: '#6B7280',
  textMuted: '#9CA3AF',
  textInverse: '#FFFFFF',

  // Status colors
  success: '#10B981',
  successLight: '#D1FAE5',
  warning: '#F59E0B',
  warningLight: '#FEF3C7',
  error: '#EF4444',
  errorLight: '#FEE2E2',
  info: '#3B82F6',
  infoLight: '#DBEAFE',

  // Borders
  border: '#E5E7EB',
  borderLight: '#F3F4F6',

  // Status chips
  statusPending: '#F59E0B',
  statusConfirmed: '#3B82F6',
  statusInProgress: '#8B5CF6',
  statusCompleted: '#10B981',
  statusCancelled: '#EF4444',
  statusDraft: '#9CA3AF',

  // Misc
  overlay: 'rgba(0,0,0,0.5)',
  shadow: 'rgba(0,0,0,0.08)',
  divider: '#E5E7EB',
};

export type ColorKey = keyof typeof Colors;
