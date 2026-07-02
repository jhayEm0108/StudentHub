import { useEffect, useMemo, useState } from 'react';
import { FlatList, Keyboard, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TouchableWithoutFeedback, View } from 'react-native';
import BottomNav from '../components/bottom-nav';
import { AppButton, BackToDashboard, Card, InputField, SectionHeader } from '../components/ui';
import useRequireAuth from '../hooks/useRequireAuth';
import { loadUserData, saveUserData } from '../services/firestoreStorage';

const gradePoints = {
  A: 4.0,
  'A-': 3.7,
  B: 3.0,
  'B+': 3.3,
  'B-': 2.7,
  C: 2.0,
  'C+': 2.3,
  'C-': 1.7,
  D: 1.0,
  F: 0.0,
};

export default function GpaScreen() {
  const checkingAuth = useRequireAuth();
  const [rows, setRows] = useState([]);
  const [subject, setSubject] = useState('');
  const [grade, setGrade] = useState('A');
  const [credits, setCredits] = useState('3');
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    async function loadRows() {
      try {
        const saved = await loadUserData('gpaRows', []);
        setRows(saved);
      } catch (error) {
        console.error('Failed to load GPA rows:', error);
        setRows([]);
      }
    }

    loadRows();
  }, []);

  const gpa = useMemo(() => {
    const total = rows.reduce((acc, row) => {
      const point = gradePoints[row.grade] ?? 0;
      return acc + point * (row.credits || 0);
    }, 0);

    const creditsSum = rows.reduce((acc, row) => acc + (row.credits || 0), 0);
    return creditsSum > 0 ? (total / creditsSum).toFixed(2) : '0.00';
  }, [rows]);

  if (checkingAuth) return null;

  async function persistRows(data) {
    try {
      await saveUserData('gpaRows', data);
    } catch (error) {
      console.error('Failed to save GPA rows:', error);
      alert('Failed to save. Please try again.');
    }
  }

  function resetForm() {
    setSubject('');
    setGrade('A');
    setCredits('3');
    setShowForm(false);
  }

  function addRow() {
    if (!subject.trim() || !grade.trim() || !credits.trim()) {
      return;
    }

    const newRow = {
      id: Date.now().toString(),
      subject: subject.trim(),
      grade: grade.trim().toUpperCase(),
      credits: Number(credits) || 0,
    };

    const updated = [newRow, ...rows];
    setRows(updated);
    persistRows(updated);
    resetForm();
  }

  function removeRow(id) {
    const updated = rows.filter((item) => item.id !== id);
    setRows(updated);
    persistRows(updated);
  }

  return (
    <View style={{ flex: 1 }}>
      <KeyboardAvoidingView style={styles.page} behavior={Platform.OS === 'ios' ? 'padding' : 'height'} keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 80}>
        <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
          <View style={styles.page}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 20 }}>
              <BackToDashboard />
              <SectionHeader title="GPA Calculator" subtitle="Track your grades and compute your GPA." style={{ marginBottom: 0, marginLeft: 8 }} />
            </View>
            {showForm ? (
              <Card style={styles.card}>
                <Text style={styles.sectionText}>Enter subjects, grades, and credits to calculate your semester GPA.</Text>
                <InputField label="Subject" value={subject} onChangeText={setSubject} placeholder="Course name" />
                <InputField label="Grade" value={grade} onChangeText={setGrade} placeholder="A, B+, C-" />
                <InputField label="Credits" value={credits} onChangeText={setCredits} placeholder="3" keyboardType="numeric" />
                <View style={styles.formButtonRow}>
                  <AppButton label="Add course" onPress={addRow} color="#9333EA" />
                  <AppButton label="Cancel" onPress={resetForm} color="#64748B" />
                </View>
              </Card>
            ) : (
              <View style={styles.listHeaderRow}>
                <Text style={styles.listHeading}>Courses</Text>
                <Pressable style={styles.addCircleButton} onPress={() => setShowForm(true)}>
                  <Text style={styles.addButtonText}>Add</Text>
                </Pressable>
              </View>
            )}

            <Card style={styles.gpaCard}>
              <Text style={styles.gpaLabel}>Current GPA</Text>
              <Text style={styles.gpaValue}>{gpa}</Text>
            </Card>

            {showForm ? <Text style={styles.listHeading}>Courses</Text> : null}
            <FlatList
              data={rows}
              keyExtractor={(item) => item.id}
              contentContainerStyle={styles.list}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="on-drag"
              ListEmptyComponent={<Text style={styles.emptyText}>Add courses to calculate GPA.</Text>}
              renderItem={({ item }) => (
                <Card style={styles.courseCard}>
                  <View style={styles.rowTop}>
                    <Text style={styles.itemTitle}>{item.subject}</Text>
                    <Text style={styles.gradeText}>{item.grade}</Text>
                  </View>
                  <Text style={styles.subtitle}>Credits: {item.credits}</Text>
                  <AppButton label="Remove" onPress={() => removeRow(item.id)} color="#DC2626" />
                </Card>
              )}
            />
          </View>
        </TouchableWithoutFeedback>
      </KeyboardAvoidingView>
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
  card: {
    marginBottom: 18,
  },
  sectionText: {
    marginBottom: 10,
    color: '#475569',
    lineHeight: 22,
  },
  gpaCard: {
    marginBottom: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  addCircleButton: {
    minWidth: 110,
    height: 42,
    borderRadius: 999,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
    backgroundColor: '#2563EB',
  },
  addButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  formButtonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 12,
  },
  gpaLabel: {
    fontSize: 16,
    color: '#475569',
    marginBottom: 8,
  },
  gpaValue: {
    fontSize: 42,
    fontWeight: '800',
    color: '#0F172A',
  },
  listHeading: {
    color: '#0F172A',
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 12,
  },
  list: {
    paddingBottom: 140,
  },
  emptyText: {
    color: '#64748B',
    fontSize: 16,
    marginTop: 12,
  },
  courseCard: {
    marginBottom: 14,
  },
  rowTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  itemTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
  },
  gradeText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#7C3AED',
  },
  subtitle: {
    color: '#475569',
    marginBottom: 10,
  },
});
