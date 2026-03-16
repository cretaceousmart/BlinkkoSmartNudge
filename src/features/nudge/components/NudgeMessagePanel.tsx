import { useEffect, useRef } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { theme } from '../../../theme';
import { OutputLanguage } from '../types';

interface NudgeMessagePanelProps {
  active: boolean;
  isLoading: boolean;
  message: string;
  thinkingEnabled: boolean;
  outputLanguage: OutputLanguage;
  onToggleThinking: () => void;
  onToggleLanguage: () => void;
  toggleDisabled?: boolean;
  tone?: 'default' | 'error';
}

export function NudgeMessagePanel({
  active,
  isLoading,
  message,
  thinkingEnabled,
  outputLanguage,
  onToggleThinking,
  onToggleLanguage,
  toggleDisabled = false,
  tone = 'default',
}: NudgeMessagePanelProps) {
  const isError = tone === 'error';
  const hasMessage = Boolean(message);
  const shouldShowLoadingIndicator = isLoading && !hasMessage;
  const contentScrollRef = useRef<ScrollView>(null);
  const thinkingButtonText = outputLanguage === 'en'
    ? thinkingEnabled
      ? 'Think On'
      : 'Think Off'
    : thinkingEnabled
      ? '思考开'
      : '思考关';

  useEffect(() => {
    if (!active) {
      return;
    }

    requestAnimationFrame(() => {
      contentScrollRef.current?.scrollToEnd({ animated: true });
    });
  }, [active, message]);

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

        <View style={styles.controlsRow}>
          <Pressable
            accessibilityLabel={`Toggle thinking mode. Current mode: ${
              thinkingEnabled ? 'on' : 'off'
            }.`}
            accessibilityRole="button"
            disabled={toggleDisabled}
            onPress={onToggleThinking}
            style={[
              styles.iconButton,
              styles.thinkingButton,
              thinkingEnabled && styles.thinkingButtonActive,
              toggleDisabled && styles.controlDisabled,
            ]}
          >
            <Text
              style={[
                styles.languageButtonText,
                thinkingEnabled && styles.thinkingButtonTextActive,
              ]}
            >
              {thinkingButtonText}
            </Text>
          </Pressable>
          <Pressable
            accessibilityLabel={`Switch output language. Current language: ${
              outputLanguage === 'en' ? 'English' : 'Chinese'
            }.`}
            accessibilityRole="button"
            disabled={toggleDisabled}
            onPress={onToggleLanguage}
            style={[
              styles.iconButton,
              toggleDisabled && styles.controlDisabled,
            ]}
          >
            <Text style={styles.languageButtonText}>
              {outputLanguage === 'en' ? 'EN' : '中文'}
            </Text>
          </Pressable>
        </View>
      </View>

      {active ? (
        <ScrollView
          contentContainerStyle={styles.contentScrollBody}
          nestedScrollEnabled
          ref={contentScrollRef}
          showsVerticalScrollIndicator
          style={styles.contentScroll}
        >
          {shouldShowLoadingIndicator ? (
            <View style={styles.loadingIndicatorRow}>
              <ActivityIndicator color={theme.primary} size="small" />
            </View>
          ) : null}
          {hasMessage ? (
            <Text
              style={[
                styles.messageText,
                isError && styles.messageTextError,
              ]}
            >
              {message}
            </Text>
          ) : null}
        </ScrollView>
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
  controlsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  iconButton: {
    alignItems: 'center',
    backgroundColor: '#f1ede7',
    borderRadius: 999,
    justifyContent: 'center',
    minWidth: 40,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  thinkingButton: {
    minWidth: 78,
  },
  thinkingButtonActive: {
    backgroundColor: '#ffe1c4',
  },
  controlDisabled: {
    opacity: 0.5,
  },
  languageButtonText: {
    color: theme.textMuted,
    fontSize: 11,
    fontWeight: '800',
  },
  thinkingButtonTextActive: {
    color: theme.primaryDark,
  },
  contentScroll: {
    maxHeight: 240,
  },
  contentScrollBody: {
    paddingBottom: 2,
  },
  loadingIndicatorRow: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 62,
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
