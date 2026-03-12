import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  theme,
  TOKEN_HARD_LIMIT,
} from './constants';
import { ContextForm } from './components/ContextForm';
import { NudgeMessagePanel } from './components/NudgeMessagePanel';
import { useNudgeComposer } from './useNudgeComposer';
import { useNudgeGenerator } from './useNudgeGenerator';

export function NudgeScreen() {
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
  } = useNudgeGenerator();

  const isGenerating = generationState === 'streaming';
  const formDisabled = isGenerating;
  const generateDisabled = isGenerating || !isHydrated;
  const panelMessage = errorMessage ?? displayedText;
  const isMessageActive = Boolean(errorMessage || displayedText || isGenerating);
  const budgetText = `${dailyTokenTotal.toLocaleString()} / ${TOKEN_HARD_LIMIT.toLocaleString()} tokens`;

  return (
    <SafeAreaView edges={['top', 'left', 'right', 'bottom']} style={styles.safeArea}>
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
          onToggleLanguage={() => setOutputLanguage(context.outputLanguage === 'en' ? 'zh' : 'en')}
          outputLanguage={context.outputLanguage}
          toggleDisabled={isGenerating}
          tone={errorMessage ? 'error' : 'default'}
        />

        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          style={styles.formScroll}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.stage}>
            <View style={styles.formCard}>
              <ContextForm
                context={context}
                disabled={formDisabled}
                interestsValue={interestsValue}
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
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    backgroundColor: theme.background,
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
