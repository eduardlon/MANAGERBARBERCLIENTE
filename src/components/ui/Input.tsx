import React, { useState } from 'react';
import { View, TextInput, Text, StyleSheet, TouchableOpacity, TextInputProps } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/contexts/ThemeContext';
import { BorderRadius, Spacing } from '@/theme';

interface InputProps extends TextInputProps { label?: string; error?: string; isPassword?: boolean; }

export function Input({ label, error, isPassword, style, ...props }: InputProps) {
  const { colors } = useTheme();
  const [showPassword, setShowPassword] = useState(false);
  const [focused, setFocused] = useState(false);

  return (
    <View style={styles.container}>
      {label && <Text style={[styles.label, { color: colors.text }]}>{label}</Text>}
      <View style={[styles.inputContainer, {
        backgroundColor: colors.inputBackground,
        borderColor: error ? colors.danger : focused ? colors.primary : colors.inputBorder,
        shadowColor: focused ? colors.primary : 'transparent',
      }]}>
        <TextInput style={[styles.input, { color: colors.inputText }, style]} placeholderTextColor={colors.inputPlaceholder}
          secureTextEntry={isPassword && !showPassword}
          autoCapitalize="none"
          {...props}
          onFocus={(event) => {
            setFocused(true);
            props.onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            props.onBlur?.(event);
          }}
        />
        {isPassword && (
          <TouchableOpacity onPress={() => setShowPassword(!showPassword)} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
            <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={20} color={colors.textSecondary} />
          </TouchableOpacity>
        )}
      </View>
      {error && <Text style={[styles.error, { color: colors.danger }]}>{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginBottom: Spacing.lg },
  label: { fontSize: 13, fontWeight: '600', marginBottom: Spacing.sm },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    height: 50,
    paddingHorizontal: Spacing.lg,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 2,
  },
  input: { flex: 1, fontSize: 15, height: '100%' },
  error: { fontSize: 12, marginTop: Spacing.xs },
});
