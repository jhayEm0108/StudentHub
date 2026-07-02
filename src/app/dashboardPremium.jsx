import { FontAwesome5, Ionicons, MaterialCommunityIcons, MaterialIcons } from '@expo/vector-icons';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  FlatList,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';

import BottomNav from '../components/bottom-nav';
import { BackToDashboard } from '../components/ui';

// Premium Dashboard Screen for StudentHub
export default function DashboardPremiumScreen({ navigation }) {
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState(null);
  const [overview, setOverview] = useState(null);
  const [todaySchedule, setTodaySchedule] = useState([]);
  const [deadlines, setDeadlines] = useState([]);
  const [recentActivity, setRecentActivity] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  const [pulse] = useState(() => new Animated.Value(1));

  useEffect(() => {
    // subtle pulsing animation for CTA
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1.06, duration: 900, useNativeDriver: true, easing: Easing.inOut(Easing.ease) }),
        Animated.timing(pulse, { toValue: 1.0, duration: 900, useNativeDriver: true, easing: Easing.inOut(Easing.ease) }),
      ])
    ).start();
  }, [pulse]);

  const onRefresh = async () => {
    setRefreshing(true);
    await new Promise((r) => setTimeout(r, 800));
    // TODO: re-fetch real data here
    setRefreshing(false);
  };

  useEffect(() => {
    // simulate fetching data
    const t = setTimeout(() => {
      setProfile({ name: 'John Mihchael Emperado', avatarColor: '#2563EB' });
      setOverview({ assignments: 2, pending: 3, notes: 12, classesToday: 2, semesterProgress: 0.42, studyHoursWeek: 8, assignmentCompletion: 0.67, streak: 5 });
      setTodaySchedule([
        { id: 'c1', subject: 'Calculus II', time: '08:00 - 09:30', room: 'R201', color: '#06B6D4' },
        { id: 'c2', subject: 'Literature', time: '10:00 - 11:30', room: 'H12', color: '#9333EA' },
      ]);
      const now = Date.now();
      const rawDeadlines = [
        { id: 'd1', title: 'Math Homework 7', due: now + 1000 * 60 * 60 * 24, priority: 'High' },
        { id: 'd2', title: 'Essay Draft', due: now + 1000 * 60 * 60 * 48, priority: 'Medium' },
      ];  
      setDeadlines(rawDeadlines.map(d => ({ ...d, days: Math.ceil(Math.max(0, d.due - now) / (1000 * 60 * 60 * 24)) })));
      setRecentActivity([
        { id: 'a1', type: 'note', title: 'Chemistry Summary', timeAgo: '2h' },
        { id: 'a2', type: 'assignment', title: 'Submitted: Lab Report', timeAgo: '1d' },
      ]);
      setLoading(false);
    }, 700);
    return () => clearTimeout(t);
  }, []);

  const today = useMemo(() => {
    const d = new Date();
    return d.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' });
  }, []);

  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 18) return 'Good Afternoon';
    return 'Good Evening';
  }, []);

  const renderOverviewCard = ({ item }) => (
    <View style={styles.overviewCard}>
      <View style={styles.overviewIcon}>{item.icon}</View>
      <Text style={styles.overviewCount}>{item.value}</Text>
      <Text style={styles.overviewLabel}>{item.label}</Text>
    </View>
  );

  const overviewData = useMemo(() => [
    { id: 'o1', label: "Upcoming\nAssignments", value: overview?.assignments ?? 0, icon: <MaterialCommunityIcons name="clipboard-text-outline" size={22} color="#1D4ED8" /> },
    { id: 'o2', label: 'Pending\nTasks', value: overview?.pending ?? 0, icon: <Ionicons name="list" size={22} color="#1D4ED8" /> },
    { id: 'o3', label: 'Notes\nCreated', value: overview?.notes ?? 0, icon: <MaterialIcons name="note" size={22} color="#1D4ED8" /> },
    { id: 'o4', label: 'Classes\nToday', value: overview?.classesToday ?? 0, icon: <FontAwesome5 name="chalkboard-teacher" size={20} color="#1D4ED8" /> },
  ], [overview]);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#2563EB" />
        <Text style={styles.loadingText}>Loading your dashboard...</Text>
      </View>
    );
  }

  return (
    <View style={styles.page}>
      <ScrollView style={styles.scrollArea} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 20 }}>
          <BackToDashboard />
          {/* keep header inline */}
        </View>
        {/* Header */}
        <View style={[styles.headerGradient, { backgroundColor: '#EAF2FF' }]}>
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <Text style={styles.helloText}>{greeting},</Text>
              <Text numberOfLines={1} style={styles.nameText}>{profile?.name}</Text>
              <Text style={styles.dateText}>{today}</Text>
            </View>

            <View style={styles.headerRight}>
              <TouchableOpacity style={styles.iconBtn} onPress={() => navigation?.navigate('Notifications')}>
                <MaterialIcons name="notifications-none" size={22} color="#0F172A" />
              </TouchableOpacity>
              <View style={[styles.avatar, { backgroundColor: profile?.avatarColor || '#2563EB' }]}> 
                <Text style={styles.avatarInitial}>{(profile?.name || 'SH').split(' ').map(p => p[0]).slice(0,2).join('').toUpperCase()}</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Welcome / Semester Card */}
        <View style={styles.welcomeCardWrapper}>
          <View style={[styles.welcomeCardShadow, { backgroundColor: '#FFFFFF' }]}>
            <View style={styles.welcomeCard}>
              <View style={styles.welcomeLeft}>
                <Text style={styles.motivational}>
                  Small, consistent steps beat occasional bursts. Keep going.
                </Text>
                <Text style={styles.semesterText}>Semester: Fall 2026</Text>
                <View style={styles.semesterProgressRow}>
                  <View style={styles.progressBarBg}>
                    <View style={[styles.progressFill, { width: `${(overview?.semesterProgress ?? 0) * 100}%` }]} />
                  </View>
                  <Text style={styles.progressPct}>{Math.round((overview?.semesterProgress ?? 0) * 100)}%</Text>
                </View>
              </View>

              <Animated.View style={[styles.welcomeCTA, { transform: [{ scale: pulse }] }]}>
                <TouchableOpacity style={styles.ctaBtn} onPress={() => navigation?.navigate('Profile')}>
                  <MaterialIcons name="star-border" size={18} color="#fff" />
                  <Text style={styles.ctaText}>Semester Snapshot</Text>
                </TouchableOpacity>
              </Animated.View>
            </View>
          </View>
        </View>

        {/* Quick Overview */}
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>Today’s snapshot</Text>
          <TouchableOpacity onPress={() => navigation?.navigate('Assignments')}>
            <Text style={styles.sectionLink}>See all</Text>
          </TouchableOpacity>
        </View>
        <FlatList
          data={overviewData}
          horizontal
          keyExtractor={(i) => i.id}
          renderItem={renderOverviewCard}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.overviewList}
        />

        {/* Today's Schedule */}
        <View style={styles.sectionBlock}>
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>Today’s Schedule</Text>
            <TouchableOpacity onPress={() => navigation?.navigate('Schedule')}>
              <Text style={styles.sectionLink}>View full</Text>
            </TouchableOpacity>
          </View>

          {todaySchedule.length === 0 ? (
            <View style={styles.emptyCard}><Text style={styles.emptyText}>No classes today 🎉</Text></View>
          ) : (
            <FlatList
              data={todaySchedule}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => (
                <View style={[styles.classCard, { backgroundColor: '#fff', borderLeftColor: item.color }]}> 
                  <View style={[styles.classColor, { backgroundColor: item.color }]} />
                  <View style={styles.classInfo}>
                    <Text style={styles.classSubject}>{item.subject}</Text>
                    <Text style={styles.classMeta}>{item.time} • {item.room}</Text>
                  </View>
                </View>
              )}
              scrollEnabled={false}
            />
          )}
        </View>

        {/* Upcoming Deadlines */}
        <View style={styles.sectionBlock}>
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>Upcoming Deadlines</Text>
            <TouchableOpacity onPress={() => navigation?.navigate('Assignments')}>
              <Text style={styles.sectionLink}>Manage</Text>
            </TouchableOpacity>
          </View>

          {deadlines.length === 0 ? (
            <View style={styles.emptyCard}><Text style={styles.emptyText}>No upcoming deadlines</Text></View>
          ) : (
            deadlines.map((d) => (
              <View key={d.id} style={styles.deadlineRow}>
                <View style={styles.deadlineLeft}>
                  <Text style={styles.deadlineTitle}>{d.title}</Text>
                  <Text style={styles.deadlineMeta}>{d.priority} • due in {d.days}d</Text>
                </View>
                <View style={styles.deadlineActions}>
                  <TouchableOpacity style={[styles.priorityDot, d.priority === 'High' ? { backgroundColor: '#EF4444' } : d.priority === 'Medium' ? { backgroundColor: '#F59E0B' } : { backgroundColor: '#10B981' }]} />
                  <TouchableOpacity onPress={() => navigation?.navigate('Assignments')}>
                    <MaterialIcons name="keyboard-arrow-right" size={22} color="#94A3B8" />
                  </TouchableOpacity>
                </View>
              </View>
            ))
          )}
        </View>

        {/* Quick Actions */}
        <View style={styles.quickActionsRow}>
          <Animated.View style={{ transform: [{ scale: pulse }] }}>
            <TouchableOpacity style={[styles.actionButton, { backgroundColor: '#2563EB' }]} onPress={() => navigation?.navigate('AddAssignment')}>
              <MaterialCommunityIcons name="plus-box" size={20} color="#fff" />
              <Text style={styles.actionLabel}>Add Assignment</Text>
            </TouchableOpacity>
          </Animated.View>

          <TouchableOpacity style={[styles.actionButton, { backgroundColor: '#10B981' }]} onPress={() => navigation?.navigate('AddNote')}>
            <MaterialIcons name="note-add" size={20} color="#fff" />
            <Text style={styles.actionLabel}>Add Note</Text>
          </TouchableOpacity>

          <TouchableOpacity style={[styles.actionButton, { backgroundColor: '#F59E0B' }]} onPress={() => navigation?.navigate('Schedule')}>
            <FontAwesome5 name="calendar-alt" size={18} color="#fff" />
            <Text style={styles.actionLabel}>View Schedule</Text>
          </TouchableOpacity>

          <TouchableOpacity style={[styles.actionButton, { backgroundColor: '#06B6D4' }]} onPress={() => navigation?.navigate('Profile')}>
            <Ionicons name="person-circle-outline" size={20} color="#fff" />
            <Text style={styles.actionLabel}>Profile</Text>
          </TouchableOpacity>
        </View>

        {/* Study Progress */}
        <View style={styles.sectionBlock}>
          <Text style={styles.sectionTitle}>Study Progress</Text>
          <View style={styles.progressGrid}>
            <View style={styles.progressCard}>
              <Text style={styles.progressLabel}>Weekly Hours</Text>
              <Text style={styles.progressValue}>{overview?.studyHoursWeek} hrs</Text>
              <View style={styles.smallBarBg}><View style={[styles.smallBarFill, { width: `${Math.min(100, (overview?.studyHoursWeek ?? 0) / 20 * 100)}%` }]} /></View>
            </View>

            <View style={styles.progressCard}>
              <Text style={styles.progressLabel}>Assignment Completion</Text>
              <Text style={styles.progressValue}>{Math.round((overview?.assignmentCompletion ?? 0) * 100)}%</Text>
              <View style={styles.smallBarBg}><View style={[styles.smallBarFill, { width: `${(overview?.assignmentCompletion ?? 0) * 100}%` }]} /></View>
            </View>

            <View style={styles.progressCard}>
              <Text style={styles.progressLabel}>Productivity Streak</Text>
              <Text style={styles.progressValue}>{overview?.streak} days</Text>
              <View style={styles.smallBarBg}><View style={[styles.smallBarFill, { width: `${Math.min(100, (overview?.streak ?? 0) / 30 * 100)}%` }]} /></View>
            </View>
          </View>
        </View>

        {/* Recent Activity */}
        <View style={styles.sectionBlock}>
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>Recent Activity</Text>
            <TouchableOpacity onPress={() => navigation?.navigate('Notes')}>
              <Text style={styles.sectionLink}>All activity</Text>
            </TouchableOpacity>
          </View>

          {recentActivity.length === 0 ? (
            <View style={styles.emptyCard}><Text style={styles.emptyText}>No recent activity</Text></View>
          ) : (
            recentActivity.map((a) => (
              <View key={a.id} style={styles.activityRow}>
                <View style={styles.activityIcon}>
                  {a.type === 'note' ? <MaterialIcons name="note" size={18} color="#2563EB" /> : <MaterialCommunityIcons name="checkbox-marked-circle-outline" size={18} color="#10B981" />}
                </View>
                <View style={styles.activityContent}>
                  <Text style={styles.activityTitle}>{a.title}</Text>
                  <Text style={styles.activityMeta}>{a.timeAgo} ago</Text>
                </View>
              </View>
            ))
          )}
        </View>

        <View style={{ height: 80 }} />
      </ScrollView>

      <BottomNav />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#F8FAFF' },
  scrollArea: { flex: 1 },
  container: { flex: 1, backgroundColor: '#F8FAFF' },
  content: { flexGrow: 1, padding: 20, paddingBottom: 120 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F8FAFF' },
  loadingText: { marginTop: 12, color: '#64748B' },

  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 },
  headerLeft: { flex: 1 },
  helloText: { color: '#475569', fontSize: 14 },
  nameText: { fontSize: 22, fontWeight: '800', color: '#0F172A', marginTop: 4 },
  dateText: { color: '#94A3B8', marginTop: 4 },
  headerRight: { flexDirection: 'row', alignItems: 'center' },
  iconBtn: { marginRight: 12, backgroundColor: '#fff', padding: 8, borderRadius: 12, elevation: 4, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 8 },
  avatar: { width: 48, height: 48, borderRadius: 24, justifyContent: 'center', alignItems: 'center' },
  avatarInitial: { color: '#fff', fontWeight: '800' },

  welcomeCardWrapper: { marginBottom: 18 },
  welcomeCardShadow: { borderRadius: 16, padding: 2, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 18, elevation: 8 },
  welcomeCard: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 18, borderRadius: 14, backgroundColor: '#fff' },
  welcomeLeft: { flex: 1, paddingRight: 12 },
  motivational: { fontSize: 16, fontStyle: 'italic', color: '#0F172A', marginBottom: 10, fontWeight: '600' },
  semesterText: { color: '#64748B', marginBottom: 8 },
  semesterProgressRow: { flexDirection: 'row', alignItems: 'center' },
  progressBarBg: { flex: 1, height: 8, backgroundColor: '#EEF2FF', borderRadius: 8, overflow: 'hidden', marginRight: 8 },
  progressFill: { height: 8, backgroundColor: '#2563EB' },
  progressPct: { width: 40, textAlign: 'right', color: '#0F172A', fontWeight: '700' },
  ctaBtn: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 12, backgroundColor: '#2563EB' },
  ctaText: { color: '#fff', marginLeft: 8, fontWeight: '700' },
  welcomeCTA: { marginLeft: 8 },

  sectionHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 6, marginBottom: 10 },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: '#0F172A' },
  sectionLink: { color: '#2563EB', fontWeight: '700' },

  overviewList: { paddingVertical: 8 },
  overviewCard: { width: 140, marginRight: 12, borderRadius: 12, padding: 14, backgroundColor: '#fff', shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 12, elevation: 6 },
  overviewIcon: { marginBottom: 8 },
  overviewCount: { fontSize: 20, fontWeight: '800', color: '#1D4ED8' },
  overviewLabel: { color: '#475569', marginTop: 6, fontSize: 13, fontWeight: '600' },

  sectionBlock: { marginTop: 12, marginBottom: 8 },
  emptyCard: { padding: 18, borderRadius: 12, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 12, elevation: 4 },
  emptyText: { color: '#94A3B8' },

  classCard: { flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 12, marginBottom: 10, backgroundColor: '#fff', borderLeftWidth: 6, shadowColor: '#000', shadowOpacity: 0.03, shadowRadius: 10, elevation: 4 },
  classColor: { width: 12, height: 48, borderRadius: 6, marginRight: 12 },
  classInfo: { flex: 1 },
  classSubject: { fontSize: 15, fontWeight: '700', color: '#0F172A' },
  classMeta: { color: '#94A3B8', marginTop: 6 },

  deadlineRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 12, borderRadius: 12, backgroundColor: '#fff', marginBottom: 10, shadowColor: '#000', shadowOpacity: 0.03, shadowRadius: 10, elevation: 4 },
  deadlineLeft: { flex: 1 },
  deadlineTitle: { fontWeight: '700', color: '#0F172A' },
  deadlineMeta: { color: '#94A3B8', marginTop: 6 },
  deadlineActions: { flexDirection: 'row', alignItems: 'center' },
  priorityDot: { width: 12, height: 12, borderRadius: 6, marginRight: 12 },

  quickActionsRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 12, marginBottom: 12, flexWrap: 'wrap', gap: 12 },
  actionButton: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 12, borderRadius: 12, minWidth: 140, marginBottom: 10 },
  actionLabel: { color: '#fff', marginLeft: 10, fontWeight: '700' },

  progressGrid: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 12 },
  progressCard: { flex: 1, marginRight: 10, padding: 12, borderRadius: 12, backgroundColor: '#fff', shadowColor: '#000', shadowOpacity: 0.03, shadowRadius: 10, elevation: 4 },
  progressLabel: { color: '#64748B', fontSize: 12 },
  progressValue: { fontSize: 18, fontWeight: '800', color: '#0F172A' },
  smallBarBg: { height: 8, backgroundColor: '#EEF2FF', borderRadius: 8, marginTop: 8, overflow: 'hidden' },
  smallBarFill: { height: 8, backgroundColor: '#2563EB' },

  activityRow: { flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 12, backgroundColor: '#fff', marginBottom: 10, shadowColor: '#000', shadowOpacity: 0.03, shadowRadius: 10, elevation: 4 },
  activityIcon: { width: 44, height: 44, borderRadius: 10, backgroundColor: '#F8FAFF', justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  activityContent: { flex: 1 },
  activityTitle: { fontWeight: '700', color: '#0F172A' },
  activityMeta: { color: '#94A3B8', marginTop: 6 },

  bottomNav: { height: 70, flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center', borderTopLeftRadius: 20, borderTopRightRadius: 20, paddingHorizontal: 10, backgroundColor: '#fff', position: 'absolute', left: 12, right: 12, bottom: 12, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 14, elevation: 10 },
  navBtn: { alignItems: 'center', justifyContent: 'center', width: 60 },
  centerAction: { position: 'absolute', width: 64, height: 64, borderRadius: 32, backgroundColor: '#2563EB', justifyContent: 'center', alignItems: 'center', bottom: 48, left: '50%', marginLeft: -32, elevation: 15, shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 12 },
  navLabel: { fontSize: 11, color: '#475569', marginTop: 4 },
});
