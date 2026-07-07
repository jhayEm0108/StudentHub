import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { AppButton, Card, SectionHeader } from '../components/ui';
import useRequireAuth from '../hooks/useRequireAuth';
import { listAssignments, listSubmissionsByAssignment } from '../services/assignments';
import { useAuth } from '../services/authContext';
import { getUserProfileById } from '../services/firestoreStorage';

export default function TeacherSubmissions() {
  const router = useRouter();
  const searchParams = useLocalSearchParams();
  const checkingAuth = useRequireAuth();
  const { user, loading } = useAuth();
  const [submissions, setSubmissions] = useState([]);
  const [studentNames, setStudentNames] = useState({});
  const [filterStatus, setFilterStatus] = useState('All');
  const [refreshing, setRefreshing] = useState(false);

  const loadSubmissions = async () => {
    setRefreshing(true);
    try {
      const allAssignments = await listAssignments({ teacherId: user?.uid });
      const allSubs = [];
      for (const a of allAssignments) {
        const subs = await listSubmissionsByAssignment(a.id);
        allSubs.push(...subs.map((s) => ({ ...s, assignmentTitle: a.title })));
      }
      setSubmissions(allSubs);

      // Fetch student names
      const names = {};
      for (const s of allSubs) {
        const profile = await getUserProfileById(s.studentId);
        names[s.studentId] = profile?.fullName || s.studentId;
      }
      setStudentNames(names);
    } catch (err) {
      console.warn('Failed to load submissions', err);
    }
    setRefreshing(false);
  };

  useEffect(() => {
    if (!loading && user) loadSubmissions();
  }, [loading, user]);

  const statusParam = Array.isArray(searchParams?.status)
    ? searchParams.status[0]
    : searchParams?.status;

  useEffect(() => {
    const status = String(statusParam || 'All');
    if (['All', 'Submitted', 'Graded'].includes(status)) {
      setFilterStatus(status);
    } else {
      setFilterStatus('All');
    }
  }, [statusParam]);

  if (checkingAuth) return null;

  const handleBack = () => {
    if (router.canGoBack?.()) {
      router.back();
      return;
    }
    router.replace('/teacher-dashboard');
  };

  const normalizeStatus = (submission) => submission.status ? submission.status : 'Submitted';

  const filteredSubmissions = submissions
    .map((submission) => ({ ...submission, displayStatus: normalizeStatus(submission) }))
    .filter((s) => filterStatus === 'All' ? true : s.displayStatus === filterStatus)
    .sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime());

  return (
    <ScrollView 
      style={styles.page} 
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={loadSubmissions} />}
    >
      <View style={{ paddingHorizontal: 12, paddingTop: 6 }}>
        <Pressable
          onPress={handleBack}
          style={{ paddingVertical: 6, paddingHorizontal: 10, backgroundColor: '#E5E7EB', borderRadius: 6, alignSelf: 'flex-start', marginBottom: 8 }}
        >
          <Text style={{ color: '#1F2937', fontSize: 16, fontWeight: '700' }}>← Back</Text>
        </Pressable>
      </View>

      <SectionHeader
        title={filterStatus === 'All' ? 'All Submissions' : `${filterStatus} Submissions`}
        subtitle="Review and grade student submissions"
      />

      <Card style={styles.filterRow}>
        <View style={styles.filterButtons}>
          {['All', 'Submitted', 'Graded'].map((status) => (
            <Pressable
              key={status}
              onPress={() => {
                setFilterStatus(status);
                const nextStatus = status === 'All' ? undefined : status;
                router.setParams({ status: nextStatus });
              }}
              style={[
                styles.filterButton,
                filterStatus === status && styles.filterButtonActive
              ]}
            >
              <Text style={[
                styles.filterButtonText,
                filterStatus === status && styles.filterButtonTextActive
              ]}>
                {status}
              </Text>
            </Pressable>
          ))}
        </View>
      </Card>

      {filteredSubmissions.length === 0 ? (
        <Card style={{ padding: 24 }}>
          <Text style={{ color: '#64748B' }}>No submissions found.</Text>
        </Card>
      ) : (
        filteredSubmissions.map((s) => (
          <Card key={s.id} style={styles.submissionCard}>
            {(!s.grade || s.status !== 'Graded') && <View style={styles.newIndicator} />}
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <View style={{ flex: 1 }}>
                <Text style={styles.studentName}>{studentNames[s.studentId] || s.studentId}</Text>
                <Text style={styles.assignmentName}>{s.assignmentTitle}</Text>
                <Text style={styles.submittedDate}>
                  {new Date(s.submittedAt).toLocaleString()}
                </Text>
                {s.submissionText ? (
                  <Text style={styles.submissionText} numberOfLines={2}>{s.submissionText}</Text>
                ) : null}
              </View>
              <View style={{ alignItems: 'flex-end', marginLeft: 12 }}>
                <Text style={[
                  styles.status,
                  s.status === 'Graded' ? { color: '#16A34A' } : { color: '#F59E0B' }
                ]}>
                  {s.status || 'Submitted'}
                </Text>
                {s.grade != null ? (
                  <Text style={styles.grade}>Grade: {s.grade}</Text>
                ) : null}
                <AppButton 
                  label="View" 
                  onPress={() => router.push(`/assignments/${s.assignmentId}/submissions?studentId=${s.studentId}`)}
                  color="#2563EB" 
                />
              </View>
            </View>
          </Card>
        ))
      )}

      <View style={{ height: 80 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    padding: 12,
    backgroundColor: '#F8FAFC',
  },
  filterRow: {
    marginBottom: 16,
    paddingHorizontal: 8,
    paddingVertical: 12,
  },
  filterButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  filterButton: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#E2E8F0',
  },
  filterButtonActive: {
    backgroundColor: '#2563EB',
  },
  filterButtonText: {
    color: '#64748B',
    fontSize: 14,
    fontWeight: '600',
  },
  filterButtonTextActive: {
    color: '#FFFFFF',
  },
  submissionCard: {
    marginBottom: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  studentName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 4,
  },
  assignmentName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2563EB',
    marginBottom: 4,
  },
  submittedDate: {
    fontSize: 12,
    color: '#94A3B8',
    marginBottom: 8,
  },
  submissionText: {
    fontSize: 13,
    color: '#475569',
    fontStyle: 'italic',
    marginTop: 6,
  },
  status: {
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 6,
  },
  grade: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 8,
  },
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
