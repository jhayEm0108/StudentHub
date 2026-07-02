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
import { loadUserProfile } from '../services/firestoreStorage';

export default function LoginScreen() {
  const router = useRouter();
  const { user, loading: authLoading, login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [secureMode, setSecureMode] = useState(true);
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

  const handleLogin = async () => {
    setError('');
    if (!email.trim() || !password.trim()) {
      setError('Please enter both email and password.');
      return;
    }

    setLoading(true);
    try {
      await login(email.trim(), password);
      try {
        const profile = await loadUserProfile();
        if (profile.role === 'Teacher') {
          router.replace('/teacher-dashboard');
        } else {
          router.replace('/assignments');
        }
      } catch (e) {
        // fallback
        router.replace('/assignments');
      }
    } catch (authError) {
      setError(authError.message || 'Unable to sign in.');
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
          <Text style={styles.authTitle}>Sign In</Text>
          <Text style={styles.authSubtitle}>Sign in to access your student dashboard.</Text>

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
            onPress={handleLogin}
            style={({ pressed }) => [styles.primaryButton, pressed && styles.primaryButtonPressed]}
            disabled={loading}>
            {loading ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.primaryButtonText}>Login</Text>}
          </Pressable>

          <View style={styles.footerRow}>
            <Text style={styles.footerText}>No account yet?</Text>
            <Pressable onPress={() => router.push('/register')}>
              <Text style={styles.footerLink}> Register</Text>
            </Pressable>
            <Pressable onPress={() => router.push('/teacher-login')} style={{ marginLeft: 12 }}>
              <Text style={styles.footerLink}> Teacher Login</Text>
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
  forgotRow: {
    alignSelf: 'flex-end',
    marginBottom: 16,
  },
  forgotText: {
    color: '#2563EB',
    fontWeight: '700',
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
