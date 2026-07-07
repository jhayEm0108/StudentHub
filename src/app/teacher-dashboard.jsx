import { MaterialIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import BottomNav from '../components/bottom-nav';
import { AppButton, Card, SectionHeader } from '../components/ui';
import useRequireAuth from '../hooks/useRequireAuth';
import { listAssignments, listSubmissionsByAssignment } from '../services/assignments';
import { useAuth } from '../services/authContext';
import { getUserProfileById, loadUserProfile } from '../services/firestoreStorage';

function StatCard({ label, value, color, onPress }) {
  const content = (
    <Card style={[styles.statCard, { borderLeftColor: color || '#4F46E5', borderLeftWidth: 4 }]}> 
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </Card>
  );

  if (!onPress) return content;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.statCardPressable, pressed && styles.statCardPressed]}
    >
      {content}
    </Pressable>
  );
}

export default function TeacherDashboard() {
  const router = useRouter();
  const checkingAuth = useRequireAuth();
  const { user, loading } = useAuth();
  const [profile, setProfile] = useState(null);
  const [assignments, setAssignments] = useState([]);
  const [students, setStudents] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [studentNames, setStudentNames] = useState({});
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (!checkingAuth) {
      (async () => {
        const p = await loadUserProfile();
        setProfile(p);
      })();
    }
  }, [checkingAuth]);

  const loadAll = async () => {
    setRefreshing(true);
    try {
      const allAssignments = await listAssignments({ teacherId: user?.uid });
      setAssignments(allAssignments || []);

      // submissions for teacher's assignments
      const allSubs = [];
      for (const a of allAssignments) {
        const subs = await listSubmissionsByAssignment(a.id);
        allSubs.push(...subs.map((s) => ({ ...s, assignmentTitle: a.title })));
      }
      setSubmissions(allSubs);

      const studentIds = Array.from(new Set(allSubs.map((s) => s.studentId).filter(Boolean)));
      const studentProfiles = await Promise.all(
        studentIds.map((studentId) => getUserProfileById(studentId))
      );
      const studentsOnly = studentProfiles.filter((profileItem) => profileItem && (!profileItem.role || profileItem.role === 'Student'));
      setStudents(studentsOnly);

      // Fetch student names
      const names = {};
      for (const profileItem of studentsOnly) {
        if (profileItem) names[profileItem.id || profileItem.uid] = profileItem.fullName || profileItem.email || profileItem.id || profileItem.uid;
      }
      setStudentNames(names);
    } catch (err) {
      console.warn('Failed to load dashboard data', err);
    }
    setRefreshing(false);
  };

  useEffect(() => {
    if (!loading && user) loadAll();
  }, [loading, user]);

  const stats = useMemo(() => {
    const totalAssignments = assignments.length;
    const activeAssignments = assignments.filter((a) => !a.completed).length;
    const totalStudents = students.length;
    const submittedAssignments = submissions.length;
    const graded = submissions.filter((s) => s.status === 'Graded' || s.grade != null).length;
    return { totalAssignments, activeAssignments, totalStudents, submittedAssignments, graded };
  }, [assignments, students, submissions]);

  if (checkingAuth) return null;

  const handleBack = () => {
    if (typeof router.canGoBack === 'function' && router.canGoBack()) {
      router.back();
      return;
    }

    router.replace('/teacher-dashboard');
  };

  return (
    <View style={styles.page}>
      <ScrollView
        style={styles.scrollContainer}
        contentContainerStyle={{ padding: 12, paddingBottom: 120 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={loadAll} />}
      >
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 12, paddingTop: 6, marginBottom: 8 }}>
          <Pressable
            onPress={handleBack}
            style={{ paddingVertical: 6, paddingHorizontal: 10, backgroundColor: '#E5E7EB', borderRadius: 6 }}
          >
            <Text style={{ color: '#1F2937', fontSize: 16, fontWeight: '700' }}>← Back</Text>
          </Pressable>
          <Pressable
            onPress={loadAll}
            style={({ pressed }) => [{ padding: 8, backgroundColor: '#E5E7EB', borderRadius: 999, opacity: pressed ? 0.75 : 1 }]}
          >
            <MaterialIcons name="refresh" size={22} color="#1F2937" />
          </Pressable>
        </View>

        <SectionHeader title="Overview" subtitle="Quick snapshot of your class activity" />

        <View style={styles.statsGrid}>
          <StatCard label="Total Assignments" value={stats.totalAssignments} color="#4F46E5" />
          <StatCard label="Active Assignments" value={stats.activeAssignments} color="#7C3AED" />
          <StatCard label="Total Students" value={stats.totalStudents} color="#22C55E" />
          <StatCard
            label="Submitted"
            value={stats.submittedAssignments}
            color="#2563EB"
            onPress={() => router.push('/teacher-submissions?status=Submitted')}
          />
          <StatCard
            label="Graded"
            value={stats.graded}
            color="#16A34A"
            onPress={() => router.push('/teacher-submissions?status=Graded')}
          />
        </View>

        <SectionHeader title="Quick Actions" />
        <Card style={styles.quickActionsRow}>
          <View style={styles.actionsRow}>
            <AppButton label="Create" onPress={() => router.push('/assignments/create')} />
            <AppButton label="Assignments" onPress={() => router.push('/assignments')} color="#7C3AED" />
            <AppButton label="Submissions" onPress={() => router.push('/teacher-submissions')} color="#F59E0B" />
          </View>
        </Card>

        <SectionHeader title="Recent Assignments" />
        {assignments.length === 0 ? (
          <Card style={{ padding: 24 }}><Text style={{ color: '#64748B' }}>No assignments yet.</Text></Card>
        ) : (
          assignments.slice(0,5).map((a) => {
            const assignmentSubmissions = submissions.filter((s) => s.assignmentId === a.id);
            const hasUngraded = assignmentSubmissions.some(s => !s.grade || s.status !== 'Graded');
            return (
              <Card key={a.id} style={styles.assignmentRow}>
                {hasUngraded && <View style={styles.newIndicator} />}
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <View>
                    <Text style={styles.assignmentTitle}>{a.title}</Text>
                    <Text style={styles.assignmentMeta}>{a.subject || 'General'} • Due {a.dueDate ? new Date(a.dueDate).toLocaleDateString() : '—'}</Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={styles.assignmentCount}>{submissions.filter((s) => s.assignmentId === a.id).length} submissions</Text>
                    <AppButton label="View" onPress={() => router.push(`/assignments/${a.id}/submissions`)} color="#2563EB" />
                  </View>
                </View>
              </Card>
            );
          })
        )}

        <SectionHeader title="Recent Submissions" />
        {submissions.length === 0 ? (
          <Card style={{ padding: 24 }}><Text style={{ color: '#64748B' }}>No submissions yet.</Text></Card>
        ) : (
          submissions.slice(0,6).map((s) => (
            <Card key={s.id} style={styles.submissionRow}>
              {(!s.grade || s.status !== 'Graded') && <View style={styles.newIndicator} />}
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <View>
                  <Text style={styles.submissionStudent}>{studentNames[s.studentId] || s.studentId}</Text>
                  <Text style={styles.submissionMeta}>{s.assignmentTitle} • {new Date(s.submittedAt).toLocaleString()}</Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={[styles.submissionStatus, s.status === 'Graded' ? { color: '#16A34A' } : { color: '#F59E0B' }]}>{s.status || 'Submitted'}</Text>
                </View>
              </View>
            </Card>
          ))
        )}

        <SectionHeader title="Recent Students" />
        {students.length === 0 ? (
          <Card style={{ padding: 24 }}><Text style={{ color: '#64748B' }}>No students yet.</Text></Card>
        ) : (
          students.slice(0,5).map((student) => {
            const studentSubmissions = submissions.filter((s) => s.studentId === (student.id || student.uid));
            const hasUngraded = studentSubmissions.some(s => !s.grade || s.status !== 'Graded');
            return (
              <Card key={student.id || student.uid} style={styles.studentRow}>
                {hasUngraded && <View style={styles.newIndicator} />}
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <View>
                    <Text style={styles.studentTitle}>{student.fullName || student.email}</Text>
                    <Text style={styles.studentMeta}>{studentSubmissions.length} submissions • {studentSubmissions.filter(s => s.grade || s.status === 'Graded').length} graded</Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    {hasUngraded && <Text style={styles.pendingText}>Pending</Text>}
                  </View>
                </View>
              </Card>
            );
          })
        )}

        <View style={{ height: 120 }} />
      </ScrollView>

      <BottomNav />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#F8FAFC' },
  scrollContainer: { flex: 1 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  welcome: { color: '#64748B' },
  teacherName: { fontSize: 20, fontWeight: '800', color: '#0F172A' },
  dateText: { color: '#94A3B8', marginTop: 4 },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  avatar: { width: 56, height: 56, borderRadius: 28, marginLeft: 12 },
  avatarPlaceholder: { width: 56, height: 56, borderRadius: 28, backgroundColor: '#E9D5FF', justifyContent: 'center', alignItems: 'center', marginLeft: 12 },
  avatarLetter: { color: '#7C3AED', fontWeight: '800', fontSize: 20 },
  notifyBtn: { backgroundColor: '#7C3AED', width: 40, height: 40, borderRadius: 10, justifyContent: 'center', alignItems: 'center', marginLeft: 10 },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 10 },
  statCard: { flexBasis: '48%', minWidth: 140, padding: 16, marginBottom: 0 },
  statCardPressable: { width: '48%' },
  statValue: { fontSize: 22, fontWeight: '800', color: '#0F172A' },
  statLabel: { color: '#64748B', marginTop: 6 },
  statCardPressed: { opacity: 0.7 },
  quickActionsRow: { paddingVertical: 12, paddingHorizontal: 8 },
  actionsRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  assignmentRow: { marginBottom: 10 },
  assignmentTitle: { fontWeight: '700', fontSize: 16, color: '#0F172A' },
  assignmentMeta: { color: '#64748B', marginTop: 4 },
  assignmentCount: { color: '#64748B', marginBottom: 8 },
  submissionRow: { marginBottom: 10 },
  submissionStudent: { fontWeight: '700', color: '#0F172A' },
  submissionMeta: { color: '#64748B', marginTop: 4 },
  submissionStatus: { fontWeight: '700', marginBottom: 8 },
  studentRow: { marginBottom: 10 },
  studentTitle: { fontWeight: '700', fontSize: 16, color: '#0F172A' },
  studentMeta: { color: '#64748B', marginTop: 4, fontSize: 13 },
  pendingText: { color: '#F59E0B', fontWeight: '700', fontSize: 12 },
  newIndicator: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#EF4444',
  },
});
