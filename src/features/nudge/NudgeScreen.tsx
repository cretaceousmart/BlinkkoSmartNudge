import { useEffect, useRef, useState } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type KeyboardEvent,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  TOKEN_HARD_LIMIT,
} from './constants';
import { ContextForm } from './components/ContextForm';
import { NudgeMessagePanel } from './components/NudgeMessagePanel';
import { useNudgeComposer } from './hooks/useNudgeComposer';
import { useNudgeGenerator } from './hooks/useNudgeGenerator';
import { theme } from '../../theme';

type FocusedField = 'lastSocialHours' | 'interests' | null;

export function NudgeScreen() {
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ScrollView>(null);
  const [focusedField, setFocusedField] = useState<FocusedField>(null);
  const [keyboardInset, setKeyboardInset] = useState(0);
  const {
    context,
    interestsValue,
    setGlowIndex,
    setInterests,
    setLastSocialHours,
    setOutputLanguage,
    setPersonality,
    setTimeOfDay,
    setWeather,
  } = useNudgeComposer();
  const {
    dailyTokenTotal,
    displayedText,
    errorMessage,
    generate,
    generationState,
    hardLimitReached,
    isHydrated,
    resetDailyUsage,
    softLimitReached,
    thinkingEnabled,
    toggleThinkingEnabled,
  } = useNudgeGenerator();

  const isGenerating = generationState === 'streaming';
  const formDisabled = isGenerating;
  const generateDisabled = isGenerating || !isHydrated;
  const panelMessage = errorMessage ?? displayedText;
  const isMessageActive = Boolean(errorMessage || displayedText || isGenerating);
  const budgetText = `${dailyTokenTotal.toLocaleString()} / ${TOKEN_HARD_LIMIT.toLocaleString()} tokens`;

  const scrollFocusedFieldIntoView = () => {
    requestAnimationFrame(() => {
      scrollRef.current?.scrollToEnd({ animated: true });
    });
  };

  useEffect(() => {
    if (!focusedField || keyboardInset === 0) {
      return;
    }

    scrollFocusedFieldIntoView();
  }, [focusedField, keyboardInset]);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const handleKeyboardShow = (event: KeyboardEvent) => {
      const nextInset = Math.max(0, event.endCoordinates.height - insets.bottom);

      setKeyboardInset(nextInset);
    };

    const handleKeyboardHide = () => {
      setKeyboardInset(0);
    };

    const showSubscription = Keyboard.addListener(showEvent, handleKeyboardShow);
    const hideSubscription = Keyboard.addListener(hideEvent, handleKeyboardHide);

    return () => {
      showSubscription.remove();
      hideSubscription.remove();
    };
  }, [insets.bottom]);

  const handleFieldFocus = (field: Exclude<FocusedField, null>) => {
    setFocusedField(field);

    if (keyboardInset > 0) {
      scrollFocusedFieldIntoView();
    }
  };

  const handleFieldBlur = () => {
    setFocusedField(null);
  };

  return (
    <SafeAreaView edges={['top', 'left', 'right', 'bottom']} style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 6 : 0}
        style={styles.keyboardAvoider}
      >
        <View
          style={[
            styles.container,
            {
              paddingBottom: 8,
              paddingHorizontal: 16,
              paddingTop: 10,
            },
          ]}
        >
          <NudgeMessagePanel
            active={isMessageActive}
            isLoading={isGenerating}
            message={panelMessage}
            onToggleThinking={toggleThinkingEnabled}
            onToggleLanguage={() => setOutputLanguage(context.outputLanguage === 'en' ? 'zh' : 'en')}
            outputLanguage={context.outputLanguage}
            thinkingEnabled={thinkingEnabled}
            toggleDisabled={isGenerating}
            tone={errorMessage ? 'error' : 'default'}
          />

          <ScrollView
            contentContainerStyle={styles.content}
            keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
            keyboardShouldPersistTaps="handled"
            ref={scrollRef}
            style={styles.formScroll}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.stage}>
              <View style={styles.formCard}>
                <ContextForm
                  context={context}
                  disabled={formDisabled}
                  interestsValue={interestsValue}
                  onFieldBlur={handleFieldBlur}
                  onFieldFocus={handleFieldFocus}
                  onGlowIndexChange={setGlowIndex}
                  onInterestsChange={setInterests}
                  onLastSocialHoursChange={setLastSocialHours}
                  onPersonalityChange={setPersonality}
                  onTimeOfDayChange={setTimeOfDay}
                  onWeatherChange={setWeather}
                />
              </View>
            </View>
          </ScrollView>

          <View style={styles.buttonBar}>
            <View style={styles.budgetRow}>
              <Text
                style={[
                  styles.budgetText,
                  hardLimitReached
                    ? styles.budgetTextError
                    : softLimitReached
                      ? styles.budgetTextWarning
                      : null,
                ]}
              >
                {budgetText}
              </Text>
              <Pressable
                accessibilityRole="button"
                disabled={isGenerating || dailyTokenTotal === 0}
                onPress={() => {
                  void resetDailyUsage();
                }}
                style={[
                  styles.clearButton,
                  (isGenerating || dailyTokenTotal === 0) && styles.clearButtonDisabled,
                ]}
              >
                <Text style={styles.clearButtonText}>Clear</Text>
              </Pressable>
            </View>

            <Pressable
              accessibilityRole="button"
              disabled={generateDisabled}
              onPress={() => {
                void generate(context);
              }}
              style={[styles.button, generateDisabled && styles.buttonDisabled]}
            >
              <Text style={styles.buttonText}>
                {!isHydrated ? 'Loading...' : isGenerating ? 'Generating...' : 'Generate'}
              </Text>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    backgroundColor: theme.background,
    flex: 1,
  },
  keyboardAvoider: {
    flex: 1,
  },
  container: {
    flex: 1,
  },
  formScroll: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    paddingBottom: 6,
  },
  stage: {
    alignSelf: 'center',
    paddingTop: 2,
    maxWidth: 560,
    width: '100%',
  },
  formCard: {
    backgroundColor: theme.surface,
    borderColor: theme.border,
    borderRadius: 28,
    borderWidth: 1,
    padding: 16,
  },
  buttonBar: {
    paddingTop: 6,
  },
  budgetRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  budgetText: {
    color: theme.textMuted,
    fontSize: 12,
    fontWeight: '700',
  },
  budgetTextWarning: {
    color: theme.warning,
  },
  budgetTextError: {
    color: theme.danger,
  },
  clearButton: {
    backgroundColor: '#fff2e5',
    borderColor: theme.border,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  clearButtonDisabled: {
    opacity: 0.45,
  },
  clearButtonText: {
    color: theme.primaryDark,
    fontSize: 12,
    fontWeight: '700',
  },
  button: {
    alignItems: 'center',
    backgroundColor: theme.primary,
    borderRadius: 999,
    justifyContent: 'center',
    minHeight: 52,
    paddingHorizontal: 20,
  },
  buttonDisabled: {
    backgroundColor: '#f0b78b',
  },
  buttonText: {
    color: '#fffaf4',
    fontSize: 16,
    fontWeight: '800',
  },
});
