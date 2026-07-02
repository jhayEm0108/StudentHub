import { Link } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import BottomNav from '../components/bottom-nav';
import { Card } from '../components/ui';

export default function ExploreScreen() {
  return (
    <View style={styles.page}>
      <Card style={styles.card}>
        <Text style={styles.heading}>Explore</Text>
        <Text style={styles.description}>
          Discover your assignments, schedules, and study tools from here. Use the tabs or the menu to navigate through the app.
        </Text>
        <Link href="/dashboard" style={styles.link}>
          <Text style={styles.linkText}>Go to Dashboard</Text>
        </Link>
      </Card>
      <BottomNav />
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    padding: 24,
    justifyContent: 'center',
  },
  card: {
    padding: 24,
    borderRadius: 24,
  },
  heading: {
    fontSize: 28,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 12,
  },
  description: {
    fontSize: 16,
    lineHeight: 22,
    color: '#475569',
    marginBottom: 20,
  },
  link: {
    backgroundColor: '#3B82F6',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    alignSelf: 'flex-start',
  },
  linkText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});
