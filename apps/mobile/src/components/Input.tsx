import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
  KeyboardTypeOptions,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
} from 'react-native';

import { colors, radii, spacing } from '@/theme';

export function Input({
  label,
  icon,
  error,
  helper,
  secureTextEntry,
  multiline,
  required,
  value,
  maxLength,
  showCount,
  containerStyle,
  ...rest
}: TextInputProps & {
  label?: string;
  icon?: React.ComponentProps<typeof Ionicons>['name'];
  error?: string;
  helper?: string;
  required?: boolean;
  showCount?: boolean;
  containerStyle?: StyleProp<ViewStyle>;
}) {
  const [focused, setFocused] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const isSecure = Boolean(secureTextEntry);

  return (
    <View style={[{ marginBottom: spacing.lg }, containerStyle]}>
      {label ? (
        <View style={styles.labelRow}>
          <Text style={styles.label}>
            {label}
            {required ? <Text style={{ color: colors.goldDeep }}> *</Text> : null}
          </Text>
          {showCount && maxLength ? (
            <Text style={styles.count}>{String(value ?? '').length}/{maxLength}</Text>
          ) : null}
        </View>
      ) : null}
      <View
        style={[
          styles.field,
          multiline ? styles.fieldMultiline : null,
          focused ? styles.fieldFocused : null,
          error ? styles.fieldError : null,
        ]}
      >
        {icon ? <Ionicons name={icon} size={19} color={focused ? colors.purple : colors.mutedLight} style={{ marginRight: 10, marginTop: multiline ? 2 : 0 }} /> : null}
        <TextInput
          {...rest}
          value={value}
          maxLength={maxLength}
          multiline={multiline}
          secureTextEntry={isSecure && !revealed}
          onFocus={(event) => {
            setFocused(true);
            rest.onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            rest.onBlur?.(event);
          }}
          placeholderTextColor={colors.mutedLight}
          style={[styles.input, multiline ? styles.inputMultiline : null, rest.style]}
        />
        {isSecure ? (
          <Ionicons
            name={revealed ? 'eye-off-outline' : 'eye-outline'}
            size={20}
            color={colors.muted}
            onPress={() => setRevealed((current) => !current)}
            accessibilityRole="button"
            accessibilityLabel={revealed ? 'Hide password' : 'Show password'}
            style={{ padding: 4 }}
          />
        ) : null}
      </View>
      {error ? (
        <View style={styles.helperRow}>
          <Ionicons name="alert-circle" size={13} color={colors.danger} />
          <Text style={[styles.helper, { color: colors.danger }]}>{error}</Text>
        </View>
      ) : helper ? (
        <Text style={styles.helper}>{helper}</Text>
      ) : null}
    </View>
  );
}

export function FormField(props: React.ComponentProps<typeof Input>) {
  return <Input {...props} />;
}

export const keyboardTypes: Record<string, KeyboardTypeOptions> = {
  phone: 'phone-pad',
  email: 'email-address',
  number: 'decimal-pad',
};

const styles = StyleSheet.create({
  labelRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 7 },
  label: { fontFamily: 'Inter_600SemiBold', fontSize: 12.5, color: colors.inkSoft, letterSpacing: 0.1 },
  count: { fontFamily: 'Inter_500Medium', fontSize: 10.5, color: colors.mutedLight },
  field: {
    minHeight: 54,
    borderRadius: radii.md,
    borderWidth: 1.2,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
  },
  fieldMultiline: { alignItems: 'flex-start', paddingTop: 14, paddingBottom: 12, minHeight: 140 },
  fieldFocused: { borderColor: colors.purple, backgroundColor: '#FDFCFF' },
  fieldError: { borderColor: 'rgba(200,55,74,0.55)' },
  input: {
    flex: 1,
    fontFamily: 'Inter_400Regular',
    fontSize: 14.5,
    color: colors.ink,
    paddingVertical: 0,
  },
  inputMultiline: { minHeight: 110, textAlignVertical: 'top', lineHeight: 22 },
  helperRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 6 },
  helper: { fontFamily: 'Inter_400Regular', fontSize: 11.5, color: colors.muted, marginTop: 6 },
});
