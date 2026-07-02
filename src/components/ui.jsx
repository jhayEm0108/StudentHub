import { useTheme } from '@/hooks/use-theme';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

export function SectionHeader({ title, subtitle, style }) {
  const theme = useTheme();

  return (
    <View style={[styles.sectionHeader, style]}>
      <Text style={[styles.sectionTitle, { color: theme.text }]}>{title}</Text>
      {subtitle ? <Text style={[styles.sectionSubtitle, { color: theme.textSecondary }]}>{subtitle}</Text> : null}
    </View>
  );
}

export function Card({ children, style }) {
  const theme = useTheme();

  return <View style={[styles.card, { backgroundColor: theme.backgroundElement }, style]}>{children}</View>;
}

export function AppButton({ label, onPress, color = '#208AEF', textColor, disabled = false, style }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: color, opacity: disabled ? 0.55 : 1 },
        pressed && !disabled && styles.buttonPressed,
        style,
      ]}>
      <Text style={[styles.buttonText, textColor && { color: textColor }]}>{label}</Text>
    </Pressable>
  );
}

export function BackToDashboard() {
  const router = useRouter();

  return (
    <Pressable style={styles.backLink} onPress={() => router.push('/assignments')}>
      <Text style={styles.backLinkText}>←</Text>
    </Pressable>
  );
}


// FeatureScreenHeader removed — per-screen headers use `SectionHeader` now.

export function InputField({ label, value, onChangeText, placeholder, keyboardType = 'default', multiline = false, inputStyle }) {
  return (
    <View style={styles.inputGroup}>
      {label ? <Text style={styles.inputLabel}>{label}</Text> : null}
      <TextInput
        style={[styles.input, multiline && styles.inputMultiline, inputStyle]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#94A3B8"
        keyboardType={keyboardType}
        multiline={multiline}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  sectionHeader: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#1B1F3B',
  },
  sectionSubtitle: {
    marginTop: 4,
    color: '#62677A',
    fontSize: 14,
  },
  card: {
    borderRadius: 20,
    padding: 18,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 24,
    elevation: 6,
    marginBottom: 16,
  },
  button: {
    paddingVertical: 14,
    paddingHorizontal: 18,
    borderRadius: 14,
    alignItems: 'center',
  },
  buttonPressed: {
    opacity: 0.85,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  featureHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  featureHeaderTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1F2937',
  },
  backLink: {
    marginBottom: 0,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 6,
    backgroundColor: '#E5E7EB',
    alignSelf: 'auto',
  },
  backLinkText: {
    color: '#1F2937',
    fontSize: 16,
    fontWeight: '700',
  },
  inputGroup: {
    marginBottom: 14,
  },
  inputLabel: {
    color: '#374151',
    marginBottom: 6,
    fontSize: 14,
    fontWeight: '600',
  },
  input: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    backgroundColor: '#F8FAFC',
    color: '#1E293B',
  },
  inputMultiline: {
    minHeight: 90,
    textAlignVertical: 'top',
  },
});
