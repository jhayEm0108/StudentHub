import { MaterialIcons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { FlatList, Keyboard, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, TouchableWithoutFeedback, View } from 'react-native';
import BottomNav from '../components/bottom-nav';
import { AppButton, BackToDashboard, Card, InputField, SectionHeader } from '../components/ui';
import useRequireAuth from '../hooks/useRequireAuth';
import { loadUserData, saveUserData } from '../services/firestoreStorage';
import { validateInput } from '../services/validation';

const hours = Array.from({ length: 12 }, (_, i) => String(i + 1));
const minutes = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0'));
const periods = ['AM', 'PM'];
const TIME_ITEM_HEIGHT = 44;
const TIME_LIST_HEIGHT = TIME_ITEM_HEIGHT * 3; // visible wheel height (3 items tall)

export default function ScheduleScreen() {
  const checkingAuth = useRequireAuth();
  const [schedule, setSchedule] = useState([]);
  const [subject, setSubject] = useState('');
  const [day, setDay] = useState('');
  const [room, setRoom] = useState('');
  const [time, setTime] = useState('8:00 AM - 9:00 AM');
  const [startHour, setStartHour] = useState('8');
  const [startMinute, setStartMinute] = useState('00');
  const [startPeriod, setStartPeriod] = useState('AM');
  const [endHour, setEndHour] = useState('9');
  const [endMinute, setEndMinute] = useState('00');
  const [endPeriod, setEndPeriod] = useState('AM');
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  useEffect(() => {
    async function loadSchedule() {
      try {
        const saved = await loadUserData('schedule', []);
        setSchedule(saved);
      } catch (error) {
        console.error('Failed to load schedule:', error);
        setSchedule([]);
      }
    }

    loadSchedule();
  }, []);

  useEffect(() => {
    setTime(`${startHour}:${startMinute} ${startPeriod} - ${endHour}:${endMinute} ${endPeriod}`);
  }, [startHour, startMinute, startPeriod, endHour, endMinute, endPeriod]);

  if (checkingAuth) return null;

  async function persistSchedule(data) {
    try {
      await saveUserData('schedule', data);
    } catch (error) {
      console.error('Failed to save schedule:', error);
      alert('Failed to save. Please try again.');
    }
  }

  function resetForm() {
    setSubject('');
    setDay('');
    setRoom('');
    setStartHour('8');
    setStartMinute('00');
    setStartPeriod('AM');
    setEndHour('9');
    setEndMinute('00');
    setEndPeriod('AM');
    setTime('8:00 AM - 9:00 AM');
    setEditingId(null);
    setShowForm(false);
  }

  function handleAddOrUpdate() {
    const subjectValidation = validateInput.required(subject, 1, 100);
    if (!subjectValidation.valid) {
      alert(subjectValidation.message);
      return;
    }
    // assemble and validate time parts from the inline inputs
    const isValidHour = (h) => {
      const n = Number(h);
      return !isNaN(n) && n >= 1 && n <= 12;
    };
    const isValidMinute = (m) => {
      const n = Number(m);
      return !isNaN(n) && n >= 0 && n <= 59;
    };

    const sHourRaw = (startHour || '').toString().trim();
    const sMinRaw = (startMinute || '').toString().trim();
    const sPeriodRaw = (startPeriod || '').toString().trim().toUpperCase();
    const eHourRaw = (endHour || '').toString().trim();
    const eMinRaw = (endMinute || '').toString().trim();
    const ePeriodRaw = (endPeriod || '').toString().trim().toUpperCase();

    if (!isValidHour(sHourRaw)) {
      alert('Please enter a valid start hour (1-12).');
      return;
    }
    if (sMinRaw !== '' && !isValidMinute(sMinRaw)) {
      alert('Please enter a valid start minute (00-59).');
      return;
    }
    if (!(sPeriodRaw === 'AM' || sPeriodRaw === 'PM')) {
      alert('Please enter AM or PM for the start period.');
      return;
    }
    if (!isValidHour(eHourRaw)) {
      alert('Please enter a valid end hour (1-12).');
      return;
    }
    if (eMinRaw !== '' && !isValidMinute(eMinRaw)) {
      alert('Please enter a valid end minute (00-59).');
      return;
    }
    if (!(ePeriodRaw === 'AM' || ePeriodRaw === 'PM')) {
      alert('Please enter AM or PM for the end period.');
      return;
    }

    const sMin = sMinRaw === '' ? '00' : String(Number(sMinRaw)).padStart(2, '0');
    const eMin = eMinRaw === '' ? '00' : String(Number(eMinRaw)).padStart(2, '0');
    const sHour = String(Number(sHourRaw));
    const eHour = String(Number(eHourRaw));

    const assembledTime = `${sHour}:${sMin} ${sPeriodRaw} - ${eHour}:${eMin} ${ePeriodRaw}`;
    setTime(assembledTime);
    const newClass = {
      id: editingId || Date.now().toString(),
      subject: validateInput.text(subject, 100),
      day: validateInput.text(day, 50),
      room: validateInput.text(room, 100),
      time: validateInput.text(assembledTime, 50),
    };

    if (editingId) {
      const updated = schedule.map((item) => (item.id === editingId ? newClass : item));
      setSchedule(updated);
      persistSchedule(updated);
    } else {
      const updated = [newClass, ...schedule];
      setSchedule(updated);
      persistSchedule(updated);
    }

    resetForm();
  }

  function handleEdit(item) {
    setSubject(item.subject);
    setDay(item.day);
    setRoom(item.room);
    // parse time ranges like "10:30 AM - 11:30 AM" or "10:30 - 11:30 AM"
    if (item.time && item.time.includes('-')) {
      const parts = item.time.split('-').map((p) => p.trim());
      const startMatch = parts[0].match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
      const endMatch = parts[1].match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
      if (startMatch && endMatch) {
        const sHour = String(Number(startMatch[1]));
        const sMin = startMatch[2];
        const eHour = String(Number(endMatch[1]));
        const eMin = endMatch[2];
        const ePeriod = endMatch[3] ? endMatch[3].toUpperCase() : 'AM';
        const sPeriod = startMatch[3] ? startMatch[3].toUpperCase() : ePeriod;
        setStartHour(sHour);
        setStartMinute(sMin);
        setStartPeriod(sPeriod);
        setEndHour(eHour);
        setEndMinute(eMin);
        setEndPeriod(ePeriod);
        setTime(`${sHour}:${sMin} ${sPeriod} - ${eHour}:${eMin} ${ePeriod}`);
      } else {
        // fallback to defaults
        setStartHour('8');
        setStartMinute('00');
        setStartPeriod('AM');
        setEndHour('9');
        setEndMinute('00');
        setEndPeriod('AM');
        setTime('8:00 AM - 9:00 AM');
      }
    } else {
      // single time fallback: set as start and default end +1 hour
      const match = item.time?.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
      if (match) {
        const sHour = String(Number(match[1]));
        const sMin = match[2];
        const sPeriod = match[3] ? match[3].toUpperCase() : 'AM';
        let eHourNum = Number(sHour) + 1;
        if (eHourNum === 13) eHourNum = 1;
        const eHour = String(eHourNum);
        setStartHour(sHour);
        setStartMinute(sMin);
        setStartPeriod(sPeriod);
        setEndHour(eHour);
        setEndMinute(sMin);
        setEndPeriod(sPeriod);
        setTime(`${sHour}:${sMin} ${sPeriod} - ${eHour}:${sMin} ${sPeriod}`);
      } else {
        setStartHour('1');
        setStartMinute('00');
        setStartPeriod('AM');
        setEndHour('1');
        setEndMinute('00');
        setEndPeriod('AM');
        setTime('1:00 AM - 1:00 AM');
      }
    }
    setEditingId(item.id);
    setShowForm(true);
  }

  function handleRemove(id) {
    const updated = schedule.filter((item) => item.id !== id);
    setSchedule(updated);
    persistSchedule(updated);
  }

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
      <View style={{ flex: 1 }}>
        <KeyboardAvoidingView style={styles.page} behavior={Platform.OS === 'ios' ? 'padding' : 'height'} keyboardVerticalOffset={90}>
          {showForm || editingId ? (
            <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 20 }}>
                <BackToDashboard />
                <SectionHeader title="Class Schedule" subtitle="Build a weekly class plan for the semester." style={{ marginBottom: 0, marginLeft: 8 }} />
              </View>
            <Card style={styles.card}>
              <Text style={styles.sectionText}>Add classes with subject, day, room, and time so your schedule stays organized.</Text>
              <InputField label="Subject" value={subject} onChangeText={setSubject} placeholder="e.g. Biology" />
              <InputField label="Day" value={day} onChangeText={setDay} placeholder="e.g. Monday" />
              <InputField label="Room" value={room} onChangeText={setRoom} placeholder="e.g. Building 2, Rm 105" />
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Time</Text>
                <View style={styles.timeSelectionRow}>
                  <View style={styles.timeBox}>
                    <Text style={styles.timeBoxLabel}>Start Time</Text>
                    <View style={styles.timeDisplayRow}>
                      <TextInput
                        style={styles.timeDisplayInput}
                        value={startHour}
                        onChangeText={(text) => {
                          const cleaned = text.replace(/[^0-9]/g, '').slice(0, 2);
                          setStartHour(cleaned);
                        }}
                        placeholder=""
                        placeholderTextColor="#94A3B8"
                        keyboardType="number-pad"
                        maxLength={2}
                        selectTextOnFocus
                        editable={true}
                      />
                      <Text style={styles.timeDisplaySeparator}>:</Text>
                      <TextInput
                        style={styles.timeDisplayInput}
                        value={startMinute}
                        onChangeText={(text) => {
                          const cleaned = text.replace(/[^0-9]/g, '').slice(0, 2);
                          setStartMinute(cleaned);
                        }}
                        placeholder=""
                        placeholderTextColor="#94A3B8"
                        keyboardType="number-pad"
                        maxLength={2}
                        selectTextOnFocus
                        editable={true}
                      />
                      <TextInput
                        style={styles.timeDisplayInput}
                        value={startPeriod}
                        onChangeText={(text) => {
                          const cleaned = text.replace(/[^apmAPM]/g, '').toUpperCase();
                          if (cleaned === 'A' || cleaned === 'AM') setStartPeriod('AM');
                          else if (cleaned === 'P' || cleaned === 'PM') setStartPeriod('PM');
                          else setStartPeriod(cleaned);
                        }}
                        placeholder=""
                        placeholderTextColor="#94A3B8"
                        autoCapitalize="characters"
                        autoCorrect={false}
                        keyboardType="default"
                        maxLength={2}
                        selectTextOnFocus
                        editable={true}
                      />
                    </View>
                  </View>
                  <View style={styles.timeBox}>
                    <Text style={styles.timeBoxLabel}>End Time</Text>
                    <View style={styles.timeDisplayRow}>
                      <TextInput
                        style={styles.timeDisplayInput}
                        value={endHour}
                        onChangeText={(text) => {
                          const cleaned = text.replace(/[^0-9]/g, '').slice(0, 2);
                          setEndHour(cleaned);
                        }}
                        placeholder=""
                        placeholderTextColor="#94A3B8"
                        keyboardType="number-pad"
                        maxLength={2}
                        selectTextOnFocus
                        editable={true}
                      />
                      <Text style={styles.timeDisplaySeparator}>:</Text>
                      <TextInput
                        style={styles.timeDisplayInput}
                        value={endMinute}
                        onChangeText={(text) => {
                          const cleaned = text.replace(/[^0-9]/g, '').slice(0, 2);
                          setEndMinute(cleaned);
                        }}
                        placeholder=""
                        placeholderTextColor="#94A3B8"
                        keyboardType="number-pad"
                        maxLength={2}
                        selectTextOnFocus
                        editable={true}
                      />
                      <TextInput
                        style={styles.timeDisplayInput}
                        value={endPeriod}
                        onChangeText={(text) => {
                          const cleaned = text.replace(/[^apmAPM]/g, '').toUpperCase();
                          if (cleaned === 'A' || cleaned === 'AM') setEndPeriod('AM');
                          else if (cleaned === 'P' || cleaned === 'PM') setEndPeriod('PM');
                          else setEndPeriod(cleaned);
                        }}
                        placeholder=""
                        placeholderTextColor="#94A3B8"
                        autoCapitalize="characters"
                        autoCorrect={false}
                        keyboardType="default"
                        maxLength={2}
                        selectTextOnFocus
                        editable={true}
                      />
                    </View>
                  </View>
                </View>
              </View>
              <View style={styles.formButtonRow}>
                <AppButton label={editingId ? 'Update Class' : 'Add Class'} onPress={handleAddOrUpdate} />
                <AppButton label="Cancel" onPress={resetForm} color="#64748B" />
              </View>
            </Card>
            <View style={styles.footerSpacer} />
          </ScrollView>
        ) : (
          <FlatList
            data={schedule}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.list}
            keyboardShouldPersistTaps="always"
            keyboardDismissMode="on-drag"
            nestedScrollEnabled
            ListHeaderComponent={() => (
              <>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 20 }}>
                  <BackToDashboard />
                  <SectionHeader title="Class Schedule" subtitle="Build a weekly class plan for the semester." style={{ marginBottom: 0, marginLeft: 8 }} />
                </View>
                <View style={styles.listHeaderRow}>
                  <Text style={styles.listHeading}>Weekly schedule</Text>
                  <Pressable style={styles.addCircleButton} onPress={() => setShowForm(true)}>
                    <Text style={styles.addButtonText}>Add</Text>
                  </Pressable>
                </View>
                <View style={styles.tableHeader}>
                  <Text style={[styles.tableCell, styles.tableHeaderCell]}>Subject</Text>
                  <Text style={[styles.tableCell, styles.tableHeaderCell]}>Day</Text>
                  <Text style={[styles.tableCell, styles.tableHeaderCell]}>Time</Text>
                  <Text style={[styles.tableCell, styles.tableHeaderCell]}>Room</Text>
                  <Text style={[styles.tableCell, styles.tableHeaderCell, styles.tableActionCell]}>Actions</Text>
                </View>
              </>
            )}
            ListFooterComponent={<View style={styles.footerSpacer} />}
            ListEmptyComponent={<Text style={styles.emptyText}>No classes scheduled yet.</Text>}
            renderItem={({ item }) => (
              <View style={styles.tableRow}>
                <Text style={styles.tableCell}>{item.subject}</Text>
                <Text style={styles.tableCell}>{item.day}</Text>
                <Text style={styles.tableCell}>{item.time}</Text>
                <Text style={styles.tableCell}>{item.room}</Text>
                <View style={[styles.tableCell, styles.tableActionCell]}>
                  <Pressable style={styles.iconButton} onPress={() => handleEdit(item)}>
                    <MaterialIcons name="edit" size={20} color="#2563EB" />
                  </Pressable>
                  <Pressable style={styles.iconButton} onPress={() => handleRemove(item.id)}>
                    <MaterialIcons name="delete" size={20} color="#DC2626" />
                  </Pressable>
                </View>
              </View>
            )}
          />
        )}
        </KeyboardAvoidingView>
        <BottomNav />
      </View>
    </TouchableWithoutFeedback>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, paddingHorizontal: 12, paddingVertical: 20, backgroundColor: '#F8FAFC' },
  card: { marginBottom: 18 },
  sectionText: { color: '#475569', lineHeight: 22, marginBottom: 10 },
  listHeaderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  addCircleButton: { minWidth: 110, height: 42, borderRadius: 999, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 20, backgroundColor: '#2563EB' },
  addButtonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  formButtonRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 8, marginTop: 12 },
  inputGroup: { marginBottom: 14 },
  inputLabel: { color: '#374151', marginBottom: 6, fontSize: 14, fontWeight: '600' },
  pickTimeButton: { marginTop: 10 },
  selectInput: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12, backgroundColor: '#F8FAFC' },
  selectInputActive: { borderColor: '#2563EB', backgroundColor: '#EFF6FF' },
  selectInputText: { color: '#1E293B', fontSize: 16 },
  placeholderText: { color: '#94A3B8' },

  timeSelectionRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 10, marginTop: 10 },
  timeBox: { flex: 1, minWidth: 0, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 16, padding: 16, justifyContent: 'center', alignItems: 'center' },
  timeBoxActive: { borderColor: '#2563EB', backgroundColor: '#EFF6FF' },
  timeBoxLabel: { color: '#6B7280', fontSize: 12, fontWeight: '700', marginBottom: 12 },
  timeBoxText: { color: '#0F172A', fontSize: 28, fontWeight: '700' },
  timeDisplayRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4 },
  timeDisplayInput: { width: 50, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 14, paddingHorizontal: 12, paddingVertical: 12, fontSize: 16, fontWeight: '600', color: '#0F172A', textAlign: 'center' },
  timeDisplaySeparator: { color: '#6B7280', fontSize: 24, fontWeight: '700', marginHorizontal: 2 },
  timeOptionsContainer: { marginTop: 8, flexDirection: 'column', backgroundColor: '#1a1f3a', borderRadius: 14, overflow: 'hidden' },
  timeSelectorHeader: { flexDirection: 'row', paddingHorizontal: 16, paddingTop: 16, paddingBottom: 12, justifyContent: 'space-between', backgroundColor: '#1a1f3a' },
  timeSelectorBox: { flex: 1, alignItems: 'center', marginHorizontal: 4 },
  timeSelectorLabel: { fontSize: 11, fontWeight: '600', color: '#94a3b8', marginBottom: 4 },
  timeSelectorValue: { fontSize: 18, fontWeight: '700', color: '#ffffff' },
  timeHeaderButtons: { flexDirection: 'row', paddingHorizontal: 16, paddingBottom: 12, justifyContent: 'space-between', backgroundColor: '#2d3447' },
  timeHeaderButtonText: { fontSize: 16, fontWeight: '600', color: '#ffffff', paddingVertical: 8, paddingHorizontal: 16 },
  wheelContainer: { position: 'relative' },
  timePanel: { padding: 10 },
  timePanelLabel: { fontSize: 13, fontWeight: '700', color: '#0F172A', marginBottom: 8, textAlign: 'center' },
  timePanelRow: { flexDirection: 'row', alignItems: 'flex-start' },
  timeColumn: { flex: 1, padding: 10, borderRightWidth: 1, borderRightColor: '#2d3447', backgroundColor: '#2d3447' },
  timeColumnLabel: { fontSize: 12, fontWeight: '700', color: '#94a3b8', marginBottom: 8 },
  timeColumnList: { maxHeight: 160 },
  timeInput: { borderWidth: 1, borderColor: '#2d3447', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, fontSize: 18, fontWeight: '700', color: '#ffffff', backgroundColor: '#3d4456', textAlign: 'center' },
  timeInput: { borderWidth: 1, borderColor: '#2d3447', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, fontSize: 18, fontWeight: '700', color: '#ffffff', backgroundColor: '#3d4456', textAlign: 'center' },

  timeOption: { paddingVertical: 10, paddingHorizontal: 8, borderRadius: 12, marginBottom: 6, backgroundColor: 'transparent' },

  listHeading: { color: '#0F172A', fontSize: 18, fontWeight: '700', marginBottom: 12 },
  scrollContent: { flexGrow: 1, paddingHorizontal: 12, paddingVertical: 20, paddingBottom: 220 },
  scrollView: { flex: 1 },
  list: { paddingBottom: 220 },
  footerSpacer: { height: 120 },
  emptyText: { color: '#64748B', fontSize: 16, marginTop: 12 },
  scheduleCard: { marginBottom: 14 },

  tableHeader: { flexDirection: 'row', paddingVertical: 12, paddingHorizontal: 10, backgroundColor: '#EFF6FF', borderTopLeftRadius: 14, borderTopRightRadius: 14, marginBottom: 0 },
  tableRow: { flexDirection: 'row', paddingVertical: 14, paddingHorizontal: 10, backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: '#E2E8F0' },
  tableCell: { flex: 1, fontSize: 14, color: '#0F172A' },
  tableHeaderCell: { fontWeight: '700', color: '#1D4ED8' },
  rowButtons: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  iconButton: { width: 36, height: 36, borderRadius: 12, backgroundColor: '#F8FAFC', justifyContent: 'center', alignItems: 'center' },
  tableActionCell: { flex: 1.5, justifyContent: 'flex-end', flexDirection: 'row', gap: 8 },
});
