import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ExternalLink } from '../../../components/external-link';
import { AppButton, Card, SectionHeader } from '../../../components/ui';
import { gradeSubmission, listSubmissionsByAssignment } from '../../../services/assignments';
import { getUserProfileById } from '../../../services/firestoreStorage';

export default function AssignmentSubmissions() {
  const { id, studentId } = useLocalSearchParams();
  const router = useRouter();
  const [submissions, setSubmissions] = useState([]);
  const [studentNames, setStudentNames] = useState({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const list = await listSubmissionsByAssignment(id);
        const filteredList = studentId ? list.filter(s => s.studentId === studentId) : list;
        if (mounted) {
          setSubmissions(filteredList);
          
          // Fetch student profiles
          const names = {};
          for (const submission of filteredList) {
            const profile = await getUserProfileById(submission.studentId);
            names[submission.studentId] = profile?.fullName || submission.studentId;
          }
          setStudentNames(names);
        }
      } catch (err) {
        console.warn('listSubmissionsByAssignment failed', err);
      }
    })();
    return () => (mounted = false);
  }, [id, studentId]);

  const handleGrade = async (submissionId, grade) => {
    const trimmedGrade = String(grade || '').trim().toUpperCase();
    if (!trimmedGrade) return;

    setLoading(true);
    try {
      await gradeSubmission(submissionId, { grade: trimmedGrade, feedback: '', graderId: 'teacher' });
      const updated = await listSubmissionsByAssignment(id);
      const filteredUpdated = studentId ? updated.filter(s => s.studentId === studentId) : updated;
      setSubmissions(filteredUpdated);
      
      // Fetch student profiles
      const names = {};
      for (const submission of filteredUpdated) {
        const profile = await getUserProfileById(submission.studentId);
        names[submission.studentId] = profile?.fullName || submission.studentId;
      }
      setStudentNames(names);
    } catch (err) {
      console.warn('gradeSubmission failed', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.headerRow}>
        <Pressable style={styles.backLink} onPress={() => router.replace('/assignments')}>
          <Text style={styles.backLinkText}>←</Text>
        </Pressable>
      </View>

      <SectionHeader title="Submissions" subtitle="Review and grade submissions" />

      {submissions.length === 0 ? (
        <Card style={styles.emptyCard}>
          <Text style={styles.emptyText}>No submissions yet.</Text>
        </Card>
      ) : (
        submissions.map((s) => (
          <Card key={s.id} style={styles.card}>
            {(!s.grade || s.status !== 'Graded') && <View style={styles.newIndicator} />}
            <Text style={styles.studentName}>Student: {studentNames[s.studentId] || s.studentId}</Text>
            <Text style={styles.metaText}>Status: {s.status}</Text>
            <Text style={styles.metaText}>Grade: {s.grade ?? '—'}</Text>
            <Text style={styles.metaText}>Submitted: {s.submittedAt ? new Date(s.submittedAt).toLocaleString() : '—'}</Text>
            {s.submissionText ? <Text style={styles.responseText}>Response: {s.submissionText}</Text> : null}
            {s.fileUrl ? <ExternalLink href={s.fileUrl} style={styles.link}>Download submission</ExternalLink> : null}

            <Text style={styles.gradeLabel}>Select a grade:</Text>
            <View style={styles.gradeRow}>
              {['A', 'B', 'C', 'D', 'F'].map((grade) => (
                <AppButton
                  key={grade}
                  label={grade}
                  onPress={() => handleGrade(s.id, grade)}
                  disabled={loading}
                  color={s.grade === grade ? '#16A34A' : '#2563EB'}
                />
              ))}
            </View>
          </Card>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  container: {
    padding: 18,
    paddingBottom: 32,
  },
  headerRow: {
    marginBottom: 8,
    alignItems: 'flex-start',
  },
  backLink: {
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 6,
    backgroundColor: '#E5E7EB',
  },
  backLinkText: {
    color: '#1F2937',
    fontSize: 16,
    fontWeight: '700',
  },
  emptyCard: {
    paddingVertical: 24,
    alignItems: 'center',
  },
  emptyText: {
    color: '#64748B',
  },
  card: {
    marginBottom: 12,
    padding: 14,
  },
  studentName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 8,
  },
  metaText: {
    color: '#475569',
    marginBottom: 6,
  },
  responseText: {
    marginTop: 6,
    color: '#334155',
  },
  link: {
    color: '#2563EB',
    marginTop: 8,
    marginBottom: 12,
  },
  gradeLabel: {
    color: '#64748B',
    fontSize: 12,
    marginBottom: 8,
  },
  gradeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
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
