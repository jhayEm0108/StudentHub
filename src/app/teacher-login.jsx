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
import { getUserByEmail, loadUserProfile } from '../services/firestoreStorage';

export default function TeacherLoginScreen() {
  const router = useRouter();
  const { user, loading: authLoading, login, logout } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [secureMode, setSecureMode] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!authLoading && user) {
      (async () => {
        const profile = await loadUserProfile();
        if (profile.role === 'Teacher') {
          router.replace('/assignments');
        } else {
          await logout();
        }
      })();
    }
  }, [user, authLoading, router, logout]);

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

  const handleTeacherLogin = async () => {
    setError('');
    if (!email.trim() || !password.trim()) {
      setError('Please enter both email and password.');
      return;
    }

    setLoading(true);
    try {
      // Block accounts explicitly registered as Student before attempting sign-in
      try {
        const existing = await getUserByEmail(email.trim().toLowerCase());
        if (existing && existing.role && existing.role !== 'Teacher') {
          setError('This account is registered as a Student and cannot use Teacher Login.');
          setLoading(false);
          return;
        }
      } catch (innerErr) {
        // proceed to sign-in if email-check fails
        console.warn('Email role check failed', innerErr);
      }
      await login(email.trim(), password);
      const profile = await loadUserProfile();
      if (profile.role !== 'Teacher') {
        // Not a teacher — sign out and show error
        await logout();
        setError('This account is not registered as a Teacher.');
        return;
      }
      router.replace('/teacher-dashboard');
    } catch (authError) {
      setError(authError.message || 'Unable to sign in.');
    } finally {
      setLoading(false);
    }
  };

  // Registration moved to separate screen: /register-teacher

  return (
    <KeyboardAvoidingView style={styles.page} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
        <View style={styles.heroSection}>
          <View style={styles.logoBadge}>
            <Text style={styles.logoBadgeText}>T</Text>
          </View>
          <Text style={styles.brandTitle}>Teacher Login</Text>
          <Text style={styles.brandTag}>Sign in with your Teacher account</Text>
        </View>

        <View style={styles.authCard}>
          <Text style={styles.authTitle}>Teacher Sign In</Text>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Email</Text>
            <TextInput
              style={styles.input}
              placeholder="you@school.edu"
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
              <Pressable onPress={() => setSecureMode((prev) => !prev)}>
                <Text style={styles.toggleText}>{secureMode ? 'Show' : 'Hide'}</Text>
              </Pressable>
            </View>
            <TextInput
              style={styles.input}
              placeholder="Enter your password"
              placeholderTextColor="#9CA3AF"
              secureTextEntry={secureMode}
              value={password}
              onChangeText={setPassword}
            />
          </View>

          {error ? <Text style={styles.errorText}>{error}</Text> : null}

          <Pressable
            onPress={handleTeacherLogin}
            style={({ pressed }) => [styles.primaryButton, pressed && styles.primaryButtonPressed]}
            disabled={loading}>
            {loading ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.primaryButtonText}>Login as Teacher</Text>}
          </Pressable>

          <View style={styles.footerRow}>
            <Text style={styles.footerText}>Need a student account?</Text>
            <Pressable onPress={() => router.push('/login')}>
              <Text style={styles.footerLink}> Student Login</Text>
            </Pressable>
          </View>

          <View style={{ marginTop: 12 }}>
            <Pressable onPress={() => router.push('/register-teacher')}>
              <Text style={{ color: '#2563EB', fontWeight: '700' }}>Register as Teacher</Text>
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
    backgroundColor: '#FEE2E2',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#DC2626',
    shadowOpacity: 0.12,
    shadowOffset: { width: 0, height: 12 },
    shadowRadius: 20,
    elevation: 6,
  },
  logoBadgeText: {
    color: '#DC2626',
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
  errorText: {
    color: '#B91C1C',
    marginBottom: 14,
    fontSize: 14,
  },
  primaryButton: {
    backgroundColor: '#DC2626',
    borderRadius: 18,
    height: 54,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#DC2626',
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
