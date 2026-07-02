import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import BottomNav from '../components/bottom-nav';
import { AppButton, BackToDashboard, Card, SectionHeader } from '../components/ui';
import useRequireAuth from '../hooks/useRequireAuth';
import { useAuth } from '../services/authContext';
import { deleteUserProfile, loadUserProfile } from '../services/firestoreStorage';

export const unstable_settings = {
  title: 'Profile',
};

export default function StudentHubProfileScreen() {
  const router = useRouter();
  const checkingAuth = useRequireAuth();
  const { user, logout, changePassword } = useAuth();
  const [loading, setLoading] = useState(false);
  const [passwordMode, setPasswordMode] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const themeColors = {
    text: '#000000',
    background: '#ffffff',
    backgroundElement: '#F0F0F3',
    backgroundSelected: '#E0E1E6',
    textSecondary: '#60646C',
  };

  const [profile, setProfile] = useState({
    fullName: '',
    major: '',
    year: 'First',
    school: '',
    bio: '',
    role: 'Student',
    unitsEarned: '45',
    semester: 'Fall 2024',
    subjectsEnrolled: '5',
    assignmentsCompleted: '12',
    pendingAssignments: '3',
    notesCreated: '28',
    upcomingDeadlines: '2',
  });

  const generateShortId = (uid) => {
    if (!uid) return 'USR-000000';
    let hash = 0;
    for (let i = 0; i < uid.length; i++) {
      const char = uid.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash = hash & hash;
    }
    const shortCode = Math.abs(hash).toString(36).toUpperCase().slice(0, 6).padEnd(6, '0');
    return `USR-${shortCode}`;
  };

  const getInitials = () => {
    const name = profile.fullName || user?.displayName || 'SH';
    const parts = name.trim().split(' ').filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  };

  const getAcademicStatus = () => {
    return 'On Track';
  };

  const getStatusColor = () => {
    return '#3B82F6';
  };

  async function loadProfile() {
    try {
      setLoading(true);
      const loadedProfile = await loadUserProfile({
        fullName: '',
        major: '',
        year: 'First',
        school: '',
        bio: '',
        role: 'Student',
        // contactNumber and section removed
        unitsEarned: '45',
        semester: 'Fall 2024',
        subjectsEnrolled: '5',
        assignmentsCompleted: '12',
        pendingAssignments: '3',
        notesCreated: '28',
        upcomingDeadlines: '2',
      });
      setProfile(loadedProfile);
    } catch (error) {
      console.error('Failed to load profile:', error);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!user) return;
    (async () => {
      await loadProfile();
    })();
  }, [user]);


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

  const handleDeleteAccount = () => {
    Alert.alert('Delete Account', 'This action cannot be undone. All your data will be permanently deleted.', [
      { text: 'Cancel', onPress: () => {} },
      {
        text: 'Delete',
          onPress: async () => {
            try {
              // Delete Firestore profile first (must be authenticated)
              try {
                await deleteUserProfile();
              } catch (delProfileErr) {
                console.warn('deleteUserProfile failed', delProfileErr);
                // proceed to attempt auth deletion anyway
              }

              // Delete auth user
              await user.delete();
              router.replace('/login');
            } catch (error) {
              Alert.alert('Error', 'Failed to delete account: ' + (error.message || String(error)));
            }
          },
        style: 'destructive',
      },
    ]);
  };

  const handleChangePassword = async () => {
    setPasswordError('');

    if (!currentPassword.trim() || !newPassword.trim() || !confirmPassword.trim()) {
      setPasswordError('Please complete all password fields.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError('New passwords do not match.');
      return;
    }

    if (newPassword.length < 6) {
      setPasswordError('New password must be at least 6 characters.');
      return;
    }

    setPasswordLoading(true);
    try {
      await changePassword(currentPassword, newPassword);
      setPasswordMode(false);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      Alert.alert('Success', 'Your password has been updated.');
    } catch (error) {
      Alert.alert('Change Password Failed', error.message || 'Could not update password.');
    } finally {
      setPasswordLoading(false);
    }
  };

  if (checkingAuth) {
    return null;
  }

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#2563EB" />
        <Text style={styles.loadingText}>Loading your profile...</Text>
      </View>
    );
  }

  return (
    <View style={[styles.page, { backgroundColor: themeColors.background }]}> 
      <ScrollView style={[styles.container, { backgroundColor: themeColors.background }]} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 20 }}>
          <BackToDashboard />
          <SectionHeader title="Profile" style={{ marginBottom: 0, marginLeft: 8 }} />
        </View>
        {/* Profile Header */}
        <View style={[styles.profileHeader, { backgroundColor: themeColors.backgroundElement, borderColor: themeColors.backgroundSelected }]}> 
          <View style={styles.avatarContainer}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{getInitials()}</Text>
            </View>
            <View style={[styles.statusBadge, { backgroundColor: getStatusColor(), borderColor: themeColors.backgroundElement }]}> 
              <Text style={styles.statusText}>{getAcademicStatus()}</Text>
            </View>
          </View>
          <View style={styles.headerContent}>
            <Text style={[styles.studentName, { color: themeColors.text }]}>{profile.fullName || 'Teacher Name'}</Text>
            <Text style={[styles.studentId, { color: themeColors.textSecondary }]}>{generateShortId(user?.uid)}</Text>
            <Text style={[styles.course, { color: themeColors.text }]}>
              {profile.role === 'Teacher' ? profile.major || 'Department' : profile.major || 'Course Program'}
            </Text>
            {profile.role !== 'Teacher' ? (
              <Text style={[styles.yearLevel, { color: themeColors.textSecondary }]}>Year {profile.year}</Text>
            ) : (
              <Text style={[styles.yearLevel, { color: themeColors.textSecondary }]}>{profile.school || 'Institution'}</Text>
            )}
          </View>
        </View>
        {/* Student Information Card */}
        <Card style={styles.infoCard}>
          <View style={styles.cardHeader}>
            <MaterialCommunityIcons name="account-details" size={24} color={themeColors.text} />
            <Text style={[styles.cardTitle, { color: themeColors.text }]}> {profile.role === 'Teacher' ? 'Teacher Information' : 'Student Information'}</Text>
          </View>

          <View style={styles.infoItem}>
            <Text style={[styles.infoLabel, { color: themeColors.textSecondary }]}>Full Name</Text>
            <View style={styles.infoValueContainer}>
              <MaterialCommunityIcons name="account" size={16} color={themeColors.textSecondary} />
              <Text style={[styles.infoValue, { color: themeColors.text }]}>{profile.fullName || '—'}</Text>
            </View>
          </View>

          <View style={styles.infoItem}>
            <Text style={[styles.infoLabel, { color: themeColors.textSecondary }]}>{profile.role === 'Teacher' ? 'Teacher ID' : 'Student ID'}</Text>
            <View style={styles.infoValueContainer}>
              <MaterialCommunityIcons name="identifier" size={16} color={themeColors.textSecondary} />
              <Text style={[styles.infoValue, { color: themeColors.text }]}>{generateShortId(user?.uid)}</Text>
            </View>
          </View>

          <View style={styles.infoItem}>
            <Text style={[styles.infoLabel, { color: themeColors.textSecondary }]}>Email</Text>
            <View style={styles.infoValueContainer}>
              <MaterialCommunityIcons name="email" size={16} color={themeColors.textSecondary} />
              <Text style={[styles.infoValue, { color: themeColors.text }]}>{user?.email || '—'}</Text>
            </View>
          </View>

          <View style={styles.infoItem}>
            <Text style={[styles.infoLabel, { color: themeColors.textSecondary }]}>{profile.role === 'Teacher' ? 'Department' : 'Course/Program'}</Text>
            <View style={styles.infoValueContainer}>
              <MaterialCommunityIcons name="book-open" size={16} color={themeColors.textSecondary} />
              <Text style={[styles.infoValue, { color: themeColors.text }]}>{profile.major || '—'}</Text>
            </View>
          </View>

          <View style={styles.infoItem}>
            <Text style={[styles.infoLabel, { color: themeColors.textSecondary }]}>{profile.role === 'Teacher' ? 'Institution' : 'Year Level'}</Text>
            <View style={styles.infoValueContainer}>
              <MaterialCommunityIcons name={profile.role === 'Teacher' ? 'bank' : 'school'} size={16} color={themeColors.textSecondary} />
              <Text style={[styles.infoValue, { color: themeColors.text }]}>
                {profile.role === 'Teacher' ? profile.school || '—' : `Year ${profile.year}`}
              </Text>
            </View>
          </View>
        </Card>

        {/* Action Buttons */}
        <Card style={styles.actionCard}>
          <AppButton label="Sign Out" onPress={handleLogout} color="#64748B" style={[styles.secondaryButton, styles.actionButton]} />
          <AppButton
            label="Change Password"
            onPress={() => setPasswordMode(true)}
            color="#2563EB"
            style={[styles.primaryButton, styles.actionButton]}
          />
          {passwordMode ? (
            <View style={styles.passwordForm}>
              <Text style={styles.passwordFormTitle}>Update Password</Text>
              <View style={styles.passwordFieldRow}>
                <TextInput
                  style={[styles.passwordInput, styles.passwordInputWithButton]}
                  placeholder="Current password"
                  placeholderTextColor="#94A3B8"
                  secureTextEntry={!showCurrentPassword}
                  value={currentPassword}
                  onChangeText={setCurrentPassword}
                />
                <Pressable onPress={() => setShowCurrentPassword((prev) => !prev)} style={styles.passwordToggleButton}>
                  <Text style={styles.passwordToggleText}>{showCurrentPassword ? 'Hide' : 'Show'}</Text>
                </Pressable>
              </View>
              <View style={styles.passwordFieldRow}>
                <TextInput
                  style={[styles.passwordInput, styles.passwordInputWithButton]}
                  placeholder="New password"
                  placeholderTextColor="#94A3B8"
                  secureTextEntry={!showNewPassword}
                  value={newPassword}
                  onChangeText={setNewPassword}
                />
                <Pressable onPress={() => setShowNewPassword((prev) => !prev)} style={styles.passwordToggleButton}>
                  <Text style={styles.passwordToggleText}>{showNewPassword ? 'Hide' : 'Show'}</Text>
                </Pressable>
              </View>
              <View style={styles.passwordFieldRow}>
                <TextInput
                  style={[styles.passwordInput, styles.passwordInputWithButton]}
                  placeholder="Confirm new password"
                  placeholderTextColor="#94A3B8"
                  secureTextEntry={!showConfirmPassword}
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                />
                <Pressable onPress={() => setShowConfirmPassword((prev) => !prev)} style={styles.passwordToggleButton}>
                  <Text style={styles.passwordToggleText}>{showConfirmPassword ? 'Hide' : 'Show'}</Text>
                </Pressable>
              </View>
              {passwordError ? <Text style={styles.errorText}>{passwordError}</Text> : null}
              <View style={styles.passwordActions}>
                <AppButton
                  label={passwordLoading ? 'Saving...' : 'Save Password'}
                  onPress={handleChangePassword}
                  disabled={passwordLoading}
                  color="#2563EB"
                  style={styles.passwordActionButton}
                />
                <AppButton
                  label="Cancel"
                  onPress={() => {
                    setPasswordMode(false);
                    setPasswordError('');
                    setCurrentPassword('');
                    setNewPassword('');
                    setConfirmPassword('');
                  }}
                  color="#64748B"
                  style={[styles.passwordActionButton, styles.passwordCancelButton]}
                />
              </View>
            </View>
          ) : null}
          <AppButton
            label="Delete Account"
            onPress={handleDeleteAccount}
            color="#DC2626"
            style={[styles.dangerButton, styles.actionButton]}
          />
        </Card>
      </ScrollView>
      <BottomNav />
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: '#F0F9FF',
  },
  container: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    padding: 16,
    paddingBottom: 140,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F0F9FF',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#64748B',
    fontWeight: '500',
  },
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 28,
    backgroundColor: 'white',
    borderRadius: 20,
    padding: 18,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 5,
  },
  avatarContainer: {
    position: 'relative',
    marginRight: 16,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#2563EB',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    color: 'white',
    fontSize: 28,
    fontWeight: '700',
  },
  statusBadge: {
    position: 'absolute',
    bottom: -4,
    right: -4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: 'white',
  },
  statusText: {
    color: 'white',
    fontSize: 10,
    fontWeight: '700',
  },
  headerContent: {
    flex: 1,
  },
  studentName: {
    fontSize: 20,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 4,
  },
  studentId: {
    fontSize: 12,
    color: '#64748B',
    fontFamily: 'monospace',
    marginBottom: 6,
  },
  course: {
    fontSize: 14,
    color: '#475569',
    marginBottom: 2,
    fontWeight: '500',
  },
  yearLevel: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '500',
  },
  
  infoCard: {
    marginBottom: 16,
    padding: 18,
  },
  summaryCard: {
    marginBottom: 16,
    padding: 18,
  },
  statsCard: {
    marginBottom: 16,
    padding: 18,
  },
  actionCard: {
    marginBottom: 0,
    padding: 16,
  },
  actionButton: {
    marginTop: 12,
  },
  passwordForm: {
    marginTop: 16,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  passwordFormTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 12,
  },
  passwordInput: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 12,
    color: '#0F172A',
  },
  passwordActions: {
    marginTop: 10,
  },
  passwordActionButton: {
    marginBottom: 10,
  },
  passwordCancelButton: {
    backgroundColor: '#64748B',
  },
  actionButton: {
    marginTop: 12,
  },
  passwordFieldRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  passwordInputWithButton: {
    flex: 1,
    marginRight: 10,
  },
  passwordToggleButton: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: '#E2E8F0',
  },
  passwordToggleText: {
    color: '#2563EB',
    fontWeight: '700',
  },
  errorText: {
    color: '#DC2626',
    marginBottom: 10,
    fontSize: 13,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0F172A',
    marginLeft: 10,
  },
  infoItem: {
    marginBottom: 14,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  infoLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  infoValueContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  infoValue: {
    fontSize: 15,
    color: '#0F172A',
    fontWeight: '500',
    marginLeft: 8,
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  statBox: {
    flex: 1,
    backgroundColor: '#F0F9FF',
    borderRadius: 14,
    padding: 14,
    alignItems: 'center',
    marginHorizontal: 6,
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  statNumber: {
    fontSize: 24,
    fontWeight: '700',
    color: '#2563EB',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#64748B',
    textAlign: 'center',
    fontWeight: '500',
  },
  semesterBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0F9FF',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  semesterText: {
    marginLeft: 10,
    fontSize: 14,
    color: '#2563EB',
    fontWeight: '600',
  },
  quickStatsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  quickStatItem: {
    width: '48%',
    alignItems: 'center',
    marginBottom: 16,
  },
  quickStatIcon: {
    width: 56,
    height: 56,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  quickStatValue: {
    fontSize: 20,
    fontWeight: '700',
    color: '#0F172A',
  },
  quickStatLabel: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
    fontWeight: '500',
  },
  
  secondaryButton: {
    marginBottom: 10,
  },
  dangerButton: {
    marginBottom: 0,
  },
});
