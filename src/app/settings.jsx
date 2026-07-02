import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import BottomNav from '../components/bottom-nav';
import { AppButton, BackToDashboard, Card, SectionHeader } from '../components/ui';
import useRequireAuth from '../hooks/useRequireAuth';
import { useAuth } from '../services/authContext';
import { loadUserProfile } from '../services/firestoreStorage';

export default function SettingsScreen() {
  const checkingAuth = useRequireAuth();
  const router = useRouter();
  const { user, logout } = useAuth();
  const [profile, setProfile] = useState(null);

  async function loadProfileInfo() {
    try {
      const profile = await loadUserProfile(null);
      setProfile(profile);
    } catch (error) {
      console.error('Failed to load profile:', error);
    }
  }

  useEffect(() => {
    if (checkingAuth) return;
    (async () => {
      await loadProfileInfo();
    })();
  }, [checkingAuth]);

  const handleLogout = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', onPress: () => {} },
      {
        text: 'Sign Out',
        onPress: async () => {
          try {
            await logout();
            router.replace('/login');
          } catch (error) {
            Alert.alert('Error', 'Failed to sign out: ' + error.message);
          }
        },
      },
    ]);
  };

  if (checkingAuth) return null;

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.container}>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 20 }}>
        <BackToDashboard />
        <SectionHeader title="Settings" subtitle="Manage your account and app preferences." style={{ marginBottom: 0, marginLeft: 8 }} />
      </View>

      {profile?.fullName ? (
        <Card style={styles.profileCard}>
          <View style={styles.profileContent}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{profile.fullName.charAt(0).toUpperCase()}</Text>
            </View>
            <View style={styles.profileInfo}>
              <Text style={styles.profileName}>{profile.fullName}</Text>
              {profile.major && <Text style={styles.profileMajor}>{profile.major}</Text>}
              <Text style={styles.profileYear}>{profile.year}</Text>
            </View>
          </View>
          <AppButton label="Edit Profile" onPress={() => router.push('/profile')} color="#3B82F6" />
        </Card>
      ) : (
        <Card style={styles.setupCard}>
          <Text style={styles.setupTitle}>Complete Your Profile</Text>
          <Text style={styles.setupText}>Set up your academic information to get personalized features.</Text>
          <AppButton label="Complete Profile" onPress={() => router.push('/profile')} color="#3B82F6" />
        </Card>
      )}

      <Card style={styles.section}>
        <Text style={styles.sectionTitle}>Account</Text>
        <TouchableOpacity style={styles.settingItem}>
          <View>
            <Text style={styles.settingLabel}>Email</Text>
            <Text style={styles.settingValue}>{user?.email}</Text>
          </View>
        </TouchableOpacity>
        <TouchableOpacity style={styles.settingItem}>
          <View>
            <Text style={styles.settingLabel}>Account Created</Text>
            <Text style={styles.settingValue}>{user?.metadata?.creationTime ? new Date(user.metadata.creationTime).toLocaleDateString() : 'N/A'}</Text>
          </View>
        </TouchableOpacity>
      </Card>

      <Card style={styles.section}>
        <Text style={styles.sectionTitle}>About</Text>
        <TouchableOpacity style={styles.settingItem}>
          <View>
            <Text style={styles.settingLabel}>Version</Text>
            <Text style={styles.settingValue}>1.0.0</Text>
          </View>
        </TouchableOpacity>
        <TouchableOpacity style={styles.settingItem}>
          <View>
            <Text style={styles.settingLabel}>Built with</Text>
            <Text style={styles.settingValue}>Expo & Firebase</Text>
          </View>
        </TouchableOpacity>
      </Card>

      <Card style={styles.section}>
        <AppButton label="Sign Out" onPress={handleLogout} color="#64748B" />
      </Card>
      <BottomNav />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  container: {
    flexGrow: 1,
    padding: 16,
    paddingBottom: 140,
  },
  profileCard: {
    marginBottom: 20,
    padding: 16,
    alignItems: 'center',
  },
  setupCard: {
    marginBottom: 20,
    padding: 16,
    alignItems: 'center',
  },
  profileContent: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    width: '100%',
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#3B82F6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '700',
  },
  profileInfo: {
    flex: 1,
  },
  profileName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
  },
  profileMajor: {
    fontSize: 14,
    color: '#475569',
    marginTop: 2,
  },
  profileYear: {
    fontSize: 12,
    color: '#94A3B8',
    marginTop: 2,
  },
  setupTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 8,
  },
  setupText: {
    fontSize: 14,
    color: '#475569',
    marginBottom: 16,
  },
  section: {
    marginBottom: 16,
    padding: 0,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  settingItem: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  settingLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  settingValue: {
    fontSize: 14,
    color: '#0F172A',
    fontWeight: '500',
  },
});
