import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useAuth } from '../services/authContext';
import { saveUserProfile } from '../services/firestoreStorage';

const yearOptions = ['First', 'Second', 'Third', 'Fourth'];

export default function RegisterScreen() {
  const router = useRouter();
  const { user, loading: authLoading, register, login } = useAuth();
  const [fullName, setFullName] = useState('');
  const [course, setCourse] = useState('');
  const [yearLevel, setYearLevel] = useState(yearOptions[0]);
  const [showYearOptions, setShowYearOptions] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [securePassword, setSecurePassword] = useState(true);
  const [secureConfirm, setSecureConfirm] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!authLoading && user) {
      router.replace('/assignments');
    }
  }, [user, authLoading, router]);

  useEffect(() => {
    const backAction = () => {
      if (!authLoading && !user) {
        BackHandler.exitApp();
        return true;
      }
      return false;
    };

    const subscription = BackHandler.addEventListener('hardwareBackPress', backAction);
    return () => subscription.remove();
  }, [authLoading, user]);

  const handleRegister = async () => {
    setError('');
    if (!fullName.trim() || !course.trim() || !email.trim() || !password.trim() || !confirmPassword.trim()) {
      setError('Please complete all fields.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const cred = await register(email.trim(), password);
      try {
        await saveUserProfile(
          {
            fullName: fullName.trim(),
            major: course.trim(),
            year: yearLevel,
            school: '',
            bio: '',
            role: 'Student',
          },
          cred?.user
        );
      } catch (saveErr) {
        console.warn('saveUserProfile failed with override, attempting sign-in fallback', saveErr);
        try {
          await login(email.trim(), password);
          await saveUserProfile(
            {
              fullName: fullName.trim(),
              major: course.trim(),
              year: yearLevel,
              school: '',
              bio: '',
              role: 'Student',
            }
          );
        } catch (retryErr) {
          console.warn('Retry saveUserProfile failed', retryErr);
          throw retryErr;
        }
      }
      router.replace('/assignments');
    } catch (authError) {
      console.warn('Register failed', authError);
      setError((authError && (authError.code ? `${authError.code}: ${authError.message}` : authError.message)) || 'Unable to create account.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.page} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
        <View style={styles.heroSection}>
          <View style={styles.logoBadge}>
            <Text style={styles.logoBadgeText}>S</Text>
          </View>
          <Text style={styles.brandTitle}>StudentHub</Text>
          <Text style={styles.brandTag}>Organize, Track, and Succeed</Text>
        </View>

        <View style={styles.authCard}>
          <Text style={styles.authTitle}>Create account</Text>
          <Text style={styles.authSubtitle}>Join StudentHub and get your semester organized.</Text>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Full Name</Text>
            <TextInput
              style={styles.input}
              placeholder="Jane Doe"
              placeholderTextColor="#9CA3AF"
              value={fullName}
              onChangeText={setFullName}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Course</Text>
            <TextInput
              style={styles.input}
              placeholder="Psychology"
              placeholderTextColor="#9CA3AF"
              value={course}
              onChangeText={setCourse}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Year Level</Text>
            <Pressable style={styles.picker} onPress={() => setShowYearOptions((prev) => !prev)}>
              <Text style={styles.pickerText}>{yearLevel}</Text>
              <Text style={styles.pickerArrow}>{showYearOptions ? '▲' : '▼'}</Text>
            </Pressable>
            {showYearOptions ? (
              <View style={styles.pickerMenu}>
                {yearOptions.map((year) => (
                  <Pressable
                    key={year}
                    onPress={() => {
                      setYearLevel(year);
                      setShowYearOptions(false);
                    }}
                    style={styles.pickerOption}>
                    <Text style={styles.pickerOptionText}>{year}</Text>
                  </Pressable>
                ))}
              </View>
            ) : null}
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Email</Text>
            <TextInput
              style={styles.input}
              placeholder="you@gmail.com"
              placeholderTextColor="#9CA3AF"
              keyboardType="email-address"
              autoCapitalize="none"
              value={email}
              onChangeText={setEmail}
            />
          </View>

          <View style={styles.inputGroup}>
            <View style={styles.passwordHeader}>
              <Text style={styles.label}>Password</Text>
              <Pressable onPress={() => setSecurePassword((prev) => !prev)}>
                <Text style={styles.toggleText}>{securePassword ? 'Show' : 'Hide'}</Text>
              </Pressable>
            </View>
            <TextInput
              style={styles.input}
              placeholder="Create password"
              placeholderTextColor="#9CA3AF"
              secureTextEntry={securePassword}
              value={password}
              onChangeText={setPassword}
            />
          </View>

          <View style={styles.inputGroup}>
            <View style={styles.passwordHeader}>
              <Text style={styles.label}>Confirm Password</Text>
              <Pressable onPress={() => setSecureConfirm((prev) => !prev)}>
                <Text style={styles.toggleText}>{secureConfirm ? 'Show' : 'Hide'}</Text>
              </Pressable>
            </View>
            <TextInput
              style={styles.input}
              placeholder="Confirm password"
              placeholderTextColor="#9CA3AF"
              secureTextEntry={secureConfirm}
              value={confirmPassword}
              onChangeText={setConfirmPassword}
            />
          </View>

          {error ? <Text style={styles.errorText}>{error}</Text> : null}

          <Pressable
            onPress={handleRegister}
            style={({ pressed }) => [styles.primaryButton, pressed && styles.primaryButtonPressed]}
            disabled={loading}>
            {loading ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.primaryButtonText}>Create Account</Text>}
          </Pressable>

          <View style={styles.footerRow}>
            <Text style={styles.footerText}>Already have an account?</Text>
            <Pressable onPress={() => router.push('/login')}>
              <Text style={styles.footerLink}> Login</Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: '#EAF2FF',
  },
  container: {
    flexGrow: 1,
    padding: 24,
    paddingTop: 40,
    paddingBottom: 140,
  },
  heroSection: {
    alignItems: 'center',
    marginBottom: 28,
  },
  logoBadge: {
    width: 80,
    height: 80,
    borderRadius: 26,
    backgroundColor: '#DBEAFE',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#1D4ED8',
    shadowOpacity: 0.12,
    shadowOffset: { width: 0, height: 12 },
    shadowRadius: 20,
    elevation: 6,
  },
  logoBadgeText: {
    color: '#1D4ED8',
    fontSize: 36,
    fontWeight: '800',
  },
  brandTitle: {
    marginTop: 16,
    fontSize: 28,
    fontWeight: '800',
    color: '#0F172A',
  },
  brandTag: {
    marginTop: 8,
    color: '#475569',
    fontSize: 15,
    textAlign: 'center',
    lineHeight: 22,
    maxWidth: 260,
  },
  authCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 28,
    padding: 24,
    shadowColor: '#0F172A',
    shadowOpacity: 0.06,
    shadowOffset: { width: 0, height: 14 },
    shadowRadius: 26,
    elevation: 12,
  },
  authTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 8,
  },
  authSubtitle: {
    color: '#64748B',
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 24,
  },
  inputGroup: {
    marginBottom: 18,
  },
  label: {
    color: '#475569',
    marginBottom: 8,
    fontSize: 14,
    fontWeight: '600',
  },
  passwordHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  toggleText: {
    color: '#2563EB',
    fontWeight: '700',
  },
  input: {
    backgroundColor: '#F8FAFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingVertical: Platform.OS === 'ios' ? 18 : 14,
    paddingHorizontal: 16,
    color: '#0F172A',
    fontSize: 16,
  },
  picker: {
    backgroundColor: '#F8FAFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingVertical: 16,
    paddingHorizontal: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  pickerText: {
    color: '#0F172A',
    fontSize: 16,
  },
  pickerArrow: {
    color: '#6B7280',
    fontSize: 14,
  },
  pickerMenu: {
    marginTop: 8,
    borderRadius: 18,
    backgroundColor: '#F8FAFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
  },
  pickerOption: {
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  pickerOptionText: {
    color: '#0F172A',
    fontSize: 16,
  },
  errorText: {
    color: '#B91C1C',
    marginBottom: 14,
    fontSize: 14,
  },
  primaryButton: {
    backgroundColor: '#2563EB',
    borderRadius: 18,
    height: 54,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#2563EB',
    shadowOpacity: 0.16,
    shadowOffset: { width: 0, height: 18 },
    shadowRadius: 28,
    elevation: 6,
  },
  primaryButtonPressed: {
    opacity: 0.88,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  footerRow: {
    marginTop: 20,
    flexDirection: 'row',
    justifyContent: 'center',
  },
  footerText: {
    color: '#64748B',
  },
  footerLink: {
    color: '#2563EB',
    fontWeight: '700',
  },
});
