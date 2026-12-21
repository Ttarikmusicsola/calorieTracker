export const Theme = {
  colors: {
    background: '#F6F9F7',
    surface: '#FFFFFF',
    surfaceSoft: '#ECFDF5',
    border: '#E2EBE6',
    borderStrong: '#CBD8D1',

    primary: '#10B981',
    primaryDark: '#059669',
    primaryLight: '#D1FAE5',

    calories: '#10B981',
    caloriesOver: '#EF4444',
    protein: '#3B82F6',
    carbs: '#F59E0B',
    fat: '#8B5CF6',

    textPrimary: '#111827',
    textSecondary: '#6B7280',
    textMuted: '#9CA3AF',
    textOnPrimary: '#FFFFFF',

    success: '#10B981',
    warning: '#F59E0B',
    error: '#EF4444',
    info: '#3B82F6',

    ringTrack: '#E6EFEA',
    overlay: 'rgba(17, 24, 39, 0.55)',
  },
  spacing: {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
  },
  radius: {
    sm: 8,
    md: 12,
    lg: 16,
    full: 999,
  },
  typography: {
    title: {
      fontSize: 22,
      fontWeight: '700' as const,
      color: '#111827',
    },
    sectionTitle: {
      fontSize: 16,
      fontWeight: '700' as const,
      color: '#111827',
    },
    body: {
      fontSize: 14,
      fontWeight: '400' as const,
      color: '#111827',
    },
    caption: {
      fontSize: 12,
      fontWeight: '500' as const,
      color: '#6B7280',
    },
  },
} as const;
