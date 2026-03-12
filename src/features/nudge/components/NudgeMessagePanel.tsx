import { Pressable, StyleSheet, Text, View } from 'react-native';

import { theme } from '../../../theme';
import { OutputLanguage } from '../types';

interface NudgeMessagePanelProps {
  active: boolean;
  isLoading: boolean;
  message: string;
  outputLanguage: OutputLanguage;
  onToggleLanguage: () => void;
  toggleDisabled?: boolean;
  tone?: 'default' | 'error';
}

export function NudgeMessagePanel({
  active,
  isLoading,
  message,
  outputLanguage,
  onToggleLanguage,
  toggleDisabled = false,
  tone = 'default',
}: NudgeMessagePanelProps) {
  const isError = tone === 'error';
  const textToRender = message || (isLoading ? '...' : '');

  return (
    <View
      style={[
        styles.card,
        isError ? styles.cardError : styles.cardDefault,
      ]}
    >
      <View style={styles.header}>
        <View style={styles.brandRow}>
          <View style={[styles.brandDot, isError && styles.brandDotError]} />
          <Text style={[styles.brandText, isError && styles.brandTextError]}>
            Blinkko Nudge
          </Text>
        </View>

        <Pressable
          accessibilityLabel={`Switch output language. Current language: ${
            outputLanguage === 'en' ? 'English' : 'Chinese'
          }.`}
          accessibilityRole="button"
          disabled={toggleDisabled}
          onPress={onToggleLanguage}
          style={[
            styles.languageButton,
            toggleDisabled && styles.languageButtonDisabled,
          ]}
        >
          <Text style={styles.languageButtonText}>
            {outputLanguage === 'en' ? 'EN' : '中文'}
          </Text>
        </Pressable>
      </View>

      {active ? (
        <Text style={[styles.messageText, isError && styles.messageTextError]}>{textToRender}</Text>
      ) : (
        <View style={styles.idleSpacer} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 24,
    borderWidth: 1,
    marginBottom: 10,
    minHeight: 126,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  cardDefault: {
    backgroundColor: theme.surface,
    borderColor: theme.border,
  },
  cardError: {
    backgroundColor: '#fff5f2',
    borderColor: '#f2b7a7',
  },
  header: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  brandRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  brandDot: {
    backgroundColor: theme.primary,
    borderRadius: 999,
    height: 8,
    width: 8,
  },
  brandDotError: {
    backgroundColor: theme.danger,
  },
  brandText: {
    color: theme.textMuted,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  brandTextError: {
    color: theme.danger,
  },
  languageButton: {
    alignItems: 'center',
    backgroundColor: '#f1ede7',
    borderRadius: 999,
    justifyContent: 'center',
    minWidth: 40,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  languageButtonDisabled: {
    opacity: 0.5,
  },
  languageButtonText: {
    color: theme.textMuted,
    fontSize: 11,
    fontWeight: '800',
  },
  messageText: {
    color: theme.text,
    fontSize: 17,
    fontWeight: '600',
    letterSpacing: -0.1,
    lineHeight: 24,
  },
  messageTextError: {
    color: theme.danger,
  },
  idleSpacer: {
    minHeight: 62,
  },
});
