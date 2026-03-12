import Slider from '@react-native-community/slider';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import {
  GI_ZONE_METADATA,
  PERSONALITY_LABELS,
  PERSONALITY_OPTIONS,
  TIME_OF_DAY_OPTIONS,
  WEATHER_OPTIONS,
} from '../constants';
import { theme } from '../../../theme';
import {
  BlinkkoPersonality,
  NudgeContext,
  TimeOfDay,
  Weather,
} from '../types';

export interface ContextFormProps {
  context: NudgeContext;
  disabled?: boolean;
  interestsValue: string;
  onFieldBlur: () => void;
  onFieldFocus: (field: 'lastSocialHours' | 'interests') => void;
  onGlowIndexChange: (value: number) => void;
  onInterestsChange: (value: string) => void;
  onLastSocialHoursChange: (value: string) => void;
  onPersonalityChange: (value: BlinkkoPersonality) => void;
  onTimeOfDayChange: (value: TimeOfDay) => void;
  onWeatherChange: (value: Weather) => void;
}

type OptionValue = BlinkkoPersonality | TimeOfDay | Weather;

interface OptionGroupProps<T extends OptionValue> {
  disabled: boolean;
  label: string;
  options: T[];
  selected: T;
  onChange: (value: T) => void;
  getLabel?: (value: T) => string;
}

function OptionGroup<T extends OptionValue>({
  disabled,
  label,
  options,
  selected,
  onChange,
  getLabel,
}: OptionGroupProps<T>) {
  return (
    <View style={styles.block}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.optionRow}>
        {options.map((option) => {
          const isSelected = option === selected;

          return (
            <Pressable
              disabled={disabled}
              key={option}
              onPress={() => onChange(option)}
              style={[
                styles.optionChip,
                disabled && styles.optionChipDisabled,
                isSelected && styles.optionChipSelected,
              ]}
            >
              <Text style={[styles.optionText, isSelected && styles.optionTextSelected]}>
                {getLabel ? getLabel(option) : option}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export function ContextForm({
  context,
  disabled = false,
  interestsValue,
  onFieldBlur,
  onFieldFocus,
  onGlowIndexChange,
  onInterestsChange,
  onLastSocialHoursChange,
  onPersonalityChange,
  onTimeOfDayChange,
  onWeatherChange,
}: ContextFormProps) {
  const zoneMeta = GI_ZONE_METADATA[context.giZone];

  return (
    <View style={[styles.container, disabled && styles.containerDisabled]}>
      <View style={styles.block}>
        <View style={styles.sliderLabelRow}>
          <Text style={styles.label}>Glow Index</Text>
          <View style={styles.valueGroup}>
            <Text style={styles.valuePill}>{context.glowIndex}</Text>
            <Text
              style={[
                styles.zonePill,
                {
                  backgroundColor: zoneMeta.accent,
                  color: zoneMeta.color,
                },
              ]}
            >
              {context.giZone}
            </Text>
          </View>
        </View>
        <Slider
          disabled={disabled}
          minimumValue={0}
          maximumValue={100}
          minimumTrackTintColor={theme.primary}
          maximumTrackTintColor="#f3d4b8"
          thumbTintColor={theme.primary}
          step={1}
          value={context.glowIndex}
          onValueChange={onGlowIndexChange}
        />
      </View>

      <OptionGroup
        disabled={disabled}
        label="Time of Day"
        options={TIME_OF_DAY_OPTIONS}
        selected={context.timeOfDay}
        onChange={onTimeOfDayChange}
      />
      <OptionGroup
        disabled={disabled}
        label="Weather"
        options={WEATHER_OPTIONS}
        selected={context.weather}
        onChange={onWeatherChange}
      />
      <OptionGroup
        disabled={disabled}
        label="Personality"
        options={PERSONALITY_OPTIONS}
        selected={context.blinkkoPersonality}
        onChange={onPersonalityChange}
        getLabel={(value) => PERSONALITY_LABELS[value]}
      />

      <View style={styles.block}>
        <Text style={styles.label}>Hours Since Social</Text>
        <TextInput
          editable={!disabled}
          keyboardType="number-pad"
          onBlur={onFieldBlur}
          onChangeText={onLastSocialHoursChange}
          onFocus={() => onFieldFocus('lastSocialHours')}
          style={[styles.input, disabled && styles.inputDisabled]}
          value={String(context.lastSocialHoursAgo)}
        />
      </View>

      <View style={styles.block}>
        <Text style={styles.label}>Interests</Text>
        <TextInput
          autoCapitalize="none"
          editable={!disabled}
          onBlur={onFieldBlur}
          onChangeText={onInterestsChange}
          onFocus={() => onFieldFocus('interests')}
          style={[styles.input, styles.interestsInput, disabled && styles.inputDisabled]}
          value={interestsValue}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 14,
  },
  containerDisabled: {
    opacity: 0.72,
  },
  block: {
    gap: 6,
  },
  label: {
    color: theme.textMuted,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  sliderLabelRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  valueGroup: {
    flexDirection: 'row',
    gap: 6,
  },
  valuePill: {
    backgroundColor: theme.surfaceMuted,
    borderRadius: 999,
    color: theme.primaryDark,
    overflow: 'hidden',
    paddingHorizontal: 10,
    paddingVertical: 4,
    fontSize: 12,
    fontWeight: '700',
  },
  zonePill: {
    borderRadius: 999,
    overflow: 'hidden',
    paddingHorizontal: 10,
    paddingVertical: 4,
    fontSize: 12,
    fontWeight: '700',
  },
  optionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  optionChip: {
    backgroundColor: '#fffaf5',
    borderColor: theme.border,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  optionChipSelected: {
    backgroundColor: theme.primaryDark,
    borderColor: theme.primaryDark,
  },
  optionChipDisabled: {
    opacity: 0.5,
  },
  optionText: {
    color: theme.text,
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  optionTextSelected: {
    color: '#fff8f1',
  },
  input: {
    backgroundColor: '#fffdf9',
    borderColor: theme.border,
    borderRadius: 14,
    borderWidth: 1,
    color: theme.text,
    fontSize: 13,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  inputDisabled: {
    backgroundColor: '#f7efe7',
  },
  interestsInput: {
    minHeight: 44,
  },
});
