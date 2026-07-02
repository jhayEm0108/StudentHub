import { MaterialIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import BottomNav from '../components/bottom-nav';
import { Card } from '../components/ui';
import useRequireAuth from '../hooks/useRequireAuth';
import { useAuth } from '../services/authContext';
import { loadUserData, loadUserProfile } from '../services/firestoreStorage';

export default function DashboardScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const loading = useRequireAuth();
  const [summary, setSummary] = useState({ assignments: 0, schedule: 0, notes: 0, sessions: 0 });
  const [loadingSummary, setLoadingSummary] = useState(true);
  const [displayName, setDisplayName] = useState('');

  useEffect(() => {
    if (loading || !user) return;

    async function loadSummary() {
      try {
        const profile = await loadUserProfile();
        const name = profile?.fullName || user?.displayName || (user?.email ? user.email.split('@')[0] : '');
        setDisplayName(name);

        const assignments = await loadUserData('assignments', []);
        const schedule = await loadUserData('schedule', []);
        const notes = await loadUserData('notes', []);
        const sessions = await loadUserData('timerSessions', []);

        const count = (items) => (Array.isArray(items) ? items.length : 0);

        setSummary({
          assignments: count(assignments),
          schedule: count(schedule),
          notes: count(notes),
          sessions: count(sessions),
        });
      } catch (error) {
        console.error('Failed to load dashboard summary:', error);
        setSummary({ assignments: 0, schedule: 0, notes: 0, sessions: 0 });
      } finally {
        setLoadingSummary(false);
      }
    }

    loadSummary();
  }, [loading, user]);

  if (loading || loadingSummary) {
    return (
      <View style={styles.loadingPage}>
        <ActivityIndicator size="large" color="#2563EB" />
      </View>
    );
  }

  return (
    <View style={styles.page}>
      <ScrollView style={styles.scrollContainer} contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <View style={styles.hero}>
          <View style={styles.heroHeader}>
            <View style={styles.headerText}>
              <Text style={styles.welcome}>Welcome{displayName ? `, ${displayName}` : ''}</Text>
              <Text style={styles.subtitle}>StudentHub — manage assignments, schedules, notes, and study time.</Text>
            </View>
            <Pressable
              style={styles.helpButton}
              hitSlop={12}
              onPress={() => Alert.alert('Help', 'Use the quick access buttons to jump to Assignments, Schedule, Notes or Study Timer.')}
            >
              <MaterialIcons style={styles.helpIcon} name="help-outline" size={32} color="#475569" />
            </Pressable>
          </View>
        </View>

        <Card style={styles.statsCard}>
          <Text style={styles.statsLabel}>Overview Card</Text>
          <View style={styles.statsGrid}>
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>{summary.assignments}</Text>
              <Text style={styles.statText}>Assignments</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>{summary.schedule}</Text>
              <Text style={styles.statText}>Classes</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>{summary.notes}</Text>
              <Text style={styles.statText}>Notes</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>{summary.sessions}</Text>
              <Text style={styles.statText}>Study Sessions</Text>
            </View>
          </View>
        </Card>

      </ScrollView>

      <BottomNav />
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  scrollContainer: {
    flex: 1,
  },
  container: {
    padding: 20,
    paddingBottom: 120,
  },
  hero: {
    marginBottom: 20,
  },
  heroHeader: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
    alignItems: 'center',
  },
  headerText: {
    flexShrink: 1,
  },
  helpButton: {
    padding: 6,
    marginLeft: 8,
    borderRadius: 999,
  },
  helpIcon: {
    marginLeft: 0,
    marginTop: 0,
  },
  welcome: {
    fontSize: 28,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 16,
    lineHeight: 24,
    color: '#475569',
  },
  statsCard: {
    marginBottom: 24,
  },
  statsLabel: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 14,
    color: '#0F172A',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  statItem: {
    width: '48%',
    marginBottom: 16,
    padding: 16,
    backgroundColor: '#EEF2FF',
    borderRadius: 16,
  },
  statNumber: {
    fontSize: 26,
    fontWeight: '800',
    color: '#1D4ED8',
  },
  statText: {
    marginTop: 6,
    color: '#334155',
    fontSize: 14,
  },
  buttonsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  overviewCard: {
    paddingTop: 20,
    paddingBottom: 22,
  },
  overviewTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 10,
    color: '#0F172A',
  },
  overviewText: {
    color: '#475569',
    lineHeight: 22,
  },
  loadingPage: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomNav: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 12,
    height: 10,
    backgroundColor: '#e11d1dde',
    borderRadius: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 14,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 14,
    elevation: 10,
  },
  navBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 56,
  },
  centerAction: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#2563EB',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 36,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 12,
  },
  navLabel: {
    marginTop: 4,
    fontSize: 12,
    color: '#475569',
  },
});
