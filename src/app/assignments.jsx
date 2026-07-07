import { MaterialIcons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import { useRouter, useSearchParams as useSearchParamsFromExpoRouter } from 'expo-router';
import { collection, getDocs } from 'firebase/firestore';
import { useEffect, useMemo, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import BottomNav from '../components/bottom-nav';
import { AppButton, BackToDashboard, Card, InputField, SectionHeader } from '../components/ui';
import useRequireAuth from '../hooks/useRequireAuth';
import {
    createAssignment,
    createSubmission,
    deleteAssignment,
    listAssignments,
    listSubmissionsByStudent,
    toggleAssignmentCompletion,
    updateAssignment,
} from '../services/assignments';
import { useAuth } from '../services/authContext';
import { auth, db, isFirebaseInitialized } from '../services/firebase';
import { getUserProfileById, loadUserProfile } from '../services/firestoreStorage';
import { validateInput } from '../services/validation';

const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const weekdayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const priorityOptions = ['High', 'Medium', 'Low'];

const formatDisplayDate = (isoDate) => {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return `${monthNames[date.getMonth()]},${date.getDate()},${date.getFullYear()}`;
};

const formatIsoDate = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const getMonthCalendar = (monthDate) => {
  const year = monthDate.getFullYear();
  const month = monthDate.getMonth();
  const firstOfMonth = new Date(year, month, 1);
  const start = new Date(firstOfMonth);
  start.setDate(firstOfMonth.getDate() - firstOfMonth.getDay());

  const weeks = [];
  for (let week = 0; week < 6; week += 1) {
    const days = [];
    for (let day = 0; day < 7; day += 1) {
      const current = new Date(start);
      current.setDate(start.getDate() + week * 7 + day);
      days.push({
        date: current,
        iso: formatIsoDate(current),
        inMonth: current.getMonth() === month,
      });
    }
    weeks.push(days);
  }

  return weeks;
};

// priorities removed (unused)

export default function AssignmentsScreen() {
  const checkingAuth = useRequireAuth();
  const { user, loading } = useAuth();
  const [assignments, setAssignments] = useState([]);
  const [teacherProfiles, setTeacherProfiles] = useState({});
  const [submissions, setSubmissions] = useState([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [priority, setPriority] = useState('Medium');
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [showDateOptions, setShowDateOptions] = useState(false);
  const [calendarDate, setCalendarDate] = useState(() => new Date());
  const [role, setRole] = useState('Student');
  const [submittingForId, setSubmittingForId] = useState(null);
  const [submissionText, setSubmissionText] = useState('');
  const [submissionFile, setSubmissionFile] = useState(null);
  const [assignmentFile, setAssignmentFile] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const router = useRouter();
  const searchParams = typeof useSearchParamsFromExpoRouter === 'function' ? useSearchParamsFromExpoRouter() : null;
  const calendarGrid = useMemo(() => getMonthCalendar(calendarDate), [calendarDate]);
  const activeAssignments = useMemo(() => assignments.filter((item) => !item.completed), [assignments]);
  const completedAssignments = useMemo(() => assignments.filter((item) => item.completed), [assignments]);

  const submissionsByAssignment = useMemo(() => {
    return submissions.reduce((acc, submission) => {
      const current = acc[submission.assignmentId];
      const incomingTime = new Date(submission.submittedAt).getTime();
      const currentTime = current ? new Date(current.submittedAt).getTime() : 0;
      acc[submission.assignmentId] = currentTime >= incomingTime ? current : submission;
      return acc;
    }, {});
  }, [submissions]);

  const loadAssignments = async () => {
    setRefreshing(true);
    try {
      console.log('loadAssignments: invoked');
      const user = auth.currentUser;
      console.log('loadAssignments: auth.currentUser =', user);
      const profile = await loadUserProfile();
      console.log('loadAssignments: loaded profile =', profile);
      setRole(profile.role || 'Student');
      const query = profile.role === 'Teacher' ? { teacherId: user?.uid } : {};
      console.log('loadAssignments: query =', query);
      const list = await listAssignments(query);
      setAssignments(list);

      const teacherIds = Array.from(new Set(list.filter((item) => item.teacherId).map((item) => item.teacherId)));
      const teacherProfilesList = await Promise.all(
        teacherIds.map((teacherId) => getUserProfileById(teacherId))
      );
      const profileMap = teacherProfilesList.reduce((acc, profile) => {
        if (profile) acc[profile.id || profile.uid] = profile;
        return acc;
      }, {});
      setTeacherProfiles(profileMap);

      if (user) {
        const mySubs = await listSubmissionsByStudent(user.uid);
        setSubmissions(mySubs);
      }
    } catch (error) {
      console.error('Failed to load assignments:', error);
      console.error('Failed to load assignments stack:', error?.stack || error);
      setAssignments([]);
    } finally {
      setRefreshing(false);
    }
  };

  // Smoke-test Firebase initialization and a basic Firestore read for debugging
  useEffect(() => {
    (async () => {
      try {
        console.log('Firebase initialized?', isFirebaseInitialized());
        console.log('Auth currentUser (debug):', auth.currentUser);
        if (!auth.currentUser) {
          console.log('Skipping Firestore test read: not authenticated');
          return;
        }
        const snap = await getDocs(collection(db, 'assignments'));
        console.log('Firestore test read: assignments count =', snap.size);
      } catch (err) {
        console.error('Firestore test read failed:', err);
      }
    })();
  }, []);

  useEffect(() => {
    if (!loading && user) {
      loadAssignments();
    }
  }, [loading, user]);

  // Open create form when navigated with ?create=1 (safe: only call hook when available)
  useEffect(() => {
    try {
      const p = searchParams || {};
      if (p.create === '1' || p.create === 'true') setShowForm(true);
    } catch (err) {
      // ignore
    }
  }, [searchParams]);

  if (checkingAuth) return null;

  async function persistAssignments(data) {
    // persisted via create/update APIs; keep for compatibility
    setAssignments(data);
  }

  function resetForm() {
    setTitle('');
    setDescription('');
    setDueDate('');
    setPriority('Medium');
    setEditingId(null);
    setCalendarDate(new Date());
    setShowForm(false);
  }

  function handleAddOrUpdate() {
    const titleValidation = validateInput.required(title, 1, 100);
    if (!titleValidation.valid) {
      alert(titleValidation.message);
      return;
    }

    const dueDateValidation = validateInput.date(dueDate);
    if (!dueDateValidation.valid) {
      alert(dueDateValidation.message);
      return;
    }

    const payload = {
      title: validateInput.text(title, 100),
      description: validateInput.text(description, 250),
      dueDate: dueDateValidation.value,
      priority,
      teacherId: auth.currentUser?.uid || null,
      points: 0,
      file: assignmentFile,
    };

    (async () => {
      try {
        if (editingId) {
          await updateAssignment(editingId, payload);
          const updated = await listAssignments(role === 'Teacher' ? { teacherId: auth.currentUser?.uid } : {});
          setAssignments(updated);
        } else {
          await createAssignment(payload);
          const updated = await listAssignments(role === 'Teacher' ? { teacherId: auth.currentUser?.uid } : {});
          setAssignments(updated);
        }
      } catch (err) {
        console.error('Save failed', err);
        alert('Failed to save assignment.');
      }
    })();

    resetForm();
    setAssignmentFile(null);
  }

  function handleEdit(item) {
    setTitle(item.title);
    setDescription(item.description || '');
    setDueDate(item.dueDate);
    setPriority(item.priority);
    setEditingId(item.id);
    setShowForm(true);
    const editDate = new Date(item.dueDate);
    if (!Number.isNaN(editDate.getTime())) {
      setCalendarDate(editDate);
    }
  }

  function handleRemove(id) {
    const assignmentToDelete = assignments.find(a => a.id === id);
    const assignmentTitle = assignmentToDelete?.title || 'this assignment';
    
    Alert.alert(
      'Delete Assignment',
      `Are you sure you want to delete "${assignmentTitle}"? This action cannot be undone.`,
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Delete',
          onPress: () => {
            (async () => {
              try {
                await deleteAssignment(id);
                const updated = await listAssignments(role === 'Teacher' ? { teacherId: auth.currentUser?.uid } : {});
                setAssignments(updated);
              } catch (err) {
                console.error('Delete failed', err);
                alert('Failed to delete assignment.');
              }
            })();
          },
          style: 'destructive',
        },
      ]
    );
  }

  async function toggleComplete(id) {
    const target = assignments.find((item) => item.id === id);
    if (!target) return;

    const nextCompleted = !target.completed;
    try {
      await toggleAssignmentCompletion(id, nextCompleted);
      setAssignments((prev) => prev.map((item) => (item.id === id ? { ...item, completed: nextCompleted } : item)));
    } catch (err) {
      console.error('Failed to update completion state', err);
      alert('Could not update completion state.');
    }
  }

  async function handleSubmitText(assignmentId, text) {
    try {
      const user = auth.currentUser;
      if (!user) return alert('Not authenticated');
      
      const targetAssignment = assignments.find((item) => item.id === assignmentId);
      if (targetAssignment?.completed) {
        return alert('This assignment is complete. You cannot submit it.');
      }
      
      // Check if student already submitted this assignment
      const existingSubmission = submissions.find(s => s.assignmentId === assignmentId && s.studentId === user.uid);
      if (existingSubmission) {
        return alert('You have already submitted this assignment. You cannot submit again.');
      }
      
      await createSubmission({ assignmentId, studentId: user.uid, submissionText: text, file: submissionFile });
      const mySubs = await listSubmissionsByStudent(user.uid);
      setSubmissions(mySubs);
      setSubmittingForId(null);
      setSubmissionText('');
      setSubmissionFile(null);
      alert('Submitted successfully');
    } catch (err) {
      console.error('Submit failed', err);
      alert('Submission failed.');
    }
  }

  async function pickFile() {
    try {
      const res = await DocumentPicker.getDocumentAsync({ copyToCacheDirectory: true });
      if (res.type === 'success') {
        let blob = null;
        try {
          const response = await fetch(res.uri);
          blob = await response.blob();
        } catch (err) {
          console.warn('Failed to fetch file blob', err);
        }
        setSubmissionFile({ name: res.name, uri: res.uri, size: res.size, blob });
      }
    } catch (err) {
      console.warn('DocumentPicker error', err);
    }
  }

  async function pickAssignmentFile() {
    try {
      const res = await DocumentPicker.getDocumentAsync({ copyToCacheDirectory: true });
      if (res.type === 'success') {
        let blob = null;
        try {
          const response = await fetch(res.uri);
          blob = await response.blob();
        } catch (err) {
          console.warn('Failed to fetch assignment file blob', err);
        }
        setAssignmentFile({ name: res.name, uri: res.uri, size: res.size, blob });
      }
    } catch (err) {
      console.warn('DocumentPicker error', err);
    }
  }

  const renderAssignmentCard = (item) => {
    const assignmentSubmission = submissionsByAssignment[item.id];
    const isGraded = assignmentSubmission?.status === 'Graded' || assignmentSubmission?.grade != null;
    const teacherName = teacherProfiles[item.teacherId]?.fullName || teacherProfiles[item.teacherId]?.email || 'Teacher';
    const hasSubmitted = !!assignmentSubmission;
    const isClosed = item.completed === true;
    const showSubmitForm = !isGraded && !hasSubmitted && !isClosed && submittingForId === item.id;
    const submitButtonLabel = isClosed ? 'Completed' : isGraded ? 'Graded' : hasSubmitted ? 'Already Submitted' : 'Submit';

    return (
      <Card key={item.id} style={[styles.assignmentCard, item.completed && styles.completedCard]}>
        {role === 'Student' && !hasSubmitted && !isClosed && <View style={styles.newIndicator} />}
        <View style={styles.row}>
          <Text style={[styles.itemTitle, item.completed && styles.completedText]}>{item.title}</Text>
          <Text
            style={[
              styles.priority,
              item.priority === 'High' && { color: '#DC2626' },
              item.priority === 'Medium' && { color: '#2563EB' },
              item.priority === 'Low' && { color: '#16A34A' },
            ]}
          >
            {item.priority}
          </Text>
        </View>
        {item.description ? (
          <Text style={[styles.itemDescription, item.completed && styles.completedText]}>{item.description}</Text>
        ) : null}
        <Text style={[styles.teacherName, item.completed && styles.completedText]}>Teacher: {teacherName}</Text>
        <View style={[styles.dateTag, item.completed && styles.completedDateTag]}>
          <Text style={[styles.dateTagText, item.completed && styles.completedText]}>{item.dueDate ? `Due ${formatDisplayDate(item.dueDate)}` : 'Due soon'}</Text>
        </View>
        <View style={styles.rowButtons}>
          {role === 'Teacher' ? (
            <AppButton
              label={item.completed ? 'Undo' : 'Complete'}
              onPress={() => toggleComplete(item.id)}
              color={item.completed ? '#64748B' : '#16A34A'}
            />
          ) : null}
          {role === 'Teacher' ? (
            <>
              {!item.completed ? (
                <AppButton label="Edit" onPress={() => handleEdit(item)} color="#2563EB" />
              ) : null}
              <AppButton label="Delete" onPress={() => handleRemove(item.id)} color="#DC2626" />
            </>
          ) : (
            <>
              {showSubmitForm ? (
                <View style={{ flex: 1 }}>
                  <InputField label="Your response" value={submissionText} onChangeText={setSubmissionText} multiline />
                  <View style={{ marginTop: 8 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                      <AppButton label={submissionFile ? `Attached: ${submissionFile.name}` : 'Attach File'} onPress={pickFile} color={submissionFile ? '#16A34A' : '#2563EB'} />
                      {submissionFile ? (
                        <AppButton label="Remove" color="#64748B" onPress={() => setSubmissionFile(null)} />
                      ) : null}
                    </View>
                    {submissionFile ? (
                      <Text style={{ color: '#475569', marginBottom: 8 }}>{submissionFile.name}</Text>
                    ) : null}
                  </View>
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    <AppButton label="Send" onPress={() => handleSubmitText(item.id, submissionText)} />
                    <AppButton label="Cancel" color="#64748B" onPress={() => { setSubmittingForId(null); setSubmissionText(''); setSubmissionFile(null); }} />
                  </View>
                </View>
              ) : (
                <AppButton
                  label={submitButtonLabel}
                  onPress={() => { if (!isGraded && !hasSubmitted && !isClosed) setSubmittingForId(item.id); }}
                  color={hasSubmitted || isClosed ? '#64748B' : '#2563EB'}
                  disabled={isGraded || hasSubmitted || isClosed}
                />
              )}
            </>
          )}
        </View>
        {role !== 'Teacher' && assignmentSubmission ? (
          <View style={styles.gradeInfoRow}>
            <Text style={styles.gradeInfoText}>Status: {assignmentSubmission.status || 'Submitted'}</Text>
            {assignmentSubmission.grade != null ? (
              <Text style={styles.gradeInfoText}>Grade: {assignmentSubmission.grade}</Text>
            ) : null}
            {assignmentSubmission.feedback ? (
              <Text style={styles.gradeInfoText}>Feedback: {assignmentSubmission.feedback}</Text>
            ) : null}
          </View>
        ) : null}
      </Card>
    );
  };

  const headerContent = (
    <>
      <View style={[styles.headerRowFull, { justifyContent: 'space-between', alignItems: 'center' }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <BackToDashboard />
          <SectionHeader title="Assignment Tracker" subtitle="Add, edit, and complete your academic tasks." style={{ marginBottom: 0, marginLeft: 8 }} />
        </View>
        <Pressable
          onPress={loadAssignments}
          disabled={refreshing}
          style={({ pressed }) => [{ padding: 8, backgroundColor: '#E5E7EB', borderRadius: 999, opacity: pressed || refreshing ? 0.6 : 1 }]}
        >
          <MaterialIcons name="refresh" size={22} color="#1F2937" />
        </Pressable>
      </View>
      {showForm || editingId ? (
        <Card style={styles.card}>
          <Text style={styles.sectionText}>Use the form below to keep track of due dates and priority levels.</Text>
          <InputField label="Subject" value={title} onChangeText={setTitle} placeholder="Enter subject" />
          <InputField
            label="Description / Instructions"
            value={description}
            onChangeText={setDescription}
            placeholder="Add description or instructions"
          />
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Due Date</Text>
            <Pressable style={[styles.input, styles.dateInput, showDateOptions && styles.dateInputActive]} onPress={() => setShowDateOptions((prev) => !prev)}>
              <Text style={[styles.dateInputText, !dueDate && styles.placeholderText]}>{dueDate ? formatDisplayDate(dueDate) : 'Select a due date'}</Text>
            </Pressable>
            {showDateOptions ? (
              <View style={styles.calendarContainer}>
                <View style={styles.calendarHeader}>
                  <Pressable onPress={() => setCalendarDate((prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1))}>
                    <Text style={styles.calendarNavText}>‹</Text>
                  </Pressable>
                  <Text style={styles.calendarTitle}>{`${monthNames[calendarDate.getMonth()]} ${calendarDate.getFullYear()}`}</Text>
                  <Pressable onPress={() => setCalendarDate((prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1))}>
                    <Text style={styles.calendarNavText}>›</Text>
                  </Pressable>
                </View>
                <View style={styles.calendarWeekRow}>
                  {weekdayNames.map((weekday) => (
                    <Text key={weekday} style={styles.calendarWeekdayText}>{weekday}</Text>
                  ))}
                </View>
                {calendarGrid.map((week, weekIndex) => (
                  <View key={weekIndex} style={styles.calendarWeekRow}>
                    {week.map((day) => {
                      const isSelected = day.iso === dueDate;
                      const todayIso = formatIsoDate(new Date());
                      const isPast = day.iso < todayIso;
                      return (
                        <Pressable
                          key={day.iso}
                          disabled={!day.inMonth || isPast}
                          style={[
                            styles.calendarDay,
                            !day.inMonth && styles.calendarDayFaded,
                            isSelected && styles.calendarDaySelected,
                            isPast && styles.calendarDayDisabled,
                          ]}
                          onPress={() => {
                            setDueDate(day.iso);
                            setShowDateOptions(false);
                          }}>
                          <Text style={[
                            styles.calendarDayText,
                            !day.inMonth && styles.calendarDayTextFaded,
                            isSelected && styles.calendarDayTextSelected,
                            isPast && styles.calendarDayTextDisabled,
                          ]}>{day.date.getDate()}</Text>
                        </Pressable>
                      );
                    })}
                  </View>
                ))}
              </View>
            ) : null}
          </View>
          <View style={{ marginBottom: 12 }}>
            <Text style={styles.inputLabel}>Attachment (optional)</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 }}>
              <AppButton label={assignmentFile ? `Attached: ${assignmentFile.name}` : 'Attach File'} onPress={pickAssignmentFile} color={assignmentFile ? '#16A34A' : '#2563EB'} />
              {assignmentFile ? (
                <AppButton label="Remove" color="#64748B" onPress={() => setAssignmentFile(null)} />
              ) : null}
            </View>
            {assignmentFile ? <Text style={{ color: '#475569', marginTop: 8 }}>{assignmentFile.name}</Text> : null}
          </View>
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Priority</Text>
            <View style={styles.priorityOptionsRow}>
              {priorityOptions.map((option) => {
                const selected = option === priority;
                const getPriorityColor = (opt) => {
                  if (opt === 'High') return '#DC2626';
                  if (opt === 'Medium') return '#2563EB';
                  if (opt === 'Low') return '#16A34A';
                  return '#2563EB';
                };
                const bgColor = getPriorityColor(option);
                return (
                  <Pressable
                    key={option}
                    style={[styles.priorityOption, selected && { backgroundColor: bgColor, borderColor: bgColor }]}
                    onPress={() => setPriority(option)}>
                    <Text style={[styles.priorityOptionText, selected && styles.priorityOptionTextSelected]}>{option}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
          <View style={styles.formButtonRow}>
            <AppButton label={editingId ? 'Update Assignment' : 'Add Assignment'} onPress={handleAddOrUpdate} />
            <AppButton label="Cancel" onPress={resetForm} color="#64748B" />
          </View>
        </Card>
      ) : null}
      <View style={styles.listHeaderRow}>
        <Text style={styles.listHeading}>Your assignments</Text>
        {null}
      </View>
    </>
  );

  return (
    <View style={styles.page}>
      <KeyboardAvoidingView style={styles.page} behavior={Platform.OS === 'ios' ? 'padding' : 'height'} keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 80}>
        <ScrollView
          style={styles.page}
          contentContainerStyle={styles.list}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={loadAssignments} />}
        >
          {headerContent}
          {assignments.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyText}>No assignments yet. Add one to get started.</Text>
            </View>
          ) : (
            <>
              {activeAssignments.length > 0 ? (
                <View>
                  <Text style={styles.sectionSubheading}>Active</Text>
                  {activeAssignments.map((item) => renderAssignmentCard(item))}
                </View>
              ) : null}
              {completedAssignments.length > 0 ? (
                <View style={{ marginTop: 12 }}>
                  <Text style={styles.sectionSubheading}>Completed</Text>
                  {completedAssignments.map((item) => renderAssignmentCard(item))}
                </View>
              ) : null}
            </>
          )}
          <View style={styles.footerSpacer} />
        </ScrollView>
      </KeyboardAvoidingView>
      <BottomNav />
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    paddingHorizontal: 5,
    paddingVertical: 10,
    paddingBottom: 10,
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
  listHeading: {
    color: '#0F172A',
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 12,
  },
  sectionSubheading: {
    color: '#64748B',
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 10,
    marginTop: 4,
  },
  listContainer: {
    flex: 1,
  },
  list: {
    flexGrow: 1,
    paddingBottom: 160,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 24,
  },
  footerSpacer: {
    height: 160,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerRowFull: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    paddingHorizontal: 0,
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
  emptyText: {
    color: '#64748B',
    fontSize: 16,
    marginTop: 12,
  },
  assignmentCard: {
    marginBottom: 14,
    borderRadius: 18,
    overflow: 'hidden',
  },
  completedCard: {
    backgroundColor: '#ECFDF5',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  itemTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
  },
  dateInput: {
    backgroundColor: '#E0F2FE',
    borderColor: '#BAE6FD',
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 10,
    color: '#0369A1',
  },
  dateInputActive: {
    borderColor: '#2563EB',
    backgroundColor: '#DBEAFE',
  },
  inputGroup: {
    marginBottom: 14,
  },
  inputLabel: {
    color: '#374151',
    marginBottom: 6,
    fontSize: 14,
    fontWeight: '600',
  },
  dateInputText: {
    color: '#0F172A',
    fontSize: 16,
  },
  placeholderText: {
    color: '#64748B',
  },
  calendarContainer: {
    marginTop: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
  },
  calendarHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: '#EFF6FF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  calendarTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1D4ED8',
  },
  calendarNavText: {
    fontSize: 20,
    color: '#2563EB',
  },
  calendarWeekRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  calendarWeekdayText: {
    width: 34,
    textAlign: 'center',
    color: '#64748B',
    fontSize: 12,
    fontWeight: '700',
  },
  calendarDay: {
    width: 34,
    height: 34,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginVertical: 4,
  },
  calendarDayFaded: {
    opacity: 0.45,
  },
  calendarDayDisabled: {
    opacity: 0.35,
  },
  calendarDaySelected: {
    backgroundColor: '#2563EB',
  },
  calendarDayText: {
    color: '#0F172A',
    fontSize: 14,
  },
  calendarDayTextFaded: {
    color: '#94A3B8',
  },
  calendarDayTextDisabled: {
    color: '#94A3B8',
  },
  calendarDayTextSelected: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  placeholderText: {
    color: '#64748B',
  },
  subtitle: {
    marginTop: 6,
    color: '#475569',
    marginBottom: 10,
  },
  completedText: {
    textDecorationLine: 'line-through',
    color: '#94A3B8',
  },
  dateTag: {
    alignSelf: 'flex-start',
    backgroundColor: '#E0F2FE',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    marginTop: 8,
    marginBottom: 10,
  },
  formButtonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 12,
  },
  completedDateTag: {
    backgroundColor: '#E2E8F0',
  },
  teacherName: {
    marginTop: 8,
    color: '#475569',
    fontSize: 13,
    fontWeight: '600',
  },
  dateTagText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#0369A1',
  },
  priority: {
    fontSize: 14,
    fontWeight: '700',
    color: '#7C3AED',
  },
  priorityOptionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },
  priorityOption: {
    flex: 1,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 999,
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
  },
  priorityOptionHigh: {
    backgroundColor: '#DC2626',
    borderColor: '#DC2626',
  },
  priorityOptionMedium: {
    backgroundColor: '#2563EB',
    borderColor: '#2563EB',
  },
  priorityOptionLow: {
    backgroundColor: '#16A34A',
    borderColor: '#16A34A',
  },
  priorityOptionSelected: {
    // Colors applied dynamically based on priority
  },
  priorityOptionText: {
    color: '#0F172A',
    fontWeight: '700',
  },
  priorityOptionTextSelected: {
    color: '#FFFFFF',
  },
  itemDescription: {
    marginTop: 6,
    color: '#475569',
    fontSize: 14,
    lineHeight: 20,
  },
  rowButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  gradeInfoRow: {
    marginTop: 10,
    padding: 12,
    borderRadius: 16,
    backgroundColor: '#EFF6FF',
  },
  gradeInfoText: {
    color: '#1D4ED8',
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 4,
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
