import { MaterialIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import BottomNav from '../components/bottom-nav';
import { BackToDashboard, Card, SectionHeader } from '../components/ui';

const quickActions = [
  { label: 'Tasks', icon: 'assignment', route: '/assignments', color: '#2563EB' },
  { label: 'Classes', icon: 'school', route: '/schedule', color: '#10B981' },
  { label: 'Notes', icon: 'note', route: '/notes', color: '#F59E0B' },
  { label: 'Focus Timer', icon: 'hourglass-bottom', route: '/timer', color: '#8B5CF6' },
];

export default function QuickAccessScreen() {
  const router = useRouter();
  const [showTips, setShowTips] = useState(false);

  return (
    <View style={styles.page}>
      <View style={styles.headerRowFull}>
        <BackToDashboard />
        <SectionHeader title="Quick Access" subtitle="Jump to your most-used tools instantly." style={{ marginBottom: 0, marginLeft: 8 }} />
      </View>

      <View style={styles.tipsTopRow}>
        <Text style={styles.sectionTitle}>Quick Tips</Text>
        <Pressable style={styles.tipToggle} onPress={() => setShowTips((current) => !current)}>
          <MaterialIcons name="help-outline" size={22} color="#2563EB" />
        </Pressable>
      </View>
      {showTips ? (
        <Text style={[styles.sectionText, styles.tipsIntro]}>
          Use the bottom nav or this screen to move through the app faster. Tap any shortcut to go directly to that feature.
        </Text>
      ) : null}

      <Card style={styles.card}>
        <Text style={styles.intro}>
          This screen gives you a fast way to navigate between assignments, schedule, notes, and study timer.
        </Text>

        <View style={styles.buttonGrid}>
          {quickActions.map((action) => (
            <Pressable
              key={action.label}
              style={[styles.quickCard, { backgroundColor: action.color }]}
              onPress={() => router.push(action.route)}
            >
              <MaterialIcons name={action.icon} size={32} color="#FFFFFF" />
              <Text style={styles.quickLabel}>{action.label}</Text>
            </Pressable>
          ))}
        </View>
      </Card>

      <BottomNav />
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    padding: 20,
    backgroundColor: '#F8FAFC',
  },
  headerRowFull: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  card: {
    marginBottom: 18,
  },
  intro: {
    color: '#475569',
    lineHeight: 22,
    marginBottom: 18,
  },
  buttonGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12,
  },
  quickCard: {
    width: '48%',
    minHeight: 140,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 18,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 18,
    elevation: 6,
  },
  quickLabel: {
    marginTop: 14,
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
  },
  tipsTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  tipToggle: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#EFF6FF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  tipsIntro: {
    marginBottom: 18,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 0,
  },
  sectionText: {
    color: '#475569',
    lineHeight: 22,
  },
});
